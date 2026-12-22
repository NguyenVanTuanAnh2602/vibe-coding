import { describe, expect, it } from 'vitest';
import { FALLBACK_YOUTUBE_VIDEOS, parseYoutubeAtomFeed } from './youtube';

describe('youtube feed parser', () => {
  it('parses video entries and unescapes XML entities accurately', () => {
    const sampleXml = `
      <feed>
        <entry>
          <yt:videoId>AXMoCXH-zI0</yt:videoId>
          <title>Lễ Thành Hôn | Xuân Đại &amp; Lê Uyên</title>
          <published>2026-11-29T17:05:10+00:00</published>
        </entry>
        <entry>
          <yt:videoId>i_CQgjlWdyg</yt:videoId>
          <title>Lễ Hội Truyền Thống &quot;Phú Hội&quot;</title>
          <published>2026-12-20T20:23:56+00:00</published>
        </entry>
      </feed>
    `;

    const result = parseYoutubeAtomFeed(sampleXml, 5);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      id: 'AXMoCXH-zI0',
      title: 'Lễ Thành Hôn | Xuân Đại & Lê Uyên',
      publishedAt: '2026-11-29T17:05:10+00:00',
      watchUrl: 'https://www.youtube.com/watch?v=AXMoCXH-zI0',
      thumbnailUrl: 'https://i.ytimg.com/vi/AXMoCXH-zI0/hqdefault.jpg',
    });
    expect(result[1]?.title).toBe('Lễ Hội Truyền Thống "Phú Hội"');
  });

  it('provides verified fallback videos for the studio channel', () => {
    expect(FALLBACK_YOUTUBE_VIDEOS.length).toBeGreaterThanOrEqual(4);
    for (const v of FALLBACK_YOUTUBE_VIDEOS) {
      expect(v.id.length).toBeGreaterThan(5);
      expect(v.thumbnailUrl).toContain('i.ytimg.com/vi/');
    }
  });
});
