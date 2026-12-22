export const CACHE_KEYS = {
  availabilityCalendar: (from: string, to: string, serviceId = 'all') =>
    `availability:calendar:${from}:${to}:${serviceId}`,
  availabilityDay: (date: string, serviceId = 'all') =>
    `availability:day:${date}:${serviceId}`,
  availabilityPattern: 'availability:*',
  activeCrewsCount: 'crews:active:count',
  guestBookingRateLimit: (scope: 'ip' | 'phone', identifier: string) =>
    `ratelimit:guest-booking:${scope}:${identifier}`,
} as const;
