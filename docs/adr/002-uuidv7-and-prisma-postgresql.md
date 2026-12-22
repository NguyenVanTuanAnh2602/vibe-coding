# ADR 002 — Chiến lược Khóa chính UUIDv7 & PostgreSQL + Prisma ORM

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-22

## Bối cảnh
Hệ thống lưu dữ liệu đặt lịch sự kiện, thông tin khách hàng và lịch sử trạng thái cần độ tin cậy giao dịch ACID cao, không lộ tổng số đơn hàng qua ID tuần tự (IDOR/enumeration) và tối ưu hiệu năng B-Tree index.

## Quyết định
1. Sử dụng **PostgreSQL 16** làm cơ sở dữ liệu chính và **Prisma ORM** để kiểm soát schema, sinh migration có phiên bản và đảm bảo type safety.
2. Toàn bộ khóa chính `id` dùng **UUIDv7 (RFC 9562)** lưu kiểu native `UUID` (16 byte), sinh tại tầng ứng dụng (`apps/api/src/common/utils/uuid.util.ts`) không phụ thuộc gói ESM ngoài.
3. Bảng `bookings` bổ sung cột `booking_code` thân thiện (`BK-YYYYMMDD-XXXX`, loại bỏ ký tự dễ nhầm `0/O/1/I`) để khách hàng và CSKH đọc qua điện thoại.
4. Dữ liệu nghiệp vụ quan trọng (`users`, `service_categories`, `services`, `crews`, `bookings`) dùng soft delete (`deleted_at`); bảng kỹ thuật có TTL (`user_sessions`, `password_reset_tokens`, `idempotency_keys`) dùng hard delete định kỳ.

## Hệ quả & Trade-off
- **Ưu điểm:** Khắc phục phân mảnh B-Tree index của UUIDv4, chống dò ID, hỗ trợ tách dịch vụ phân tán không trùng khóa.
- **Trade-off:** Cần thêm raw SQL migration cho một số partial unique index hoặc advisory lock nâng cao (được bọc gọn trong `PrismaService`).
