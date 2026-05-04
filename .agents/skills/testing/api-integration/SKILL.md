---
name: API Integration Testing
description: Hướng dẫn viết Integration Test sử dụng Pytest và Httpx cho các dịch vụ (như FastAPI).
---

# API Integration Testing (Pytest + Httpx)

Skill này cung cấp các hướng dẫn và best practice để viết Integration Test cho các dịch vụ API trong hệ thống, sử dụng `pytest` kết hợp với `httpx` (async HTTP client).

## 1. Cấu trúc thư mục Test
Các bài test nên được đặt trong thư mục `tests/integration/` của mỗi service:
```text
tests/
  ├── conftest.py          # Chứa các fixture cấu hình chung (database, async client)
  └── integration/
      └── test_api.py      # Các test case gọi trực tiếp đến API
```

## 2. Cấu hình Pytest & Httpx (conftest.py)
Để test FastAPI, nên sử dụng `AsyncClient` của `httpx` để gọi trực tiếp ứng dụng mà không cần chạy server.
```python
import pytest
from httpx import AsyncClient, ASGITransport
from main import app

@pytest.fixture
async def async_client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
```
*Lưu ý: Thêm `pytest-asyncio` vào file cấu hình (ví dụ `pytest.ini` hoặc `pyproject.toml`) để hỗ trợ test bất đồng bộ.*

## 3. Viết Test Case cơ bản
Một test case cơ bản gọi API và kiểm tra status code cũng như dữ liệu trả về:
```python
import pytest

@pytest.mark.asyncio
async def test_get_items(async_client):
    response = await async_client.get("/api/v1/items")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
```

## 4. Mocking các dịch vụ bên ngoài
Trong Integration Test, nếu API gọi tới các external service (ví dụ LLM, OpenRouter, Database khác), hãy sử dụng `pytest-mock` hoặc Dependency Injection (`app.dependency_overrides` trong FastAPI) để mock chúng.

```python
from main import app, get_db_session

async def override_get_db_session():
    # Return a mock or test database session
    pass

app.dependency_overrides[get_db_session] = override_get_db_session
```

## 5. Chạy Test
Chạy toàn bộ test integration bằng lệnh:
```bash
pytest tests/integration/ -v
```
