'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { AdminPageHeader } from '@/components/layout/admin-page-header';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/card';
import {
  useAdminCategories,
  useAdminServices,
  useDeleteService,
  useUpdateService,
} from '@/features/admin/api';
import { ServiceFormModal } from '@/features/services/components/service-form-modal';
import { ServiceImage } from '@/features/services/components/service-image';
import type { ServiceDto } from '@/features/services/types';
import { useI18n } from '@/i18n';
import { formatVnd } from '@/lib/format';

export default function AdminServicesPage() {
  const { locale, t } = useI18n();
  const categoriesQuery = useAdminCategories();
  const servicesQuery = useAdminServices();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();

  // null = closed, 'new' = add form, otherwise the service being edited
  const [formTarget, setFormTarget] = useState<ServiceDto | 'new' | null>(null);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t('admin.services.title')}
        subtitle={t('admin.services.subtitle')}
        action={
          <Button onClick={() => setFormTarget('new')} disabled={!categoriesQuery.data}>
            <Plus className="h-4 w-4" />
            {t('admin.services.addService')}
          </Button>
        }
      />

      {servicesQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : servicesQuery.isError ? (
        <ErrorState
          message={servicesQuery.error.message}
          onRetry={() => void servicesQuery.refetch()}
        />
      ) : !servicesQuery.data || servicesQuery.data.items.length === 0 ? (
        <EmptyState title={t('admin.services.emptyTitle')} />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 sm:p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-zinc-200 text-[13px] text-zinc-600">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.services.columns.name')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.services.columns.category')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.services.columns.price')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.services.columns.buffer')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">
                      {t('admin.services.columns.status')}
                    </th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium text-right">
                      {t('admin.services.columns.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {servicesQuery.data.items.map((svc) => (
                    <tr key={svc.id} className="transition-colors hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ServiceImage
                            src={svc.thumbnailUrl}
                            alt=""
                            className="h-12 w-16 shrink-0 rounded-lg"
                          />
                          <div>
                            <p className="font-medium">{svc.name}</p>
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {svc.shortDescription}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {svc.category?.name ?? t('common.dash')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold">
                        {formatVnd(svc.basePriceVnd, locale)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {t('admin.services.bufferFormat', {
                          before: svc.bufferBeforeMinutes,
                          after: svc.bufferAfterMinutes,
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={svc.isActive ? 'success' : 'muted'}>
                          {svc.isActive
                            ? t('admin.services.statusVisible')
                            : t('admin.services.statusHidden')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => setFormTarget(svc)}>
                            <Pencil className="h-3.5 w-3.5" />
                            {t('admin.services.editAction')}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              updateService.mutate({
                                id: svc.id,
                                payload: { isActive: !svc.isActive },
                              })
                            }
                          >
                            {svc.isActive
                              ? t('admin.services.hideAction')
                              : t('admin.services.showAction')}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t('admin.services.deleteAria')}
                            onClick={() => deleteService.mutate(svc.id)}
                          >
                            <Trash2 className="h-4 w-4 text-zinc-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {formTarget ? (
        <ServiceFormModal
          service={formTarget === 'new' ? null : formTarget}
          categories={categoriesQuery.data ?? []}
          onClose={() => setFormTarget(null)}
        />
      ) : null}
    </div>
  );
}
