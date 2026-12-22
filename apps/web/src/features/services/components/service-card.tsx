'use client';

import Link from 'next/link';
import { ArrowRight, CalendarDays, CheckCircle2, Clock } from 'lucide-react';
import type { EventType } from '@media-booking/shared';
import { Badge, Card, CardContent, CardHeader } from '@/components/ui/card';
import { useI18n } from '@/i18n';
import { formatDurationMinutes, formatVnd } from '@/lib/format';
import type { ServiceDto } from '../types';

export function ServiceCard({ service }: { service: ServiceDto }) {
  const { locale, t } = useI18n();

  return (
    <Card className="studio-card-hover group relative flex h-full flex-col overflow-hidden">
      <span
        className="h-1 w-full bg-zinc-200 transition-colors duration-200 group-hover:bg-primary"
        aria-hidden="true"
      />
      <CardHeader className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {service.category ? <Badge variant="info">{service.category.name}</Badge> : null}
          {service.eventTypes.slice(0, 2).map((et) => (
            <Badge key={et} variant="muted">
              {t(`eventTypes.${et as EventType}`)}
            </Badge>
          ))}
        </div>
        <h3 className="text-lg font-bold leading-snug text-zinc-950">
          <Link
            href={`/services/${service.slug}`}
            className="transition-colors hover:text-primary"
          >
            {service.name}
          </Link>
        </h3>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        <div className="space-y-3.5">
          <p className="text-sm leading-relaxed text-zinc-600">{service.shortDescription}</p>

          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-zinc-100/90 px-3 py-2 text-xs font-medium text-zinc-700">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {t('services.card.suggestedDuration', {
                duration: formatDurationMinutes(service.defaultDurationMinutes, locale),
              })}
            </span>
            <span className="text-zinc-500">
              {t('services.card.bufferPrep', { minutes: service.bufferBeforeMinutes })}
            </span>
          </div>

          {service.deliverables.length > 0 ? (
            <ul className="space-y-1.5 border-t border-zinc-200/80 pt-3.5 text-xs text-zinc-600">
              {service.deliverables.slice(0, 3).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="border-t border-zinc-200 pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-zinc-500">
              {t('services.card.referencePrice')}
            </span>
            <span className="font-mono text-lg font-extrabold text-primary">
              {formatVnd(service.basePriceVnd, locale)}
            </span>
          </div>
          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <Link
              href={`/services/${service.slug}`}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 text-xs font-semibold text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-50"
            >
              {t('services.card.details')}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={`/booking?serviceId=${service.id}`}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-white shadow-sm shadow-primary/25 transition-colors hover:bg-red-700"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              {t('services.card.book')}
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
