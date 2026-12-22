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
   - Cổng Quản trị / CSKH: `http://localhost:3000/admin` (`admin@mediabooking.local` / `Admin@123456!`)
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

### 1.3. Cho vài người dùng thử từ xa qua Internet (không cần VPS/Domain — dùng Cloudflare Quick Tunnel miễn phí)
Nếu bạn muốn gửi 1 đường link HTTPS tạm thời cho vài người ở xa test trên điện thoại 4G:
1. Cài `cloudflared` (miễn phí từ Cloudflare).
2. Chạy ứng dụng qua Caddy local (1 cổng duy nhất `http://localhost:80` định tuyến cả `/` và `/api/*`) hoặc dùng `infra/docker/docker-compose.prod.yml` với `APP_DOMAIN=:8080`, rồi mở tunnel:
   ```powershell
   cloudflared tunnel --url http://localhost:8080
   ```
3. Cloudflare sẽ cấp ngay 1 link dạng `https://xxx-yyy.trycloudflare.com`. Tắt cửa sổ terminal là đóng link ngay lập tức, an toàn và miễn phí 100%.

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
Điền thông tin SMTP thật (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM_ADDRESS`, `CSKH_NOTIFICATION_EMAIL`) và đổi `SEED_ADMIN_PASSWORD`.

### 2.4. Khởi chạy toàn bộ stack (Caddy tự cấp HTTPS miễn phí)
```bash
docker compose -f infra/docker/docker-compose.prod.yml up -d --build
# Seed dữ liệu ban đầu lần đầu tiên (idempotent)
docker compose -f infra/docker/docker-compose.prod.yml exec api pnpm db:seed
```
Kiểm tra hệ thống sẵn sàng:
```bash
curl -s https://booking.tenstudio.vn/api/v1/health/ready
```

### 2.5. Sao lưu PostgreSQL tự động hằng đêm (Cronjob)
Thêm dòng sau vào `crontab -e` trên VPS (chạy lúc 02:00 sáng mỗi ngày, giữ lại 14 ngày gần nhất):
```cron
0 2 * * * docker compose -f /opt/media-booking/infra/docker/docker-compose.prod.yml exec -T postgres pg_dump -U mediabooking mediabooking_db | gzip > /opt/backups/mediabooking_$(date +\%F).sql.gz && find /opt/backups -name "mediabooking_*.sql.gz" -mtime +14 -delete
```
