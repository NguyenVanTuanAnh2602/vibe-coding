# Hướng Dẫn Vận Hành: Dùng Thử Nội Bộ & Deploy Production

Tài liệu chia làm **2 chế độ** phù hợp với lộ trình của bạn:
- **Chế độ 1 (Khuyên dùng ngay lúc này):** Chạy cá nhân & chia sẻ cho vài người dùng thử **miễn phí** (không cần mua VPS hay tên miền).
- **Chế độ 2 (Khi mở công chúng sau này):** Deploy Production trên VPS với Docker Compose + Caddy HTTPS tự động.

---

## Chế độ 1 — Phát triển cá nhân & Cho một vài người dùng thử (Miễn phí)

### 1.1. Chạy trên máy cá nhân
1. Mở Docker Desktop, sau đó tại `e:\VibeCoding` chạy:
   ```powershell
   pnpm infra:up
   pnpm dev
   ```
2. Truy cập:
   - Trang khách hàng: `http://localhost:3000`
   - Cổng Quản trị / CSKH: `http://localhost:3000/admin` (đăng nhập bằng `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` bạn tự đặt trong `.env`, hoặc chạy `pnpm db:simple-admin` để có tài khoản `admin` / `123456` trên máy cá nhân)
   - Hộp thư giả lập Mailpit (xem email xác nhận đặt lịch / quên mật khẩu): `http://localhost:8025`

### 1.2. Cho đồng nghiệp / bạn bè dùng thử trong cùng mạng Wi-Fi (LAN)
1. Tìm IP nội bộ của máy bạn bằng lệnh `ipconfig` (VD: `192.168.1.15`).
2. Cập nhật trong file `.env`:
   ```env
   CORS_ORIGINS=http://localhost:3000,http://192.168.1.15:3000
   NEXT_PUBLIC_APP_URL=http://192.168.1.15:3000
   NEXT_PUBLIC_API_URL=http://192.168.1.15:4000/api/v1
   ```
3. Khởi động lại `pnpm dev` và cho người dùng thử truy cập `http://192.168.1.15:3000` trên điện thoại hoặc laptop cùng Wi-Fi.

### 1.3. Cho vài người bạn dùng thử từ xa qua Internet (Cloudflare Quick Tunnel, miễn phí)
Bản dùng thử chạy hoàn toàn trong Docker, có database riêng nên đơn thử không lẫn với dữ liệu dev. Chỉ cần Docker Desktop, không phải cài `cloudflared`.

1. Dựng bản dùng thử (lần đầu mất vài phút), rồi tự mở `http://localhost:8080` để kiểm tra:
   ```powershell
   pnpm demo:up
   ```
2. Lấy link HTTPS dạng `https://xxx-yyy.trycloudflare.com` để gửi cho bạn bè:
   ```powershell
   pnpm demo:link
   ```
3. Xong thì đóng link và tắt bản dùng thử (dữ liệu thử được giữ lại):
   ```powershell
   pnpm demo:down
   ```

- Trang quản trị: `admin` / `123456`. Ai có link cũng có thể đoán ra và xem hoặc xóa đơn, nên chỉ nhập tên, số điện thoại giả. Mỗi lần chạy `pnpm demo:up`, mật khẩu được đặt lại như trên.
- Link chỉ hoạt động khi máy bạn đang bật và có mạng. Mỗi lần chạy `pnpm demo:link` sẽ có link mới, link cũ ngừng hoạt động.
- Email không gửi ra ngoài; xem tại `http://localhost:8026`.
- Sửa mã xong, chạy lại `pnpm demo:up` để cập nhật bản dùng thử.
- Xóa toàn bộ dữ liệu thử: `docker volume rm mediabooking-demo_postgres_demo_data` sau khi đã `pnpm demo:down`.

---

## Chế độ 2 — Deploy Production (Khi sẵn sàng mở công chúng)

