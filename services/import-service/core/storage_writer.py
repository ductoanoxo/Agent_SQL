"""Upload files to Supabase Storage and track metadata in storage_registry."""

import io
import re
import uuid
import logging
import psycopg2
import psycopg2.extras
import httpx
from contextlib import contextmanager
from typing import List, Dict, Optional
from core.config import get_settings

logger = logging.getLogger(__name__)

# Formats DuckDB can read directly via HTTP — store as original
_NATIVE_FORMATS = {"csv", "json", "parquet"}


def _import_logical_name(source_name: str) -> str:
    suffix = uuid.uuid4().hex[:8]
    safe = re.sub(r"[^a-zA-Z0-9_]", "_", str(source_name)).lower()
    if not safe or safe[0].isdigit():
        safe = "col_" + safe
    prefix = f"imported_{safe}"
    return f"{prefix[:63 - len(suffix) - 1]}_{suffix}"


class StorageWriter:
    def __init__(self):
        self._settings = get_settings()

    @contextmanager
    def _get_conn(self):
        conn = psycopg2.connect(self._settings.database_url)
        try:
            yield conn
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _headers(self) -> dict:
        return {"Authorization": f"Bearer {self._settings.SUPABASE_SERVICE_ROLE_KEY}"}

    def _base(self) -> str:
        return f"{self._settings.SUPABASE_URL}/storage/v1"

    def ensure_storage_registry(self):
        with self._get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS public.storage_registry (
                        id SERIAL PRIMARY KEY,
                        logical_name VARCHAR(200) NOT NULL UNIQUE,
                        storage_path VARCHAR(500) NOT NULL,
                        original_filename VARCHAR(200),
                        file_format VARCHAR(20) NOT NULL DEFAULT 'parquet',
                        columns JSONB NOT NULL DEFAULT '[]',
                        row_count INTEGER DEFAULT 0,
                        created_at TIMESTAMP DEFAULT NOW()
                    )
                """)
                # Add file_format column if upgrading from older schema
                cur.execute("""
                    DO $$ BEGIN
                        ALTER TABLE public.storage_registry ADD COLUMN IF NOT EXISTS file_format VARCHAR(20) NOT NULL DEFAULT 'parquet';
                    EXCEPTION WHEN others THEN NULL;
                    END $$;
                """)
                # Fix rows that got default 'parquet' but are actually CSV/JSON
                cur.execute("""
                    UPDATE public.storage_registry
                    SET file_format = CASE
                        WHEN storage_path LIKE '%.csv'  THEN 'csv'
                        WHEN storage_path LIKE '%.json' THEN 'json'
                        ELSE 'parquet'
                    END
                    WHERE file_format = 'parquet'
                      AND (storage_path LIKE '%.csv' OR storage_path LIKE '%.json')
                """)
            conn.commit()

    # ── upload helpers ─────────────────────────────────────────────────────────

    def _upload_bytes(self, file_bytes: bytes, storage_path: str):
        bucket = self._settings.SUPABASE_BUCKET
        resp = httpx.post(
            f"{self._base()}/object/{bucket}/{storage_path}",
            content=file_bytes,
            headers={**self._headers(), "Content-Type": "application/octet-stream", "x-upsert": "true"},
            timeout=120.0,
        )
        resp.raise_for_status()

    def _register(self, logical_name: str, storage_path: str, original_filename: str,
                  file_format: str, col_info: list, row_count: int):
        with self._get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute("""
                    INSERT INTO public.storage_registry
                        (logical_name, storage_path, original_filename, file_format, columns, row_count)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (logical_name) DO UPDATE SET
                        storage_path      = EXCLUDED.storage_path,
                        original_filename = EXCLUDED.original_filename,
                        file_format       = EXCLUDED.file_format,
                        columns           = EXCLUDED.columns,
                        row_count         = EXCLUDED.row_count,
                        created_at        = NOW()
                """, (logical_name, storage_path, original_filename,
                      file_format, psycopg2.extras.Json(col_info), row_count))
            conn.commit()

    # ── public upload methods ──────────────────────────────────────────────────

    def upload_original(
        self,
        file_bytes: bytes,
        source_name: str,
        original_filename: str,
        file_format: str,
        user_id: str = "public",
    ) -> str:
        """
        Store the original file bytes unchanged.
        Used for CSV, JSON, Parquet — DuckDB reads these natively via httpfs.
        Returns logical_name.
        """
        import pandas as pd

        self.ensure_storage_registry()
        logical_name = _import_logical_name(source_name)
        storage_path = f"{user_id}/{logical_name}.{file_format}"

        self._upload_bytes(file_bytes, storage_path)
        logger.info(f"Uploaded original {file_format.upper()} → {storage_path}")

        # Get column info from a small sample — just for schema display
        col_info = []
        row_count = 0
        try:
            if file_format == "csv":
                df = pd.read_csv(io.BytesIO(file_bytes), nrows=5, dtype=str)
                col_info = [{"name": c, "type": "VARCHAR"} for c in df.columns]
                row_count = max(0, sum(1 for _ in io.BytesIO(file_bytes)) - 1)
            elif file_format == "json":
                import json as _json
                data = _json.loads(file_bytes)
                sample = data[:5] if isinstance(data, list) else []
                if sample:
                    col_info = [{"name": k, "type": "VARCHAR"} for k in sample[0].keys()]
                row_count = len(data) if isinstance(data, list) else 0
            elif file_format == "parquet":
                df = pd.read_parquet(io.BytesIO(file_bytes))
                col_info = [{"name": c, "type": str(df[c].dtype)} for c in df.columns]
                row_count = len(df)
        except Exception as e:
            logger.warning(f"Could not extract column metadata: {e}")

        self._register(logical_name, storage_path, original_filename, file_format, col_info, row_count)
        return logical_name

    def upload_parquet(
        self,
        df,
        source_name: str,
        original_filename: str,
        user_id: str = "public",
    ) -> str:
        """
        Convert DataFrame → Parquet and upload.
        Used for formats DuckDB cannot read via HTTP: Excel, SQLite, SQL dump, DuckDB file.
        Returns logical_name.
        """
        self.ensure_storage_registry()
        logical_name = _import_logical_name(source_name)
        storage_path = f"{user_id}/{logical_name}.parquet"

        buf = io.BytesIO()
        df.to_parquet(buf, index=False, engine="pyarrow")
        parquet_bytes = buf.getvalue()

        self._upload_bytes(parquet_bytes, storage_path)
        logger.info(f"Uploaded Parquet ({len(parquet_bytes)} bytes) → {storage_path}")

        col_info = [{"name": str(c), "type": str(df[c].dtype)} for c in df.columns]
        self._register(logical_name, storage_path, original_filename, "parquet", col_info, len(df))
        return logical_name

    # ── lookup / signed URL / delete ───────────────────────────────────────────

    def get_storage_entry(self, logical_name: str) -> Optional[dict]:
        try:
            with self._get_conn() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                    cur.execute(
                        "SELECT * FROM public.storage_registry WHERE logical_name=%s",
                        (logical_name,),
                    )
                    row = cur.fetchone()
                    return dict(row) if row else None
        except Exception as e:
            logger.error(f"get_storage_entry: {e}")
            return None

    def get_storage_entries(self, logical_names: List[str]) -> Dict[str, dict]:
        if not logical_names:
            return {}
        try:
            with self._get_conn() as conn:
                with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                    cur.execute(
                        "SELECT * FROM public.storage_registry WHERE logical_name = ANY(%s)",
                        (logical_names,),
                    )
                    return {r["logical_name"]: dict(r) for r in cur.fetchall()}
        except Exception as e:
            logger.error(f"get_storage_entries: {e}")
            return {}

    def get_signed_url(self, storage_path: str, expires_in: int = 3600) -> str:
        bucket = self._settings.SUPABASE_BUCKET
        resp = httpx.post(
            f"{self._base()}/object/sign/{bucket}/{storage_path}",
            json={"expiresIn": expires_in},
            headers={**self._headers(), "Content-Type": "application/json"},
            timeout=10.0,
        )
        resp.raise_for_status()
        signed = resp.json().get("signedURL", "")
        if not signed.startswith("http"):
            if signed.startswith("/object/"):
                signed = "/storage/v1" + signed
            return f"{self._settings.SUPABASE_URL}{signed}"
        return signed

    def download_file(self, storage_path: str) -> bytes:
        bucket = self._settings.SUPABASE_BUCKET
        resp = httpx.get(
            f"{self._base()}/object/{bucket}/{storage_path}",
            headers=self._headers(),
            timeout=120.0,
        )
        resp.raise_for_status()
        return resp.content

    def delete_logical_table(self, logical_name: str):
        try:
            entry = self.get_storage_entry(logical_name)
            if entry:
                bucket = self._settings.SUPABASE_BUCKET
                httpx.request(
                    "DELETE",
                    f"{self._base()}/object/{bucket}",
                    json={"prefixes": [entry["storage_path"]]},
                    headers={**self._headers(), "Content-Type": "application/json"},
                    timeout=10.0,
                )
            with self._get_conn() as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        "DELETE FROM public.storage_registry WHERE logical_name=%s",
                        (logical_name,),
                    )
                conn.commit()
        except Exception as e:
            logger.error(f"delete_logical_table({logical_name}): {e}")

    def list_registry(self) -> List[dict]:
        try:
            with self._get_conn() as conn:
                with conn.cursor() as cur:
                    cur.execute("""
                        SELECT logical_name, storage_path, original_filename, file_format, row_count, created_at
                        FROM public.storage_registry ORDER BY created_at DESC
                    """)
                    cols = [d[0] for d in cur.description]
                    return [dict(zip(cols, r)) for r in cur.fetchall()]
        except Exception:
            return []


storage_writer = StorageWriter()
