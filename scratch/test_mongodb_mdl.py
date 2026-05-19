import sys
import os
import json

# Add services/import-service/ path to sys.path so we can import adapters
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "services", "import-service")))

try:
    from adapters.mongodb import MongoDBAdapter
    print("✅ Successfully imported MongoDBAdapter")
except Exception as e:
    print(f"❌ Failed to import MongoDBAdapter: {e}")
    sys.exit(1)

# Local MongoDB configuration from seed_mongo.py
CONNECTION_STRING = "mongodb://admin:password@localhost:27017/?authSource=admin"
DATABASE_NAME = "shop"

def test_mdl():
    print("🔄 Connecting to MongoDB and generating MDL...")
    try:
        adapter = MongoDBAdapter(
            database=DATABASE_NAME,
            connection_string=CONNECTION_STRING
        )
        if adapter.test_connection():
            print("✅ MongoDB connection successful!")
            manifest = adapter.generate_mdl()
            print("\n📋 Generated MDL Manifest:")
            print(json.dumps(manifest, indent=2))
        else:
            print("❌ MongoDB connection test failed. Make sure MongoDB is running.")
        adapter.close()
    except Exception as e:
        print(f"❌ Error during MDL generation test: {e}")

if __name__ == "__main__":
    test_mdl()
