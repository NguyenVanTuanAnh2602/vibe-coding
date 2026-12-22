'use client';

import { useMutation } from '@tanstack/react-query';
import type { CreateGuestBookingInput, LookupBookingInput } from '@media-booking/shared';
import { apiRequest } from '@/lib/api-client';
import type { PublicBookingDto } from './types';

export function useCreateGuestBooking() {
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: CreateGuestBookingInput;
      idempotencyKey: string;
    }) =>
      apiRequest<PublicBookingDto>('/bookings', {
        method: 'POST',
        body: payload,
        idempotencyKey,
      }),
  });
}

export function useLookupGuestBooking() {
  return useMutation({
    mutationFn: (payload: LookupBookingInput) =>
      apiRequest<PublicBookingDto>('/bookings/lookup', {
        method: 'POST',
        body: payload,
      }),
  });
}
