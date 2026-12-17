import Link from 'next/link';
import StorefrontImage from '@/components/storefront-image';
import ProductNutrition from '@/components/product-nutrition';
import { FlavourNotes, ProductLabels } from '@/components/shop-experience';
import type { Campaign, Catalog, Product } from '@/lib/types';
import { money } from '@/lib/types';
import { productPath } from '@/lib/storefront-pages';
import { sharingCampaignPrice, vestelCampaignDefaults, validCampaignPricing } from '@/lib/campaign-pricing';

type Mode = 'home' | 'cookies' | 'product' | 'campaign';
type Props = {
  catalog: Catalog;
  mode?: Mode;
  product?: Product;
  campaign?: Campaign;
  campaignProducts?: Product[];
};

const whatsappLink = (phone: string, message: string) => {
  let digits = phone.replace(/\\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = '90' + digits.slice(1);
  if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits;
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
};

function Header({ catalog, campaign }: { catalog: Catalog; campaign?: Campaign }) {
  const phone = catalog.settings.whatsapp || '905075738349';
  return (
    <header className="sticky top-0 z-30 border-b border-[#f0cbdc] bg-[#fff9fc]/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <Link href="/" aria-label="Pink Rose Cafe ana sayfa" className="leading-tight">
          <span className="block text-xl font-black tracking-tight text-[#5b102d]">PINK ROSE <span className="text-[#a80000]">CAFE</span></span>
          <span className="block text-[9px] tracking-[.16em] text-[#9b647b]">EL YAPIMI COOKIE & KURABİYE</span>
        </Link>
        <nav className="flex items-center gap-3 text-xs font-semibold text-[#5b102d] sm:gap-5 sm:text-sm">
          <Link href="/kurabiyeler">Ürünler</Link>
          <a href="https://www.instagram.com/pinkrosecafe.tr/" target="_blank" rel="noreferrer">Instagram</a>
          <a href={whatsappLink(phone, 'Merhaba, Pink Rose Cafe ürünleri hakkında bilgi almak istiyorum.')} target="_blank" rel="noreferrer" className="rounded-full bg-[#a80000] px-3 py-2 text-white sm:px-4">WhatsApp</a>
        </nav>
      </div>
      {campaign && <div className="mx-auto mt-2 max-w-6xl text-center text-[10px] font-bold tracking-[.15em] text-[#a80000]">VESTEL’E ÖZEL ÜRÜN KATALOĞU</div>}
    </header>
  );
}

function ProductCard({ product, campaign, campaignPrice }: { product: Product; campaign?: boolean; campaignPrice?: number }) {
  const href = product.id.startsWith('share-cookie-') ? '/kurabiyeler/kasikta-ask' : product.id.startsWith('cup-cookie-') ? '/kurabiyeler/bir-bardak-ask' : productPath(product);
  const shownPrice = campaignPrice ?? product.price;
  return (
    <article className="overflow-hidden rounded-2xl border border-[#edc7d9] bg-white shadow-sm">
      <Link href={href} className="block">
        <div className="relative aspect-[4/5] bg-[#fff2f7]">
          {product.image ? <StorefrontImage src={product.image} alt={product.name} width={720} height={900} sizes="(max-width: 700px) 50vw, 300px" loading="lazy"/> : <div className="flex h-full items-center justify-center text-4xl text-[#a80000]">Pink Rose</div>}
        </div>
      </Link>
      <div className="space-y-2 p-4">
        <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#9b647b]">{product.category}</p>
        <Link href={href} className="block text-lg font-bold text-[#5b102d]">{product.name}</Link>
        <p className="line-clamp-3 text-sm leading-6 text-[#80556a]">{product.description}</p>
        <div className="flex flex-wrap items-baseline gap-2 pt-1">
          <strong className="text-xl text-[#a80000]">{money(shownPrice)}</strong>
          {campaign && shownPrice < product.price && <del className="text-xs text-[#9b647b]">{money(product.price)}</del>}
        </div>
        {product.weight && <p className="text-xs text-[#80556a]">{product.weight}{product.calories ? ' · ' + product.calories + ' kcal' : ''}</p>}
        <Link href={href} className="inline-flex pt-1 text-sm font-bold text-[#a80000] underline underline-offset-4">Ürün detayları</Link>
      </div>
    </article>
  );
}

function ProductInformation({ product }: { product: Product }) {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2">
      <section className="rounded-2xl border border-[#edc7d9] bg-white p-5">
        <h2 className="mb-2 text-lg font-bold text-[#5b102d]">İçindekiler</h2>
        <p className="text-sm leading-6 text-[#80556a]">{product.ingredients || product.description}</p>
      </section>
      <section className="rounded-2xl border border-[#edc7d9] bg-white p-5">
        <h2 className="mb-2 text-lg font-bold text-[#5b102d]">Alerjen bilgisi</h2>
        <p className="text-sm leading-6 text-[#80556a]">{product.allergens || 'Alerjen bilgisi için WhatsApp üzerinden bilgi alınız.'}</p>
        <p className="mt-3 text-xs leading-5 text-[#80556a]">Üretim alanı ve ekipman ortak kullanımı nedeniyle çapraz bulaşma riski olabilir. Alerjiniz varsa tüketmeden önce ürün özelindeki içerik ve çapraz bulaşma durumunu yazılı olarak teyit edin.</p>
      </section>
    </div>
  );
}

