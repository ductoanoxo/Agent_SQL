"""Database connection management for Supabase PostgreSQL."""

import psycopg2
import psycopg2.extras
import logging
from contextlib import contextmanager
from typing import Generator, Any

from core.config import get_settings

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Manages PostgreSQL connections to Supabase."""

    def __init__(self):
        self._settings = get_settings()

    @contextmanager
    def get_connection(self) -> Generator:
        """Get a database connection context manager."""
        conn = None
        try:
            conn = psycopg2.connect(self._settings.database_url)
            conn.set_session(readonly=True)
            yield conn
        except psycopg2.Error as e:
            logger.error(f"Database connection error: {e}")
            raise
        finally:
            if conn:
                conn.close()

    def execute_query(self, sql: str) -> dict[str, Any]:
        """
        Execute a SELECT query and return results as JSON-serializable dict.

        Returns:
            dict with 'columns' and 'rows' keys.
        """
        max_rows = self._settings.QUERY_MAX_ROWS
        timeout_ms = self._settings.QUERY_TIMEOUT_MS

        with self.get_connection() as conn:
            with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
                cur.execute("SET LOCAL statement_timeout = %s", (timeout_ms,))
                cur.execute(sql)
                rows = cur.fetchmany(max_rows + 1)
                truncated = len(rows) > max_rows
                if truncated:
                    rows = rows[:max_rows]
                columns = [desc[0] for desc in cur.description] if cur.description else []

                # Convert rows to list of dicts (JSON-serializable)
                serialized_rows = []
                for row in rows:
                    serialized_row = {}
                    for key, value in row.items():
                        # Handle non-serializable types
                        if hasattr(value, "isoformat"):
                            serialized_row[key] = value.isoformat()
                        elif isinstance(value, (int, float, str, bool, type(None))):
                            serialized_row[key] = value
                        else:
                            serialized_row[key] = str(value)
                    serialized_rows.append(serialized_row)

                return {
                    "columns": columns,
                    "rows": serialized_rows,
                    "row_count": len(serialized_rows),
                    "truncated": truncated,
                }

    def test_connection(self) -> bool:
        """Test if the database connection is working."""
        try:
            with self.get_connection() as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
                    return True
        except Exception as e:
            logger.error(f"Connection test failed: {e}")
            return False

    def get_full_schema(self) -> str:
        """Build a markdown schema string from information_schema including imported tables."""
        sql = """
            SELECT t.table_name, c.column_name, c.data_type
            FROM information_schema.tables t
            JOIN information_schema.columns c
                ON t.table_name = c.table_name AND t.table_schema = c.table_schema
            WHERE t.table_schema = 'public'
                AND t.table_type = 'BASE TABLE'
                AND t.table_name NOT IN ('import_registry')
            ORDER BY t.table_name, c.ordinal_position
        """
        conn = None
        try:
            conn = psycopg2.connect(self._settings.database_url)
            with conn.cursor() as cur:
                cur.execute(sql)
                rows = cur.fetchall()
        except Exception as e:
            logger.error(f"get_full_schema failed: {e}")
            return ""
        finally:
            if conn:
                conn.close()

        tables: dict[str, list] = {}
        for table_name, col_name, col_type in rows:
            tables.setdefault(table_name, []).append((col_name, col_type))

        lines = ["## Database Schema (PostgreSQL / Supabase)\n"]
        for table_name, cols in tables.items():
            lines.append(f"\n### Table: {table_name}")
            lines.append("| Column | Type |")
            lines.append("|--------|------|")
            for col_name, col_type in cols:
                lines.append(f"| {col_name} | {col_type} |")

        return "\n".join(lines)

    def get_table_schema(self, table_name: str) -> str:
        """Return a markdown schema string for a single table (used for file data sources)."""
        return self.get_tables_schema([table_name])

    def get_tables_schema(self, table_names: list[str]) -> str:
        """Return a markdown schema string for the selected imported tables only."""
        table_names = [t for t in table_names if t]
        if not table_names:
            return ""
        sql = """
            SELECT t.table_name, c.column_name, c.data_type
            FROM information_schema.tables t
            JOIN information_schema.columns c
                ON t.table_name = c.table_name AND t.table_schema = c.table_schema
            WHERE t.table_schema = 'public'
                AND t.table_type = 'BASE TABLE'
                AND t.table_name = ANY(%s)
            ORDER BY t.table_name, c.ordinal_position
        """
        conn = None
        try:
            conn = psycopg2.connect(self._settings.database_url)
            with conn.cursor() as cur:
                cur.execute(sql, (table_names,))
                rows = cur.fetchall()
        except Exception as e:
            logger.error(f"get_tables_schema failed: {e}")
            return ""
        finally:
            if conn:
                conn.close()

        if not rows:
            return ""

        tables: dict[str, list] = {}
        for table_name, col_name, col_type in rows:
            tables.setdefault(table_name, []).append((col_name, col_type))

        lines = ["## Database Schema (active imported dataset)\n"]
        for table_name, cols in tables.items():
            lines.append(f"\n### Table: {table_name}")
            lines.append("| Column | Type |")
            lines.append("|--------|------|")
            for col_name, col_type in cols:
                lines.append(f"| {col_name} | {col_type} |")

        return "\n".join(lines)


# Singleton instance
db_manager = DatabaseManager()
