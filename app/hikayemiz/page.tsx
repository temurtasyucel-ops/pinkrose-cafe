import Link from 'next/link';
import type { Metadata } from 'next';
import { catalog } from '@/db/store';
import { seed } from '@/lib/seed';
import StorefrontImage from '@/components/storefront-image';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Hikâyemiz | Pink Rose Cafe',
  description: 'Pink Rose Cafe’nin Manisa’da başlayan ev mutfağı hikâyesini ve el yapımı cookie anlayışını keşfedin.',
  path: '/hikayemiz',
});
export const dynamic = 'force-dynamic';

export default async function StoryPage() {
  const current = await catalog().catch(() => null);
  const product = (current || seed).products.find(p => p.active && p.insideImage);
  return <main className="pr-info-story">
    <section className="pr-info-hero">
      <div className="pr-info-copy">
        <p className="pr-eyebrow"><span className="pr-dot"/> BİR MUTFAK. BİR HİKÂYE.</p>
        <h1>Pink Rose’un hikâyesi.</h1>
        <p>Pink Rose Cafe, Manisa’da ev mutfağında başlayan bir kurabiye hikâyesi. Arife Betül Boztepe’nin hazırladığı el yapımı lezzetler; Callebaut Belçika çikolatası ve %100 yayık tereyağıyla, küçük molalara eşlik etmek için hazırlanıyor.</p>
        <Link href="/kurabiyeler" className="pr-primary">Ürün kataloğunu keşfet <span aria-hidden="true">→</span></Link>
      </div>
      {product?.insideImage && <div className="pr-info-art"><StorefrontImage src={product.insideImage} alt={product.name + ' iç görünüş'} width={1000} height={1250} sizes="(max-width: 760px) 100vw, 50vw" loading="eager"/></div>}
    </section>
    <section className="pr-story-note">
      <h2>Her cookie’nin ayrı bir karakteri var.</h2>
      <p>Her ürünün tarifi, dolgusu ve karakteri ayrı. Ürün kataloğunda çeşitleri, gramajları, kalori ve içerik bilgilerini inceleyebilirsiniz.</p>
      <p>Bu internet sitesi ürün tanıtım kataloğudur. Web sitesi üzerinden sepet, sipariş veya ödeme işlemi yapılmaz; satış koşulları bireysel WhatsApp iletişiminde görüşülür.</p>
      <Link href="/iletisim" className="pr-secondary">İletişim bilgileri <span aria-hidden="true">↗</span></Link>
    </section>
  </main>;
}
