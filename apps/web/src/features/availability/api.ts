'use client';

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api-client';
import type { AvailabilityCheckDto, CalendarOverviewDto, DayTimelineDto } from './types';

export function useCalendarAvailability(from: string, to: string, serviceId?: string) {
  const sp = new URLSearchParams({ from, to });
  if (serviceId) sp.set('serviceId', serviceId);

  return useQuery({
    queryKey: ['availability', 'calendar', from, to, serviceId ?? 'all'],
    queryFn: () => apiRequest<CalendarOverviewDto>(`/availability/calendar?${sp.toString()}`),
    enabled: Boolean(from && to),
  });
}

export function useDayAvailability(date: string, serviceId?: string) {
  const sp = new URLSearchParams({ date });
  if (serviceId) sp.set('serviceId', serviceId);

  return useQuery({
    queryKey: ['availability', 'day', date, serviceId ?? 'all'],
    queryFn: () => apiRequest<DayTimelineDto>(`/availability/day?${sp.toString()}`),
    enabled: Boolean(date),
  });
}

export function useCheckWindowAvailability(params: {
  serviceId: string;
  serviceStartAt: string;
  serviceEndAt: string;
  enabled: boolean;
}) {
  return useQuery({
    queryKey: [
      'availability',
      'check',
      params.serviceId,
      params.serviceStartAt,
      params.serviceEndAt,
    ],
    queryFn: () =>
      apiRequest<AvailabilityCheckDto>('/availability/check', {
        method: 'POST',
        body: {
          serviceId: params.serviceId,
          serviceStartAt: params.serviceStartAt,
          serviceEndAt: params.serviceEndAt,
        },
      }),
    enabled: params.enabled && Boolean(params.serviceId && params.serviceStartAt && params.serviceEndAt),
    staleTime: 10_000,
  });
}
