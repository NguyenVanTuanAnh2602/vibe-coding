import type { MessageKey, Translator } from './translator';

/**
 * Maps static Zod schema validation messages defined in @media-booking/shared
 * to i18n keys so client-side validation messages render in the active locale.
 */
const SHARED_VALIDATION_KEY_MAP: Record<string, MessageKey> = {
  'Giá trị phải là UUID hợp lệ': 'validation.invalidUuid',
  'Số điện thoại Việt Nam không hợp lệ (VD: 0912345678 hoặc +84912345678)':
    'validation.invalidPhone',
  'Ngày phải có định dạng YYYY-MM-DD': 'validation.invalidIsoDate',
  'Giờ phải có định dạng HH:mm (00:00 - 23:59)': 'validation.invalidTimeHHmm',
  'Thời gian phải theo chuẩn ISO-8601 có múi giờ': 'validation.invalidIsoDateTime',
  'Mật khẩu phải có ít nhất 8 ký tự': 'validation.passwordMin',
  'Mật khẩu tối đa 128 ký tự': 'validation.passwordMax',
  'Mật khẩu phải chứa ít nhất 1 chữ in hoa': 'validation.passwordUppercase',
  'Mật khẩu phải chứa ít nhất 1 chữ thường': 'validation.passwordLowercase',
  'Mật khẩu phải chứa ít nhất 1 chữ số': 'validation.passwordDigit',
  'Email không hợp lệ': 'validation.invalidEmail',
  'Vui lòng nhập mật khẩu': 'validation.passwordRequired',
  'Mã đặt lại mật khẩu không hợp lệ': 'validation.invalidResetToken',
  'Vui lòng nhập họ và tên (tối thiểu 2 ký tự)': 'validation.contactNameMin',
  'Họ tên tối đa 120 ký tự': 'validation.contactNameMax',
  'Vui lòng nhập địa chỉ tổ chức cụ thể (tối thiểu 10 ký tự)': 'validation.addressMin',
  'Địa chỉ tối đa 500 ký tự': 'validation.addressMax',
  'Vui lòng mô tả chi tiết yêu cầu (tối thiểu 10 ký tự)': 'validation.customerNoteMin',
  'Mô tả yêu cầu tối đa 2000 ký tự': 'validation.customerNoteMax',
  'Thời gian kết thúc phải sau thời gian bắt đầu': 'validation.endAfterStart',
  'Mã đơn không đúng định dạng (VD: BK-20261222-A3F9)': 'validation.invalidBookingCode',
  'Khi dời lịch cần cung cấp cả thời gian bắt đầu và kết thúc hợp lệ':
    'validation.rescheduleBothRequired',
};

export function translateValidationMessage(t: Translator, message?: string): string | undefined {
  if (!message) return undefined;
  const key = SHARED_VALIDATION_KEY_MAP[message];
  return key ? t(key) : message;
}
