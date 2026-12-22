import { webEnv } from './env';

export interface YoutubeVideoItem {
  id: string;
  title: string;
  publishedAt: string;
  watchUrl: string;
  thumbnailUrl: string;
}

/**
 * Verified showcase videos from https://www.youtube.com/@honganmedia9467/videos
 * used as instant fallback if YouTube RSS is unreachable during SSR.
 */
export const FALLBACK_YOUTUBE_VIDEOS: readonly YoutubeVideoItem[] = [
  {
    id: 'i_CQgjlWdyg',
    title: 'Lễ Hội Truyền Thống | Ngôi Miếu Cổ Tối Linh Từ Phú Hội | Thôn Đan Hà - Diên Hà - Hưng Yên',
    publishedAt: '2026-12-20T20:23:56+00:00',
    watchUrl: 'https://www.youtube.com/watch?v=i_CQgjlWdyg',
    thumbnailUrl: 'https://i.ytimg.com/vi/i_CQgjlWdyg/hqdefault.jpg',
  },
  {
    id: 'AXMoCXH-zI0',
    title: 'Lễ Thành Hôn | Xuân Đại & Lê Uyên | Tư Gia Nhà Trai (Hồng Vũ - Hưng Yên)',
    publishedAt: '2026-11-29T17:05:10+00:00',
    watchUrl: 'https://www.youtube.com/watch?v=AXMoCXH-zI0',
    thumbnailUrl: 'https://i.ytimg.com/vi/AXMoCXH-zI0/hqdefault.jpg',
  },
  {
    id: 'ZkmXGPS0HzA',
    title: 'Hiệp Hoan Tiệc Mừng Khánh Thành Trung Tâm Mục Vụ | Giáo Xứ Hải Linh',
    publishedAt: '2026-12-18T03:42:27+00:00',
    watchUrl: 'https://www.youtube.com/watch?v=ZkmXGPS0HzA',
    thumbnailUrl: 'https://i.ytimg.com/vi/ZkmXGPS0HzA/hqdefault.jpg',
  },
  {
    id: 'XhvEEtK-J50',
    title: 'Lễ Truy điệu | Đồng Chí Nguyễn Xuân Thăng | 60 năm tuổi Đảng | Xã Nam Đông Hưng',
    publishedAt: '2026-12-03T03:33:39+00:00',
    watchUrl: 'https://www.youtube.com/watch?v=XhvEEtK-J50',
    thumbnailUrl: 'https://i.ytimg.com/vi/XhvEEtK-J50/hqdefault.jpg',
  },
];

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

export function parseYoutubeAtomFeed(xml: string, limit = 6): YoutubeVideoItem[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  const items: YoutubeVideoItem[] = [];

  for (const entry of entries) {
    if (items.length >= limit) break;
    const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
    const publishedMatch = entry.match(/<published>([^<]+)<\/published>/);

    const id = idMatch?.[1]?.trim();
    const rawTitle = titleMatch?.[1]?.trim();
    if (!id || !rawTitle) continue;

    items.push({
      id,
      title: decodeXmlEntities(rawTitle),
      publishedAt: publishedMatch?.[1]?.trim() ?? '',
      watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`,
    });
  }

  return items;
}

export async function fetchChannelTrailerVideos(limit = 5): Promise<YoutubeVideoItem[]> {
  const channelId = webEnv.NEXT_PUBLIC_YOUTUBE_CHANNEL_ID;
  const pinnedVideoId = webEnv.NEXT_PUBLIC_YOUTUBE_TRAILER_VIDEO_ID.trim();
  let videos: YoutubeVideoItem[] = [];

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
      {
        next: { revalidate: 3600 },
        signal: controller.signal,
      },
    );
    clearTimeout(timer);

    if (res.ok) {
      const xml = await res.text();
      videos = parseYoutubeAtomFeed(xml, limit);
    }
  } catch {
    // Gracefully fall back to curated channel videos below
  }

  if (videos.length === 0) {
    videos = [...FALLBACK_YOUTUBE_VIDEOS].slice(0, limit);
  }

  if (pinnedVideoId) {
    const existing = videos.find((v) => v.id === pinnedVideoId);
    const rest = videos.filter((v) => v.id !== pinnedVideoId);
    const pinnedItem: YoutubeVideoItem = existing ?? {
      id: pinnedVideoId,
      title: webEnv.NEXT_PUBLIC_STUDIO_NAME,
      publishedAt: '',
      watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(pinnedVideoId)}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(pinnedVideoId)}/hqdefault.jpg`,
    };
    return [pinnedItem, ...rest].slice(0, limit);
  }

  return videos;
}
