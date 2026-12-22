'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarDays, ExternalLink, Play, Youtube } from 'lucide-react';
import { useI18n } from '@/i18n';
import { cn, formatVnDate } from '@/lib/format';
import type { YoutubeVideoItem } from '@/lib/youtube';

export function YoutubeTrailerSection({
  videos,
  channelUrl,
}: {
  videos: YoutubeVideoItem[];
  channelUrl: string;
}) {
  const { t } = useI18n();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const activeVideo = videos[activeIndex] ?? videos[0];
  if (!activeVideo) return null;

  const handleSelectVideo = (index: number) => {
    setActiveIndex(index);
    setIsPlaying(true);
  };

  return (
    <section id="youtube-trailer" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 text-white shadow-2xl shadow-zinc-950/25">
        {/* Top Crimson Accent Line */}
        <div className="h-1.5 w-full bg-gradient-to-r from-primary via-red-500 to-zinc-800" />

        <div className="p-6 sm:p-8 lg:p-10">
          {/* Header Row */}
          <div className="flex flex-col justify-between gap-4 border-b border-zinc-800/90 pb-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-red-500/35 bg-red-950/50 px-3 py-1 text-xs font-semibold text-red-200">
                <Youtube className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {t('home.trailer.eyebrow')}
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {t('home.trailer.title')}
              </h2>
              {/* <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                {t('home.trailer.subtitle')}
              </p> */}
            </div>

            <a
              href={channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-primary px-5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-colors hover:bg-red-700"
            >
              <Youtube className="h-4 w-4" aria-hidden="true" />
              {t('home.trailer.visitChannel')}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Cinema Player + Playlist Grid */}
          <div className="mt-7 grid gap-6 lg:grid-cols-12">
            {/* Main 16:9 Video Stage */}
            <div className="space-y-4 lg:col-span-8">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-zinc-800 bg-black shadow-xl">
                {isPlaying ? (
                  <iframe
                    key={activeVideo.id}
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeVideo.id)}?autoplay=1&rel=0&modestbranding=1`}
                    title={activeVideo.title}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsPlaying(true)}
                    aria-label={t('home.trailer.playAria', { title: activeVideo.title })}
                    className="group relative flex h-full w-full cursor-pointer items-center justify-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Image
                      src={activeVideo.thumbnailUrl}
                      alt={activeVideo.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      className="object-cover opacity-85 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-95"
                      priority={false}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent" />

                    {/* Center Play Button */}
                    <span className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-white shadow-2xl shadow-primary/50 ring-4 ring-white/15 transition-transform duration-200 group-hover:scale-110 sm:h-20 sm:w-20">
                      <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true" />
                    </span>

                    {/* Bottom Video Caption */}
                    <div className="absolute inset-x-0 bottom-0 z-10 p-4 sm:p-6">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-950/80 px-2.5 py-1 text-[11px] font-semibold text-red-300 ring-1 ring-red-500/30">
                        <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                        {t('home.trailer.clickToPlay')}
                      </span>
                      <p className="mt-2 line-clamp-2 text-sm font-bold text-white sm:text-lg">
                        {activeVideo.title}
                      </p>
                    </div>
                  </button>
                )}
              </div>

              {/* Active Video Metadata & Actions */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/70 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="line-clamp-1 text-sm font-bold text-white">{activeVideo.title}</p>
                  {activeVideo.publishedAt ? (
                    <p className="mt-0.5 font-mono text-xs text-zinc-400">
                      {formatVnDate(activeVideo.publishedAt)}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <a
                    href={activeVideo.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs font-semibold text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    {t('home.trailer.watchOnYoutube')}
                  </a>
                  <Link
                    href="/booking"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                  >
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('home.trailer.bookLikeThis')}
                  </Link>
                </div>
              </div>
            </div>

            {/* Channel Playlist Selector */}
            <div className="flex flex-col rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-4 lg:col-span-4">
              <div className="mb-3 flex items-center justify-between border-b border-zinc-800 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  {t('home.trailer.playlistTitle')}
                </h3>
                <span className="font-mono text-xs font-semibold text-red-400">
                  {activeIndex + 1}/{videos.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {videos.map((video, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => handleSelectVideo(idx)}
                      aria-pressed={selected}
                      className={cn(
                        'group flex w-full cursor-pointer items-start gap-3 rounded-xl border p-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        selected
                          ? 'border-primary bg-zinc-950 shadow-sm shadow-primary/20'
                          : 'border-zinc-800/80 bg-zinc-950/40 hover:border-zinc-600 hover:bg-zinc-900',
                      )}
                    >
                      <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-black">
                        <Image
                          src={video.thumbnailUrl}
                          alt={video.title}
                          width={112}
                          height={64}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span
                          className={cn(
                            'absolute inset-0 flex items-center justify-center transition-colors',
                            selected ? 'bg-primary/30' : 'bg-black/30 group-hover:bg-black/15',
                          )}
                        >
                          <Play
                            className={cn(
                              'h-4 w-4 fill-current',
                              selected ? 'text-white' : 'text-zinc-200',
                            )}
                            aria-hidden="true"
                          />
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        {selected ? (
                          <span className="inline-block rounded bg-primary/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-300">
                            {t('home.trailer.nowPlaying')}
                          </span>
                        ) : null}
                        <p
                          className={cn(
                            'mt-0.5 line-clamp-2 text-xs font-semibold leading-snug',
                            selected ? 'text-white' : 'text-zinc-300 group-hover:text-white',
                          )}
                        >
                          {video.title}
                        </p>
                        {video.publishedAt ? (
                          <p className="mt-1 font-mono text-[11px] text-zinc-500">
                            {formatVnDate(video.publishedAt)}
                          </p>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
