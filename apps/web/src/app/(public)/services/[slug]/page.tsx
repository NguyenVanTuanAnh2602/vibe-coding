import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import type { EventType } from '@media-booking/shared';
import { Badge, Card, CardContent } from '@/components/ui/card';
import { getServerI18n } from '@/i18n/server';
import { serverApiGet } from '@/lib/api-client';
import { formatDurationMinutes, formatVnd } from '@/lib/format';
import type { ServiceDto } from '@/features/services/types';

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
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
      <section className="studio-banner-bg border-b border-zinc-800 pb-12 pt-8 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('services.detail.backToList')}
          </Link>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {service.category ? <Badge variant="default">{service.category.name}</Badge> : null}
            {service.eventTypes.map((et) => (
              <Badge
                key={et}
                className="border-zinc-700 bg-zinc-900/90 text-zinc-200"
              >
                {t(`eventTypes.${et as EventType}`)}
              </Badge>
            ))}
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            {service.name}
          </h1>
          <p className="mt-3 max-w-3xl text-base text-zinc-300">{service.shortDescription}</p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="p-6 sm:p-7">
                <h2 className="flex items-center gap-2 text-lg font-bold text-zinc-950">
                  <span className="h-5 w-1 rounded-full bg-primary" aria-hidden="true" />
                  {t('services.detail.descriptionTitle')}
                </h2>
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-zinc-600">
                  {service.description}
                </p>
              </CardContent>
            </Card>

            {service.deliverables.length > 0 ? (
              <Card>
                <CardContent className="p-6 sm:p-7">
                  <h2 className="flex items-center gap-2 text-lg font-bold text-zinc-950">
                    <span className="h-5 w-1 rounded-full bg-primary" aria-hidden="true" />
                    {t('services.detail.deliverablesTitle')}
                  </h2>
                  <ul className="mt-4 space-y-3 text-sm text-zinc-700">
                    {service.deliverables.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ) : null}
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-24 overflow-hidden border-zinc-200 shadow-md">
              <div className="border-b border-zinc-800 bg-zinc-950 p-6 text-white">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {t('services.detail.referencePackagePrice')}
                </p>
                <p className="mt-1.5 font-mono text-3xl font-extrabold text-white">
                  {formatVnd(service.basePriceVnd, locale)}
                </p>
              </div>
              <CardContent className="space-y-5 p-6">
                <div className="space-y-3 border-b border-zinc-200 pb-5 text-sm text-zinc-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-primary" />
                      {t('services.detail.suggestedDuration')}
                    </span>
                    <span className="font-semibold text-zinc-950">
                      {formatDurationMinutes(service.defaultDurationMinutes, locale)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>{t('services.detail.travelAndSetup')}</span>
                    <span className="font-mono text-xs font-semibold text-zinc-950">
                      {t('services.detail.bufferFormat', {
                        before: service.bufferBeforeMinutes,
                        after: service.bufferAfterMinutes,
                      })}
                    </span>
                  </div>
                </div>

                <Link
                  href={`/booking?serviceId=${service.id}`}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-md shadow-primary/25 transition-all hover:bg-red-700"
                >
                  <CalendarDays className="h-4 w-4" />
                  {t('services.detail.bookThisPackage')}
                </Link>

                <p className="flex items-start gap-2 rounded-xl bg-zinc-100 p-3 text-xs leading-relaxed text-zinc-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {t('services.detail.noAccountNote')}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
