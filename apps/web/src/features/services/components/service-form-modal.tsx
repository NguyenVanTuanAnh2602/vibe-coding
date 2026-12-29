'use client';

import { useState } from 'react';
import { EVENT_TYPES, type EventType } from '@media-booking/shared';
import { Button } from '@/components/ui/button';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { Modal } from '@/components/ui/modal';
import { useCreateService, useUpdateService } from '@/features/admin/api';
import { useI18n, type MessageKey } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import type { ServiceCategoryDto, ServiceDto } from '../types';
import {
  NEW_SERVICE_FORM,
  parseServiceForm,
  serviceToFormValues,
  type ServiceFormField,
  type ServiceFormValues,
} from '../utils/service-form';
import { ServiceImage } from './service-image';

const FIELD_ERROR_KEYS: Record<ServiceFormField, MessageKey> = {
  categoryId: 'admin.services.fieldErrors.categoryId',
  name: 'admin.services.fieldErrors.name',
  eventTypes: 'admin.services.fieldErrors.eventTypes',
  basePriceVnd: 'admin.services.fieldErrors.basePriceVnd',
  depositPercent: 'admin.services.fieldErrors.depositPercent',
  defaultDurationMinutes: 'admin.services.fieldErrors.defaultDurationMinutes',
  bufferBeforeMinutes: 'admin.services.fieldErrors.bufferBeforeMinutes',
  bufferAfterMinutes: 'admin.services.fieldErrors.bufferAfterMinutes',
  shortDescription: 'admin.services.fieldErrors.shortDescription',
  description: 'admin.services.fieldErrors.description',
  deliverables: 'admin.services.fieldErrors.deliverables',
  thumbnailUrl: 'admin.services.fieldErrors.thumbnailUrl',
};

/** Creates a service, or edits `service` when given. Mount it only while open so the form resets. */
export function ServiceFormModal({
  service,
  categories,
  onClose,
}: {
  service: ServiceDto | null;
  categories: ServiceCategoryDto[];
  onClose: () => void;
}) {
  const { t } = useI18n();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const [values, setValues] = useState<ServiceFormValues>(() =>
    service
      ? serviceToFormValues(service)
      : { ...NEW_SERVICE_FORM, categoryId: categories[0]?.id ?? '' },
  );
  const [errors, setErrors] = useState<string[]>([]);
  const isPending = createService.isPending || updateService.isPending;

  const setField = <K extends ServiceFormField>(field: K, value: ServiceFormValues[K]) =>
    setValues((v) => ({ ...v, [field]: value }));

  const toggleEventType = (eventType: EventType, checked: boolean) =>
    setField(
      'eventTypes',
      checked
        ? [...values.eventTypes, eventType]
        : values.eventTypes.filter((et) => et !== eventType),
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = parseServiceForm(values);
    if (!result.ok) {
      setErrors(result.invalidFields.map((field) => t(FIELD_ERROR_KEYS[field])));
      return;
    }
    setErrors([]);
    try {
      if (service) {
        await updateService.mutateAsync({
          id: service.id,
          payload: result.payload,
        });
      } else {
        await createService.mutateAsync({
          ...result.payload,
          sortOrder: 10,
          isActive: true,
        });
      }
      onClose();
    } catch (err) {
      setErrors([
        err instanceof ApiClientError
          ? err.message
          : t(service ? 'admin.services.updateError' : 'admin.services.createError'),
      ]);
    }
  };

  const numberField = (
    id: string,
    field:
      | 'basePriceVnd'
      | 'depositPercent'
      | 'defaultDurationMinutes'
      | 'bufferBeforeMinutes'
      | 'bufferAfterMinutes',
    labelKey: MessageKey,
    step: number,
  ) => (
    <div>
      <Label htmlFor={id} required>
        {t(labelKey)}
      </Label>
      <Input
        id={id}
        type="number"
        min={0}
        step={step}
        value={values[field]}
        onChange={(e) => setField(field, e.target.value)}
      />
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={t(service ? 'admin.services.editModalTitle' : 'admin.services.modalTitle')}
      description={service ? t('admin.services.editHint') : undefined}
      maxWidthClass="max-w-2xl"
    >
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="svcName" required>
              {t('admin.services.nameLabel')}
            </Label>
            <Input
              id="svcName"
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder={t('admin.services.namePlaceholder')}
            />
          </div>
          <div>
            <Label htmlFor="svcCat" required>
              {t('admin.services.categoryLabel')}
            </Label>
            <Select
              id="svcCat"
              value={values.categoryId}
              onChange={(e) => setField('categoryId', e.target.value)}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-zinc-800">
            {t('admin.services.eventTypesLabel')}
            <span className="ml-1 text-primary" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {EVENT_TYPES.map((et) => (
              <label key={et} className="inline-flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-zinc-900"
                  checked={values.eventTypes.includes(et)}
                  onChange={(e) => toggleEventType(et, e.target.checked)}
                />
                {t(`eventTypes.${et}`)}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-3">
          {numberField('svcPrice', 'basePriceVnd', 'admin.services.priceLabel', 100000)}
          {numberField('svcDeposit', 'depositPercent', 'admin.services.depositLabel', 5)}
          {numberField('svcDuration', 'defaultDurationMinutes', 'admin.services.durationLabel', 30)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {numberField(
            'svcBufBefore',
            'bufferBeforeMinutes',
            'admin.services.bufferBeforeLabel',
            15,
          )}
          {numberField('svcBufAfter', 'bufferAfterMinutes', 'admin.services.bufferAfterLabel', 15)}
        </div>

        <div>
          <Label htmlFor="svcShort" required>
            {t('admin.services.shortDescLabel')}
          </Label>
          <Input
            id="svcShort"
            value={values.shortDescription}
            onChange={(e) => setField('shortDescription', e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="svcDesc" required>
            {t('admin.services.fullDescLabel')}
          </Label>
          <Textarea
            id="svcDesc"
            value={values.description}
            onChange={(e) => setField('description', e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="svcDeliverables">{t('admin.services.deliverablesLabel')}</Label>
          <Textarea
            id="svcDeliverables"
            value={values.deliverables}
            onChange={(e) => setField('deliverables', e.target.value)}
          />
        </div>

        <div className="grid items-start gap-3 sm:grid-cols-[1fr_160px]">
          <div>
            <Label htmlFor="svcImage">{t('admin.services.imageLabel')}</Label>
            <Input
              id="svcImage"
              type="url"
              value={values.thumbnailUrl}
              onChange={(e) => setField('thumbnailUrl', e.target.value)}
              placeholder="https://..."
            />
            <p className="mt-1.5 text-xs text-muted-foreground">{t('admin.services.imageHint')}</p>
          </div>
          {values.thumbnailUrl.trim() ? (
            <ServiceImage
              src={values.thumbnailUrl.trim()}
              alt={t('admin.services.imagePreviewAlt')}
              className="aspect-video w-full rounded-xl border border-zinc-200"
              fallback={
                <p className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-red-300 p-2 text-center text-xs text-red-700">
                  {t('admin.services.imageLoadError')}
                </p>
              }
            />
          ) : null}
        </div>

        {errors.length > 0 ? (
          <ul role="alert" className="space-y-1 text-sm text-destructive">
            {errors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={isPending}>
            {service
              ? t(isPending ? 'common.saving' : 'admin.services.saveButton')
              : t(isPending ? 'common.creating' : 'admin.services.createButton')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
