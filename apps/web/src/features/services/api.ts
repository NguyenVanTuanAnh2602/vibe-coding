'use client';

import { useQuery } from '@tanstack/react-query';
import { apiPaginatedRequest, apiRequest } from '@/lib/api-client';
import type { ServiceCategoryDto, ServiceDto } from './types';

export function useServiceCategories() {
  return useQuery({
    queryKey: ['service-categories'],
    queryFn: () => apiRequest<ServiceCategoryDto[]>('/service-categories'),
  });
}

export function useServicesList(params: {
  page?: number;
  limit?: number;
  categorySlug?: string;
  eventType?: string;
  search?: string;
}) {
  const sp = new URLSearchParams();
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.categorySlug) sp.set('categorySlug', params.categorySlug);
  if (params.eventType) sp.set('eventType', params.eventType);
  if (params.search) sp.set('search', params.search);

  const queryString = sp.toString();

  return useQuery({
    queryKey: ['services', queryString],
    queryFn: () => apiPaginatedRequest<ServiceDto>(`/services${queryString ? `?${queryString}` : ''}`),
  });
}
