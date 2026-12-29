'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/format';
import { isHttpImageUrl } from '../utils/service-form';

/** Shows a service photo, or `fallback` when there is no link or the link does not load. */
export function ServiceImage({
  src,
  alt,
  className,
  fallback = null,
}: {
  src: string | null;
  alt: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // A server-rendered image can fail before React attaches onError
  useEffect(() => {
    const img = imgRef.current;
    if (src && img?.complete && img.naturalWidth === 0) setFailedSrc(src);
  }, [src]);

  if (!src || !isHttpImageUrl(src) || failedSrc === src) return <>{fallback}</>;

  // Plain <img>: photos can come from any host, which next/image would need listed in advance
  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={cn('bg-zinc-100 object-cover', className)}
    />
  );
}
