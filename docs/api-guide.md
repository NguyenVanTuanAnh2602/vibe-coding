# Hướng Dẫn Sử Dụng API (`/api/v1`)

Khi chạy API ở chế độ dev (`pnpm dev:api`), tài liệu tương tác **OpenAPI / Swagger** có sẵn tại:
- `http://localhost:4000/api/v1/docs`

## 1. Quy chuẩn phản hồi (Response Envelope)

### Thành công
```json
{
  "success": true,
  "data": { "...": "..." },
  "meta": {
    "requestId": "req_01a29c...",
    "timestamp": "2026-12-22T07:00:00.000Z",
    "pagination": { "page": 1, "limit": 20, "total": 6, "totalPages": 1 }
  }
}
```

### Lỗi chuẩn hóa
```json
{
  "success": false,
  "error": {
    "code": "BOOKING_SLOT_UNAVAILABLE",
    "message": "Không còn ekip nào rảnh trọn khoảng giữ lịch 07:00 - 11:00.",
    "details": [{ "field": "serviceStartAt", "message": "..." }]
  },
  "meta": {
    "requestId": "req_01a29c...",
    "timestamp": "2026-12-22T07:00:00.000Z"
  }
}
```

## 2. Các quy tắc quan trọng khi gọi API
- **Đặt lịch Guest (`POST /api/v1/bookings`):**
  - Bắt buộc gửi header `Idempotency-Key: <uuid>` để tránh tạo đơn trùng khi người dùng bấm đúp hoặc mạng chập chờn. Gửi lại cùng khóa và cùng nội dung sẽ nhận lại đúng đơn đã tạo; khi thử lại phải giữ nguyên khóa.
  - Bắt buộc các trường: `serviceId`, `eventType`, `serviceStartAt`, `serviceEndAt`, `contactName`, `contactPhone`, `eventLocationAddress`, `customerNote`.
  - Thời gian gửi chuẩn ISO-8601 có múi giờ Việt Nam (`2027-06-15T08:00:00+07:00`). Hệ thống tự cộng/trừ buffer (`±60 phút`) để tính `blockedStartAt` và `blockedEndAt`.
- **Sửa đơn (`PATCH /api/v1/admin/bookings/...`):** gửi kèm `expectedUpdatedAt` (giá trị `updatedAt` đang hiển thị). Nếu người khác đã sửa đơn sau thời điểm đó, API trả `409 BOOKING_STALE` thay vì ghi đè.
- **Xác thực Admin (`POST /api/v1/auth/login` & `/auth/refresh`):**
  - Trả `accessToken` trong body (dùng với `Authorization: Bearer <token>`) và đặt Refresh Token trong `HttpOnly` cookie `mb_refresh_token`.
  - Khi gọi `/auth/refresh` từ trình duyệt, nhớ bật `credentials: 'include'`.

## 3. Ví dụ nhanh bằng PowerShell

```powershell
# Kiểm tra tình trạng hệ thống (DB + Redis)
Invoke-RestMethod http://localhost:4000/api/v1/health/ready

# Xem danh sách gói dịch vụ công khai
Invoke-RestMethod "http://localhost:4000/api/v1/services?limit=10"

# Xem timeline khung giờ trống của một ngày
Invoke-RestMethod "http://localhost:4000/api/v1/availability/day?date=2027-06-15"
```
