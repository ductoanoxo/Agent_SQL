import httpx

def main():
    import_url = "http://localhost:8003"
    user_id = "00000000-0000-0000-0000-000000000000"
    headers = {
        "X-User-ID": user_id,
        "Content-Type": "application/json"
    }

    # 1. Create PostgreSQL connection to Supabase database
    connection_payload = {
        "name": "Supabase DB",
        "db_type": "postgresql",
        "host": "aws-1-ap-southeast-1.pooler.supabase.com",
        "port": 5432,
        "database_name": "postgres",
        "username": "postgres.dfrygylckiuxzmvyvcqv",
        "password": "Bacxiux349@"
    }

    print("Creating connection...")
    resp = httpx.post(f"{import_url}/connections", headers=headers, json=connection_payload, timeout=20.0)
    print("Create status:", resp.status_code)
    try:
        data = resp.json()
        print("Create response:", data)
    except Exception as e:
        print("Create failed:", resp.text, e)
        return

    if not data.get("success"):
        print("Failed to create connection:", data.get("error"))
        return

    conn_id = data["connection"]["id"]
    print("Connection created successfully! ID:", conn_id)

    # 2. Activate the connection
    print("Activating connection...")
    act_resp = httpx.post(f"{import_url}/connections/{conn_id}/activate", headers=headers, timeout=20.0)
    print("Activate status:", act_resp.status_code)
    try:
        act_data = act_resp.json()
        print("Activate response:", act_data)
    except Exception as e:
        print("Activate failed:", act_resp.text, e)
        return

    if act_data.get("success"):
        print("Successfully activated connection!")
    else:
        print("Failed to activate connection.")

if __name__ == "__main__":
    main()
