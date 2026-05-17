"""Execute SQL via DuckDB reading Parquet files directly from Supabase Storage (httpfs)."""

import logging
import psycopg2
import psycopg2.extras
import httpx
import duckdb
from typing import List
from core.config import get_settings

logger = logging.getLogger(__name__)


def _get_storage_entries(logical_names: List[str]) -> dict:
    s = get_settings()
    conn = psycopg2.connect(s.database_url)
    try:
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(
                "SELECT * FROM public.storage_registry WHERE logical_name = ANY(%s)",
                (logical_names,),
            )
            return {r["logical_name"]: dict(r) for r in cur.fetchall()}
    finally:
        conn.close()


def _get_signed_url(storage_path: str) -> str:
    s = get_settings()
    resp = httpx.post(
        f"{s.SUPABASE_URL}/storage/v1/object/sign/{s.SUPABASE_BUCKET}/{storage_path}",
        json={"expiresIn": 3600},
        headers={
            "Authorization": f"Bearer {s.SUPABASE_SERVICE_ROLE_KEY}",
            "Content-Type": "application/json",
        },
        timeout=10.0,
    )
    resp.raise_for_status()
    signed = resp.json().get("signedURL", "")
    # Supabase returns /object/sign/... (missing /storage/v1 prefix)
    if not signed.startswith("http"):
        if signed.startswith("/object/"):
            signed = "/storage/v1" + signed
        return f"{s.SUPABASE_URL}{signed}"
    return signed


def _make_duckdb_conn() -> duckdb.DuckDBPyConnection:
    conn = duckdb.connect(":memory:")
    try:
        conn.execute("LOAD httpfs")
    except Exception:
        conn.execute("INSTALL httpfs; LOAD httpfs")
    return conn


def execute_on_storage(sql: str, allowed_tables: set, max_rows: int = 1000) -> dict:
    """
    Create DuckDB views backed by Parquet files in Supabase Storage (via signed URL),
    execute SQL directly — no download, no temp files.
    """
    entries = _get_storage_entries(list(allowed_tables))

    if not entries:
        raise ValueError(
            "No storage data found for the active dataset. "
            "The file may have been deleted or not yet uploaded."
        )

    conn = _make_duckdb_conn()

    for name, entry in entries.items():
        signed_url = _get_signed_url(entry["storage_path"])
        fmt = (entry.get("file_format") or "parquet").lower()

        # Fallback: infer from storage path when format metadata is wrong/missing
        storage_path = entry.get("storage_path", "")
        if fmt == "parquet" and not storage_path.endswith(".parquet"):
            if storage_path.endswith(".csv"):
                fmt = "csv"
            elif storage_path.endswith(".json"):
                fmt = "json"

        if fmt == "csv":
            reader = f"read_csv_auto('{signed_url}')"
        elif fmt == "json":
            reader = f"read_json_auto('{signed_url}')"
        else:
            reader = f"read_parquet('{signed_url}')"

        conn.execute(f'CREATE VIEW "{name}" AS SELECT * FROM {reader}')
        logger.info(f"DuckDB view '{name}' [{fmt}] → {entry['storage_path']}")

    # DuckDB views are created with bare names (no schema prefix).
    # Strip any "storage." or "main." prefix the LLM may have generated from the MDL manifest.
    import re
    clean_sql = re.sub(r'\b(?:storage|main)\."?([a-zA-Z_]\w*)"?', r'"\1"', sql, flags=re.IGNORECASE)
    rel = conn.execute(clean_sql)
    columns = [d[0] for d in rel.description] if rel.description else []
    rows_raw = rel.fetchmany(max_rows + 1)

    truncated = len(rows_raw) > max_rows
    rows = [dict(zip(columns, r)) for r in rows_raw[:max_rows]]

    return {
        "columns": columns,
        "rows": rows,
        "row_count": len(rows),
        "truncated": truncated,
    }
