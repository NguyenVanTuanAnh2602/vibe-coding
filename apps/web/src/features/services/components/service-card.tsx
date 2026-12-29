'use client';

import Link from 'next/link';
import { buttonClasses } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { formatDurationMinutes, formatVnd } from '@/lib/format';
import type { ServiceDto } from '../types';
import { ServiceImage } from './service-image';

export function ServiceCard({ service }: { service: ServiceDto }) {
  const { locale, t } = useI18n();

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-colors duration-200 hover:border-zinc-500">
      <ServiceImage src={service.thumbnailUrl} alt={service.name} className="aspect-video w-full" />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {service.category ? (
          <p className="text-[13px] font-medium text-zinc-600">{service.category.name}</p>
        ) : null}
        <h3 className="mt-1.5 font-display text-xl font-bold leading-snug text-zinc-950">
          <Link href={`/services/${service.slug}`} className="hover:text-primary">
            {service.name}
          </Link>
        </h3>
        <p className="mt-2 text-[15px] leading-relaxed text-zinc-600">{service.shortDescription}</p>

        {service.deliverables.length > 0 ? (
          <ul className="mt-4 list-disc space-y-1 pl-4 text-sm leading-relaxed text-zinc-700 marker:text-zinc-400">
            {service.deliverables.slice(0, 3).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        ) : null}

        <div className="mt-auto pt-6">
          <p className="font-mono text-2xl font-bold tracking-tight text-zinc-950">
            {formatVnd(service.basePriceVnd, locale)}
          </p>
          <p className="mt-1 text-[13px] text-zinc-600">
            {t('services.card.suggestedDuration', {
              duration: formatDurationMinutes(service.defaultDurationMinutes, locale),
            })}
            ,{' '}
            {t('services.card.bufferPrep', {
              minutes: service.bufferBeforeMinutes,
            })}
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link
              href={`/booking?serviceId=${service.id}`}
              className={buttonClasses({ variant: 'secondary' })}
            >
              {t('services.card.book')}
            </Link>
            <Link
              href={`/services/${service.slug}`}
              className={buttonClasses({ variant: 'outline' })}
            >
              {t('services.card.details')}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
