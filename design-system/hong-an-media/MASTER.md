# Hệ thống giao diện Hồng Ân Media

Dựa trên gợi ý của skill `ui-ux-pro-max` cho "Photography Studio" (Minimalism & Swiss Style, một màu mực + một màu nhấn). Bộ màu nền sáng xanh nhạt do chủ dự án chọn ngày 29/12/2026 thay cho màu đen. Không dùng bảng màu hồng/chữ thư pháp mà skill gợi ý cho "wedding", vì trang này phục vụ cả tang lễ.

## Ý tưởng chính
Tờ lịch bloc: ngày Dương rất to, ngày Âm bên dưới, Chủ Nhật màu đỏ. Dùng ở đầu trang chủ và trong lịch đặt.

## Màu
| Vai trò | Giá trị | Dùng cho |
|---|---|---|
| Nền sáng | `hero` #DCE7EC | Đầu trang chủ, trang đăng nhập |
| Mực xanh | `zinc-950` #162D3A | Chữ, chân trang, menu quản trị, ngày đang chọn |
| Giấy | #FFFFFF trên nền `zinc-50` #F8F9FA | Thẻ, biểu mẫu |
| Đỏ lịch | `primary` #C5161D | Một nút chính mỗi màn hình, Chủ Nhật, mùng 1 và rằm |
| Trạng thái | emerald / amber / red / zinc | Còn trống / còn ít / kín / nghỉ, luôn kèm chữ |

Muốn đổi bộ màu, sửa các biến ở đầu `apps/web/src/styles/globals.css`.

## Chữ
- Tiêu đề, số, mã đơn, giá: Archivo (`font-display`, `font-mono` có chữ số đều nhau).
- Nội dung: Be Vietnam Pro. Tối thiểu 12px, ô nhập 16px trên điện thoại.

## Quy tắc
- Nút: `Button` hoặc `buttonClasses()` cho liên kết. Đỏ cho việc chính, xanh đậm cho việc phụ, viền cho việc nhẹ.
- Phân chia bằng đường kẻ và khoảng trắng, không dùng bóng đổ hay viền màu ở cạnh thẻ.
- Thanh giờ `BufferBar` thể hiện thời gian di chuyển, sự kiện và thu dọn đúng tỉ lệ.
- Lỗi biểu mẫu hiện ngay dưới ô nhập, dùng `FieldError` và `aria-describedby`.
- Tôn trọng `prefers-reduced-motion`.
