'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { YoutubeVideoItem } from '@/lib/youtube';

/** Asks YouTube for the HD still first; older uploads without one use the standard still. */
export function YoutubeThumb({
  video,
  sizes,
  className,
}: {
  video: YoutubeVideoItem;
  sizes: string;
  className?: string;
}) {
  const [useStandard, setUseStandard] = useState(false);
  const hdUrl = `https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/maxresdefault.jpg`;

  return (
    <Image
      src={useStandard ? video.thumbnailUrl : hdUrl}
      alt=""
      fill
      sizes={sizes}
      onError={() => setUseStandard(true)}
      className={className}
    />
  );
}
