import type { Metadata } from 'next';
import Storefront from '../storefront';
import { catalog } from '@/db/store';
import { buildPageMetadata, breadcrumbJsonLd, safeJsonLd } from '@/lib/seo';

const title = 'Kutlama, Ofis ve Etkinlik Siparişleri | Pink Rose Cafe';
const description =
  'Manisa ve İzmir’de doğum günü, ofis ikramı ve etkinlikler için 10+ adet el yapımı cookie toplu sipariş talebini paylaş. Adet ve tarihi birlikte planlayalım.';

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: '/kutlama-etkinlik',
});

export const dynamic = 'force-dynamic';

const breadcrumbSchema = breadcrumbJsonLd([
  { name: 'Ana Sayfa', path: '' },
  { name: 'Kutlama & Etkinlik', path: '/kutlama-etkinlik' },
]);

export default async function Page() {
  let initialCatalog;
  try {
    initialCatalog = await catalog();
  } catch {}
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <Storefront page="events" initialCatalog={initialCatalog} />
    </>
  );
}
