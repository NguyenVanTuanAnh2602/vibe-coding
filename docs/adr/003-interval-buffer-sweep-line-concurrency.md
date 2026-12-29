# ADR 003 — Khung giờ Linh hoạt, Buffer ±60 Phút & Chống Trùng lịch Sweep-Line

- **Trạng thái:** Accepted
- **Ngày:** 2026-12-22

## Bối cảnh
Khách hàng tự quyết định khung giờ sự kiện (VD: `08:00 – 10:00`), nhưng ekip cần thời gian di chuyển và lắp đặt/thu dọn thiết bị (**60 phút trước và 60 phút sau** → ekip bận từ `07:00 – 11:00`). Studio khởi điểm có **2 ekip** và sẽ mở rộng thêm ekip sau này.

## Quyết định
1. Lưu tách bạch trên `bookings`:
   - `service_start_at`, `service_end_at` (`TIMESTAMPTZ`): lịch làm việc thực tế.
   - `buffer_before_minutes`, `buffer_after_minutes` (snapshot, mặc định `60/60`).
   - `blocked_start_at`, `blocked_end_at` (`TIMESTAMPTZ`): khoảng giữ lịch ekip dùng cho kiểm tra xung đột.
2. Quản lý năng lực phục vụ qua bảng **`crews`** (seed mặc định `Ekip 1`, `Ekip 2`) kết hợp `operating_hours` và `calendar_blocks` (khóa toàn studio hoặc khóa riêng 1 ekip).
3. Kiểm tra trùng lịch bằng cách **thử xếp ekip** (`crew-capacity.ts`): chỉ nhận đơn khi mọi đơn, kể cả đơn mới, đều có một ekip rảnh trọn khoảng giữ lịch; đơn đã phân công và lịch khóa ekip được giữ nguyên. Sweep-Line dùng để dựng timeline trong ngày. Việc kiểm tra chạy bên trong PostgreSQL Transaction được bảo vệ bởi `pg_advisory_xact_lock` theo các ngày bị ảnh hưởng (sắp xếp tăng dần để tránh deadlock). Các khoảng tiếp giáp ranh giới (`[07:00, 11:00)` và `[11:00, 15:00)`) không tính là xung đột.
4. Bảo vệ chống gửi đơn trùng bằng header `Idempotency-Key` lưu trong `idempotency_keys`.

## Hệ quả & Trade-off
- **Ưu điểm:** Không nhận đơn mà không ekip nào làm trọn được (chỉ đếm `peakBusy < N` là chưa đủ khi đã có đơn phân công cố định), xử lý đúng cả sự kiện sát nửa đêm, mở rộng số ekip chỉ bằng 1 bản ghi DB.
- **Trade-off:** Khi Admin phân công `assigned_crew_id` cụ thể, cần kiểm tra thêm trùng lịch riêng của ekip đó.
