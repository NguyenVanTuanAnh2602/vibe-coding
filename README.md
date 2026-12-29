# Nền Tảng Đặt Lịch Dịch Vụ Truyền Thông (Media Booking Platform)

Ứng dụng web responsive (mobile-first) cho phép khách hàng xem dịch vụ quay phim, chụp ảnh, flycam, livestream cho các sự kiện (**đám hỷ, đám hiếu, lễ hội, sự kiện doanh nghiệp**), tra cứu lịch **Dương lịch & Âm lịch Việt Nam**, kiểm tra khung giờ trống theo thời gian thực và gửi yêu cầu đặt lịch không cần đăng nhập để bộ phận CSKH gọi điện xác minh.

---

## Tính năng nổi bật

- **Đặt lịch Guest không cần tài khoản:** Khách hàng tự chọn ngày & khung giờ sự kiện, điền thông tin bắt buộc (*Họ tên, Số điện thoại, Địa chỉ tổ chức, Mô tả yêu cầu*), nhận mã đơn (`BK-YYYYMMDD-XXXX`) ngay lập tức để tra cứu trạng thái.
- **Tự động tính Buffer ±1 giờ & Chống trùng lịch Sweep-Line:** Ví dụ khách đặt **08:00 – 10:00**, hệ thống tự giữ lịch ekip **07:00 – 11:00** (cộng 1 giờ di chuyển & lắp đặt trước/sau), lịch làm việc thực tế vẫn hiển thị **08:00 – 10:00**. Kiểm tra trùng lịch an toàn đồng thời bằng PostgreSQL Advisory Lock + thuật toán Sweep-Line.
- **Mô hình Ekip mở rộng linh hoạt:** Khởi tạo sẵn **2 ekip** (`Ekip 1`, `Ekip 2`); Admin có thể thêm/bật/tắt ekip bất cứ lúc nào để mở rộng năng lực nhận lịch mà không cần sửa code.
- **Lịch Âm Việt Nam trên Frontend:** Hiển thị song song Dương lịch & Âm lịch (`UTC+7`, thuật toán thiên văn Hồ Ngọc Đức hỗ trợ tháng nhuận, đánh dấu Mùng 1 & Rằm).
- **Cổng Quản trị & CSKH bảo mật:** Xác thực JWT + Refresh Token Rotation (có Reuse Detection), Argon2id, quản lý đơn & gọi xác minh, phân công ekip có kiểm tra xung đột riêng, khóa lịch studio/ekip, quản lý dịch vụ, nhân sự và phiên đăng nhập.

---

## Kiến trúc & Tech Stack

- **Kiến trúc:** Modular Monolith trên Monorepo (`pnpm workspaces` + `Turborepo`).
- **Frontend (`apps/web`):** Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS, TanStack Query v5, React Hook Form + Zod.
- **Backend (`apps/api`):** NestJS 11, TypeScript strict, Prisma ORM, PostgreSQL 16, Redis 7 (`ioredis`), Pino Structured Logger, Swagger OpenAPI (`/api/v1/docs`).
- **Dùng chung (`packages/shared`):** Zod validation schemas, domain constants, error codes và API response types dùng chung đầu-cuối.
- **Hạ tầng:** Docker & Docker Compose (`postgres`, `redis`, `mailpit`, `caddy`), GitHub Actions CI.

---

## Bắt đầu nhanh trong dưới 10 phút

### 1. Yêu cầu môi trường
- **Node.js ≥ 20.11** (khuyên dùng **Node 22 LTS**; trên Windows dùng `nvm use 22`)
- **pnpm ≥ 9** (`corepack enable`)
- **Docker Desktop** (để chạy PostgreSQL 16, Redis 7 và Mailpit)