export default function CatalogStorefront({ catalog, mode = 'home', product, campaign, campaignProducts }: Props) {
  const active = catalog.products.filter(p => p.active && p.stock);
  const products = (campaignProducts || active).filter(p => p.active);
  const phone = catalog.settings.whatsapp || '905075738349';
  const inquiry = whatsappLink(phone, product ? 'Merhaba, ' + product.name + ' ürününün içeriği ve güncel durumu hakkında bilgi almak istiyorum.' : 'Merhaba, Pink Rose Cafe ürünleri hakkında bilgi almak istiyorum.');
  const config = campaign?.pricing && validCampaignPricing(campaign.pricing) ? campaign.pricing : vestelCampaignDefaults;
  const shownProducts = mode === 'campaign' ? products : active;
  const title = mode === 'home' ? 'Manisa’dan, sevgiyle hazırlanan el yapımı cookie’ler' : mode === 'cookies' ? 'El yapımı cookie ve kurabiyeler' : mode === 'campaign' ? (campaign?.title || 'Vestel’e özel lezzetler') : product?.name || 'Pink Rose Cafe';
  const description = mode === 'campaign' ? (campaign?.text || 'Pink Rose Cafe ürünlerini ve Vestel’e özel fiyatları inceleyin.') : 'Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan el yapımı lezzetler.';

  if (mode === 'product' && product) {
    const productHref = productPath(product);
    return (
      <div className="min-h-screen bg-[#fff9fc] text-[#5b102d]">
        <Header catalog={catalog}/>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <Link href="/kurabiyeler" className="text-sm font-semibold text-[#a80000] underline">← Tüm ürünler</Link>
          <div className="mt-5 grid gap-8 md:grid-cols-2">
            <div className="grid gap-3 sm:grid-cols-2">
              {product.image && <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#fff2f7] sm:col-span-2"><StorefrontImage src={product.image} alt={product.name} width={1000} height={1250} sizes="(max-width: 700px) 100vw, 50vw" loading="eager"/></div>}
              {product.insideImage && <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#fff2f7] sm:col-span-2"><StorefrontImage src={product.insideImage} alt={product.name + ' iç dolgu'} width={1000} height={1250} sizes="(max-width: 700px) 100vw, 50vw" loading="lazy"/></div>}
            </div>
            <section>
              <p className="text-xs font-bold tracking-[.16em] text-[#a80000]">{product.category}</p>
              <h1 className="mt-2 text-4xl font-black">{product.name}</h1>
              <FlavourNotes product={product} language="tr"/>
              <ProductLabels product={product} language="tr"/>
              <p className="mt-4 leading-7 text-[#80556a]">{product.description}</p>
              <div className="mt-5 flex flex-wrap items-baseline gap-3"><strong className="text-3xl text-[#a80000]">{money(product.price)}</strong>{product.weight && <span className="text-sm text-[#80556a]">{product.weight}</span>}</div>
              <div className="mt-3"><ProductNutrition product={product} english={false} detail/></div>
              <a href={inquiry} target="_blank" rel="noreferrer" className="mt-6 inline-flex rounded-full bg-[#a80000] px-6 py-3 font-bold text-white">WhatsApp’tan bilgi al</a>
              <p className="mt-3 text-xs leading-5 text-[#80556a]">Bu sayfa ürün tanıtım kataloğudur. Web sitesi üzerinden sepet, sipariş veya ödeme işlemi yapılmaz. Ürün ve teslimat koşulları bireysel WhatsApp iletişimiyle görüşülür.</p>
              <Link href={productHref} className="sr-only">{product.name}</Link>
            </section>
          </div>
          <ProductInformation product={product}/>
        </main>
        <Footer catalog={catalog}/>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff9fc] text-[#5b102d]">
      <Header catalog={catalog} campaign={campaign}/>
      <main>
        <section className="mx-auto max-w-6xl px-4 py-10 text-center sm:py-16">
          <p className="text-xs font-bold tracking-[.2em] text-[#a80000]">{mode === 'campaign' ? 'VESTEL’E ÖZEL KATALOG' : 'MANİSA’DAN, SEVGİYLE'}</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#80556a] sm:text-base">{description}</p>
          {mode !== 'campaign' && <p className="mt-3 text-sm font-semibold text-[#5b102d]">Callebaut Belçika çikolatası · %100 yayık tereyağı</p>
          <p className="mx-auto mt-3 max-w-2xl text-xs leading-5 text-[#80556a]">Bu site ürün tanıtım kataloğudur; web sitesi üzerinden sepet, sipariş veya ödeme işlemi yapılmaz. Ürün ve teslimat koşulları bireysel WhatsApp iletişimiyle görüşülür.</p>}
          {mode === 'home' && <div className="mt-7"><Link href="/kurabiyeler" className="inline-flex rounded-full bg-[#a80000] px-7 py-3 font-bold text-white">Ürün kataloğunu incele</Link></div>}
          {mode === 'campaign' && <div className="mt-6 inline-flex rounded-full bg-[#ffd8ea] px-5 py-2 text-sm font-bold text-[#a80000]">Vestel çalışanlarına özel fiyatlar</div>}
        </section>
        {mode === 'campaign' && (
          <section className="mx-auto mb-8 max-w-6xl px-4">
            <div className="rounded-2xl border border-[#edc7d9] bg-white p-5">
              <h2 className="text-xl font-bold">Kampanya fiyat bilgileri</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {config.packages.map(pack => <div key={pack.qty} className="rounded-xl bg-[#fff2f7] p-3 text-center"><p className="text-xs text-[#80556a]">{pack.qty} adet</p><strong className="text-lg">{money(pack.price)}</strong></div>)}
                <div className="rounded-xl bg-[#fff2f7] p-3 text-center"><p className="text-xs text-[#80556a]">Tek ürün</p><strong className="text-lg">{money(config.singleItemPrice)}</strong></div>
              </div>
              <p className="mt-3 text-xs leading-5 text-[#80556a]">Etkinlik fiyatı: {money(config.eventUnitPrice)} / adet, en az {config.eventMinQty} adet. Ücretsiz elden teslimat; teslim noktası ve saat bireysel WhatsApp iletişiminde netleştirilir.</p>
            </div>
          </section>
        )}
        <section className="mx-auto max-w-6xl px-4 pb-12">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {shownProducts.map(p => {
              const isShare = p.id.startsWith('share-cookie-') || p.id.startsWith('cup-cookie-');
              const price = mode === 'campaign' ? (isShare ? sharingCampaignPrice(p) : config.singleItemPrice) : p.price;
              return <ProductCard key={p.id} product={p} campaign={mode === 'campaign'} campaignPrice={price}/>;
            })}
          </div>
          {mode !== 'campaign' && <div className="mt-10 rounded-2xl bg-[#fff2f7] p-5 text-center"><h2 className="text-xl font-bold">Ürünler hakkında bilgi</h2><p className="mt-2 text-sm text-[#80556a]">Ürün içeriği, stok durumu, hazırlık süresi ve teslimat koşulları için WhatsApp üzerinden birebir iletişim kurabilirsiniz.</p><a href={inquiry} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-full bg-[#a80000] px-6 py-3 font-bold text-white">WhatsApp’tan bilgi al</a></div>}
        </section>
      </main>
      <Footer catalog={catalog}/>
    </div>
  );
}

function Footer({ catalog }: { catalog: Catalog }) {
  return <footer className="border-t border-[#f0cbdc] bg-white px-4 py-8 text-sm text-[#80556a]"><div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 sm:flex-row"><div><strong className="text-[#5b102d]">Pink Rose Cafe</strong><p className="mt-1">El yapımı cookie & kurabiye</p></div><nav className="flex flex-wrap gap-4"><Link href="/iletisim">İletişim</Link><Link href="/yasal/gizlilik">Gizlilik</Link><Link href="/yasal/kvkk">KVKK</Link><Link href="/yasal/iptal-iade">İptal ve iade</Link></nav></div></footer>;
}
