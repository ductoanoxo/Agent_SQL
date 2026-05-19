import sys
import traceback
from adapters.mongodb import MongoDBAdapter

try:
    print("Initializing adapter...")
    adapter = MongoDBAdapter(
        host='cnlthd.ijxnmqz.mongodb.net',
        port=27017,
        database='sample_mflix',
        username='toantra141',
        password='toantoan123',
        connection_string='mongodb+srv://toantra141:toantoan123@cnlthd.ijxnmqz.mongodb.net/?appName=CNLTHD'
    )
    print("Testing connection...")
    ok = adapter.test_connection()
    print("Connection status:", ok)
    
    print("Generating MDL...")
    mdl = adapter.generate_mdl()
    print("MDL SUCCESS!")
    print("Collections in MDL:", [m["name"] for m in mdl.get("models", [])])
except Exception as e:
    print("ERROR:", e)
    traceback.print_exc()
