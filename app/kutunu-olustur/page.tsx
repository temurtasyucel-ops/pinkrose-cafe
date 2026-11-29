import type { Metadata } from 'next';
import Storefront from '../storefront';
import { catalog } from '@/db/store';
import { buildPageMetadata, breadcrumbJsonLd, safeJsonLd } from '@/lib/seo';

const title = 'Kutunu Oluştur | Manisa Cookie Kutusu | Pink Rose Cafe';
const description =
  'Kutu boyunu seç, Pink Rose el yapımı kurabiyelerini dilediğin gibi karıştır. Çoklu alımda adet avantajıyla kendi cookie kutunu hazırla.';

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: '/kutunu-olustur',
});

export const dynamic = 'force-dynamic';

const breadcrumbSchema = breadcrumbJsonLd([
  { name: 'Ana Sayfa', path: '' },
  { name: 'Kutunu Oluştur', path: '/kutunu-olustur' },
]);

export default async function Page() {
  let initialCatalog;
  try {
    initialCatalog = await catalog();
  } catch {}
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <Storefront page="box" initialCatalog={initialCatalog} />
    </>
  );
}
