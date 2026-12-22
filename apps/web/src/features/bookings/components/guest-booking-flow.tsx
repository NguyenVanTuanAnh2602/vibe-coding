'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  Info,
  PhoneCall,
  Search,
  Send,
} from 'lucide-react';
import {
  BOOKING_DEFAULTS,
  EVENT_TYPES,
  createGuestBookingSchema,
  type CreateGuestBookingInput,
  type EventType,
} from '@media-booking/shared';
import { ErrorState } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardContent, Skeleton } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/form-controls';
import { useCheckWindowAvailability } from '@/features/availability/api';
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
  formatVnDateTime,
  formatVnFullDateLabel,
  formatVnd,
  getTodayVnDateString,
} from '@/lib/format';
import { useCreateGuestBooking } from '../api';
import type { PublicBookingDto } from '../types';
import { BookingStatusBadge } from './booking-status-badge';

function getTomorrowVnDateString(): string {
  const today = getTodayVnDateString();
  const [y, m, d] = today.split('-').map(Number);
  const next = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, (d ?? 1) + 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-${String(next.getUTCDate()).padStart(2, '0')}`;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function GuestBookingFlow({ initialServiceId = '' }: { initialServiceId?: string }) {
  const { locale, t } = useI18n();
  const tomorrow = useMemo(() => getTomorrowVnDateString(), []);
  const [initY, initM] = tomorrow.split('-').map(Number);

  const [calYear, setCalYear] = useState(initY ?? 2026);
  const [calMonth, setCalMonth] = useState(initM ?? 12);
  const [selectedDate, setSelectedDate] = useState(tomorrow);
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
      serviceStartAt: buildIsoWithVnOffset(tomorrow, '08:00'),
      serviceEndAt: buildIsoWithVnOffset(tomorrow, '10:00'),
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
      const preferred =
        items.find((s) => s.id === initialServiceId) ?? items[0];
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

  const bufferBefore = selectedService?.bufferBeforeMinutes ?? BOOKING_DEFAULTS.BUFFER_BEFORE_MINUTES;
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
      <Card className="mx-auto max-w-2xl overflow-hidden border-zinc-200 shadow-lg">
        <div className="studio-banner-bg border-b border-zinc-800 px-6 py-8 text-center text-white sm:px-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-lg shadow-primary/30">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-white">{t('booking.success.title')}</h2>
          <p className="mt-2 text-sm text-zinc-300">
            {t('booking.success.descriptionBefore', {
              hotline: webEnv.NEXT_PUBLIC_STUDIO_HOTLINE,
            })}{' '}
            <strong className="font-mono text-white">{createdBooking.contactPhone}</strong>{' '}
            {t('booking.success.descriptionAfter')}
          </p>
        </div>

        <CardContent className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50/50 p-4">
            <div>
              <p className="text-xs font-semibold text-zinc-600">{t('booking.success.codeLabel')}</p>
              <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-wider text-primary">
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

          <dl className="grid gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-zinc-500">{t('booking.success.serviceLabel')}</dt>
              <dd className="mt-0.5 font-bold text-zinc-950">{createdBooking.service.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500">
                {t('booking.success.referencePrice')}
              </dt>
              <dd className="mt-0.5 font-mono font-bold text-primary">
                {formatVnd(createdBooking.quotedPriceVnd, locale)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500">
                {t('booking.success.actualEventTime')}
              </dt>
              <dd className="mt-0.5 font-semibold text-zinc-900">
                {formatVnDateTime(createdBooking.serviceStartAt)} →{' '}
                {formatVnDateTime(createdBooking.serviceEndAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500">
                {t('booking.success.blockedCrewWindow', {
                  bufferMinutes: createdBooking.bufferBeforeMinutes,
                })}
              </dt>
              <dd className="mt-0.5 font-medium text-zinc-600">
                {formatVnDateTime(createdBooking.blockedStartAt)} →{' '}
                {formatVnDateTime(createdBooking.blockedEndAt)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-zinc-500">{t('booking.success.addressLabel')}</dt>
              <dd className="mt-0.5 font-semibold text-zinc-900">{createdBooking.eventLocationAddress}</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/booking/lookup?code=${encodeURIComponent(createdBooking.bookingCode)}&phone=${encodeURIComponent(createdBooking.contactPhone)}`}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-sm shadow-primary/25 transition-colors hover:bg-red-700"
            >
              <Search className="h-4 w-4" />
              {t('booking.success.lookupButton')}
            </Link>
            <Button
              variant="outline"
              className="h-11 flex-1"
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
    <div className="grid gap-6 lg:grid-cols-12">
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
        <Card className="sticky top-20 overflow-hidden shadow-md">
          <div className="border-b border-zinc-800 border-t-2 border-t-primary bg-zinc-950 px-6 py-4 text-white">
            <h2 className="text-lg font-bold tracking-tight text-white">
              {t('booking.formTitle')}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {t('booking.selectedDateLabel')}{' '}
              <strong className="text-white">
                {formatVnFullDateLabel(selectedDate, locale)}
              </strong>{' '}
              <span className="text-red-300">({selectedLunar.fullLabel})</span>
            </p>
          </div>

          <CardContent className="pt-5">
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
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-4"
                noValidate
              >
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
                  {errors.serviceId ? (
                    <p className="mt-1 text-xs text-destructive">
                      {translateValidationMessage(t, errors.serviceId.message)}
                    </p>
                  ) : null}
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
                <div className="space-y-2.5 rounded-xl border border-zinc-200 border-l-4 border-l-primary bg-zinc-100/80 p-3.5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <div className="space-y-1">
                      <p className="font-semibold text-zinc-900">
                        {t('booking.actualWorkSchedule')}{' '}
                        <span className="font-mono">
                          {startTime} – {endTime}
                        </span>
                        {isTimeRangeValid
                          ? ` (${formatDurationMinutes(durationMinutes, locale)})`
                          : ''}
                      </p>
                      <p className="text-zinc-600">
                        {t('booking.blockedCrewSchedule', { bufferMinutes: bufferBefore })}{' '}
                        <strong className="font-mono text-primary">
                          {blockedStartPreview.hhmm}
                          {blockedStartPreview.dayShift < 0 ? t('booking.prevDay') : ''} –{' '}
                          {blockedEndPreview.hhmm}
                          {blockedEndPreview.dayShift > 0 ? t('booking.nextDay') : ''}
                        </strong>
                      </p>
                    </div>
                  </div>

                  {!isTimeRangeValid ? (
                    <p className="flex items-center gap-1.5 font-medium text-rose-600">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      {t('booking.minDurationError', {
                        minMinutes: BOOKING_DEFAULTS.MIN_DURATION_MINUTES,
                      })}
                    </p>
                  ) : availabilityCheck.isFetching ? (
                    <Badge variant="muted">{t('booking.checkingCrews')}</Badge>
                  ) : availabilityCheck.data ? (
                    availabilityCheck.data.available ? (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('booking.availableCrews', {
                          remaining: availabilityCheck.data.remainingCrews,
                          total: availabilityCheck.data.totalCrews,
                        })}
                      </Badge>
                    ) : (
                      <p className="flex items-start gap-1.5 font-medium text-rose-600">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{availabilityCheck.data.reasonMessage}</span>
                      </p>
                    )
                  ) : null}
                </div>

                {/* Mandatory Guest Information */}
                <div className="space-y-3 border-t border-border pt-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <PhoneCall className="h-3.5 w-3.5 text-primary" />
                    {t('booking.cskhInfoHeading')}
                  </p>

                  <div>
                    <Label htmlFor="contactName" required>
                      {t('booking.contactNameLabel')}
                    </Label>
                    <Input
                      id="contactName"
                      placeholder={t('booking.contactNamePlaceholder')}
                      {...register('contactName')}
                    />
                    {errors.contactName ? (
                      <p className="mt-1 text-xs text-destructive">
                        {translateValidationMessage(t, errors.contactName.message)}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="contactPhone" required>
                        {t('booking.contactPhoneLabel')}
                      </Label>
                      <Input
                        id="contactPhone"
                        type="tel"
                        placeholder={t('booking.contactPhonePlaceholder')}
                        {...register('contactPhone')}
                      />
                      {errors.contactPhone ? (
                        <p className="mt-1 text-xs text-destructive">
                          {translateValidationMessage(t, errors.contactPhone.message)}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <Label htmlFor="contactEmail">{t('booking.contactEmailLabel')}</Label>
                      <Input
                        id="contactEmail"
                        type="email"
                        placeholder={t('booking.contactEmailPlaceholder')}
                        {...register('contactEmail')}
                      />
                      {errors.contactEmail ? (
                        <p className="mt-1 text-xs text-destructive">
                          {translateValidationMessage(t, errors.contactEmail.message)}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="eventLocationAddress" required>
                      {t('booking.addressLabel')}
                    </Label>
                    <Input
                      id="eventLocationAddress"
                      placeholder={t('booking.addressPlaceholder')}
                      {...register('eventLocationAddress')}
                    />
                    {errors.eventLocationAddress ? (
                      <p className="mt-1 text-xs text-destructive">
                        {translateValidationMessage(t, errors.eventLocationAddress.message)}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <Label htmlFor="customerNote" required>
                      {t('booking.customerNoteLabel')}
                    </Label>
                    <Textarea
                      id="customerNote"
                      placeholder={t('booking.customerNotePlaceholder')}
                      {...register('customerNote')}
                    />
                    {errors.customerNote ? (
                      <p className="mt-1 text-xs text-destructive">
                        {translateValidationMessage(t, errors.customerNote.message)}
                      </p>
                    ) : null}
                  </div>
                </div>

                {createBookingMutation.isError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
                  >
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
                  <Send className="h-4 w-4" />
                  {createBookingMutation.isPending
                    ? t('booking.submitting')
                    : t('booking.submitButton')}
                </Button>

                <p className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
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
