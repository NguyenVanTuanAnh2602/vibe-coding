'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { EVENT_TYPES } from '@media-booking/shared';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/form-controls';
import { useI18n } from '@/i18n';
import { useServiceCategories, useServicesList } from '../api';
import { ServiceCard } from './service-card';

export function ServicesCatalogClient({ initialEventType = '' }: { initialEventType?: string }) {
  const { t } = useI18n();
  const [categorySlug, setCategorySlug] = useState('');
  const [eventType, setEventType] = useState(initialEventType);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const categoriesQuery = useServiceCategories();
  const servicesQuery = useServicesList({
    page,
    limit: 9,
    categorySlug: categorySlug || undefined,
    eventType: eventType || undefined,
    search: search.trim() || undefined,
  });

  const resetFilters = () => {
    setCategorySlug('');
    setEventType('');
    setSearch('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-md shadow-zinc-950/5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2 lg:col-span-2">
          <Search
            className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-zinc-400"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={t('services.searchPlaceholder')}
            className="pl-10"
            aria-label={t('services.searchAria')}
          />
        </div>

        <Select
          value={categorySlug}
          onChange={(e) => {
            setCategorySlug(e.target.value);
            setPage(1);
          }}
          aria-label={t('services.categoryAria')}
        >
          <option value="">{t('services.allCategories')}</option>
          {(categoriesQuery.data ?? []).map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </Select>

        <Select
          value={eventType}
          onChange={(e) => {
            setEventType(e.target.value);
            setPage(1);
          }}
          aria-label={t('services.eventTypeAria')}
        >
          <option value="">{t('services.allEventTypes')}</option>
          {EVENT_TYPES.map((et) => (
            <option key={et} value={et}>
              {t(`eventTypes.${et}`)}
            </option>
          ))}
        </Select>
      </div>

      {servicesQuery.isLoading ? (
        <CardGridSkeleton count={6} />
      ) : servicesQuery.isError ? (
        <ErrorState
          message={servicesQuery.error.message}
          onRetry={() => void servicesQuery.refetch()}
        />
      ) : !servicesQuery.data || servicesQuery.data.items.length === 0 ? (
        <EmptyState
          title={t('services.emptyTitle')}
          description={t('services.emptyDescription')}
          action={
            <Button variant="outline" onClick={resetFilters}>
              {t('services.clearFilters')}
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {servicesQuery.data.items.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>

          {servicesQuery.data.pagination.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t('common.previousPage')}
              </Button>
              <span className="text-sm text-muted-foreground">
                {t('common.pageOf', {
                  page,
                  totalPages: servicesQuery.data.pagination.totalPages,
                })}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= servicesQuery.data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('common.nextPage')}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
