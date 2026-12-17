'use client';
import { productAllergenDeclaration } from '@/lib/allergens';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import StorefrontImage from '@/components/storefront-image';
import ProductNutrition from '@/components/product-nutrition';
import { FlavourNotes, ProductLabels } from '@/components/shop-experience';
import type { Campaign, Catalog, Product } from '@/lib/types';
import { money } from '@/lib/types';
import { localContent, type Language } from '@/lib/i18n';
import { productPath, homeSelection } from '@/lib/storefront-pages';
import { sharingCampaignPrice, vestelCampaignDefaults, validCampaignPricing } from '@/lib/campaign-pricing';

type Mode = 'home' | 'cookies' | 'product' | 'campaign' | 'events';
type Props = {
  catalog: Catalog;
  mode?: Mode;
  product?: Product;
  campaign?: Campaign;
  campaignProducts?: Product[];
};

const whatsappLink = (phone: string, message: string) => {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = '90' + digits.slice(1);
  if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits;
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
};

function Header({ catalog, campaign, language, onLanguage }: { catalog: Catalog; campaign?: Campaign; language: Language; onLanguage: (value: Language) => void }) {
  const phone = catalog.settings.whatsapp || '905075738349';
  return (
    <header className="sticky top-0 z-30 border-b border-[#f0cbdc] bg-[#fff9fc] px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
        <Link href="/" aria-label="Pink Rose Cafe ana sayfa" className="leading-tight">
          <span className="block text-base font-black tracking-tight text-[#5b102d] min-[360px]:text-lg sm:text-xl">PINK ROSE <span className="text-[#a80000]">CAFE</span></span>
          <span className="block text-[8px] text-[#9b647b] sm:text-[9px]">El yapımı cookie & kurabiye</span>
        </Link>
        <nav className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5b102d] sm:gap-5 sm:text-sm">
          <Link className="hidden sm:inline" href="/kurabiyeler">{language === 'en' ? 'Products' : 'Ürünler'}</Link>
          <Link className="hidden md:inline" href="/kutlama-etkinlik">{language === 'en' ? 'Events' : 'Etkinlik'}</Link>
          <a className="hidden sm:inline" href="https://www.instagram.com/pinkrosecafe.tr/" target="_blank" rel="noreferrer">Instagram</a>
          <div role="group" className="flex items-center gap-2" aria-label={language === 'en' ? 'Language' : 'Dil'}><button type="button" onClick={() => onLanguage('tr')} aria-pressed={language === 'tr'} className="grid min-h-11 min-w-9 place-items-center rounded px-1 py-1 text-xs font-bold">TR</button><button type="button" onClick={() => onLanguage('en')} aria-pressed={language === 'en'} className="grid min-h-11 min-w-9 place-items-center rounded px-1 py-1 text-xs font-bold">EN</button></div>
          <a href={whatsappLink(phone, language === 'en' ? 'Hello, I would like information about Pink Rose Cafe products.' : 'Merhaba, Pink Rose Cafe ürünleri hakkında bilgi almak istiyorum.')} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full bg-[#a80000] px-2 py-2 text-xs text-white sm:px-4 sm:text-sm">WhatsApp</a>
        </nav>
      </div>
      {campaign && <div className="mx-auto mt-2 max-w-6xl text-center text-xs font-semibold text-[#a80000]">Vestel’e özel ürün kataloğu</div>}
    </header>
  );
}

