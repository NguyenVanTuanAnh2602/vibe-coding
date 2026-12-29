'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { buttonClasses } from '@/components/ui/button';
import { useI18n } from '@/i18n';
import { cn, formatVnDate } from '@/lib/format';
import type { YoutubeVideoItem } from '@/lib/youtube';
import { YoutubeThumb } from './youtube-thumb';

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
    <section id="youtube-trailer" className="border-y border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
            {t('home.trailer.title')}
          </h2>
          <a
            href={channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({ variant: 'outline' })}
          >
            {t('home.trailer.visitChannel')}
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div>
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-zinc-900">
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
                  aria-label={t('home.trailer.playAria', {
                    title: activeVideo.title,
                  })}
                  className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-2xl focus-visible:ring-inset focus-visible:ring-offset-0"
                >
                  <YoutubeThumb
                    key={activeVideo.id}
                    video={activeVideo}
                    sizes="(max-width: 1024px) 100vw, 760px"
                    className="object-cover"
                  />
                  <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-zinc-950 transition-colors duration-200 group-hover:bg-primary group-hover:text-white sm:h-20 sm:w-20">
                    <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
                  </span>
                </button>
              )}
            </div>

            <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <p className="line-clamp-2 font-semibold leading-snug">{activeVideo.title}</p>
                <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-zinc-600">
                  {activeVideo.publishedAt ? (
                    <span>{formatVnDate(activeVideo.publishedAt)}</span>
                  ) : null}
                  <a
                    href={activeVideo.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-zinc-950"
                  >
                    {t('home.trailer.watchOnYoutube')}
                  </a>
                </p>
              </div>
              <Link href="/booking" className={buttonClasses({ variant: 'secondary' })}>
                {t('home.trailer.bookLikeThis')}
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-base font-semibold">{t('home.trailer.playlistTitle')}</h3>
            <ul className="mt-3 divide-y divide-zinc-200 border-t border-zinc-200">
              {videos.map((video, idx) => {
                const selected = idx === activeIndex;
                return (
                  <li key={video.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectVideo(idx)}
                      aria-pressed={selected}
                      className="group flex w-full cursor-pointer items-start gap-3 py-3 text-left"
                    >
                      <span
                        className={cn(
                          'relative aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-zinc-900',
                          selected && 'ring-2 ring-primary ring-offset-2',
                        )}
                      >
                        <YoutubeThumb video={video} sizes="112px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            'line-clamp-2 text-sm leading-snug group-hover:text-zinc-950',
                            selected ? 'font-semibold text-zinc-950' : 'text-zinc-700',
                          )}
                        >
                          {video.title}
                        </span>
                        {video.publishedAt ? (
                          <span className="mt-1 block text-[13px] text-zinc-600">
                            {formatVnDate(video.publishedAt)}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
