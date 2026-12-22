'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { EVENT_TYPES, type EventType } from '@media-booking/shared';
import { EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { Modal } from '@/components/ui/modal';
import {
  useAdminCategories,
  useAdminServices,
  useCreateService,
  useDeleteService,
  useUpdateService,
} from '@/features/admin/api';
import { useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { formatVnd } from '@/lib/format';

export default function AdminServicesPage() {
  const { locale, t } = useI18n();
  const categoriesQuery = useAdminCategories();
  const servicesQuery = useAdminServices();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();

  const [openAdd, setOpenAdd] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<EventType>('WEDDING');
  const [basePriceVnd, setBasePriceVnd] = useState('4500000');
  const [bufferMinutes, setBufferMinutes] = useState('60');
  const [formError, setFormError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const chosenCatId = categoryId || categoriesQuery.data?.[0]?.id || '';
    if (!chosenCatId) {
      setFormError(t('admin.services.categoryRequiredError'));
      return;
    }
    try {
      await createService.mutateAsync({
        categoryId: chosenCatId,
        name: name.trim(),
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        eventTypes: [eventType],
        basePriceVnd: Number(basePriceVnd),
        depositPercent: 20,
        defaultDurationMinutes: 180,
        bufferBeforeMinutes: Number(bufferMinutes),
        bufferAfterMinutes: Number(bufferMinutes),
        deliverables: [],
        sortOrder: 10,
        isActive: true,
      });
      setName('');
      setShortDescription('');
      setDescription('');
      setOpenAdd(false);
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : t('admin.services.createError'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <span className="inline-block h-1 w-10 rounded-full bg-primary" aria-hidden="true" />
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-zinc-950">
            {t('admin.services.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">{t('admin.services.subtitle')}</p>
        </div>
        <Button onClick={() => setOpenAdd(true)}>
          <Plus className="h-4 w-4" />
          {t('admin.services.addService')}
        </Button>
      </div>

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
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-100/90 text-xs font-bold uppercase tracking-wider text-zinc-600">
                  <tr>
                    <th className="px-4 py-3.5">{t('admin.services.columns.name')}</th>
                    <th className="px-4 py-3.5">{t('admin.services.columns.category')}</th>
                    <th className="px-4 py-3.5">{t('admin.services.columns.price')}</th>
                    <th className="px-4 py-3.5">{t('admin.services.columns.buffer')}</th>
                    <th className="px-4 py-3.5">{t('admin.services.columns.status')}</th>
                    <th className="px-4 py-3.5 text-right">{t('admin.services.columns.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {servicesQuery.data.items.map((svc) => (
                    <tr key={svc.id} className="transition-colors hover:bg-red-50/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{svc.name}</p>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {svc.shortDescription}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {svc.category?.name ?? t('common.dash')}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary">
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
                            <Trash2 className="h-4 w-4 text-rose-600" />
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

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title={t('admin.services.modalTitle')}>
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="svcCat" required>
                {t('admin.services.categoryLabel')}
              </Label>
              <Select
                id="svcCat"
                value={categoryId || categoriesQuery.data?.[0]?.id || ''}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {(categoriesQuery.data ?? []).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="svcEventType" required>
                {t('admin.services.mainEventTypeLabel')}
              </Label>
              <Select
                id="svcEventType"
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {t(`eventTypes.${et}`)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="svcName" required>
              {t('admin.services.nameLabel')}
            </Label>
            <Input
              id="svcName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('admin.services.namePlaceholder')}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="svcPrice" required>
                {t('admin.services.priceLabel')}
              </Label>
              <Input
                id="svcPrice"
                type="number"
                min={0}
                step={100000}
                value={basePriceVnd}
                onChange={(e) => setBasePriceVnd(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="svcBuf" required>
                {t('admin.services.bufferLabel')}
              </Label>
              <Input
                id="svcBuf"
                type="number"
                min={0}
                max={360}
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="svcShort" required>
              {t('admin.services.shortDescLabel')}
            </Label>
            <Input
              id="svcShort"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="svcDesc" required>
              {t('admin.services.fullDescLabel')}
            </Label>
            <Textarea
              id="svcDesc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {formError ? <p className="text-xs text-destructive">{formError}</p> : null}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpenAdd(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={createService.isPending}>
              {createService.isPending ? t('common.creating') : t('admin.services.createButton')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
