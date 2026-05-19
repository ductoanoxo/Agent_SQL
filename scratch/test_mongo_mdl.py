import sys
import os
import json

# Add import-service to python path so it can import adapters and base classes
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "services", "import-service")))

from adapters.mongodb import MongoDBAdapter

def main():
    print("🚀 Đang khởi động script test sinh MDL Manifest cho MongoDB...")
    
    # Connection String kết nối tới MongoDB Local (đồng bộ với seed_mongo.py)
    conn_str = "mongodb://admin:password@localhost:27017/?authSource=admin"
    db_name = "shop"
    
    try:
        # Khởi tạo MongoDBAdapter
        adapter = MongoDBAdapter(
            connection_string=conn_str,
            database=db_name
        )
        
        # 1. Kiểm tra kết nối
        print("🔗 Đang kiểm tra kết nối tới MongoDB...")
        connected = adapter.test_connection()
        print(f"➡️ Kết quả kiểm tra kết nối: {'Thành công ✅' if connected else 'Thất bại ❌'}")
        
        if not connected:
            print("💡 Vui lòng đảm bảo container MongoDB đang chạy và cổng 27017 đang được mở.")
            return
            
        # 2. Sinh MDL
        print("\n📂 Đang tiến hành quét cấu trúc collection và sinh MDL Manifest...")
        manifest = adapter.generate_mdl()
        
        # 3. Hiển thị kết quả
        print("\n✨ Cấu trúc MDL Manifest sinh ra:")
        print(json.dumps(manifest, indent=2, ensure_ascii=False))
        
        adapter.close()
    except Exception as e:
        print(f"❌ Có lỗi xảy ra trong quá trình test: {e}")

if __name__ == "__main__":
    main()
