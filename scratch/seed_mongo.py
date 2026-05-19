import pymongo
import sys
from datetime import datetime

# Connection String kết nối đến MongoDB Local vừa cấu hình ở docker-compose.yml
CONNECTION_STRING = "mongodb://admin:password@localhost:27017/?authSource=admin"
DATABASE_NAME = "shop"

def seed_database():
    print("🔄 Đang kết nối tới MongoDB...")
    try:
        client = pymongo.MongoClient(CONNECTION_STRING, serverSelectionTimeoutMS=5000)
        # Kiểm tra kết nối
        client.admin.command('ping')
        print("✅ Kết nối MongoDB thành công!")
    except Exception as e:
        print(f"❌ Kết nối thất bại: {e}")
        print("💡 Hãy chắc chắn rằng bạn đã khởi động lại Docker Compose với dịch vụ MongoDB mới.")
        sys.exit(1)

    db = client[DATABASE_NAME]

    # 1. Nạp dữ liệu mẫu cho Collection 'products'
    products_data = [
        {"name": "iPhone 15 Pro Max", "brand": "Apple", "category": "Electronics", "price": 1200, "stock": 50, "created_at": datetime.now()},
        {"name": "Galaxy S24 Ultra", "brand": "Samsung", "category": "Electronics", "price": 1100, "stock": 45, "created_at": datetime.now()},
        {"name": "MacBook Pro M3", "brand": "Apple", "category": "Electronics", "price": 2000, "stock": 20, "created_at": datetime.now()},
        {"name": "Sony WH-1000XM5", "brand": "Sony", "category": "Audio", "price": 350, "stock": 80, "created_at": datetime.now()},
        {"name": "iPad Pro M2", "brand": "Apple", "category": "Electronics", "price": 900, "stock": 30, "created_at": datetime.now()},
        {"name": "Galaxy Tab S9", "brand": "Samsung", "category": "Electronics", "price": 800, "stock": 25, "created_at": datetime.now()},
        {"name": "AirPods Pro 2", "brand": "Apple", "category": "Audio", "price": 249, "stock": 120, "created_at": datetime.now()}
    ]

    print("🧹 Đang làm sạch collection 'products'...")
    db.products.drop()
    
    print(f"📥 Đang nạp {len(products_data)} sản phẩm mẫu...")
    result = db.products.insert_many(products_data)
    print(f"✅ Đã nạp thành công! IDs: {result.inserted_ids}")

    # 2. Nạp dữ liệu mẫu cho Collection 'orders'
    orders_data = [
        {"customer_name": "Nguyen Van A", "product_name": "iPhone 15 Pro Max", "quantity": 1, "total_price": 1200, "status": "completed", "order_date": datetime.now()},
        {"customer_name": "Tran Thi B", "product_name": "Sony WH-1000XM5", "quantity": 2, "total_price": 700, "status": "completed", "order_date": datetime.now()},
        {"customer_name": "Le Van C", "product_name": "Galaxy S24 Ultra", "quantity": 1, "total_price": 1100, "status": "pending", "order_date": datetime.now()},
        {"customer_name": "Nguyen Van A", "product_name": "AirPods Pro 2", "quantity": 1, "total_price": 249, "status": "completed", "order_date": datetime.now()}
    ]

    print("🧹 Đang làm sạch collection 'orders'...")
    db.orders.drop()
    
    print(f"📥 Đang nạp {len(orders_data)} đơn hàng mẫu...")
    result = db.orders.insert_many(orders_data)
    print(f"✅ Đã nạp thành công! IDs: {result.inserted_ids}")

    # 3. Xem thử dữ liệu và cấu trúc
    print("\n📋 Dữ liệu mẫu hiện tại trong database 'shop':")
    print(f"📂 Các collections có sẵn: {db.list_collection_names()}")
    
    sample_product = db.products.find_one()
    print(f"🔍 Document mẫu trong 'products':\n{sample_product}")
    
    print("\n🎉 Tất cả đã sẵn sàng để kiểm tra truy vấn AI NL2MQL!")

if __name__ == "__main__":
    seed_database()
