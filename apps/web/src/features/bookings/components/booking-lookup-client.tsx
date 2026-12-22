'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, Clock, MapPin, Search } from 'lucide-react';
import { lookupBookingSchema, type LookupBookingInput } from '@media-booking/shared';
import { ErrorState } from '@/components/feedback/states';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form-controls';
import { translateValidationMessage, useI18n } from '@/i18n';
import { formatVnDateTime, formatVnd } from '@/lib/format';
import { useLookupGuestBooking } from '../api';
import { BookingStatusBadge } from './booking-status-badge';

export function BookingLookupClient({
  initialCode = '',
  initialPhone = '',
}: {
  initialCode?: string;
  initialPhone?: string;
}) {
  const { locale, t } = useI18n();
  const lookupMutation = useLookupGuestBooking();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LookupBookingInput>({
    resolver: zodResolver(lookupBookingSchema),
    defaultValues: {
      bookingCode: initialCode,
      contactPhone: initialPhone,
    },
  });

  useEffect(() => {
    if (initialCode && initialPhone) {
      lookupMutation.mutate({
        bookingCode: initialCode.toUpperCase(),
        contactPhone: initialPhone,
      });
    }
  }, []);

  const onSubmit = (data: LookupBookingInput) => {
    lookupMutation.mutate(data);
  };

  const booking = lookupMutation.data;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card className="shadow-md">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
            <div>
              <Label htmlFor="bookingCode" required>
                {t('lookup.bookingCodeLabel')}
              </Label>
              <Input
                id="bookingCode"
                placeholder={t('lookup.bookingCodePlaceholder')}
                className="uppercase font-mono"
                {...register('bookingCode')}
              />
              {errors.bookingCode ? (
                <p className="mt-1 text-xs text-destructive">
                  {translateValidationMessage(t, errors.bookingCode.message)}
                </p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="contactPhone" required>
                {t('lookup.phoneLabel')}
              </Label>
              <Input
                id="contactPhone"
                type="tel"
                placeholder={t('lookup.phonePlaceholder')}
                {...register('contactPhone')}
              />
              {errors.contactPhone ? (
                <p className="mt-1 text-xs text-destructive">
                  {translateValidationMessage(t, errors.contactPhone.message)}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" className="w-full" disabled={lookupMutation.isPending}>
                <Search className="h-4 w-4" />
                {lookupMutation.isPending ? t('lookup.searching') : t('lookup.searchButton')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {lookupMutation.isError ? (
        <ErrorState
          title={t('lookup.notFoundTitle')}
          message={lookupMutation.error.message}
        />
      ) : null}

      {booking ? (
        <Card className="overflow-hidden shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-6 py-4 text-white">
            <div>
              <p className="text-xs font-medium text-zinc-400">{t('lookup.codeLabel')}</p>
              <p className="font-mono text-xl font-extrabold tracking-wider text-white">
                {booking.bookingCode}
              </p>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>

          <CardContent className="space-y-5 p-6 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">{t('lookup.serviceLabel')}</p>
                <p className="font-semibold">{booking.service.name}</p>
                <p className="text-xs text-muted-foreground">
                  {t(`eventTypes.${booking.eventType}`)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{t('lookup.estimatedPrice')}</p>
                <p className="font-bold text-primary">
                  {formatVnd(booking.quotedPriceVnd, locale)}
                </p>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">{t('lookup.actualEventTime')}</p>
                  <p className="font-medium">
                    {formatVnDateTime(booking.serviceStartAt)} → {formatVnDateTime(booking.serviceEndAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t('lookup.blockedCrewWindow', { bufferMinutes: booking.bufferBeforeMinutes })}
                  </p>
                  <p className="text-muted-foreground">
                    {formatVnDateTime(booking.blockedStartAt)} → {formatVnDateTime(booking.blockedEndAt)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">{t('lookup.addressAndNote')}</p>
                  <p className="font-medium">{booking.eventLocationAddress}</p>
                  <p className="mt-1 text-muted-foreground">{booking.customerNote}</p>
                </div>
              </div>
            </div>

            {booking.statusHistory && booking.statusHistory.length > 0 ? (
              <div className="border-t border-border pt-4">
                <h2 className="text-sm font-semibold">{t('lookup.statusHistoryTitle')}</h2>
                <ol className="mt-3 space-y-3 border-l-2 border-primary/30 pl-4">
                  {booking.statusHistory.map((item, idx) => (
                    <li key={idx} className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <BookingStatusBadge status={item.toStatus} />
                        <span className="text-xs text-muted-foreground">
                          {formatVnDateTime(item.createdAt)}
                        </span>
                      </div>
                      {item.reason ? (
                        <p className="text-xs text-muted-foreground">{item.reason}</p>
                      ) : null}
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
