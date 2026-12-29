const STORAGE_KEY = 'booking-lookup';

/**
 * Hands the customer's phone number from the "booking sent" screen to the lookup page.
 * It must not travel in the URL, where browser history and server logs would keep it.
 */
export function rememberLookupPhone(bookingCode: string, phone: string): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ bookingCode, phone }));
  } catch {
    // Storage is blocked: the customer types the phone number instead
  }
}

export function recallLookupPhone(bookingCode: string): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as {
      bookingCode?: unknown;
      phone?: unknown;
    } | null;
    return saved?.bookingCode === bookingCode && typeof saved.phone === 'string'
      ? saved.phone
      : null;
  } catch {
    return null;
  }
}
