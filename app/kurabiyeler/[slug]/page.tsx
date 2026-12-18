import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import CatalogStorefront from '@/components/catalog-storefront';
import { catalog } from '@/db/store';
import { findProduct, productSlug, productPath } from '@/lib/storefront-pages';
import { buildPageMetadata } from '@/lib/seo';
import { liveCampaign } from '@/lib/types';

const readCatalog = cache(catalog);
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }>; searchParams?: Promise<{ kampanya?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = await readCatalog();
  if (slug === 'kasikta-ask') return buildPageMetadata({title:'Kaşıkta Aşk | Pink Rose Cafe',description:'Kaşıkta Aşk ürününün boyut ve lezzet seçeneklerini, içerik ve ürün bilgilerini inceleyin.',path:'/kurabiyeler/kasikta-ask'});
  if (slug === 'bir-bardak-ask') return buildPageMetadata({title:'Bir Bardak Aşk | Pink Rose Cafe',description:'Bir Bardak Aşk mini cookie seçenekleri, içerik ve ürün bilgileri.',path:'/kurabiyeler/bir-bardak-ask'});
  const p = findProduct(c.products, slug);
  if (!p) return { title: 'Ürün bulunamadı | Pink Rose Cafe', robots: { index: false, follow: true } };
  return buildPageMetadata({title:p.name + ' Cookie | Pink Rose Cafe',description:p.name + ': ' + p.description + ' Ürün fiyatı, gramajı, kalori ve içerik bilgileri.',path:'/kurabiyeler/' + slug,image:p.image||undefined,imageAlt:p.name + ' el yapımı cookie'});
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const query: { kampanya?: string | string[] } = searchParams ? await searchParams : {};
  const campaignSlug = Array.isArray(query.kampanya) ? query.kampanya[0] : query.kampanya;
  const c = await readCatalog();
  const campaign = campaignSlug === 'vestel' ? c.campaigns.find(value => value.slug === 'vestel' && liveCampaign(value)) : undefined;
  if (slug === 'kasikta-ask' || slug === 'bir-bardak-ask') {
    const prefix = slug === 'kasikta-ask' ? 'share-cookie-' : 'cup-cookie-';
    const variants = c.products.filter(p => p.id.startsWith(prefix) && p.active);
    if (!variants.length) notFound();
    return <CatalogStorefront catalog={{...c, products:variants}} mode="cookies" campaign={campaign}/>;
  }
  const product = findProduct(c.products, slug);
  if (!product) notFound();
  if (slug !== productSlug(product)) permanentRedirect(productPath(product));
  return <CatalogStorefront catalog={c} mode="product" product={product} campaign={campaign}/>;
}
