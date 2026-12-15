import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import Storefront from '../../storefront';
import { catalog } from '@/db/store';
import { findProduct, productPath, productSlug, siteOrigin } from '@/lib/storefront-pages';
import { productAvailable } from '@/lib/shop-experience';
import { money } from '@/lib/types';
import { buildPageMetadata, breadcrumbJsonLd, safeJsonLd, SITE_URL } from '@/lib/seo';
import SharingCookieBuilder from '@/components/sharing-cookie-builder';
import CupCookieBuilder from '@/components/cup-cookie-builder';

const readCatalog = cache(catalog);
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = await readCatalog();
  if (slug === 'kasikta-ask') return buildPageMetadata({title:'Kaşıkta Aşk | Pink Rose Cafe',description:'Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan, sıcak servis edilen ve kaşıkla paylaşılan özel cookie. Orta ve büyük boy, üç lezzet seçeneği.',path:'/kurabiyeler/kasikta-ask'});
  if (slug === 'bir-bardak-ask') return buildPageMetadata({title:'Bir Bardak Aşk | Pink Rose Cafe',description:'10 gramlık mini cookie’lerle iki lezzet ve iki boy seçeneği.',path:'/kurabiyeler/bir-bardak-ask'});
  const p = findProduct(c.products, slug);

  if (!p) return { title: 'Ürün bulunamadı | Pink Rose Cafe', robots: { index: false, follow: true } };

  const flavourHighlights: Record<string, string> = {
    'cookie-1': 'Ceviz & Beyaz Çikolata',
    'cookie-2': 'Kırmızı Kakao',
    'cookie-3': 'Bitter Çikolata & Vişne',
    'cookie-4': 'Hindistan Cevizi',
    'cookie-5': 'İki Çikolata & Fındık',
    'cookie-6': 'Fındık & Çikolata',
    'cookie-7': 'Çıtır Çikolata',
    'cookie-8': 'Limon Dolgulu',
    'cookie-9': 'Elma & Tarçın',
  };
  const flavourHighlight = flavourHighlights[p.id];
  const title = flavourHighlight
    ? `${p.name} Cookie | ${flavourHighlight} | Pink Rose Cafe`
    : `${p.name} Cookie | Manisa | Pink Rose Cafe`;
  const firstDescription = p.description.split(/[.!?]/)[0]?.trim() || p.description;
  const description = `${p.name} (${money(p.price)}): ${firstDescription} Manisa'da siparişe özel hazırlanır; ücretsiz gel-al ve teslimat.`;

  return buildPageMetadata({
    title,
    description,
    path: productPath(p),
    image: p.image || undefined,
    imageAlt: `${p.name} el yapımı cookie`,
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const c = await readCatalog();
  if (slug === 'kasikta-ask') {
    const variants = c.products.filter(product => product.id.startsWith('share-cookie-') && product.active);
    if (!variants.length) notFound();
    return <SharingCookieBuilder products={variants} ordersPaused={!!c.settings.ordersPaused}/>;
  }
  if (slug === 'bir-bardak-ask') {
    const variants = c.products.filter(product => product.id.startsWith('cup-cookie-') && product.active);
    if (!variants.length) notFound();
    return <CupCookieBuilder products={variants} ordersPaused={!!c.settings.ordersPaused}/>;
  }
  const p = findProduct(c.products, slug);

  if (!p) notFound();
  if (slug !== productSlug(p)) permanentRedirect(productPath(p));

  const productUrl = siteOrigin + productPath(p);
  const images = [p.image, p.insideImage]
    .filter((image): image is string => Boolean(image))
    .map(image => new URL(image, siteOrigin).toString());

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description,
    ...(images.length ? { image: images } : {}),
    sku: p.id,
    category: p.category,
    brand: { '@type': 'Brand', name: 'Pink Rose Cafe' },
    url: productUrl,
    ...(p.calories
      ? {
          nutrition: {
            '@type': 'NutritionInformation',
            calories: `${p.calories} kcal`,
            ...(p.weight ? { servingSize: p.weight } : {}),
          },
        }
      : {}),
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'TRY',
      price: (p.price / 100).toFixed(2),
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE_URL}/#organization` },
      ...(!c.settings.ordersPaused
        ? { availability: productAvailable(p) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' }
        : {}),
    },
  };

  const breadcrumbSchema = breadcrumbJsonLd([
    { name: 'Ana Sayfa', path: '' },
    { name: 'Kurabiyelerimiz', path: '/kurabiyeler' },
    { name: p.name, path: productPath(p) },
  ]);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(productSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} />
      <Storefront page="product" productId={p.id} initialCatalog={c} />
    </>
  );
}
