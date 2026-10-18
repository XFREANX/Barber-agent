import { useState } from 'react';
import type { ImgHTMLAttributes } from 'react';

// Inline placeholder so a dead image URL never shows raw alt text or a broken-image icon
const PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
  '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e1e1e"/><stop offset="1" stop-color="#0f0f0f"/></linearGradient></defs>' +
  '<rect width="400" height="300" fill="url(#g)"/>' +
  '<g fill="none" stroke="#d4af37" stroke-width="6" stroke-linecap="round" opacity="0.7">' +
  '<circle cx="170" cy="190" r="22"/><circle cx="230" cy="190" r="22"/>' +
  '<path d="M184 172 L238 100 M216 172 L162 100"/></g></svg>'
)}`;

type SafeImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'onError'>;

/** <img> that swaps to a branded placeholder when the source fails to load. */
function SafeImage({ src, alt, ...rest }: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const useFallback = !src || failedSrc === src;

  return (
    <img
      {...rest}
      src={useFallback ? PLACEHOLDER : src}
      alt={alt ?? ''}
      loading="lazy"
      onError={() => setFailedSrc(src ?? null)}
    />
  );
}

export default SafeImage;
