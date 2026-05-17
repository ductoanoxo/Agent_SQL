"""Business logic for data import from multiple sources."""

import io
import logging
import httpx
from typing import List, Tuple
from core.config import get_settings

from adapters.postgresql import PostgreSQLAdapter
from adapters.mysql import MySQLAdapter
from adapters.mongodb import MongoDBAdapter
from adapters.sqlite_adapter import SQLiteAdapter
from adapters.redis_adapter import RedisAdapter
from adapters.duckdb_adapter import DuckDBAdapter
from adapters.file_adapter import FileAdapter
from adapters.base import BaseAdapter
from core.supabase_writer import writer
from core.storage_writer import storage_writer
from schemas.import_schemas import DBType, SourceInfo, ColumnInfo, ImportedTable

logger = logging.getLogger(__name__)


def _build_adapter(
    db_type: DBType, host: str, port: int,
    database: str, username: str, password: str,
    connection_string: str = None,
) -> BaseAdapter:
    if db_type == DBType.postgresql:
        return PostgreSQLAdapter(host, port, database, username, password, connection_string)
    elif db_type == DBType.mysql:
        return MySQLAdapter(host, port, database, username, password)
    elif db_type == DBType.mongodb:
        return MongoDBAdapter(host, port, database, username, password, connection_string)
    elif db_type == DBType.sqlite:
        return SQLiteAdapter(database)
    elif db_type == DBType.duckdb:
        return DuckDBAdapter(database)
    elif db_type == DBType.redis:
        return RedisAdapter(host, port, database, username, password)
    raise ValueError(f"Unsupported db_type: {db_type}")


def _to_source_info(sources) -> List[SourceInfo]:
    return [
        SourceInfo(
            name=s.name,
            estimated_rows=s.estimated_rows,
            columns=[ColumnInfo(name=c.name, type=c.type) for c in s.columns],
        )
        for s in sources
    ]


def _notify_schema_refresh():
    """Tell nl2sql-service to invalidate its schema cache."""
    try:
        url = f"{get_settings().NL2SQL_SERVICE_URL}/schema/refresh"
        httpx.post(url, timeout=3.0)
        logger.info("Schema cache refresh notified")
    except Exception as e:
        logger.warning(f"Could not notify schema refresh: {e}")


class ImportService:

    def test_connection(
        self, db_type, host, port, database, username, password, connection_string=None
    ) -> Tuple[bool, str]:
        adapter = _build_adapter(db_type, host, port, database, username, password, connection_string)
        try:
            ok = adapter.test_connection()
            return ok, "Connection successful" if ok else "Connection failed"
        except Exception as e:
            return False, str(e)
        finally:
            adapter.close()

    def list_sources(
        self, db_type, host, port, database, username, password, connection_string=None
    ) -> Tuple[bool, List[SourceInfo], str]:
        adapter = _build_adapter(db_type, host, port, database, username, password, connection_string)
        try:
            sources = adapter.list_sources()
            return True, _to_source_info(sources), ""
        except Exception as e:
            logger.error(f"list_sources error: {e}")
            return False, [], str(e)
        finally:
            adapter.close()

    def execute_import(
        self, db_type, host, port, database, username, password,
        tables: List[str], limit: int = 10000, connection_string=None,
    ) -> Tuple[List[ImportedTable], List[str]]:
        try:
            writer.ensure_registry_table()
        except Exception as e:
            logger.error(f"Failed to create registry table: {e}")
            return [], [f"Database setup error: {e}"]
        adapter = _build_adapter(db_type, host, port, database, username, password, connection_string)
        imported: List[ImportedTable] = []
        errors: List[str] = []
        try:
            for table in tables:
                try:
                    data = adapter.read_data(table, limit)
                    dest = writer.import_data(
                        source_name=table,
                        source_type=db_type.value,
                        columns=data["columns"],
                        rows=data["rows"],
                    )
                    imported.append(ImportedTable(
                        source=table,
                        destination_table=dest,
                        rows_imported=len(data["rows"]),
                    ))
                except Exception as e:
                    errors.append(f"{table}: {e}")
                    logger.error(f"Import error for table '{table}': {e}")
        finally:
            adapter.close()
        if imported:
            _notify_schema_refresh()
        return imported, errors

    def list_file_sources(self, file_content: bytes, filename: str) -> List[SourceInfo]:
        adapter = FileAdapter(file_content, filename)
        return _to_source_info(adapter.list_sources())

    def import_file(
        self, file_content: bytes, filename: str,
        tables: List[str], limit: int = 10000,
        user_id: str = "public",
    ) -> Tuple[List[ImportedTable], List[str]]:
        fn = filename.lower()
        imported: List[ImportedTable] = []
        errors: List[str] = []

        # CSV / JSON / Parquet: store original bytes — DuckDB reads natively via httpfs
        if fn.endswith(".csv"):
            return self._import_native(file_content, filename, "csv", user_id)
        if fn.endswith(".json"):
            return self._import_native(file_content, filename, "json", user_id)
        if fn.endswith(".parquet"):
            return self._import_native(file_content, filename, "parquet", user_id)

        # Everything else (Excel, SQLite, SQL dump, DuckDB file):
        # parse into DataFrames and convert to Parquet per table
        import pandas as pd
        adapter = FileAdapter(file_content, filename)
        sources_to_import = tables if tables else [s.name for s in adapter.list_sources()]

        for source in sources_to_import:
            try:
                data = adapter.read_data(source, limit)
                df = (
                    pd.DataFrame(data["rows"], columns=data["columns"])
                    if data["rows"]
                    else pd.DataFrame(columns=data["columns"])
                )
                logical_name = storage_writer.upload_parquet(df, source, filename, user_id)
                imported.append(ImportedTable(
                    source=source,
                    destination_table=logical_name,
                    rows_imported=len(df),
                ))
            except Exception as e:
                errors.append(f"{source}: {e}")
                logger.error(f"File import error for '{source}': {e}")

        if imported:
            _notify_schema_refresh()
        return imported, errors

    def _import_native(
        self, file_content: bytes, filename: str,
        file_format: str, user_id: str,
    ) -> Tuple[List[ImportedTable], List[str]]:
        """Upload file as-is to Storage — no conversion, data fully preserved."""
        import pandas as pd
        source_name = filename.rsplit(".", 1)[0].replace("-", "_").replace(" ", "_")
        try:
            logical_name = storage_writer.upload_original(
                file_content, source_name, filename, file_format, user_id
            )
            # Count rows for display
            row_count = 0
            try:
                if file_format == "csv":
                    row_count = max(0, sum(1 for _ in file_content.splitlines()) - 1)
                elif file_format == "parquet":
                    row_count = len(pd.read_parquet(io.BytesIO(file_content)))
                elif file_format == "json":
                    import json as _json
                    data = _json.loads(file_content)
                    row_count = len(data) if isinstance(data, list) else 1
            except Exception:
                pass
            _notify_schema_refresh()
            return [ImportedTable(source=source_name, destination_table=logical_name, rows_imported=row_count)], []
        except Exception as e:
            logger.error(f"Native upload error for '{filename}': {e}")
            return [], [str(e)]


import_service = ImportService()
