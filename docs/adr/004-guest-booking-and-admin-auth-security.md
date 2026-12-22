# ADR 004 — Luồng Guest Đặt lịch Công khai & Bảo mật Xác thực Admin/CSKH

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-22

## Bối cảnh
Khách hàng đặt dịch vụ đám hỷ, đám hiếu, lễ hội cần trải nghiệm không rào cản đăng ký tài khoản: điền đầy đủ thông tin bắt buộc (họ tên, SĐT, địa chỉ, mô tả yêu cầu) để CSKH gọi điện xác minh. Vai trò `MEMBER` được loại bỏ ở Giai đoạn 1.

## Quyết định
1. Mở công khai `POST /api/v1/bookings` và `POST /api/v1/bookings/lookup` cho `GUEST`, bảo vệ bằng **Rate Limit 2 tầng trên Redis (theo IP và theo Số điện thoại)**, `Idempotency-Key` và validation nghiêm ngặt qua Zod.
2. **Đóng đăng ký tự do công khai (`/auth/register`)** để loại bỏ nguy cơ tự tạo tài khoản `ADMIN`. Tài khoản Admin đầu tiên khởi tạo qua idempotent seed; tài khoản nhân sự mới do Admin tạo/mời (`POST /api/v1/admin/users`).
3. Xác thực Admin/CSKH sử dụng mật khẩu hash **Argon2id**, Access Token JWT ngắn hạn (15 phút) + Refresh Token lưu `HttpOnly` cookie với cơ chế **Rotation & Reuse Detection** (thu hồi toàn bộ token family nếu phát hiện dùng lại token đã xoay vòng).

## Hệ quả & Trade-off
- **Ưu điểm:** Giảm tối đa tỷ lệ bỏ ngang khi khách đặt lịch; bảo mật chuẩn production cho cổng quản trị.
- **Trade-off:** Cần bảo vệ kỹ endpoint tạo đơn công khai bằng rate limit và có thể gắn thêm Turnstile/CAPTCHA ở Reverse Proxy nếu bị spam quy mô lớn.