### 2.1. Yêu cầu tối thiểu
- 1 VPS Linux (Ubuntu 24.04 LTS, 2 vCPU, 4 GB RAM, 40 GB SSD) đã cài Docker + Docker Compose Plugin.
- 1 Tên miền trỏ bản ghi DNS `A` về IP của VPS (VD: `booking.tenstudio.vn`).
- 1 Tài khoản SMTP / Email API (Resend, Brevo, Amazon SES...).

### 2.2. Sinh chuỗi bí mật Production
Chạy trên VPS để tạo secrets mạnh:
```bash
openssl rand -hex 32   # Dùng cho JWT_ACCESS_SECRET
openssl rand -hex 24   # Dùng cho POSTGRES_PASSWORD
```

### 2.3. Cấu hình `.env` Production
Copy `.env.example` thành `.env` trên VPS và cập nhật các giá trị trọng yếu:
```env
NODE_ENV=production
APP_DOMAIN=booking.tenstudio.vn
SWAGGER_ENABLED=false
LOG_LEVEL=info

CORS_ORIGINS=https://booking.tenstudio.vn
COOKIE_SECURE=true
COOKIE_SAME_SITE=lax

NEXT_PUBLIC_APP_URL=https://booking.tenstudio.vn
NEXT_PUBLIC_API_URL=https://booking.tenstudio.vn/api/v1
```
Điền thông tin SMTP thật (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM_ADDRESS`, `CSKH_NOTIFICATION_EMAIL`), hotline (`NEXT_PUBLIC_STUDIO_HOTLINE`), rồi tự đặt tài khoản quản trị đầu tiên:
- `SEED_ADMIN_EMAIL`: email thật của bạn, dùng để đăng nhập và lấy lại mật khẩu.
- `SEED_ADMIN_PASSWORD`: ít nhất 12 ký tự, có chữ hoa, chữ thường và chữ số, đặt trong dấu nháy đơn. Không có giá trị mặc định; để trống thì bước tạo dữ liệu ban đầu sẽ dừng.

API sẽ không khởi động ở chế độ production nếu email, `JWT_ACCESS_SECRET` hoặc mật khẩu database vẫn là giá trị mẫu. Sau khi đăng nhập được lần đầu, hãy xóa dòng `SEED_ADMIN_PASSWORD` khỏi `.env`.

### 2.4. Khởi chạy toàn bộ stack (Caddy tự cấp HTTPS miễn phí)
Chạy tại thư mục gốc của dự án (nơi có tệp `.env`). Phải giữ `--env-file .env` trong mọi lệnh, nếu thiếu thì Docker không đọc được mật khẩu và địa chỉ trang trong `.env`.
```bash
docker compose --env-file .env -f infra/docker/docker-compose.prod.yml up -d --build
# Lần đầu tiên: tạo tài khoản quản trị, ekip, giờ làm việc và dịch vụ ban đầu (chạy lại không tạo trùng)
docker compose --env-file .env -f infra/docker/docker-compose.prod.yml exec api npx tsx prisma/seed.ts
```
Lệnh khởi tạo thành công khi dòng cuối là `[seed] Database seed completed successfully.`

Kiểm tra hệ thống sẵn sàng:
```bash
curl -s https://booking.tenstudio.vn/api/v1/health/ready
```

### 2.5. Sao lưu PostgreSQL tự động hằng đêm (Cronjob)
Thêm dòng sau vào `crontab -e` trên VPS (chạy lúc 02:00 sáng mỗi ngày, giữ lại 14 ngày gần nhất):
```cron
0 2 * * * docker compose --env-file /opt/media-booking/.env -f /opt/media-booking/infra/docker/docker-compose.prod.yml exec -T postgres pg_dump -U mediabooking mediabooking_db | gzip > /opt/backups/mediabooking_$(date +\%F).sql.gz && find /opt/backups -name "mediabooking_*.sql.gz" -mtime +14 -delete
```
