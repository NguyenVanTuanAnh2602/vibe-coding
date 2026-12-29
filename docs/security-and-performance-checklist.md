# Checklist Bảo Mật & Hiệu Năng (Security & Performance Baseline)

## 1. Bảo mật (Security Checklist)

### Đã tích hợp sẵn trong mã nguồn
- [x] **Mật khẩu chuẩn OWASP:** Hash bằng **Argon2id** (`memoryCost=65536, timeCost=3, parallelism=1`), không bao giờ trả `passwordHash` trong API response.
- [x] **Token & Session Rotation:** Access Token JWT ngắn hạn (15 phút, chỉ lưu in-memory trên Frontend — không dùng `localStorage`); Refresh Token lưu trong `HttpOnly`, `SameSite=Lax` cookie, hash SHA-256 trong `user_sessions`, hỗ trợ **Reuse Detection** tự động thu hồi toàn bộ token family nếu phát hiện đánh cắp/replay.
- [x] **Đóng đăng ký Admin công khai:** Loại bỏ `/auth/register`; tài khoản Admin đầu tiên khởi tạo qua seed, nhân sự mới chỉ do Admin tạo/mời (`POST /api/v1/admin/users`).
- [x] **RBAC bắt buộc tại Backend:** Mọi route quản trị áp dụng `JwtAuthGuard` + `RolesGuard` (`@Roles('ADMIN')`), kiểm tra trạng thái tài khoản `ACTIVE` và phiên chưa bị thu hồi.
- [x] **Chống CSRF & CORS chặt chẽ:** `CsrfOriginGuard` kiểm tra `Origin`/`Referer` cho `/auth/refresh`; CORS whitelist theo `CORS_ORIGINS`; Helmet security headers.
- [x] **Validation đầu-cuối & Chống Mass Assignment:** Mọi request body/query/params đều đi qua `ZodValidationPipe` dùng schema chuẩn từ `packages/shared`, tự động loại bỏ trường lạ.
- [x] **Chống Spam & Trùng đơn cho Guest Booking:** Rate Limit 2 tầng trên Redis (theo IP + theo Số điện thoại) kết hợp header `Idempotency-Key` bắt buộc.
- [x] **Quyền riêng tư (PII Protection):**
  - `GET /api/v1/availability/day` chỉ trả các đoạn timeline ẩn danh (không lộ tên/SĐT khách khác).
  - `POST /api/v1/bookings/lookup` ẩn hoàn toàn `adminInternalNote`.
  - Pino structured logging tự động redact `authorization`, `cookie`, `password`, `token`.
- [x] **Cấu hình Fail-Fast:** Biến môi trường được validate ngay khi khởi động (`env.schema.ts`); không hardcode secrets.

### Cần thực hiện trước khi mở Public Production (Go-Live)
- [ ] Tự đặt `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` trước lần seed đầu tiên, rồi xóa `SEED_ADMIN_PASSWORD` khỏi `.env` sau khi đăng nhập được. Nếu database đã được tạo từ bản cũ, đổi mật khẩu quản trị tại trang Hồ sơ.
- [ ] Tạo `JWT_ACCESS_SECRET` ngẫu nhiên ≥ 64 ký tự và mật khẩu PostgreSQL mạnh.
- [ ] Bật `COOKIE_SECURE=true`, `NODE_ENV=production`, `SWAGGER_ENABLED=false`.
- [ ] Đặt Web & API sau reverse proxy chung domain (Caddy/Nginx) với HTTPS.
- [ ] Bật Cloudflare WAF / Turnstile nếu form đặt lịch Guest gặp bot spam diện rộng.

---

## 2. Hiệu năng & Khả năng chịu tải (Performance Checklist)

### Đã tích hợp sẵn trong mã nguồn
- [x] **PostgreSQL Indexes chuẩn hóa:** Partial unique indexes cho soft-delete (`users`), GIN index cho `services.event_types`, composite index `(blocked_start_at, blocked_end_at, status)` cho truy vấn trùng lịch Sweep-Line.
- [x] **UUIDv7 (RFC 9562):** Tăng dần theo thời gian giúp tránh phân mảnh B-Tree index khi bảng `bookings` tăng trưởng.
- [x] **Concurrency Lock an toàn:** Dùng `pg_advisory_xact_lock` theo các ngày bị ảnh hưởng (sắp xếp tăng dần tránh deadlock) — khóa hẹp theo từng ngày thay vì khóa cả bảng `bookings`.
- [x] **Redis Caching cho Lịch:** Cache kết quả `/availability/calendar` và `/availability/day` (TTL 60s), tự động xóa cache ngay lập tức khi có đơn mới, thay đổi trạng thái đơn, thêm/tắt ekip hoặc khóa lịch.
- [x] **Next.js SSR / ISR:** Trang chủ & chi tiết dịch vụ render phía server (tối ưu SEO & tốc độ tải trên điện thoại); tách nhỏ Client Components chỉ cho lịch tương tác và form.
- [x] **Graceful Shutdown & Probes:** Sẵn sàng `/api/v1/health/live` và `/api/v1/health/ready` cùng `app.enableShutdownHooks()`.

### Tối ưu bổ sung khi tăng quy mô (Giai đoạn 2)
- [ ] Chuyển gửi email/Zalo ZNS từ `EventEmitter2` trong tiến trình sang **BullMQ** (dùng Redis 7 có sẵn) để retry và không chiếm bộ nhớ API.
- [ ] Bật nén ảnh WebP/AVIF qua Cloudflare R2 / Cloudinary khi bổ sung thư viện ảnh mẫu sự kiện.
- [ ] Thiết lập cronjob dọn dẹp các bản ghi hết hạn trong `user_sessions`, `password_reset_tokens`, `idempotency_keys` hằng tuần.
