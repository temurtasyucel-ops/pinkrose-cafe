import type { Metadata } from 'next';
import CatalogStorefront from '@/components/catalog-storefront';
import { catalog } from '@/db/store';
import { seed } from '@/lib/seed';
import { buildPageMetadata } from '@/lib/seo';

const title = 'Kutlama, Ofis ve Etkinlikler | Pink Rose Cafe';
const description = 'Doğum günü, ofis ikramı ve etkinlikler için el yapımı cookie çeşitlerini inceleyin. Toplu adet, fiyat ve teslimat koşulları WhatsApp üzerinden birebir görüşülür.';
export const metadata: Metadata = buildPageMetadata({ title, description, path: '/kutlama-etkinlik' });
export const dynamic = 'force-dynamic';

export default async function Page() {
  let source;
  try { source = await catalog(); } catch { source = seed; }
  return <CatalogStorefront catalog={source} mode="events"/>;
}
