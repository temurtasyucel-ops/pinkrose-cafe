import Image from "next/image";
import type { CSSProperties, ReactEventHandler } from "react";

type StorefrontImageProps = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  sizes?: string;
  className?: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
  draggable?: boolean;
  style?: CSSProperties;
  onError?: ReactEventHandler<HTMLImageElement>;
};

/**
 * Only render trusted same-origin image routes or HTTPS customer image URLs.
 * This prevents executable schemes (for example javascript:) from reaching
 * an image URL sink while preserving uploaded and externally hosted photos.
 */
function safeImageSource(value: string): { src: string; local: boolean } | null {
  const candidate = value.trim();
  if (!candidate || /[\u0000-\u001f\u007f]/.test(candidate)) return null;

  if (
    /^\/api\/images\/[0-9a-f-]{36}$/i.test(candidate) ||
    /^\/products\/[a-z0-9-]+\.webp$/i.test(candidate)
  ) {
    return { src: candidate, local: true };
  }

  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) {
      return null;
    }
    return { src: url.href, local: false };
  } catch {
    return null;
  }
}

export default function StorefrontImage({
  src,
  alt,
  width = 1200,
  height = 1500,
  sizes = "(max-width: 700px) 90vw, 45vw",
  className,
  loading = "lazy",
  fetchPriority,
  draggable,
  style,
  onError,
}: StorefrontImageProps) {
  const image = safeImageSource(src);
  if (!image) return null;

  if (image.local) {
    return (
      <Image
        src={image.src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        className={className}
        loading={loading}
        fetchPriority={fetchPriority}
        draggable={draggable}
        style={style}
        onError={onError}
      />
    );
  }

  return (
    <img
      src={image.src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      className={className}
      loading={loading}
      fetchPriority={fetchPriority}
      draggable={draggable}
      style={style}
      onError={onError}
    />
  );
}
