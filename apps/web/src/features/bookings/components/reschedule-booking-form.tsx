'use client';

import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input, Label, Select } from '@/components/ui/form-controls';
import { useUpdateAdminBooking, type CrewDto } from '@/features/admin/api';
import { addMinutesToTimeHHmm } from '@/features/availability/utils/time-buffer';
import { useI18n } from '@/i18n';
import { ApiClientError } from '@/lib/api-client';
import { formatVnDateTime, getTodayVnDateString } from '@/lib/format';
import type { AdminBookingDto } from '../types';
import {
  buildReschedulePayload,
  getRescheduleDefaults,
  shiftEndTime,
  validateReschedule,
} from '../utils/reschedule';

export function RescheduleBookingForm({
  booking,
  crews,
  onRescheduled,
}: {
  booking: AdminBookingDto;
  crews: CrewDto[];
  onRescheduled: (updated: AdminBookingDto) => void;
}) {
  const { t } = useI18n();
  const updateBooking = useUpdateAdminBooking();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(() => getRescheduleDefaults(booking));
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleOpen = () => {
    setValues(getRescheduleDefaults(booking));
    setError(null);
    setSuccess(null);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalidKey = validateReschedule(values, getRescheduleDefaults(booking));
    if (invalidKey) {
      setError(t(invalidKey));
      return;
    }
    setError(null);
    try {
      const updated = await updateBooking.mutateAsync({
        id: booking.id,
        payload: { ...buildReschedulePayload(values), expectedUpdatedAt: booking.updatedAt },
      });
      setSuccess(
        t('admin.bookings.reschedule.success', {
          start: formatVnDateTime(updated.serviceStartAt),
        }),
      );
      setOpen(false);
      onRescheduled(updated);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : t('admin.bookings.reschedule.error'));
    }
  };

  if (!open) {
    return (
      <div className="space-y-2">
        <Button variant="outline" size="sm" onClick={handleOpen}>
          <CalendarClock className="h-4 w-4" />
          {t('admin.bookings.reschedule.open')}
        </Button>
        {success ? (
          <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            {success}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-3 rounded-lg border border-zinc-200 p-4"
    >
      <p className="text-base font-semibold">{t('admin.bookings.reschedule.heading')}</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="rescheduleDate" required>
            {t('admin.bookings.reschedule.dateLabel')}
          </Label>
          <Input
            id="rescheduleDate"
            type="date"
            min={getTodayVnDateString()}
            value={values.date}
            onChange={(e) => setValues((v) => ({ ...v, date: e.target.value }))}
          />
        </div>
        <div>
          <Label htmlFor="rescheduleStart" required>
            {t('admin.bookings.reschedule.startLabel')}
          </Label>
          <Input
            id="rescheduleStart"
            type="time"
            value={values.startTime}
            onChange={(e) => {
              const startTime = e.target.value;
              setValues((v) => ({
                ...v,
                startTime,
                endTime: shiftEndTime(v.startTime, v.endTime, startTime),
              }));
            }}
          />
        </div>
        <div>
          <Label htmlFor="rescheduleEnd" required>
            {t('admin.bookings.reschedule.endLabel')}
          </Label>
          <Input
            id="rescheduleEnd"
            type="time"
            value={values.endTime}
            onChange={(e) => setValues((v) => ({ ...v, endTime: e.target.value }))}
          />
        </div>
        <div className="sm:col-span-3">
          <Label htmlFor="rescheduleCrew">{t('admin.bookings.reschedule.crewLabel')}</Label>
          <Select
            id="rescheduleCrew"
            value={values.crewId}
            onChange={(e) => setValues((v) => ({ ...v, crewId: e.target.value }))}
          >
            <option value="">{t('admin.bookings.modal.unassignedOption')}</option>
            {crews.map((crew) => (
              <option key={crew.id} value={crew.id}>
                {crew.name} ({crew.code})
              </option>
            ))}
          </Select>
        </div>
      </div>

      {values.startTime && values.endTime ? (
        <p className="text-xs text-muted-foreground">
          {t('admin.bookings.reschedule.blockedHint', {
            start: addMinutesToTimeHHmm(values.startTime, -booking.bufferBeforeMinutes).hhmm,
            end: addMinutesToTimeHHmm(values.endTime, booking.bufferAfterMinutes).hhmm,
          })}
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">{t('admin.bookings.reschedule.notifyHint')}</p>

      {error ? (
        <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={updateBooking.isPending}>
          {updateBooking.isPending
            ? t('common.processing')
            : t('admin.bookings.reschedule.confirm')}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}
