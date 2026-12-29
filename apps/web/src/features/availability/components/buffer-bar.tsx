'use client';

import { useI18n } from '@/i18n';
import { addMinutesToTimeHHmm, computeDurationMinutes } from '../utils/time-buffer';

/** Draws the crew's held window to scale: travel and setup, the event, then packing up. */
export function BufferBar({
  startTime,
  endTime,
  bufferBefore,
  bufferAfter,
}: {
  startTime: string;
  endTime: string;
  bufferBefore: number;
  bufferAfter: number;
}) {
  const { t } = useI18n();
  const eventMinutes = Math.max(computeDurationMinutes(startTime, endTime), 30);
  const heldFrom = addMinutesToTimeHHmm(startTime, -bufferBefore).hhmm;
  const heldTo = addMinutesToTimeHHmm(endTime, bufferAfter).hhmm;

  return (
    <div>
      <div className="flex justify-between font-mono text-xs text-zinc-600">
        <span>{heldFrom}</span>
        <span className="text-sm font-semibold text-zinc-950">
          {startTime} – {endTime}
        </span>
        <span>{heldTo}</span>
      </div>
      <div
        className="mt-1.5 flex h-7 overflow-hidden rounded-md border border-zinc-300 bg-white"
        aria-hidden="true"
      >
        {bufferBefore > 0 ? (
          <span className="hatch min-w-6" style={{ flexGrow: bufferBefore, flexBasis: 0 }} />
        ) : null}
        <span className="min-w-10 bg-zinc-900" style={{ flexGrow: eventMinutes, flexBasis: 0 }} />
        {bufferAfter > 0 ? (
          <span className="hatch min-w-6" style={{ flexGrow: bufferAfter, flexBasis: 0 }} />
        ) : null}
      </div>
      <div className="mt-1.5 flex justify-between gap-2 text-xs text-zinc-600">
        <span>{t('booking.bufferBar.travel')}</span>
        <span className="font-medium text-zinc-950">{t('booking.bufferBar.event')}</span>
        <span>{t('booking.bufferBar.pack')}</span>
      </div>
    </div>
  );
}
