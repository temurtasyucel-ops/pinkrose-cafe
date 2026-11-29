import type { Metadata } from 'next';
import Storefront from '../storefront';
import { catalog } from '@/db/store';
import { buildPageMetadata, breadcrumbJsonLd, safeJsonLd } from '@/lib/seo';

const title = 'Hikâyemiz | Manisa El Yapımı Cookie | Pink Rose Cafe';
const description =
  'Pink Rose Cafe’nin Manisa’da başlayan hikâyesini, Callebaut çikolata ve %100 yayık tereyağıyla siparişe özel hazırlık anlayışını keşfet.';

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: '/hikayemiz',
});

export const dynamic = 'force-dynamic';

const breadcrumbSchema = breadcrumbJsonLd([
  { name: 'Ana Sayfa', path: '' },
  { name: 'Hikâyemiz', path: '/hikayemiz' },
]);

export default async function Page() {
  let initialCatalog;
  try {
    initialCatalog = await catalog();
  } catch {}
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <Storefront page="story" initialCatalog={initialCatalog} />
    </>
  );
}
