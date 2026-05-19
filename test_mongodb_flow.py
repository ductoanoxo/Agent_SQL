import httpx
import json
import sys

GATEWAY_URL = "http://localhost:8000"
IMPORT_URL = "http://localhost:8003"
QUERY_URL = "http://localhost:8001"
NL2SQL_URL = "http://localhost:8002"

headers = {
    "x-user-id": "public",
    "Content-Type": "application/json"
}

def run_test():
    print("1. Deactivating any current active connections...")
    try:
        r = httpx.post(f"{IMPORT_URL}/connections/deactivate", headers=headers)
        print("Deactivated active connections:", r.json())
    except Exception as e:
        print("Failed to deactivate active connections:", e)

    print("\n2. Creating/Retrieving MongoDB connection...")
    conn_payload = {
        "name": "test-mongodb",
        "db_type": "mongodb",
        "host": "",
        "port": 0,
        "database_name": "test",
        "username": "",
        "password": "",
        "connection_string": "mongodb://test-mongodb:27017"
    }
    
    try:
        r = httpx.post(f"{IMPORT_URL}/connections", json=conn_payload, headers=headers)
        resp = r.json()
        if not resp.get("success"):
            print("ERROR: Connection creation failed!")
            print(json.dumps(resp, indent=2))
            return
        
        conn_id = resp["connection"]["id"]
        print(f"Connection active (ID: {conn_id})")
    except Exception as e:
        print("Exception creating connection:", e)
        return

    print(f"\n3. Activating MongoDB connection (ID: {conn_id})...")
    try:
        r = httpx.post(f"{IMPORT_URL}/connections/{conn_id}/activate", headers=headers)
        print("Activation response:", r.json())
    except Exception as e:
        print("Exception activating connection:", e)
        return

    print("\n4. Checking active connection schema from Import Service...")
    try:
        r = httpx.get(f"{IMPORT_URL}/connections/schema", headers=headers)
        resp = r.json()
        print("Schema response keys:", list(resp.keys()))
        print("db_type in schema:", resp.get("db_type"))
        schema_text = resp.get("schema", "")
        print("schema length:", len(schema_text))
        # Write schema to file to avoid stdout encode issues
        with open("mongodb_schema_debug.md", "w", encoding="utf-8") as f:
            f.write(schema_text)
        print("Written raw schema to mongodb_schema_debug.md")
    except Exception as e:
        print("Exception getting schema:", e)

    print("\n5. Checking active connection schema from Query Service...")
    try:
        r = httpx.get(f"{QUERY_URL}/schema", headers=headers)
        resp = r.json()
        print("Query Service Schema response keys:", list(resp.keys()))
        print("db_type:", resp.get("db_type"))
        print("schema length:", len(resp.get("schema", "")))
    except Exception as e:
        print("Exception getting Query Service schema:", e)

    print("\n6. Testing /ask pipeline with a natural language query...")
    # Use ASCII or repr-safe strings for log printing, but send actual Vietnamese to gateway
    ask_payload = {
        "question": "Tính tổng doanh thu của tất cả các đơn hàng"
    }
    try:
        print("Asking gateway /ask: [Vietnamese query]")
        r = httpx.post(f"{GATEWAY_URL}/ask", json=ask_payload, headers=headers, timeout=60.0)
        resp = r.json()
        print("Response received, saving to ask_response.json...")
        with open("ask_response.json", "w", encoding="utf-8") as f:
            json.dump(resp, f, ensure_ascii=False, indent=2)
        print("Saved response to ask_response.json")
        print("Success status:", resp.get("success"))
        if resp.get("success"):
            print("Generated SQL/MQL Query:")
            print(repr(resp.get("sql_query")))
    except Exception as e:
        print("Exception asking query:", e)

if __name__ == "__main__":
    run_test()
