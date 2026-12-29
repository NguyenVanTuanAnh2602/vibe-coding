'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, Copy, Search } from 'lucide-react';
import {
  BOOKING_DEFAULTS,
  EVENT_TYPES,
  createGuestBookingSchema,
  type CreateGuestBookingInput,
  type EventType,
} from '@media-booking/shared';
import { ErrorState } from '@/components/feedback/states';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card, CardContent, Skeleton } from '@/components/ui/card';
import { FieldError, Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { useCheckWindowAvailability } from '@/features/availability/api';
import { BufferBar } from '@/features/availability/components/buffer-bar';
import { DayTimelineView } from '@/features/availability/components/day-timeline-view';
import { SolarLunarCalendar } from '@/features/availability/components/solar-lunar-calendar';
import { solarIsoDateToLunar } from '@/features/availability/utils/lunar-calendar';
import {
  addMinutesToTimeHHmm,
  buildIsoWithVnOffset,
  computeDurationMinutes,
  generateTimeOptions,
} from '@/features/availability/utils/time-buffer';
import { useServicesList } from '@/features/services/api';
import { translateValidationMessage, useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { webEnv } from '@/lib/env';
import {
  formatDurationMinutes,
  formatVnFullDateLabel,
  formatVnd,
  getTodayVnDateString,
  formatVnDateTimeRange,
} from '@/lib/format';
import { useCreateGuestBooking } from '../api';
import type { PublicBookingDto } from '../types';
import { rememberLookupPhone } from '../utils/lookup-handoff';
import { BookingStatusBadge } from './booking-status-badge';

function getTomorrowVnDateString(): string {
  const today = getTodayVnDateString();
  const [y, m, d] = today.split('-').map(Number);
  const next = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

/** A real calendar date (from the ?date= link) that is not in the past. */
function isBookableDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value &&
    value >= getTodayVnDateString()
  );
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function GuestBookingFlow({
  initialServiceId = '',
  initialDate = '',
}: {
  initialServiceId?: string;
  initialDate?: string;
}) {
  const { locale, t } = useI18n();
  const startDate = useMemo(
    () => (isBookableDate(initialDate) ? initialDate : getTomorrowVnDateString()),
    [initialDate],
  );
  const [initY, initM] = startDate.split('-').map(Number);

  const [calYear, setCalYear] = useState(initY ?? 2026);
  const [calMonth, setCalMonth] = useState(initM ?? 12);
  const [selectedDate, setSelectedDate] = useState(startDate);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('10:00');
  const [createdBooking, setCreatedBooking] = useState<PublicBookingDto | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Keep the same Idempotency-Key across double-clicks for the same payload snapshot
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());

  const servicesQuery = useServicesList({ page: 1, limit: 50 });
  const createBookingMutation = useCreateGuestBooking();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateGuestBookingInput>({
    resolver: zodResolver(createGuestBookingSchema),
    defaultValues: {
      serviceId: initialServiceId,
      eventType: 'WEDDING',
      serviceStartAt: buildIsoWithVnOffset(startDate, '08:00'),
      serviceEndAt: buildIsoWithVnOffset(startDate, '10:00'),
      contactName: '',
      contactPhone: '',
      contactEmail: '',
      eventLocationAddress: '',
      customerNote: '',
    },
  });

  const watchedServiceId = watch('serviceId');

  // Auto-select first active service when catalog finishes loading
  useEffect(() => {
    const items = servicesQuery.data?.items ?? [];
    if (!watchedServiceId && items.length > 0) {
      const preferred = items.find((s) => s.id === initialServiceId) ?? items[0];
      if (preferred) {
        setValue('serviceId', preferred.id);
        const firstEt = preferred.eventTypes[0] as EventType | undefined;
        if (firstEt) setValue('eventType', firstEt);
      }
    }
  }, [servicesQuery.data, watchedServiceId, initialServiceId, setValue]);

  const selectedService = useMemo(
    () => (servicesQuery.data?.items ?? []).find((s) => s.id === watchedServiceId),
    [servicesQuery.data, watchedServiceId],
  );

  const bufferBefore =
    selectedService?.bufferBeforeMinutes ?? BOOKING_DEFAULTS.BUFFER_BEFORE_MINUTES;
  const bufferAfter = selectedService?.bufferAfterMinutes ?? BOOKING_DEFAULTS.BUFFER_AFTER_MINUTES;

  const serviceStartAt = useMemo(
    () => buildIsoWithVnOffset(selectedDate, startTime),
    [selectedDate, startTime],
  );
  const serviceEndAt = useMemo(
    () => buildIsoWithVnOffset(selectedDate, endTime),
    [selectedDate, endTime],
  );

  // Sync hidden ISO datetime fields whenever date/start/end changes
  useEffect(() => {
    setValue('serviceStartAt', serviceStartAt, { shouldValidate: false });
    setValue('serviceEndAt', serviceEndAt, { shouldValidate: false });
    idempotencyKeyRef.current = generateIdempotencyKey();
  }, [serviceStartAt, serviceEndAt, setValue]);

  const durationMinutes = computeDurationMinutes(startTime, endTime);
  const isTimeRangeValid =
    durationMinutes >= BOOKING_DEFAULTS.MIN_DURATION_MINUTES &&
    durationMinutes <= BOOKING_DEFAULTS.MAX_DURATION_MINUTES;

  const blockedStartPreview = addMinutesToTimeHHmm(startTime, -bufferBefore);
  const blockedEndPreview = addMinutesToTimeHHmm(endTime, bufferAfter);

  const availabilityCheck = useCheckWindowAvailability({
    serviceId: watchedServiceId,
    serviceStartAt,
    serviceEndAt,
    enabled: Boolean(watchedServiceId) && isTimeRangeValid,
  });

  const timeOptions = useMemo(() => generateTimeOptions('05:00', '23:00', 30), []);
  const selectedLunar = useMemo(
    () => solarIsoDateToLunar(selectedDate, locale),
    [selectedDate, locale],
  );

  const onSubmit = async (data: CreateGuestBookingInput) => {
    try {
      const booking = await createBookingMutation.mutateAsync({
        payload: data,
        idempotencyKey: idempotencyKeyRef.current,
      });
      setCreatedBooking(booking);
      window.scrollTo({ top: 0 });
      idempotencyKeyRef.current = generateIdempotencyKey();
    } catch {
      // Error surfaced via createBookingMutation.error
    }
  };

  if (createdBooking) {
    const copyCode = async () => {
      try {
        await navigator.clipboard.writeText(createdBooking.bookingCode);
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      } catch {
        // Ignore clipboard errors in restricted browsers
      }
    };

    return (
      <Card className="mx-auto max-w-2xl overflow-hidden">
        <div className="px-5 pt-8 sm:px-8 sm:pt-10">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
          <h2 className="mt-4 text-3xl font-bold tracking-tight">{t('booking.success.title')}</h2>
          <p className="mt-2 leading-relaxed text-zinc-600">
            {t('booking.success.descriptionBefore', {
              hotline: webEnv.NEXT_PUBLIC_STUDIO_HOTLINE,
            })}{' '}
            <strong className="font-semibold text-zinc-950">{createdBooking.contactPhone}</strong>{' '}
            {t('booking.success.descriptionAfter')}
          </p>
        </div>

        <CardContent className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-100 p-4 sm:p-5">
            <div>
              <p className="text-sm text-zinc-600">{t('booking.success.codeLabel')}</p>
              <p className="mt-0.5 font-mono text-2xl font-bold tracking-wide text-zinc-950 sm:text-3xl">
                {createdBooking.bookingCode}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <BookingStatusBadge status={createdBooking.status} />
              <Button variant="outline" size="sm" onClick={() => void copyCode()}>
                <Copy className="h-3.5 w-3.5" />
                {copiedCode ? t('booking.success.copied') : t('booking.success.copyCode')}
              </Button>
            </div>
          </div>

          <dl className="grid gap-x-6 gap-y-5 text-[15px] sm:grid-cols-2">
            <div>
              <dt className="text-sm text-zinc-600">{t('booking.success.serviceLabel')}</dt>
              <dd className="mt-0.5 font-semibold text-zinc-950">{createdBooking.service.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-600">{t('booking.success.referencePrice')}</dt>
              <dd className="mt-0.5 font-semibold text-zinc-950">
                {formatVnd(createdBooking.quotedPriceVnd, locale)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-600">{t('booking.success.actualEventTime')}</dt>
              <dd className="mt-0.5 font-semibold text-zinc-900">
                {formatVnDateTimeRange(createdBooking.serviceStartAt, createdBooking.serviceEndAt)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-600">
                {t('booking.success.blockedCrewWindow', {
                  bufferMinutes: createdBooking.bufferBeforeMinutes,
                })}
              </dt>
              <dd className="mt-0.5 font-medium text-zinc-600">
                {formatVnDateTimeRange(createdBooking.blockedStartAt, createdBooking.blockedEndAt)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm text-zinc-600">{t('booking.success.addressLabel')}</dt>
              <dd className="mt-0.5 font-semibold text-zinc-900">
                {createdBooking.eventLocationAddress}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/booking/lookup?code=${encodeURIComponent(createdBooking.bookingCode)}`}
              onClick={() =>
                rememberLookupPhone(createdBooking.bookingCode, createdBooking.contactPhone)
              }
              className={buttonClasses({ className: 'flex-1' })}
            >
              <Search className="h-4 w-4" />
              {t('booking.success.lookupButton')}
            </Link>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setCreatedBooking(null);
                createBookingMutation.reset();
              }}
            >
              {t('booking.success.bookAnother')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* Left Column: Calendar + Day Timeline */}
      <div className="space-y-6 lg:col-span-7">
        <SolarLunarCalendar
          year={calYear}
          month={calMonth}
          selectedDate={selectedDate}
          serviceId={watchedServiceId || undefined}
          onMonthChange={(y, m) => {
            setCalYear(y);
            setCalMonth(m);
          }}
          onSelectDate={(iso) => setSelectedDate(iso)}
        />

        <DayTimelineView date={selectedDate} serviceId={watchedServiceId || undefined} />
      </div>

      {/* Right Column: Service, Custom Time Picker (+1h Buffer Preview) & Mandatory Guest Form */}
      <div className="lg:col-span-5">
        <Card>
          <div className="px-5 pt-5 sm:px-6 sm:pt-6">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              {t('booking.formTitle')}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              {t('booking.selectedDateLabel')}{' '}
              <strong className="font-semibold text-zinc-950">
                {formatVnFullDateLabel(selectedDate, locale)}
              </strong>
              <br />
              {selectedLunar.fullLabel}
            </p>
          </div>

          <CardContent className="pt-5 sm:px-6 sm:pb-6">
            {servicesQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            ) : servicesQuery.isError ? (
              <ErrorState
                message={servicesQuery.error.message}
                onRetry={() => void servicesQuery.refetch()}
              />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
                {/* Service & Event Type */}
                <div>
                  <Label htmlFor="serviceId" required>
                    {t('booking.serviceLabel')}
                  </Label>
                  <Select
                    id="serviceId"
                    {...register('serviceId', {
                      onChange: () => {
                        idempotencyKeyRef.current = generateIdempotencyKey();
                      },
                    })}
                  >
                    {(servicesQuery.data?.items ?? []).map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.name} — {formatVnd(svc.basePriceVnd, locale)}
                      </option>
                    ))}
                  </Select>
                  <FieldError
                    id="serviceId-error"
                    message={
                      errors.serviceId && translateValidationMessage(t, errors.serviceId.message)
                    }
                  />
                </div>

                <div>
                  <Label htmlFor="eventType" required>
                    {t('booking.eventTypeLabel')}
                  </Label>
                  <Select id="eventType" {...register('eventType')}>
                    {EVENT_TYPES.map((et) => (
                      <option key={et} value={et}>
                        {t(`eventTypes.${et}`)}
                      </option>
                    ))}
                  </Select>
                </div>

                {/* Custom Start & End Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="startTime" required>
                      {t('booking.startTimeLabel')}
                    </Label>
                    <Select
                      id="startTime"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    >
                      {timeOptions.slice(0, -1).map((tOpt) => (
                        <option key={tOpt} value={tOpt}>
                          {tOpt}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="endTime" required>
                      {t('booking.endTimeLabel')}
                    </Label>
                    <Select
                      id="endTime"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    >
                      {timeOptions.slice(1).map((tOpt) => (
                        <option key={tOpt} value={tOpt}>
                          {tOpt}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                {/* Buffer ±1h Preview & Live Availability Badge */}
                <div className="space-y-3 rounded-xl bg-zinc-100 p-4 text-sm">
                  {isTimeRangeValid ? (
                    <BufferBar
                      startTime={startTime}
                      endTime={endTime}
                      bufferBefore={bufferBefore}
                      bufferAfter={bufferAfter}
                    />
                  ) : null}
                  <p className="text-[13px] leading-relaxed text-zinc-600">
                    {t('booking.blockedCrewSchedule', {
                      bufferMinutes: bufferBefore,
                    })}{' '}
                    <strong className="font-semibold text-zinc-950">
                      {blockedStartPreview.hhmm}
                      {blockedStartPreview.dayShift < 0 ? t('booking.prevDay') : ''} –{' '}
                      {blockedEndPreview.hhmm}
                      {blockedEndPreview.dayShift > 0 ? t('booking.nextDay') : ''}
                    </strong>
                    {isTimeRangeValid
                      ? `, ${t('booking.actualWorkSchedule')} ${formatDurationMinutes(durationMinutes, locale)}.`
                      : ''}
                  </p>

                  {!isTimeRangeValid ? (
                    <p className="flex items-center gap-1.5 font-medium text-destructive">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {t('booking.minDurationError', {
                        minMinutes: BOOKING_DEFAULTS.MIN_DURATION_MINUTES,
                      })}
                    </p>
                  ) : availabilityCheck.isFetching ? (
                    <p className="text-zinc-600">{t('booking.checkingCrews')}</p>
                  ) : availabilityCheck.data ? (
                    availabilityCheck.data.available ? (
                      <p className="flex items-center gap-1.5 font-semibold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        {t('booking.availableCrews', {
                          remaining: availabilityCheck.data.remainingCrews,
                          total: availabilityCheck.data.totalCrews,
                        })}
                      </p>
                    ) : (
                      <p className="flex items-start gap-1.5 font-medium text-destructive">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{availabilityCheck.data.reasonMessage}</span>
                      </p>
                    )
                  ) : null}
                </div>

                {/* Mandatory Guest Information */}
                <div className="space-y-4 border-t border-zinc-200 pt-5">
                  <h3 className="text-base font-semibold">{t('booking.cskhInfoHeading')}</h3>

                  <div>
                    <Label htmlFor="contactName" required>
                      {t('booking.contactNameLabel')}
                    </Label>
                    <Input
                      id="contactName"
                      autoComplete="name"
                      placeholder={t('booking.contactNamePlaceholder')}
                      aria-invalid={Boolean(errors.contactName)}
                      aria-describedby={errors.contactName ? 'contactName-error' : undefined}
                      {...register('contactName')}
                    />
                    <FieldError
                      id="contactName-error"
                      message={
                        errors.contactName &&
                        translateValidationMessage(t, errors.contactName.message)
                      }
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="contactPhone" required>
                        {t('booking.contactPhoneLabel')}
                      </Label>
                      <Input
                        id="contactPhone"
                        autoComplete="tel"
                        type="tel"
                        placeholder={t('booking.contactPhonePlaceholder')}
                        aria-invalid={Boolean(errors.contactPhone)}
                        aria-describedby={errors.contactPhone ? 'contactPhone-error' : undefined}
                        {...register('contactPhone')}
                      />
                      <FieldError
                        id="contactPhone-error"
                        message={
                          errors.contactPhone &&
                          translateValidationMessage(t, errors.contactPhone.message)
                        }
                      />
                    </div>

                    <div>
                      <Label htmlFor="contactEmail">{t('booking.contactEmailLabel')}</Label>
                      <Input
                        id="contactEmail"
                        autoComplete="email"
                        type="email"
                        placeholder={t('booking.contactEmailPlaceholder')}
                        aria-invalid={Boolean(errors.contactEmail)}
                        aria-describedby={errors.contactEmail ? 'contactEmail-error' : undefined}
                        {...register('contactEmail')}
                      />
                      <FieldError
                        id="contactEmail-error"
                        message={
                          errors.contactEmail &&
                          translateValidationMessage(t, errors.contactEmail.message)
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="eventLocationAddress" required>
                      {t('booking.addressLabel')}
                    </Label>
                    <Input
                      id="eventLocationAddress"
                      autoComplete="street-address"
                      placeholder={t('booking.addressPlaceholder')}
                      aria-invalid={Boolean(errors.eventLocationAddress)}
                      aria-describedby={
                        errors.eventLocationAddress ? 'eventLocationAddress-error' : undefined
                      }
                      {...register('eventLocationAddress')}
                    />
                    <FieldError
                      id="eventLocationAddress-error"
                      message={
                        errors.eventLocationAddress &&
                        translateValidationMessage(t, errors.eventLocationAddress.message)
                      }
                    />
                  </div>

                  <div>
                    <Label htmlFor="customerNote" required>
                      {t('booking.customerNoteLabel')}
                    </Label>
                    <Textarea
                      id="customerNote"
                      placeholder={t('booking.customerNotePlaceholder')}
                      aria-invalid={Boolean(errors.customerNote)}
                      aria-describedby={errors.customerNote ? 'customerNote-error' : undefined}
                      {...register('customerNote')}
                    />
                    <FieldError
                      id="customerNote-error"
                      message={
                        errors.customerNote &&
                        translateValidationMessage(t, errors.customerNote.message)
                      }
                    />
                  </div>
                </div>

                {createBookingMutation.isError ? (
                  <div role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
                    {createBookingMutation.error instanceof ApiClientError
                      ? createBookingMutation.error.message
                      : t('booking.submitFallbackError')}
                  </div>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={
                    createBookingMutation.isPending ||
                    !isTimeRangeValid ||
                    availabilityCheck.data?.available === false
                  }
                >
                  {createBookingMutation.isPending
                    ? t('booking.submitting')
                    : t('booking.submitButton')}
                </Button>

                <p className="text-[13px] leading-relaxed text-zinc-600">
                  {t('booking.postSubmitInfo')}
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
