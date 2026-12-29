'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { lookupBookingSchema, type LookupBookingInput } from '@media-booking/shared';
import { ErrorState } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { FieldError, Input, Label } from '@/components/ui/form-controls';
import { translateValidationMessage, useI18n } from '@/i18n';
import { formatVnDateTime, formatVnd, formatVnDateTimeRange } from '@/lib/format';
import { useLookupGuestBooking } from '../api';
import { recallLookupPhone } from '../utils/lookup-handoff';
import { BookingStatusBadge } from './booking-status-badge';

export function BookingLookupClient({ initialCode = '' }: { initialCode?: string }) {
  const { locale, t } = useI18n();
  const lookupMutation = useLookupGuestBooking();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LookupBookingInput>({
    resolver: zodResolver(lookupBookingSchema),
    defaultValues: {
      bookingCode: initialCode,
      contactPhone: '',
    },
  });

  useEffect(() => {
    const bookingCode = initialCode.toUpperCase();
    const contactPhone = recallLookupPhone(bookingCode);
    if (contactPhone) {
      setValue('contactPhone', contactPhone);
      lookupMutation.mutate({ bookingCode, contactPhone });
    }
  }, []);

  const onSubmit = (data: LookupBookingInput) => {
    lookupMutation.mutate(data);
  };

  const booking = lookupMutation.data;

  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
            <div>
              <Label htmlFor="bookingCode" required>
                {t('lookup.bookingCodeLabel')}
              </Label>
              <Input
                id="bookingCode"
                placeholder={t('lookup.bookingCodePlaceholder')}
                className="font-mono uppercase placeholder:normal-case"
                aria-invalid={Boolean(errors.bookingCode)}
                aria-describedby={errors.bookingCode ? 'bookingCode-error' : undefined}
                {...register('bookingCode')}
              />
              <FieldError
                id="bookingCode-error"
                message={
                  errors.bookingCode && translateValidationMessage(t, errors.bookingCode.message)
                }
              />
            </div>

            <div>
              <Label htmlFor="contactPhone" required>
                {t('lookup.phoneLabel')}
              </Label>
              <Input
                id="contactPhone"
                type="tel"
                placeholder={t('lookup.phonePlaceholder')}
                aria-invalid={Boolean(errors.contactPhone)}
                aria-describedby={errors.contactPhone ? 'contactPhone-error' : undefined}
                {...register('contactPhone')}
              />
              <FieldError
                id="contactPhone-error"
                message={
                  errors.contactPhone && translateValidationMessage(t, errors.contactPhone.message)
                }
              />
            </div>

            <div className="sm:col-span-2">
              <Button
                type="submit"
                className="w-full sm:w-auto"
                disabled={lookupMutation.isPending}
              >
                <Search className="h-4 w-4" />
                {lookupMutation.isPending ? t('lookup.searching') : t('lookup.searchButton')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {lookupMutation.isError ? (
        <ErrorState title={t('lookup.notFoundTitle')} message={lookupMutation.error.message} />
      ) : null}

      {booking ? (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-5 py-5 sm:px-6">
            <div>
              <p className="text-sm text-zinc-600">{t('lookup.codeLabel')}</p>
              <p className="font-mono text-2xl font-bold tracking-wide">{booking.bookingCode}</p>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>

          <CardContent className="space-y-6 p-5 text-[15px] sm:p-6">
            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <div>
                <p className="text-sm text-zinc-600">{t('lookup.serviceLabel')}</p>
                <p className="font-semibold">{booking.service.name}</p>
                <p className="text-sm text-zinc-600">{t(`eventTypes.${booking.eventType}`)}</p>
              </div>
              <div>
                <p className="text-sm text-zinc-600">{t('lookup.estimatedPrice')}</p>
                <p className="font-semibold">{formatVnd(booking.quotedPriceVnd, locale)}</p>
              </div>
              <div>
                <div>
                  <p className="text-sm text-zinc-600">{t('lookup.actualEventTime')}</p>
                  <p className="font-medium">
                    {formatVnDateTimeRange(booking.serviceStartAt, booking.serviceEndAt)}
                  </p>
                </div>
              </div>
              <div>
                <div>
                  <p className="text-sm text-zinc-600">
                    {t('lookup.blockedCrewWindow', {
                      bufferMinutes: booking.bufferBeforeMinutes,
                    })}
                  </p>
                  <p className="text-muted-foreground">
                    {formatVnDateTimeRange(booking.blockedStartAt, booking.blockedEndAt)}
                  </p>
                </div>
              </div>
              <div className="sm:col-span-2">
                <div>
                  <p className="text-sm text-zinc-600">{t('lookup.addressAndNote')}</p>
                  <p className="font-medium">{booking.eventLocationAddress}</p>
                  <p className="mt-1 text-muted-foreground">{booking.customerNote}</p>
                </div>
              </div>
            </div>

            {booking.statusHistory && booking.statusHistory.length > 0 ? (
              <div className="border-t border-border pt-4">
                <h2 className="text-lg font-bold">{t('lookup.statusHistoryTitle')}</h2>
                <ol className="mt-3 divide-y divide-zinc-200">
                  {booking.statusHistory.map((item, idx) => (
                    <li key={idx} className="space-y-1.5 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <BookingStatusBadge status={item.toStatus} />
                        <span className="text-sm text-zinc-600">
                          {formatVnDateTime(item.createdAt)}
                        </span>
                      </div>
                      {item.reason ? <p className="text-sm text-zinc-600">{item.reason}</p> : null}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
