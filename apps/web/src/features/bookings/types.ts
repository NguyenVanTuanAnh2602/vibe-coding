import type { BookingStatus, EventType, PaymentStatus } from '@media-booking/shared';

export interface BookingStatusHistoryItem {
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  reason: string | null;
  createdAt: string;
}

export interface PublicBookingDto {
  id: string;
  bookingCode: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  eventType: EventType;
  service: {
    id: string;
    slug: string;
    name: string;
  };
  serviceStartAt: string;
  serviceEndAt: string;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  blockedStartAt: string;
  blockedEndAt: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  eventLocationAddress: string;
  customerNote: string;
  quotedPriceVnd: number;
  depositAmountVnd: number;
  cancelledReason: string | null;
  verifiedAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  statusHistory?: BookingStatusHistoryItem[];
}

export interface AdminBookingDto extends PublicBookingDto {
  adminInternalNote: string | null;
  assignedCrew: {
    id: string;
    code: string;
    name: string;
  } | null;
  verifier: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}
