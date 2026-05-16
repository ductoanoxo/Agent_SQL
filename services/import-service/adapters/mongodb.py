from pymongo import MongoClient
from typing import List, Dict, Any, Optional
from .base import BaseAdapter, ColumnDef, SourceMeta


def _flatten_doc(doc: dict, prefix: str = "") -> dict:
    """Flatten nested MongoDB document into single-level dict."""
    result = {}
    for key, value in doc.items():
        if key == "_id":
            result["_id"] = str(value)
            continue
        full_key = f"{prefix}_{key}" if prefix else key
        if isinstance(value, dict):
            result.update(_flatten_doc(value, full_key))
        elif isinstance(value, list):
            result[full_key] = str(value)
        else:
            result[full_key] = value
    return result


class MongoDBAdapter(BaseAdapter):
    def __init__(
        self, host: str, port: int, database: str,
        username: Optional[str] = None, password: Optional[str] = None
    ):
        auth = ""
        if username and password:
            auth = f"{username}:{password}@"
        uri = f"mongodb://{auth}{host}:{port or 27017}/"
        self._client = MongoClient(uri, serverSelectionTimeoutMS=5000)
        self._db = self._client[database]

    def test_connection(self) -> bool:
        try:
            self._client.server_info()
            return True
        except Exception:
            return False

    def list_sources(self) -> List[SourceMeta]:
        collections = self._db.list_collection_names()
        result = []
        for name in sorted(collections):
            sample = self._db[name].find_one()
            cols: List[ColumnDef] = []
            if sample:
                flat = _flatten_doc(sample)
                for k, v in flat.items():
                    cols.append(ColumnDef(name=k, type=type(v).__name__))
            row_count = self._db[name].estimated_document_count()
            result.append(SourceMeta(name=name, columns=cols, estimated_rows=row_count))
        return result

    def read_data(self, source: str, limit: int = 10000) -> Dict[str, Any]:
        docs = list(self._db[source].find().limit(limit))
        if not docs:
            return {"columns": [], "rows": []}

        flat_docs = [_flatten_doc(doc) for doc in docs]

        # Collect all unique keys preserving order
        seen: set = set()
        all_keys: List[str] = []
        for doc in flat_docs:
            for k in doc.keys():
                if k not in seen:
                    all_keys.append(k)
                    seen.add(k)

        rows = [{k: doc.get(k) for k in all_keys} for doc in flat_docs]
        return {"columns": all_keys, "rows": rows}

    def close(self):
        self._client.close()
