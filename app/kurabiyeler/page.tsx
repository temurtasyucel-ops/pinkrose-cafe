import type { Metadata } from 'next';
import CatalogStorefront from '@/components/catalog-storefront';
import { catalog } from '@/db/store';
import { seed } from '@/lib/seed';
import { buildPageMetadata, breadcrumbJsonLd, safeJsonLd, SITE_URL } from '@/lib/seo';
import { productPath } from '@/lib/storefront-pages';

const title = 'El Yapımı Cookie ve Kurabiyeler | Pink Rose Cafe';
const description = 'Gülpembe, Kara Sevda, Şah Mat ve tüm el yapımı cookie çeşitlerini; gramaj, kalori, içerik ve ürün fiyatlarıyla inceleyin.';
export const metadata: Metadata = buildPageMetadata({ title, description, path: '/kurabiyeler', imageAlt: 'Pink Rose el yapımı cookie ve kurabiye çeşitleri' });
export const dynamic = 'force-dynamic';

export default async function Page() {
  let initialCatalog;
  try { initialCatalog = await catalog(); } catch { initialCatalog = undefined; }
  const source = initialCatalog || seed;
  const products = source.products.filter(p => p.active);
  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Pink Rose Cafe Ürün Kataloğu',
    description,
    url: SITE_URL + '/kurabiyeler',
    mainEntity: { '@type': 'ItemList', numberOfItems: products.length, itemListElement: products.map((p, index) => ({ '@type': 'ListItem', position: index + 1, name: p.name, url: SITE_URL + productPath(p) })) }
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionSchema) }} /><CatalogStorefront catalog={source} mode="cookies" /></>;
}
