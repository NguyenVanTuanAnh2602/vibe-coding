'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminCreateUserInput,
  AdminUpdateBookingInput,
  AdminUpdateBookingPaymentInput,
  AdminUpdateBookingStatusInput,
  AdminUpdateUserStatusInput,
  ChangePasswordInput,
  CreateCalendarBlockInput,
  CreateCrewInput,
  CreateServiceCategoryInput,
  CreateServiceInput,
  UpdateCrewInput,
  UpdateMyProfileInput,
  UpdateOperatingHoursInput,
  UpdateServiceInput,
} from '@media-booking/shared';
import type { AuthUser } from '@/features/auth/auth-context';
import type { AdminBookingDto } from '@/features/bookings/types';
import type { ServiceCategoryDto, ServiceDto } from '@/features/services/types';
import { apiPaginatedRequest, apiRequest } from '@/lib/api-client';

export interface CrewDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface OperatingHourDto {
  id: string;
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
}

export interface CalendarBlockDto {
  id: string;
  crewId: string | null;
  crew: { id: string; code: string; name: string } | null;
  startAt: string;
  endAt: string;
  reason: string;
  createdAt: string;
}

export interface SessionDto {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: string;
  createdAt: string;
  isCurrent: boolean;
}

// --- Bookings ---
export function useAdminBookings(params: {
  page?: number;
  limit?: number;
  status?: string;
  eventType?: string;
  search?: string;
}) {
  const sp = new URLSearchParams();
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.status) sp.set('status', params.status);
  if (params.eventType) sp.set('eventType', params.eventType);
  if (params.search) sp.set('search', params.search);
  const qs = sp.toString();

  return useQuery({
    queryKey: ['admin', 'bookings', qs],
    queryFn: () =>
      apiPaginatedRequest<AdminBookingDto>(`/admin/bookings${qs ? `?${qs}` : ''}`, { auth: true }),
  });
}

export function useUpdateBookingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminUpdateBookingStatusInput }) =>
      apiRequest<AdminBookingDto>(`/admin/bookings/${id}/status`, {
        method: 'PATCH',
        body: payload,
        auth: true,
      }),
    // Also refresh after a failure: a conflict means the list on screen is out of date
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'bookings'] });
      void qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

export function useUpdateBookingPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminUpdateBookingPaymentInput }) =>
      apiRequest<AdminBookingDto>(`/admin/bookings/${id}/payment`, {
        method: 'PATCH',
        body: payload,
        auth: true,
      }),
    // Also refresh after a failure: a conflict means the list on screen is out of date
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'bookings'] });
    },
  });
}

export function useUpdateAdminBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminUpdateBookingInput }) =>
      apiRequest<AdminBookingDto>(`/admin/bookings/${id}`, {
        method: 'PATCH',
        body: payload,
        auth: true,
      }),
    // Also refresh after a failure: a conflict means the list on screen is out of date
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'bookings'] });
      void qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

// --- Crews ---
export function useAdminCrews() {
  return useQuery({
    queryKey: ['admin', 'crews'],
    queryFn: () => apiRequest<CrewDto[]>('/admin/crews', { auth: true }),
  });
}

export function useCreateCrew() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCrewInput) =>
      apiRequest<CrewDto>('/admin/crews', { method: 'POST', body: payload, auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'crews'] });
      void qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

export function useUpdateCrew() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateCrewInput }) =>
      apiRequest<CrewDto>(`/admin/crews/${id}`, { method: 'PATCH', body: payload, auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'crews'] });
      void qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

// --- Operating Hours & Calendar Blocks ---
export function useOperatingHours() {
  return useQuery({
    queryKey: ['admin', 'operating-hours'],
    queryFn: () => apiRequest<OperatingHourDto[]>('/admin/operating-hours', { auth: true }),
  });
}

export function useUpdateOperatingHours() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateOperatingHoursInput) =>
      apiRequest<OperatingHourDto[]>('/admin/operating-hours', {
        method: 'PUT',
        body: payload,
        auth: true,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'operating-hours'] });
      void qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

export function useCalendarBlocks() {
  return useQuery({
    queryKey: ['admin', 'calendar-blocks'],
    queryFn: () => apiRequest<CalendarBlockDto[]>('/admin/calendar-blocks', { auth: true }),
  });
}

export function useCreateCalendarBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCalendarBlockInput) =>
      apiRequest<CalendarBlockDto>('/admin/calendar-blocks', {
        method: 'POST',
        body: payload,
        auth: true,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'calendar-blocks'] });
      void qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

export function useDeleteCalendarBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/admin/calendar-blocks/${id}`, { method: 'DELETE', auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'calendar-blocks'] });
      void qc.invalidateQueries({ queryKey: ['availability'] });
    },
  });
}

// --- Services & Categories ---
export function useAdminCategories() {
  return useQuery({
    queryKey: ['admin', 'service-categories'],
    queryFn: () => apiRequest<ServiceCategoryDto[]>('/admin/service-categories', { auth: true }),
  });
}

export function useAdminServices() {
  return useQuery({
    queryKey: ['admin', 'services'],
    queryFn: () => apiPaginatedRequest<ServiceDto>('/admin/services?limit=100', { auth: true }),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateServiceCategoryInput) =>
      apiRequest('/admin/service-categories', { method: 'POST', body: payload, auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'service-categories'] });
      void qc.invalidateQueries({ queryKey: ['service-categories'] });
    },
  });
}

export function useCreateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateServiceInput) =>
      apiRequest<ServiceDto>('/admin/services', { method: 'POST', body: payload, auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'services'] });
      void qc.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

export function useUpdateService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateServiceInput }) =>
      apiRequest<ServiceDto>(`/admin/services/${id}`, {
        method: 'PATCH',
        body: payload,
        auth: true,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'services'] });
      void qc.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

export function useDeleteService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/admin/services/${id}`, { method: 'DELETE', auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'services'] });
      void qc.invalidateQueries({ queryKey: ['services'] });
    },
  });
}

// --- Users & Profile ---
export function useAdminUsers() {
  return useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => apiPaginatedRequest<AuthUser>('/admin/users?limit=50', { auth: true }),
  });
}

export function useCreateAdminUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminCreateUserInput) =>
      apiRequest<AuthUser>('/admin/users', { method: 'POST', body: payload, auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useUpdateAdminUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminUpdateUserStatusInput }) =>
      apiRequest<AuthUser>(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: payload,
        auth: true,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
}

export function useUpdateMyProfile() {
  return useMutation({
    mutationFn: (payload: UpdateMyProfileInput) =>
      apiRequest<AuthUser>('/users/me', { method: 'PATCH', body: payload, auth: true }),
  });
}

export function useChangeMyPassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordInput) =>
      apiRequest('/users/me/password', { method: 'PATCH', body: payload, auth: true }),
  });
}

export function useMySessions() {
  return useQuery({
    queryKey: ['users', 'me', 'sessions'],
    queryFn: () => apiRequest<SessionDto[]>('/users/me/sessions', { auth: true }),
  });
}

export function useRevokeMySession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/users/me/sessions/${id}`, { method: 'DELETE', auth: true }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users', 'me', 'sessions'] });
    },
  });
}
