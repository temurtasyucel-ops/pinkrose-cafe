import type { Metadata } from 'next';
import Storefront from '../storefront';
import { catalog } from '@/db/store';
import { buildPageMetadata, breadcrumbJsonLd, safeJsonLd, SITE_URL } from '@/lib/seo';
import { productPath } from '@/lib/storefront-pages';

const title = 'El Yapımı Cookie ve Kurabiyeler | Pink Rose Cafe';
const description =
  "Gülpembe, Kara Sevda, Şah Mat ve tüm el yapımı New York cookie çeşitlerini incele. 120–150 g bol dolgulu kurabiyeler, çoklu alımda adet avantajı.";

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: '/kurabiyeler',
  imageAlt: 'Pink Rose el yapımı cookie ve kurabiye çeşitleri',
});

export const dynamic = 'force-dynamic';

export default async function Page() {
  let initialCatalog;
  try {
    initialCatalog = await catalog();
  } catch {
    initialCatalog = undefined;
  }

  const activeProducts = initialCatalog?.products.filter(p => p.active && !p.id.startsWith('share-cookie-') && !p.id.startsWith('cup-cookie-')) ?? [];
  const collectionItems = [
    ...activeProducts.map((p, index) => ({ '@type': 'ListItem', position: index + 1, name: p.name, url: `${SITE_URL}${productPath(p)}` })),
    ...(initialCatalog?.products.some(p => p.active && p.id.startsWith('share-cookie-')) ? [{ '@type': 'ListItem', position: activeProducts.length + 1, name: 'Kaşıkta Aşk', url: `${SITE_URL}/kurabiyeler/kasikta-ask` }] : []),
    ...(initialCatalog?.products.some(p => p.active && p.id.startsWith('cup-cookie-')) ? [{ '@type': 'ListItem', position: activeProducts.length + 2, name: 'Bir Bardak Aşk', url: `${SITE_URL}/kurabiyeler/bir-bardak-ask` }] : []),
  ];
  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Pink Rose Cafe Kurabiyelerimiz',
    description,
    url: `${SITE_URL}/kurabiyeler`,
    isPartOf: { '@id': `${SITE_URL}/#website` },
    ...(collectionItems.length
      ? {
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: collectionItems.length,
            itemListElement: collectionItems,
          },
        }
      : {}),
  };

  const breadcrumbSchema = breadcrumbJsonLd([
    { name: 'Ana Sayfa', path: '' },
    { name: 'Kurabiyelerimiz', path: '/kurabiyeler' },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <Storefront page="cookies" initialCatalog={initialCatalog} />
    </>
  );
}
