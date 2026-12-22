import type { BookingStatus, EventType } from '@media-booking/shared';

export const BOOKING_EVENTS = {
  CREATED: 'booking.created',
  STATUS_CHANGED: 'booking.status-changed',
} as const;

export interface BookingCreatedEvent {
  bookingId: string;
  bookingCode: string;
  serviceName: string;
  eventType: EventType;
  serviceStartAt: Date;
  serviceEndAt: Date;
  blockedStartAt: Date;
  blockedEndAt: Date;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  eventLocationAddress: string;
  customerNote: string;
  quotedPriceVnd: number;
}

export interface BookingStatusChangedEvent {
  bookingId: string;
  bookingCode: string;
  serviceName: string;
  fromStatus: BookingStatus;
  toStatus: BookingStatus;
  serviceStartAt: Date;
  serviceEndAt: Date;
  contactName: string;
  contactEmail: string | null;
  reason?: string | null;
}
