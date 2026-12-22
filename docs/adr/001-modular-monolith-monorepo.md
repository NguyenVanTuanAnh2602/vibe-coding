# ADR 001 — Modular Monolith trên Monorepo (`pnpm` + `Turborepo`)

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-22

## Bối cảnh
Dự án Đặt lịch Dịch vụ Truyền thông cần tốc độ triển khai cao ở giai đoạn MVP (vài trăm người dùng đồng thời), đảm bảo type safety đầu-cuối giữa form đặt lịch Guest phức tạp và API backend, đồng thời chừa đường tách Microservices trong tương lai (thanh toán, thông báo realtime, phân tích dữ liệu, AI).

## Quyết định
1. Tổ chức mã nguồn dạng **Monorepo** (`pnpm workspaces` + `Turborepo`) gồm `apps/web` (Next.js 15), `apps/api` (NestJS 11), `packages/shared` (Zod schemas, constants, error codes, response types) và `packages/config`.
2. Backend áp dụng kiến trúc **Modular Monolith**: mỗi domain (`auth`, `users`, `services`, `crews`, `availability`, `bookings`, `notifications`, `audit`) là một NestJS module độc lập; giao tiếp giữa các module chỉ đi qua public service interface hoặc Domain Event (`EventEmitter2`), nghiêm cấm cross-import repository/Prisma của domain khác.

## Hệ quả & Trade-off
- **Ưu điểm:** Không phải viết lại validation schema 2 lần; chi phí vận hành đơn giản (1 API + 1 Web); refactor đổi contract bị bắt lỗi ngay ở compile-time.
- **Trade-off:** Cần giữ kỷ luật biên giới module trong code review để không biến Modular Monolith thành "Big Ball of Mud".
