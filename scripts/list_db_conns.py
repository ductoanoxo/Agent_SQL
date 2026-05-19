import psycopg2
import psycopg2.extras
import json

def main():
    conn = psycopg2.connect(
        host="aws-1-ap-southeast-1.pooler.supabase.com",
        port=5432,
        dbname="postgres",
        user="postgres.dfrygylckiuxzmvyvcqv",
        password="Bacxiux349@"
    )
    cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    try:
        cursor.execute("SELECT id, name, user_id, db_type, is_active, created_at, last_used_at FROM app_private.connections ORDER BY last_used_at DESC, created_at DESC")
        rows = cursor.fetchall()
        print("SAVED CONNECTIONS:")
        for r in rows:
            print(f"ID: {r['id']}, Name: {r['name']}, User: {r['user_id']}, Type: {r['db_type']}, Active: {r['is_active']}, Created: {r['created_at']}, Last Used: {r['last_used_at']}")
        
        cursor.execute("SELECT * FROM app_private.user_active_connections")
        active_rows = cursor.fetchall()
        print("\nACTIVE CONNECTIONS MAP:")
        for r in active_rows:
            print(r)
    finally:
        conn.close()

if __name__ == "__main__":
    main()
