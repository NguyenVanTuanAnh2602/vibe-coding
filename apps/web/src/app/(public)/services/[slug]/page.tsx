import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Check } from 'lucide-react';
import type { EventType } from '@media-booking/shared';
import { PageIntro } from '@/components/layout/page-intro';
import { buttonClasses } from '@/components/ui/button';
import { Badge } from '@/components/ui/card';
import { getServerI18n } from '@/i18n/server';
import { serverApiGet } from '@/lib/api-client';
import { formatDurationMinutes, formatVnd } from '@/lib/format';
import { ServiceImage } from '@/features/services/components/service-image';
import type { ServiceDto } from '@/features/services/types';

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ locale, t }, service] = await Promise.all([
    getServerI18n(),
    serverApiGet<ServiceDto>(`/services/${encodeURIComponent(slug)}`),
  ]);

  if (!service) {
    notFound();
  }

  return (
    <div>
      <PageIntro
        title={service.name}
        before={
          <Link
            href="/services"
            className="mb-6 inline-flex min-h-9 items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-950"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('services.detail.backToList')}
          </Link>
        }
      >
        <p>{service.shortDescription}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {service.eventTypes.map((et) => (
            <Badge key={et} variant="muted" className="bg-zinc-200/70">
              {t(`eventTypes.${et as EventType}`)}
            </Badge>
          ))}
        </div>
      </PageIntro>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 sm:px-6 sm:pb-24 lg:grid-cols-[1fr_360px] lg:gap-14">
        <div className="space-y-10">
          <ServiceImage
            src={service.thumbnailUrl}
            alt={service.name}
            className="aspect-video w-full rounded-2xl"
          />
          <section className="border-t border-zinc-950 pt-6">
            <h2 className="text-xl font-bold">{t('services.detail.descriptionTitle')}</h2>
            <p className="mt-3 max-w-[65ch] whitespace-pre-line leading-relaxed text-zinc-700">
              {service.description}
            </p>
          </section>

          {service.deliverables.length > 0 ? (
            <section className="border-t border-zinc-950 pt-6">
              <h2 className="text-xl font-bold">{t('services.detail.deliverablesTitle')}</h2>
              <ul className="mt-3 divide-y divide-zinc-200">
                {service.deliverables.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 py-3 text-zinc-800">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="order-first lg:order-none">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 lg:sticky lg:top-24">
            <p className="text-sm text-zinc-600">{t('services.detail.referencePackagePrice')}</p>
            <p className="mt-1 font-mono text-4xl font-bold tracking-tight">
              {formatVnd(service.basePriceVnd, locale)}
            </p>
            <dl className="mt-5 divide-y divide-zinc-200 border-y border-zinc-200 text-sm">
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-zinc-600">{t('services.detail.suggestedDuration')}</dt>
                <dd className="font-semibold">
                  {formatDurationMinutes(service.defaultDurationMinutes, locale)}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-3">
                <dt className="text-zinc-600">{t('services.detail.travelAndSetup')}</dt>
                <dd className="font-semibold">
                  {t('services.detail.bufferFormat', {
                    before: service.bufferBeforeMinutes,
                    after: service.bufferAfterMinutes,
                  })}
                </dd>
              </div>
            </dl>
            <Link
              href={`/booking?serviceId=${service.id}`}
              className={buttonClasses({
                size: 'lg',
                className: 'mt-5 w-full px-3',
              })}
            >
              {t('services.detail.bookThisPackage')}
            </Link>
            <p className="mt-4 text-[13px] leading-relaxed text-zinc-600">
              {t('services.detail.noAccountNote')}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
