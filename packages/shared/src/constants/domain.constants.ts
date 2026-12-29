export const USER_ROLES = ['ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const EVENT_TYPES = ['WEDDING', 'FUNERAL', 'FESTIVAL', 'CORPORATE', 'OTHER'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TYPE_LABELS_VI: Record<EventType, string> = {
  WEDDING: 'Đám hỷ / Cưới hỏi',
  FUNERAL: 'Đám hiếu / Tang lễ',
  FESTIVAL: 'Lễ hội / Văn hóa',
  CORPORATE: 'Sự kiện / Khai trương',
  OTHER: 'Sự kiện khác',
};

export const BOOKING_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const ACTIVE_BOOKING_STATUSES: readonly BookingStatus[] = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
];

export const BOOKING_STATUS_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PENDING: ['CONFIRMED', 'REJECTED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
};

export const PAYMENT_STATUSES = ['UNPAID', 'DEPOSIT_PAID', 'PAID', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

// Staff record payments by hand, so moving backwards is allowed to correct mistakes.
// REFUNDED is not recordable yet: the refund process has not been defined.
export const PAYMENT_STATUS_TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  UNPAID: ['DEPOSIT_PAID', 'PAID'],
  DEPOSIT_PAID: ['PAID', 'UNPAID'],
  PAID: ['DEPOSIT_PAID', 'UNPAID'],
  REFUNDED: [],
};

export const DAY_AVAILABILITY_STATUSES = ['AVAILABLE', 'LIMITED', 'FULL', 'CLOSED'] as const;
export type DayAvailabilityStatus = (typeof DAY_AVAILABILITY_STATUSES)[number];

export const BOOKING_DEFAULTS = {
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  BUFFER_BEFORE_MINUTES: 60,
  BUFFER_AFTER_MINUTES: 60,
  MIN_DURATION_MINUTES: 60,
  MAX_DURATION_MINUTES: 960,
  DEFAULT_OPEN_TIME: '05:00',
  DEFAULT_CLOSE_TIME: '23:00',
  MAX_CALENDAR_RANGE_DAYS: 62,
  INITIAL_CREW_COUNT: 2,
} as const;

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
} as const;
