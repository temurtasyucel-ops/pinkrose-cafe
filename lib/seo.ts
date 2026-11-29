import type { Metadata } from 'next';

export const SITE_URL = 'https://www.pinkrosecafe.com.tr';
export const SITE_NAME = 'Pink Rose Cafe';
export const DEFAULT_SOCIAL_IMAGE = '/products/gulpembe-dis.webp';
export const DEFAULT_SOCIAL_IMAGE_ALT = 'Pink Rose Cafe el yapımı New York cookie çeşitleri';

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function buildPageMetadata({
  title,
  description,
  path = '',
  image = DEFAULT_SOCIAL_IMAGE,
  imageAlt = DEFAULT_SOCIAL_IMAGE_ALT,
  noIndex = false,
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  imageAlt?: string;
  noIndex?: boolean;
}): Metadata {
  const normalizedPath = path && !path.startsWith('/') ? `/${path}` : path;
  const url = `${SITE_URL}${normalizedPath}`;
  const images = image ? [{ url: image, alt: imageAlt }] : [];

  return {
    title,
    description,
    alternates: { canonical: url },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: 'tr_TR',
      type: 'website',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : [],
    },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => {
      const normalized = item.path && !item.path.startsWith('/') ? `/${item.path}` : item.path;
      return {
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: `${SITE_URL}${normalized}`,
      };
    }),
  };
}
