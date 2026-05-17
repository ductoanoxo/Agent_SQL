import duckdb
from typing import List, Dict, Any
from .base import BaseAdapter, ColumnDef, SourceMeta


class DuckDBAdapter(BaseAdapter):
    def __init__(self, file_path: str):
        self._file_path = file_path or ":memory:"
        self._conn: duckdb.DuckDBPyConnection | None = None

    def _connect(self):
        if self._conn is None:
            self._conn = duckdb.connect(self._file_path, read_only=False)

    def test_connection(self) -> bool:
        try:
            self._connect()
            self._conn.execute("SELECT 1")
            return True
        except Exception:
            return False

    def list_sources(self) -> List[SourceMeta]:
        self._connect()
        tables = self._conn.execute(
            "SELECT table_name FROM information_schema.tables WHERE table_schema='main' ORDER BY table_name"
        ).fetchall()

        result = []
        for (table_name,) in tables:
            cols_rows = self._conn.execute(
                "SELECT column_name, data_type FROM information_schema.columns "
                "WHERE table_schema='main' AND table_name=? ORDER BY ordinal_position",
                [table_name],
            ).fetchall()
            cols = [ColumnDef(name=r[0], type=r[1] or "VARCHAR") for r in cols_rows]
            count_row = self._conn.execute(f'SELECT COUNT(*) FROM "{table_name}"').fetchone()
            row_count = count_row[0] if count_row else 0
            result.append(SourceMeta(name=table_name, columns=cols, estimated_rows=row_count))
        return result

    def read_data(self, source: str, limit: int = 10000) -> Dict[str, Any]:
        self._connect()
        rel = self._conn.execute(f'SELECT * FROM "{source}" LIMIT {limit}')
        rows = rel.fetchall()
        columns = [desc[0] for desc in rel.description] if rel.description else []
        return {"columns": columns, "rows": [dict(zip(columns, r)) for r in rows]}

    def close(self):
        if self._conn:
            self._conn.close()
            self._conn = None