function ProductCard({ product, campaign, campaignPrice, campaignSlug, language }: { product: Product; campaign?: boolean; campaignPrice?: number; campaignSlug?: string; language: Language }) {
  const productHref = product.id.startsWith('share-cookie-') ? '/kurabiyeler/kasikta-ask' : product.id.startsWith('cup-cookie-') ? '/kurabiyeler/bir-bardak-ask' : productPath(product);
  const href = campaignSlug ? productHref + '?kampanya=' + encodeURIComponent(campaignSlug) : productHref;
  const detailHref = campaignSlug ? productPath(product) + '?kampanya=' + encodeURIComponent(campaignSlug) : productPath(product);
  const shownPrice = campaignPrice ?? product.price;
  const priceText = language === 'en' ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY' }).format(shownPrice / 100) : money(shownPrice);
  const originalPriceText = language === 'en' ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY' }).format(product.price / 100) : money(product.price);
  const name = campaign ? localContent(product, 'name', product.name, language) : product.id.startsWith('share-cookie-') ? 'Kaşıkta Aşk' : product.id.startsWith('cup-cookie-') ? 'Bir Bardak Aşk' : localContent(product, 'name', product.name, language);
  const category = localContent(product, 'category', product.category, language);
  const description = localContent(product, 'description', product.description, language);
  const allergens = localContent(product, 'allergens', productAllergenDeclaration(product.id, language) || (language === 'en' ? 'Ask us for allergen information.' : 'Alerjen bilgisi için WhatsApp üzerinden bilgi alınız.'), language);
  return (
    <article className="catalog-product-card flex h-full flex-col overflow-hidden border border-[#edc7d9] bg-white">
      <Link href={href} className="catalog-product-photo-link block">
        <div className="catalog-product-photo-frame relative aspect-square overflow-hidden bg-[#fff7fa] sm:aspect-[4/5]">
          {product.image ? <StorefrontImage src={product.image} alt={name} width={720} height={900} sizes="(max-width: 700px) 50vw, 300px" className="catalog-product-photo h-full w-full object-contain p-2.5 sm:p-4" loading="lazy"/> : <div className="flex h-full items-center justify-center text-4xl text-[#a80000]">Pink Rose</div>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <p className="hidden text-[13px] font-semibold text-[#80556a] sm:block">{category}</p>
        <Link href={href} className="catalog-product-title block min-h-10 text-base font-bold leading-5 text-[#5b102d] sm:text-lg sm:leading-6">{name}</Link>
        <p className="hidden text-sm leading-6 text-[#80556a] sm:line-clamp-3 sm:block">{description}</p>
        <div className="flex flex-wrap items-baseline gap-2 pt-1">
          <strong className="whitespace-nowrap text-lg text-[#a80000] sm:text-xl">{priceText}</strong>
          {campaign && shownPrice < product.price && <del className="text-xs text-[#9b647b]">{originalPriceText}</del>}
        </div>
        {product.weight && <p className="text-[13px] leading-5 text-[#80556a]">{product.weight}{product.calories ? ' · ≈' + product.calories + ' kcal' : ''}</p>}
        <details className="border-t border-[#f1d3e0] pt-1 text-[13px] leading-5 text-[#80556a]">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-[#5b102d]">{language === 'en' ? 'Allergen information' : 'Alerjen bilgisi'}</summary>
          <p className="pb-2 leading-5">{allergens}</p>
        </details>
        <Link href={detailHref} className="mt-auto inline-flex min-h-11 items-center pt-1 text-sm font-bold text-[#a80000] underline underline-offset-4" >{language === 'en' ? 'Product details' : 'Ürün detayları'}</Link>
      </div>
    </article>
  );
}

function ProductInformation({ product, language }: { product: Product; language: Language }) {
  const ingredients = localContent(product, 'ingredients', product.ingredients || product.description, language);
  const allergens = localContent(product, 'allergens', productAllergenDeclaration(product.id, language) || (language === 'en' ? 'Ask us for allergen information.' : 'Alerjen bilgisi için WhatsApp üzerinden bilgi alınız.'), language);
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2">
      <section className="rounded-2xl border border-[#edc7d9] bg-white p-5">
        <h2 className="mb-2 text-lg font-bold text-[#5b102d]">{language === 'en' ? 'Featured ingredients' : 'Öne çıkan içerikler'}</h2>
        <p className="text-sm leading-6 text-[#80556a]">{ingredients}</p>
        <p className="mt-3 text-xs leading-5 text-[#80556a]">{language === 'en' ? 'This is a flavour overview, not a complete ingredient list. Please confirm the full ingredient details with us on WhatsApp before ordering.' : 'Bu bölüm ürünün öne çıkan lezzet bileşenlerini tanıtır; tam bileşen listesi değildir. Sipariş öncesinde tam içerik bilgisini WhatsApp üzerinden teyit edin.'}</p>
      </section>
      <section className="rounded-2xl border border-[#edc7d9] bg-white p-5">
        <h2 className="mb-2 text-lg font-bold text-[#5b102d]">{language === 'en' ? 'Allergen information' : 'Alerjen bilgisi'}</h2>
        <p className="text-sm leading-6 text-[#80556a]">{allergens}</p>
      </section>
    </div>
  );
}

export default function CatalogStorefront({ catalog, mode = 'home', product, campaign, campaignProducts }: Props) {
  const [language, setLanguage] = useState<Language>('tr');
  useEffect(() => { try { if (localStorage.getItem('pinkrose-language') === 'en') setLanguage('en'); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem('pinkrose-language', language); } catch {} }, [language]);
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  const content = (source: Product | Campaign, field: string, fallback: string) => localContent(source, field, fallback, language);
  const displayMoney = (value: number) => language === 'en' ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY' }).format(value / 100) : money(value);
  const active = catalog.products.filter(p => p.active && p.stock);
  const products = (campaignProducts || active).filter(p => p.active);
  const phone = catalog.settings.whatsapp || '905075738349';
  const inquiryMessage = product
    ? campaign?.slug === 'vestel'
      ? (language === 'en' ? 'Hello, I am interested in ' + product.name + ' under the Vestel campaign. Please confirm its campaign price, current stock and delivery terms.' : 'Merhaba, Vestel kampanyasındaki ' + product.name + ' için kampanya fiyatını, güncel stok durumunu ve teslimat koşullarını teyit eder misiniz?')
      : (language === 'en' ? 'Hello, I would like information about the ingredients and current availability of ' + product.name + '.' : 'Merhaba, ' + product.name + ' ürününün içeriği ve güncel durumu hakkında bilgi almak istiyorum.')
    : campaign?.slug === 'vestel'
      ? (language === 'en' ? 'Hello, I would like information about the Vestel campaign products.' : 'Merhaba, Vestel kampanyası ürünleri hakkında bilgi almak istiyorum.')
      : (language === 'en' ? 'Hello, I would like information about Pink Rose Cafe products.' : 'Merhaba, Pink Rose Cafe ürünleri hakkında bilgi almak istiyorum.');
  const inquiry = whatsappLink(phone, inquiryMessage);
  const campaignLabel = campaign?.title || 'Vestel kampanyası';
  const campaignInquiry = whatsappLink(phone, language === 'en'
    ? 'Hello, please confirm the ' + campaignLabel + ' prices, current stock and delivery terms.'
    : 'Merhaba, ' + campaignLabel + ' fiyatlarını, güncel stok durumunu ve teslimat koşullarını teyit eder misiniz?');
  const config = campaign?.pricing && validCampaignPricing(campaign.pricing) ? campaign.pricing : vestelCampaignDefaults;
  const standardProducts = active.filter(p => !p.id.startsWith('share-cookie-') && !p.id.startsWith('cup-cookie-'));
  const shareProducts = active.filter(p => p.id.startsWith('share-cookie-'));
  const cupProducts = active.filter(p => p.id.startsWith('cup-cookie-'));
  const variantOnly = active.length > 0 && active.every(p => p.id.startsWith('share-cookie-') || p.id.startsWith('cup-cookie-'));
  const shownProducts = mode === 'campaign' ? products : mode === 'home' ? [...homeSelection(standardProducts), ...shareProducts.slice(0, 1), ...cupProducts.slice(0, 1)] : mode === 'cookies' && !variantOnly || mode === 'events' ? [...standardProducts, ...shareProducts.slice(0, 1), ...cupProducts.slice(0, 1)] : active;
  const title = mode === 'home' ? text('Manisa’da el yapımı cookie ve kurabiyeler', 'Handmade cookies and biscuits from Manisa') : mode === 'cookies' ? text('El yapımı cookie ve kurabiyeler', 'Handmade cookies') : mode === 'events' ? text('Kutlama, ofis ve etkinlikler için cookie', 'Handmade cookies for celebrations, offices and events') : mode === 'campaign' ? (campaign ? content(campaign, 'title', campaign.title || text('Vestel’e özel lezzetler', 'Special Vestel offers')) : text('Vestel’e özel lezzetler', 'Special Vestel offers')) : product ? content(product, 'name', product.name) : 'Pink Rose Cafe';
  const description = mode === 'campaign' ? (campaign ? content(campaign, 'text', campaign.text || text('Pink Rose Cafe ürünlerini ve Vestel’e özel fiyatları inceleyin.', 'Explore Pink Rose Cafe products and special Vestel prices.')) : text('Pink Rose Cafe ürünlerini ve Vestel’e özel fiyatları inceleyin.', 'Explore Pink Rose Cafe products and special Vestel prices.')) : mode === 'events' ? text('Kurumsal ikram, doğum günü ve etkinlikler için ürün çeşitlerini inceleyin. Toplu adet, güncel fiyat ve teslimat koşullarını WhatsApp üzerinden birebir görüşelim.', 'Explore our products for office catering, birthdays and events. Discuss quantities, current prices and delivery terms directly with us on WhatsApp.') : text('Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan el yapımı lezzetler.', 'Handmade treats prepared with Callebaut Belgian chocolate and 100% churned butter.');

  if (mode === 'product' && product) {
    const detailPrice = campaign ? (product.id.startsWith('share-cookie-') || product.id.startsWith('cup-cookie-') ? sharingCampaignPrice(product) : config.singleItemPrice) : product.price;
    return (
      <div className="min-h-screen bg-[#fff9fc] text-[#5b102d]">
        <Header catalog={catalog} campaign={campaign} language={language} onLanguage={setLanguage}/>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
          {campaign?.slug === 'vestel' ? <Link href={'/kampanya/' + campaign.slug} className="text-sm font-semibold text-[#a80000] underline">← {text('Vestel kampanyasına dön', 'Back to the Vestel offer')}</Link> : <Link href="/kurabiyeler" className="text-sm font-semibold text-[#a80000] underline">← {text('Tüm ürünler', 'All products')}</Link>}
          <div className="mt-5 grid gap-8 md:grid-cols-2">
            <div className="grid gap-3 sm:grid-cols-2">
              {product.image && <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#fff2f7] sm:col-span-2"><StorefrontImage src={product.image} alt={content(product, 'name', product.name)} width={1000} height={1250} sizes="(max-width: 700px) 100vw, 50vw" loading="eager"/></div>}
              {product.insideImage && <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#fff2f7] sm:col-span-2"><StorefrontImage src={product.insideImage} alt={content(product, 'name', product.name) + (language === 'en' ? ' filling' : ' iç dolgu')} width={1000} height={1250} sizes="(max-width: 700px) 100vw, 50vw" loading="lazy"/></div>}
            </div>
            <section>
              <p className="text-xs font-bold tracking-[.16em] text-[#a80000]">{content(product, 'category', product.category)}</p>
              <h1 className="mt-2 text-4xl font-black">{content(product, 'name', product.name)}</h1>
              <FlavourNotes product={product} language={language}/>
              <ProductLabels product={product} language={language}/>
              <p className="mt-4 leading-7 text-[#80556a]">{content(product, 'description', product.description)}</p>
              <div className="mt-5 flex flex-wrap items-baseline gap-3"><strong className="text-3xl text-[#a80000]">{displayMoney(detailPrice)}</strong>{campaign && detailPrice < product.price && <del className="text-sm text-[#9b647b]">{displayMoney(product.price)}</del>}{product.weight && <span className="text-sm text-[#80556a]">{product.weight}</span>}</div>
              <div className="mt-3"><ProductNutrition product={product} english={language === 'en'} detail/></div>
              <a href={inquiry} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#a80000] px-6 py-3 font-bold text-white" >{text('WhatsApp’tan bilgi al', 'Ask on WhatsApp')}</a>
              <p className="mt-3 text-xs leading-5 text-[#80556a]">{text('Bu sayfa ürün tanıtım kataloğudur. Web sitesi üzerinden sepet, sipariş veya ödeme işlemi yapılmaz. Ürün ve teslimat koşulları bireysel WhatsApp iletişimiyle görüşülür.', 'This page is a product catalogue only. No basket, online order or payment is available on the website. Product and delivery terms are discussed directly via WhatsApp.')}</p>
            </section>
          </div>
          <ProductInformation product={product} language={language}/>
        </main>
        <Footer catalog={catalog} language={language}/>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff9fc] text-[#5b102d]">
      <Header catalog={catalog} campaign={campaign} language={language} onLanguage={setLanguage}/>
      <main>
        <section className="mx-auto max-w-6xl px-4 py-10 text-center sm:py-16">
          <p className="text-sm font-semibold text-[#a80000]">{mode === 'campaign' ? text('Vestel’e özel ürün kataloğu', 'Special product catalogue for Vestel employees') : text('Pink Rose Cafe · Manisa', 'Pink Rose Cafe · Manisa')}</p>
          <h1 className="mx-auto mt-3 max-w-3xl text-3xl font-black leading-tight sm:text-5xl">{title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[#80556a]">{description}</p>
          {mode !== 'campaign' && <><p className="mt-3 text-sm font-semibold text-[#5b102d]">{text('Callebaut Belçika çikolatası · %100 yayık tereyağı', 'Callebaut Belgian chocolate · 100% churned butter')}</p><p className="mx-auto mt-3 max-w-2xl text-xs leading-5 text-[#80556a]">{text('Bu site ürün tanıtım kataloğudur; web sitesi üzerinden sepet, sipariş veya ödeme işlemi yapılmaz. Ürün ve teslimat koşulları bireysel WhatsApp iletişimiyle görüşülür.', 'This website is a product catalogue only. No basket, online order or payment is available. Product and delivery terms are discussed directly via WhatsApp.')}</p></>}
          {mode === 'home' && <div className="mt-7"><Link href="/kurabiyeler" className="inline-flex rounded-full bg-[#a80000] px-7 py-3 font-bold text-white">{text('Ürün kataloğunu incele', 'Explore the catalogue')}</Link></div>}
          {mode === 'events' && <div className="mt-7"><a href={inquiry} target="_blank" rel="noreferrer" className="inline-flex rounded-full bg-[#a80000] px-7 py-3 font-bold text-white">{text('Toplu talepler için WhatsApp’tan bilgi al', 'Ask about group orders on WhatsApp')}</a></div>}
          {mode === 'campaign' && <div className="mt-6 inline-flex rounded-full bg-[#ffd8ea] px-5 py-2 text-sm font-bold text-[#a80000]">{text('Vestel çalışanlarına özel fiyatlar', 'Special prices for Vestel employees')}</div>}
          {mode === 'cookies' && variantOnly && campaign?.slug === 'vestel' && <div className="mt-5"><Link href={'/kampanya/' + campaign.slug} className="inline-flex min-h-11 items-center font-bold text-[#a80000] underline underline-offset-4">← {text('Vestel kampanyasına dön', 'Back to the Vestel offer')}</Link></div>}
        </section>
        {mode === 'campaign' && (
          <section className="mx-auto mb-8 max-w-6xl px-4">
            <div className="border border-[#edc7d9] bg-white p-4 sm:p-5">
              <h2 className="text-xl font-bold">{text('Kampanya fiyat bilgileri', 'Campaign price information')}</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {config.packages.map(pack => <div key={pack.qty} className="min-h-20 border border-[#f1d3e0] bg-[#fff7fa] p-3 text-center"><p className="text-[13px] leading-5 text-[#80556a]">{pack.qty} {text('adet', 'items')}</p><strong className="text-base sm:text-lg">{displayMoney(pack.price)}</strong></div>)}
                <div className="col-span-2 min-h-20 border border-[#f1d3e0] bg-[#fff7fa] p-3 text-center sm:col-span-1"><p className="text-[13px] leading-5 text-[#80556a]">{text('Tek ürün', 'Single item')}</p><strong className="text-base sm:text-lg">{displayMoney(config.singleItemPrice)}</strong></div>
              </div>
              <p className="mt-3 text-base leading-6 text-[#80556a]">{text('Bu sayfa ürün ve kampanya fiyatlarını tanıtan katalogdur; web üzerinden sipariş veya ödeme alınmaz. Satış koşulları WhatsApp üzerinden birebir teyit edilir. ', 'This page is a product and campaign price catalogue only; no online order or payment is accepted. Sales terms are confirmed individually via WhatsApp. ')}{text('Etkinlik fiyatı', 'Event price')}: {displayMoney(config.eventUnitPrice)} / {text('adet', 'item')}, {text('en az', 'minimum')} {config.eventMinQty} {text('adet', 'items')}. {text('Ücretsiz elden teslimat; teslim noktası ve saat bireysel WhatsApp iletişiminde netleştirilir.', 'Free hand delivery; the handover point and time are arranged directly via WhatsApp.')}</p>
              <a href={campaignInquiry} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#a80000] px-5 py-3 text-center text-sm font-bold text-white sm:w-fit">{text('Kampanya fiyatı, stok ve teslimat için WhatsApp’tan bilgi al', 'Ask on WhatsApp about campaign prices, stock and delivery')}</a>
            </div>
          </section>
        )}
        <section className="mx-auto max-w-6xl px-4 pb-12">
          <div className="grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {shownProducts.map(p => {
              const isShare = p.id.startsWith('share-cookie-') || p.id.startsWith('cup-cookie-');
              const useCampaignPrice = mode === 'campaign' || (campaign?.slug === 'vestel' && variantOnly);
              const price = useCampaignPrice ? (isShare ? sharingCampaignPrice(p) : config.singleItemPrice) : p.price;
              return <ProductCard key={p.id} product={p} campaign={mode === 'campaign' || variantOnly} campaignPrice={price} campaignSlug={campaign?.slug === 'vestel' ? campaign.slug : undefined} language={language}/>;
            })}
          </div>
          {mode !== 'campaign' && <div className="mt-10 rounded-2xl bg-[#fff2f7] p-5 text-center"><h2 className="text-xl font-bold">{text('Ürünler hakkında bilgi', 'Product information')}</h2><p className="mt-2 text-sm text-[#80556a]">{text('Ürün içeriği, stok durumu, hazırlık süresi ve teslimat koşulları için WhatsApp üzerinden birebir iletişim kurabilirsiniz.', 'Contact us directly via WhatsApp for ingredients, availability, preparation time and delivery terms.')}</p><a href={inquiry} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-full bg-[#a80000] px-6 py-3 font-bold text-white">{text('WhatsApp’tan bilgi al', 'Ask on WhatsApp')}</a></div>}
        </section>
      </main>
      <Footer catalog={catalog} language={language}/>
    </div>
  );
}

function Footer({ catalog, language }: { catalog: Catalog; language: Language }) {
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  return <footer className="border-t border-[#f0cbdc] bg-white px-4 py-8 text-sm text-[#80556a]"><div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 sm:flex-row"><div><strong className="text-[#5b102d]">Pink Rose Cafe</strong><p className="mt-1">{text('El yapımı cookie & kurabiye', 'Handmade cookies')}</p></div><nav aria-label={text('Yasal ve iletişim bağlantıları', 'Legal and contact links')} className="flex max-w-3xl flex-wrap gap-x-4 gap-y-2"><Link href="/iletisim">{text('İletişim', 'Contact')}</Link><Link href="/yasal/gizlilik">{text('Gizlilik', 'Privacy')}</Link><Link href="/yasal/kvkk">KVKK</Link><Link href="/yasal/cerezler">{text('Çerez politikası', 'Cookie policy')}</Link><Link href="/yasal/iptal-iade">{text('İptal ve iade', 'Cancellation & returns')}</Link><Link href="/yasal/teslimat-odeme">{text('Teslimat ve ödeme', 'Delivery & payment')}</Link><Link href="/yasal/on-bilgilendirme">{text('Ön bilgilendirme', 'Pre-contract information')}</Link><Link href="/yasal/mesafeli-satis">{text('Mesafeli satış', 'Distance sales')}</Link><Link href="/yasal/ticari-ileti">{text('Ticari ileti', 'Commercial messages')}</Link><Link href="/yasal/kullanim">{text('Kullanım koşulları', 'Terms of use')}</Link></nav></div></footer>;
}