### 2. Cài đặt & Khởi chạy (5 lệnh)
```bash
# 1. Tạo file biến môi trường từ file mẫu
cp .env.example .env
#    Mở .env, tự đặt SEED_ADMIN_EMAIL và SEED_ADMIN_PASSWORD (tài khoản quản trị của bạn)

# 2. Cài đặt toàn bộ gói cho Monorepo
pnpm install

# 3. Khởi chạy PostgreSQL 16, Redis 7 và Mailpit bằng Docker
pnpm infra:up

# 4. Chạy migration database & khởi tạo dữ liệu mẫu (idempotent)
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed

# 5. Khởi chạy đồng thời Frontend (3000) & Backend API (4000)
pnpm dev
```

### 3. Đường dẫn (Local Dev)

| Thành phần | URL | Ghi chú |
| :--- | :--- | :--- |
| **Trang khách hàng** | http://localhost:3000 | Xem dịch vụ, lịch Dương/Âm & đặt lịch Guest |
| **Tra cứu đơn Guest** | http://localhost:3000/booking/lookup | Tra cứu bằng Mã đơn + SĐT |
| **Cổng Quản trị / CSKH** | http://localhost:3000/admin | Đăng nhập bằng email và mật khẩu bạn tự đặt trong `.env` ở bước 1 |
| **Swagger API Docs** | http://localhost:4000/api/v1/docs | Tài liệu OpenAPI tương tác |
| **Health Ready Probe** | http://localhost:4000/api/v1/health/ready | Kiểm tra trạng thái PostgreSQL & Redis |
| **Mailpit (Email Dev)** | http://localhost:8025 | Xem toàn bộ email báo CSKH / xác nhận khách / reset password |

---

## Các lệnh thường dùng

```bash
pnpm dev                 # Chạy đồng thời Web + API
pnpm dev:api             # Chỉ chạy Backend API
pnpm dev:web             # Chỉ chạy Frontend Web
pnpm typecheck           # Kiểm tra TypeScript strict toàn Monorepo
pnpm lint                # Kiểm tra ESLint toàn Monorepo
pnpm test                # Chạy Unit Tests (API + Lịch Âm Frontend)
pnpm test:integration    # Chạy Integration Tests trên PostgreSQL & Redis thật
pnpm build               # Build production toàn bộ packages & apps
pnpm db:migrate          # Tạo migration mới khi sửa Prisma schema
pnpm db:seed             # Chạy lại seed an toàn (idempotent)
pnpm db:studio           # Mở giao diện xem dữ liệu Prisma Studio
pnpm infra:up            # Bật Docker (Postgres, Redis, Mailpit)
pnpm infra:down          # Tắt Docker services
```

---

## Cấu trúc thư mục

```text
├── apps/
│   ├── api/                 # NestJS 11 Backend (Modular Monolith) + Prisma + Integration Tests
│   └── web/                 # Next.js 15 Frontend (Feature-based) + Lịch Âm + Playwright E2E
├── packages/
│   ├── shared/              # Zod schemas, constants, error codes, response types
│   └── config/              # TypeScript configs dùng chung
├── infra/
│   ├── docker/              # docker-compose.yml (dev) & docker-compose.prod.yml (prod)
│   └── caddy/               # Caddyfile reverse proxy + Auto HTTPS
├── docs/
│   ├── adr/                 # Architecture Decision Records (001 - 004)
│   ├── api-guide.md         # Hướng dẫn sử dụng API & Envelope
│   ├── deployment.md        # Chạy cá nhân, chia sẻ dùng thử & Deploy VPS Production
│   └── security-and-performance-checklist.md
└── .github/workflows/ci.yml # CI tự động (Lint, Typecheck, Unit/Integration Tests, Build)
```

---

## Tài liệu tham khảo thêm
- [Hướng dẫn API & Response Envelope](docs/api-guide.md)
- [Hướng dẫn dùng thử nội bộ & Deploy Production](docs/deployment.md)
- [Checklist Bảo mật & Hiệu năng](docs/security-and-performance-checklist.md)
- [Bản ghi Quyết định Kiến trúc (ADR)](docs/adr/)
