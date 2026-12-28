'use client';
import { boxPriceRange, quantityOffer } from '@/lib/pricing';
import offerStyles from './catalog-box.module.css';
import { productAllergenDeclaration } from '@/lib/allergens';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import StorefrontImage from '@/components/storefront-image';
import ProductNutrition from '@/components/product-nutrition';
import EventInquiry from '@/components/event-inquiry';
import CatalogBox from '@/components/catalog-box';
import { FlavourNotes, ProductLabels } from '@/components/shop-experience';
import type { Campaign, Catalog, Product } from '@/lib/types';
import { money } from '@/lib/types';
import { localContent, type Language } from '@/lib/i18n';
import { productPath, homeSelection } from '@/lib/storefront-pages';
import { heroSelection } from '@/lib/hero';
import { sharingCampaignPrice, vestelCampaignDefaults, validCampaignPricing } from '@/lib/campaign-pricing';
import { catalogVariantFamilies, variantFlavourLabel, variantParts, variantSizeLabel } from '@/lib/catalog-variants';

type Mode = 'home' | 'cookies' | 'product' | 'campaign' | 'events' | 'box';
type Props = {
  catalog: Catalog;
  mode?: Mode;
  product?: Product;
  campaign?: Campaign;
  campaignProducts?: Product[];
  familyPrefix?: 'share-cookie-' | 'cup-cookie-';
};

const whatsappLink = (phone: string, message: string) => {
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = '90' + digits.slice(1);
  if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits;
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message);
};

function RoseMark() {
  return <svg viewBox="0 0 48 48" aria-hidden="true" className="pr-rose-mark"><path fill="currentColor" d="M24 2c4 0 6 5 8 7 3-2 8-3 11 0 3 3 2 8 0 11 3 2 5 5 4 9-1 4-5 6-9 6 0 5-4 9-8 9-3 0-5-2-6-4-3 3-6 5-10 3-4-2-5-6-5-10-4-1-8-4-8-9 0-4 3-7 7-9-1-4 0-9 4-11 4-2 8 0 11 3z"/><path d="M15 24c0-6 4-11 10-11s11 4 11 10c0 7-5 12-12 12-5 0-9-4-9-9 0-5 4-8 8-8 4 0 7 3 7 6s-2 5-5 5" fill="none" stroke="var(--pr-cream)" strokeWidth="2.5" strokeLinecap="round"/></svg>;
}

type SelectionView = 'cookies' | 'box';
function boxOffers(catalog:Catalog,language:Language) {
  const offer=quantityOffer(catalog);
  if(!offer)return null;
  const tr=language==='tr';
  const format=new Intl.NumberFormat(tr?'tr-TR':'en-GB',{maximumFractionDigits:2});
  const price=(amount:number)=>format.format(amount/100)+' TL';
  const range=(min:number,max:number)=>min===max?price(min):format.format(min/100)+'–'+price(max);
  const rows=offer.tiers.map(({minQty})=>{
    const quote=boxPriceRange(catalog,minQty)!;
    const unit=range(quote.unitMin,quote.unitMax);
    return {qty:minQty,total:range(quote.min,quote.max),unit,
      line:tr?minQty+' adetlik kutuda tanesi '+unit:unit+' each in a box of '+minQty};
  });
  const extra=offer.extraUnitPrice;
  const extraText=rows.length===4&&extra&&extra<offer.tiers[3].unitPrice?
    (tr?'8’den sonraki her kurabiye ':'Each cookie after the first 8 costs ')+range(Math.min(extra,offer.singleMin),Math.min(extra,offer.singleMax)):'';
  return {rows,extraText};
}

function OfferStrip({offer}:{offer:NonNullable<ReturnType<typeof boxOffers>>}) {
  const lines=[...offer.rows.map(row=>row.line),offer.extraText].filter(Boolean);
  const [index,setIndex]=useState(0);
  useEffect(()=>{
    if(lines.length<2||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const timer=window.setInterval(()=>setIndex(i=>(i+1)%lines.length),5000);
    return ()=>window.clearInterval(timer);
  },[lines.length]);
  return <a href="#kutu-fiyatlari">{lines[index%lines.length]} <span aria-hidden="true">↓</span></a>;
}

function BoxOffers({catalog,language}:{catalog:Catalog;language:Language}){
  const offer=boxOffers(catalog,language);
  if(!offer)return null;
  const tr=language==='tr';
  return <section className={offerStyles.offers} id="kutu-fiyatlari" aria-labelledby="offer-title">
    <h2 id="offer-title">{tr?'Kutu büyüdükçe, tanesi daha uygun':'More cookies, less per cookie'}</h2>
    <p>{tr?'Favorilerini aynı kutuda karıştır. İndirim, her kutudaki kurabiye sayısına göre otomatik uygulanır.':'Mix your favourites. The discount applies automatically to each box.'}</p>
    <ul>
      {offer.rows.map(({qty,total,unit})=><li key={qty}>
        <div className={offerStyles.cookieTray} aria-hidden="true">{Array.from({length:qty},(_,i)=><i key={i}/>)}</div>
        <b>{tr?qty+' adet':qty+' cookies'}</b>
        <strong>{total}</strong>
        <span>{unit}{tr?' / adet':' each'}</span>
      </li>)}
    </ul>
    {offer.extraText&&<p><strong>{offer.extraText}</strong></p>}
    <Link href="/kutunu-olustur" className="pr-primary">{tr?'Kutunu oluştur':'Build your box'} <span aria-hidden="true">→</span></Link>
  </section>;
}

function Header({ catalog, campaign, language, onLanguage, showLanguages = true, onSelectionView, home=false }: { home?:boolean; onSelectionView?: (view: SelectionView) => void; catalog: Catalog; campaign?: Campaign; language: Language; onLanguage: (value: Language) => void; showLanguages?: boolean }) {
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  const phone = catalog.settings.whatsapp || '905075738349';
  const message = text('Merhaba, Pink Rose Cafe ürünleri hakkında bilgi almak istiyorum.', 'Hello, I would like information about Pink Rose Cafe products.');
  function selectionLink(view: SelectionView, label: string) {
    const href = view === 'box' ? '/kutunu-olustur' : '/kurabiyeler';
    if (!onSelectionView) return <Link href={href}>{label}</Link>;
    return <a href={href} onClick={event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.currentTarget.closest('details')?.removeAttribute('open');
      if (location.pathname !== href) window.history.pushState(null, '', href);
      onSelectionView(view);
      window.scrollTo({top: 0, behavior: 'instant'});
    }}>{label}</a>;
  }
  const offer=home?boxOffers(catalog,language):null;
  const navLinks = <>
    {selectionLink('cookies', text('Ürünler', 'Products'))}
    {selectionLink('box', text('Kutunu oluştur', 'Build your box'))}
    <Link href="/hikayemiz">{text('Hikâyemiz', 'Our story')}</Link>
    <Link href="/kutlama-etkinlik">{text('Etkinlikler', 'Events')}</Link>
  </>;
  const languages = <div className="pr-languages" role="group" aria-label={text('Dil', 'Language')}>
    <button type="button" onClick={() => onLanguage('tr')} aria-pressed={language === 'tr'}>TR</button>
    <button type="button" onClick={() => onLanguage('en')} aria-pressed={language === 'en'}>EN</button>
  </div>;
  return <header className="pr-header">
    <div className="pr-announcement">
      {offer?<OfferStrip offer={offer}/>:<span>{text('Manisa’dan el yapımı cookie ve kurabiyeler', 'Handmade cookies and biscuits from Manisa')}</span>}
    </div>
    <div className="pr-nav">
      <Link href="/" className="pr-brand" aria-label={text('Pink Rose Cafe ana sayfa', 'Pink Rose Cafe home')}>
        <RoseMark/><span>PINK ROSE <small>CAFE</small></span>
      </Link>
      <nav className="pr-desktop-nav" aria-label={text('Ana menü', 'Main navigation')}>{navLinks}</nav>
      <div className="pr-nav-actions">
        {showLanguages && languages}
        <a className="pr-contact" href={whatsappLink(phone, message)} target="_blank" rel="noreferrer">WhatsApp <span aria-hidden="true">↗</span></a>
        <details className="pr-mobile-menu">
          <summary aria-label={text('Menüyü aç veya kapat', 'Open or close menu')}><span aria-hidden="true">☰</span></summary>
          <nav aria-label={text('Mobil menü', 'Mobile navigation')}>{navLinks}{showLanguages && languages}</nav>
        </details>
      </div>
    </div>
  </header>;
}

function FeatureHero({ catalog, language, campaign, products }: { catalog: Catalog; language: Language; campaign?: Campaign; products?: Product[] }) {
  const [slide, setSlide] = useState(0);
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  const isCampaign = Boolean(campaign);
  const isVestel = campaign?.slug === 'vestel';
  const selected = heroSelection(catalog.settings, catalog.products);
  const candidates = (products || catalog.products).filter(p => p.active && p.image);
  const campaignPhoto = candidates.find(p => p.id === 'cookie-3') || candidates[0];
  const slides = isCampaign ? (campaignPhoto ? [campaignPhoto] : []) : selected.products;
  const featured = slides[slide % Math.max(slides.length, 1)];
  const custom = !isCampaign && selected.mode === 'custom';
  const photo = custom ? selected.image : featured?.image;
  const name = custom ? selected.alt : featured ? localContent(featured, 'name', featured.name, language) : '';
  const changeSlide = (step: number) => setSlide(current => (current + step + slides.length) % slides.length);
  return <section className={'pr-hero' + (isCampaign ? ' pr-hero-campaign' : '')} data-enter>
    <div className="pr-hero-copy">
      <p className="pr-eyebrow"><span className="pr-dot"/> {isCampaign ? (isVestel ? text('VESTEL KAMPANYASI', 'VESTEL OFFER') : text('KAMPANYA', 'OFFER')) : text('PINK ROSE CAFE · MANİSA', 'PINK ROSE CAFE · MANISA')}</p>
      <h1>{isCampaign ? (isVestel ? <>{text('Vestel’e özel', 'Special for Vestel')} <em>{text('lezzetler.', 'treats.')}</em></> : <>{localContent(campaign!, 'title', campaign!.title, language)}</>) : <>{text('Cookie aşkı,', 'Cookie love,')} <em>{text('her ısırıkta.', 'in every bite.')}</em></>}</h1>
      <p className="pr-hero-description">{isCampaign ? (isVestel ? text('Vestel çalışanlarına özel ürünleri ve adetli alım fiyatlarını keşfedin.', 'Explore products and multi-item prices for Vestel employees.') : localContent(campaign!, 'text', campaign!.text, language)) : text('Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan el yapımı cookie ve kurabiyelerimizi keşfedin.', 'Discover our handmade cookies and biscuits with Callebaut Belgian chocolate and 100% churned butter.')}</p>
      <div className="pr-hero-actions">
        <a className="pr-primary" href={isCampaign?"#urunler":"/kurabiyeler"}>{text('Ürünleri keşfet', 'Explore products')} <span aria-hidden="true">{isCampaign?'↓':'→'}</span></a>
        {!isCampaign && <Link className="pr-secondary" href="/kutunu-olustur">{text('Kutunu oluştur', 'Build your box')} <span aria-hidden="true">↗</span></Link>}
      </div>
    </div>
    <div className="pr-hero-art" data-photo={!custom && (featured?.id === 'cookie-1' || featured?.id === 'cookie-3') ? 'pink' : undefined}>
      {photo ? <>
        <StorefrontImage key={photo} src={photo} alt={name} width={1000} height={1250} sizes="(max-width: 760px) 100vw, 50vw" className="pr-hero-image" loading="eager" fetchPriority="high"/>
        {slides.length > 1 && <div className="pr-art-tools">
          <button type="button" onClick={() => changeSlide(-1)} aria-label={text('Önceki ürün', 'Previous product')}>←</button>
          <span aria-live="polite">{slide % slides.length + 1} / {slides.length}</span>
          <button type="button" onClick={() => changeSlide(1)} aria-label={text('Sonraki ürün', 'Next product')}>→</button>
        </div>}
        {featured && !custom && <Link href={productPath(featured) + (campaign?.slug ? '?kampanya=' + encodeURIComponent(campaign.slug) : '')} className="pr-art-link">{name} <span aria-hidden="true">↗</span></Link>}
      </> : <div className="pr-art-fallback"><RoseMark/><span>Pink Rose Cafe</span></div>}
    </div>
  </section>;
}

function BrandRibbon({ language }: { language: Language }) {
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  return <div className="pr-ribbon" aria-label={text('Pink Rose özellikleri', 'Pink Rose highlights')}>
    {[text('EL YAPIMI', 'HANDMADE'), text('CALLEBAUT ÇİKOLATASI', 'CALLEBAUT CHOCOLATE'), text('YAYIK TEREYAĞI', 'CHURNED BUTTER'), text('MANİSA’DAN', 'FROM MANISA')].map(item => <span key={item}><b aria-hidden="true">✳</b> {item}</span>)}
  </div>;
}

function StoryFeature({ catalog, language }: { catalog: Catalog; language: Language }) {
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  const product = catalog.products.find(p => p.active && p.insideImage && p.id !== 'cookie-1') || catalog.products.find(p => p.active && p.insideImage);
  return <section className="pr-story">
    {product && <div className="pr-story-art"><StorefrontImage src={product.insideImage!} alt={localContent(product, 'name', product.name, language) + text(' iç görünüş', ' inside view')} width={960} height={1120} sizes="(max-width: 760px) 100vw, 42vw" className="pr-story-image"/></div>}
    <div className="pr-story-copy"><p className="pr-eyebrow"><span className="pr-dot"/> PINK ROSE CAFE</p>
      <h2>{text('Lezzetin içini de görün.', 'See what is inside.')}</h2>
      <p>{text('Her cookie’nin dışını ve dolgusunu yakından inceleyin. Pink Rose’un Manisa’da başlayan hikâyesini keşfedin.', 'Take a closer look at each cookie and its filling. Discover the Pink Rose story that began in Manisa.')}</p>
      <Link href="/hikayemiz" className="pr-secondary">{text('Hikâyemizi okuyun', 'Read our story')} <span aria-hidden="true">↗</span></Link>
    </div>
  </section>;
}

function ProductCard({ product, controls, variants, campaign, getCampaignPrice, campaignSlug, language }: { product: Product; controls?: (product: Product) => ReactNode; variants: Product[]; campaign?: boolean; getCampaignPrice?: (product: Product) => number; campaignSlug?: string; language: Language }) {
  const [selectedId, setSelectedId] = useState(product.id);
  const [showInside, setShowInside] = useState(false);
  const selectedProduct = variants.find(item => item.id === selectedId) || product;
  const isSharing = product.id.startsWith('share-cookie-');
  const isCup = product.id.startsWith('cup-cookie-');
  const family = catalogVariantFamilies.find(item => product.id.startsWith(item.prefix));
  const familyPrefix = family?.prefix ?? '';
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  const cardName = family?.[language] ?? localContent(product, 'name', product.name, language);
  const productHref = isSharing ? '/kurabiyeler/kasikta-ask' : isCup ? '/kurabiyeler/bir-bardak-ask' : productPath(product);
  const href = campaignSlug ? productHref + '?kampanya=' + encodeURIComponent(campaignSlug) : productHref;
  const detailPath = productPath(selectedProduct);
  const detailHref = campaignSlug ? detailPath + '?kampanya=' + encodeURIComponent(campaignSlug) : detailPath;
  const category = localContent(selectedProduct, 'category', selectedProduct.category, language);
  const description = localContent(selectedProduct, 'description', selectedProduct.description, language);
  const allergens = localContent(selectedProduct, 'allergens', productAllergenDeclaration(selectedProduct.id, language) || (language === 'en' ? 'Ask us for allergen information.' : 'Alerjen bilgisi için WhatsApp üzerinden bilgi alınız.'), language);
  const parts = (value: Product) => variantParts(value.id, familyPrefix);
  const sizes = Array.from(new Set(variants.map(item => parts(item).size).filter(Boolean)));
  const flavours = Array.from(new Set(variants.map(item => parts(item).flavour).filter(Boolean)));
  const selectedParts = parts(selectedProduct);
  const selectVariant = (size: string, flavour: string) => {
    const exact = variants.find(item => {
      const option = parts(item);
      return (!size || option.size === size) && (!flavour || option.flavour === flavour);
    });
    const fallback = exact || variants.find(item => !size || parts(item).size === size) || variants.find(item => !flavour || parts(item).flavour === flavour) || variants[0];
    if (fallback) setSelectedId(fallback.id);
  };
  const shownPrice = campaign ? (getCampaignPrice?.(selectedProduct) ?? selectedProduct.price) : selectedProduct.price;
  const priceText = language === 'en' ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY' }).format(shownPrice / 100) : money(shownPrice);
  const originalPriceText = language === 'en' ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY' }).format(selectedProduct.price / 100) : money(selectedProduct.price);
  const photoSource = variants.find(item => item.image && item.insideImage);
  const outside = selectedProduct.image || photoSource?.image || product.image;
  const inside = selectedProduct.insideImage || photoSource?.insideImage || product.insideImage;
  useEffect(() => { setShowInside(false); }, [selectedProduct.id]);
  return (
    <article className="catalog-product-card pr-product-card flex h-full flex-col overflow-hidden rounded-[1.6rem] border border-[#edc7d9] bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="pr-gallery" data-show-inside={showInside ? 'true' : 'false'} data-has-inside={Boolean(outside && inside)}>
        {outside ? <StorefrontImage src={outside} alt={cardName + text(' dış görünüş', ' outside view')} width={960} height={1200} sizes="(max-width: 639px) 94vw, (max-width: 900px) 46vw, 31vw" className="pr-gallery-outside" loading="lazy" draggable={false}/> : <span className="pr-photo-unavailable">{text('Fotoğraf henüz eklenmedi', 'Photo not yet available')}</span>}
        {outside && inside && <>
          <StorefrontImage src={inside} alt={cardName + text(' iç görünüş', ' inside view')} width={960} height={1200} sizes="(max-width: 639px) 94vw, (max-width: 900px) 46vw, 31vw" className="pr-gallery-inside" loading="lazy" draggable={false}/>
          <button type="button" className="pr-gallery-toggle" aria-label={cardName + text(' fotoğrafını değiştir', ' switch photo')} aria-pressed={showInside} onClick={() => setShowInside(value => !value)}>
            <span className="pr-gallery-hint" aria-hidden="true">↻ {text('Fotoğrafı değiştir', 'Switch photo')}</span>
          </button>
        </>}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <p className="hidden text-xs font-semibold text-[#9b647b] sm:block">{category}</p>
        <Link href={href} className="catalog-product-title block text-xl font-bold leading-6 text-[#5b102d] sm:text-2xl">{cardName}</Link>
        <p className="hidden text-sm leading-6 text-[#80556a] sm:line-clamp-2 sm:block">{description}</p>
        {family && (
          <div className="space-y-2.5 rounded-xl bg-[#fff7fa] p-3">
            {sizes.length > 1 && <fieldset>
              <legend className="mb-1.5 text-xs font-bold text-[#80556a]">{text('Boyut', 'Size')}</legend>
              <div className="flex flex-wrap gap-2">
                {sizes.map(size => <button key={size} type="button" aria-pressed={selectedParts.size === size} onClick={() => selectVariant(size, selectedParts.flavour)} className={'min-h-11 rounded-full border px-4 text-sm font-semibold ' + (selectedParts.size === size ? 'border-[#a80000] bg-[#a80000] text-white' : 'border-[#e7bfd1] bg-white text-[#5b102d]')}>
                  {variantSizeLabel(size, family.prefix, language)}
                </button>)}
              </div>
            </fieldset>}
            {flavours.length > 1 && <fieldset>
              <legend className="mb-1.5 text-xs font-bold text-[#80556a]">{text('Lezzet', 'Flavour')}</legend>
              <div className="flex flex-wrap gap-2">
                {flavours.map(flavour => <button key={flavour} type="button" aria-pressed={selectedParts.flavour === flavour} onClick={() => selectVariant(selectedParts.size, flavour)} className={'min-h-11 rounded-full border px-4 text-sm font-semibold ' + (selectedParts.flavour === flavour ? 'border-[#a80000] bg-[#a80000] text-white' : 'border-[#e7bfd1] bg-white text-[#5b102d]')}>
                  {variantFlavourLabel(flavour, language)}
                </button>)}
              </div>
            </fieldset>}
          </div>
        )}
        <div className="flex flex-wrap items-baseline gap-2 pt-1">
          <strong className="whitespace-nowrap text-2xl text-[#a80000]">{priceText}</strong>
          {campaign && shownPrice < selectedProduct.price && <del className="text-sm text-[#9b647b]">{originalPriceText}</del>}
        </div>
        {controls?.(selectedProduct)}
        {selectedProduct.weight && <p className="text-sm leading-5 text-[#80556a]">{selectedProduct.weight}{selectedProduct.calories ? ' · ≈' + selectedProduct.calories + ' kcal' : ''}</p>}
        <details className="border-t border-[#f1d3e0] pt-1 text-[13px] leading-5 text-[#80556a]">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-[#5b102d]">{language === 'en' ? 'Allergen information' : 'Alerjen bilgisi'}</summary>
          <p className="pb-2 leading-5">{allergens}</p>
        </details>
        <Link href={detailHref} className="mt-auto inline-flex min-h-11 items-center pt-1 text-sm font-bold text-[#a80000] underline underline-offset-4" >{language === 'en' ? 'Product details' : 'Ürün detayları'}</Link>
      </div>
    </article>
  );
}

type ProductCardGroup = { product: Product; variants: Product[]; key: string };

function productCardGroups(products: Product[], source: Product[]): ProductCardGroup[] {
  const groups: ProductCardGroup[] = [];
  const seen = new Set<string>();
  for (const product of products) {
    const prefix = product.id.startsWith('share-cookie-') ? 'share-cookie-' : product.id.startsWith('cup-cookie-') ? 'cup-cookie-' : '';
    if (!prefix) {
      groups.push({ product, variants: [product], key: product.id });
      continue;
    }
    if (seen.has(prefix)) continue;
    seen.add(prefix);
    const variants = source.filter(item => item.active && item.id.startsWith(prefix));
    const selected = variants.find(item => item.id === product.id) || variants[0] || product;
    groups.push({ product: selected, variants: variants.length ? variants : [product], key: prefix });
  }
  return groups;
}

function DetailGallery({ product, language }: { product: Product; language: Language }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const name = localContent(product, 'name', product.name, language);
  const images = [
    { src: product.image, label: language === 'en' ? 'Outside' : 'Dış görünüş' },
    { src: product.insideImage, label: language === 'en' ? 'Inside' : 'İç görünüş' },
  ].filter((image): image is { src: string; label: string } => Boolean(image.src));
  return <div className="pr-detail-gallery">
    <div className="pr-detail-track" ref={track} role="region" aria-label={name} tabIndex={0} onScroll={event => {
      const el = event.currentTarget;
      if (el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
    }}>
      {images.map(image => <div className="pr-detail-slide" key={image.label}>
        <StorefrontImage src={image.src} alt={name + ' · ' + image.label} width={1000} height={1250} sizes="(max-width: 767px) 100vw, 50vw" loading={image === images[0] ? 'eager' : 'lazy'}/>
      </div>)}
    </div>
    {images.length > 1 && <div className="pr-detail-controls" role="group" aria-label={language === 'en' ? 'Choose view' : 'Görünüş seçin'}>
      {images.map((image, i) => <button key={image.label} type="button" aria-pressed={index === i} onClick={() => {
        if (track.current) track.current.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });
        setIndex(i);
      }}>{image.label}</button>)}
    </div>}
  </div>;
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

export default function CatalogStorefront({ catalog, mode = 'home', product, campaign, campaignProducts, familyPrefix }: Props) {
  const [language, setLanguage] = useState<Language>('tr');
  const [filter, setFilter] = useState<'all' | 'single' | 'sharing' | 'cup'>('all');
  const [search, setSearch] = useState('');
  useEffect(() => { try { if (localStorage.getItem('pinkrose-language') === 'en') setLanguage('en'); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem('pinkrose-language', language); } catch {} }, [language]);
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  const content = (source: Product | Campaign, field: string, fallback: string) => localContent(source, field, fallback, language);
  const displayMoney = (value: number) => language === 'en' ? new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'TRY' }).format(value / 100) : money(value);
  // Filter the visible cards only. The shared selection needs the entire catalogue.
  const active = catalog.products.filter(p => p.active && p.stock && (!familyPrefix || p.id.startsWith(familyPrefix)));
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
  const variantOnly = Boolean(familyPrefix) || (active.length > 0 && active.every(p => p.id.startsWith('share-cookie-') || p.id.startsWith('cup-cookie-')));
  const shownProducts = mode === 'campaign' ? products : mode === 'home' ? [...homeSelection(standardProducts), ...shareProducts.slice(0, 1), ...cupProducts.slice(0, 1)] : mode === 'cookies' && !variantOnly || mode === 'events' ? [...standardProducts, ...shareProducts.slice(0, 1), ...cupProducts.slice(0, 1)] : active;
  const variantSource = mode === 'campaign' ? products : active;
  const allCards = productCardGroups(shownProducts, variantSource);
  const browse = mode === 'cookies' && !variantOnly;
  const selectionPage = browse || mode === 'box';
  const [view, setView] = useState<SelectionView>(mode === 'box' ? 'box' : 'cookies');
  useEffect(() => {
    if (!selectionPage) return;
    function syncView() {
      if (location.pathname === '/kurabiyeler') setView('cookies');
      if (location.pathname === '/kutunu-olustur') setView('box');
    }
    syncView();
    window.addEventListener('popstate', syncView);
    return () => window.removeEventListener('popstate', syncView);
  }, [selectionPage, mode]);
  useEffect(() => {
    if (selectionPage) document.title = view === 'box' ? 'Kutunu Oluştur | Pink Rose Cafe' : 'El Yapımı Cookie ve Kurabiyeler | Pink Rose Cafe';
  }, [selectionPage, view]);
  const query = search.trim().toLocaleLowerCase('tr-TR');
  const shownCards = !selectionPage ? allCards : allCards.filter(({ product: item }) => {
    const type = item.id.startsWith('share-cookie-') ? 'sharing' : item.id.startsWith('cup-cookie-') ? 'cup' : 'single';
    return (filter === 'all' || filter === type) && (!query || [item.name, item.description, item.category].join(' ').toLocaleLowerCase('tr-TR').includes(query));
  });
  // A page restored by browser history can predate changes in another view.
  const [restoreId,setRestoreId] = useState(0);
  useEffect(() => {
    if (!selectionPage && mode !== 'home' && mode !== 'product' && !familyPrefix) return;
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setRestoreId(id => id + 1);
    }
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [selectionPage, mode, familyPrefix]);
  function selectionGrid(controls:(product:Product)=>ReactNode, extras:Record<string,number>) {
    return (<div className="pr-product-grid grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {shownCards.map(group=><ProductCard key={group.key} product={group.variants.find(item=>extras[item.id])??group.product} variants={group.variants} language={language} controls={controls}/>)}
      </div>);
  }
  if(selectionPage)return <div className="pr-site min-h-screen">
    <Header catalog={catalog} language={language} onLanguage={setLanguage} onSelectionView={setView}/>
    <CatalogBox key={restoreId} catalog={catalog} language={language} renderProducts={view === 'box' ? undefined : (controls,extras)=><section id="urunler" aria-label={text('Ürünler','Products')}>
          {<div className="pr-browse-tools">
            <div className="pr-filter-list" role="group" aria-label={text('Ürün türü', 'Product type')}>
              {([['all', text('Tümü', 'All')], ['single', text('Cookie', 'Cookies')], ['sharing', text('Kaşıkta Aşk', 'Love by the Spoon')], ['cup', text('Bir Bardak Aşk', 'A Cup of Love')]] as const).map(([value, label]) =>
                <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
            </div>
            <label className="pr-search">{text('Ürün ara', 'Search products')}<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={text('Ürün adı veya içerik', 'Product name or flavour')}/></label>
          </div>}
          {!shownCards.length && <p className="pr-empty">{text('Bu aramaya uygun ürün bulunamadı.', 'No products match this search.')} <button type="button" onClick={() => { setFilter('all'); setSearch(''); }}>{text('Filtreleri temizle', 'Clear filters')}</button></p>}
      {selectionGrid(controls,extras)}
    </section>}/>
    <Footer catalog={catalog} language={language}/>
  </div>;
  const title = mode === 'home' ? text('Manisa’da el yapımı cookie ve kurabiyeler', 'Handmade cookies and biscuits from Manisa') : mode === 'cookies' ? (variantOnly ? (shareProducts.length ? text('Kaşıkta Aşk', 'Love by the Spoon') : text('Bir Bardak Aşk', 'A Cup of Love')) : text('Cookie kataloğu', 'Cookie catalogue')) : mode === 'events' ? text('Kutlama, ofis ve etkinlikler için cookie', 'Handmade cookies for celebrations, offices and events') : mode === 'campaign' ? (campaign ? content(campaign, 'title', campaign.title || text('Vestel’e özel lezzetler', 'Special Vestel offers')) : text('Vestel’e özel lezzetler', 'Special Vestel offers')) : product ? content(product, 'name', product.name) : 'Pink Rose Cafe';
  const description = mode === 'campaign' ? (campaign ? content(campaign, 'text', campaign.text || text('Pink Rose Cafe ürünlerini ve Vestel’e özel fiyatları inceleyin.', 'Explore Pink Rose Cafe products and special Vestel prices.')) : text('Pink Rose Cafe ürünlerini ve Vestel’e özel fiyatları inceleyin.', 'Explore Pink Rose Cafe products and special Vestel prices.')) : mode === 'events' ? text('Kurumsal ikram, doğum günü ve etkinlikler için ürün çeşitlerini inceleyin. Toplu adet, güncel fiyat ve teslimat koşullarını WhatsApp üzerinden birebir görüşelim.', 'Explore our products for office catering, birthdays and events. Discuss quantities, current prices and delivery terms directly with us on WhatsApp.') : text('Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan el yapımı lezzetler.', 'Handmade treats prepared with Callebaut Belgian chocolate and 100% churned butter.');

  if (mode === 'events') return <div className="pr-site min-h-screen">
    <Header catalog={catalog} language={language} onLanguage={setLanguage}/>
    <EventInquiry phone={phone} language={language}/>
    <Footer catalog={catalog} language={language}/>
  </div>;

  if (mode === 'product' && product) {
    const detailPrice = campaign ? (product.id.startsWith('share-cookie-') || product.id.startsWith('cup-cookie-') ? sharingCampaignPrice(product) : config.singleItemPrice) : product.price;
    return (
      <div className="pr-site min-h-screen">
        <Header catalog={catalog} campaign={campaign} language={language} onLanguage={setLanguage}/>
        <main className="pr-detail-main mx-auto max-w-6xl px-4 py-8 sm:py-12">
          {campaign?.slug === 'vestel' ? <Link href={'/kampanya/' + campaign.slug} className="text-sm font-semibold text-[#a80000] underline">← {text('Vestel kampanyasına dön', 'Back to the Vestel offer')}</Link> : <Link href="/kurabiyeler" className="text-sm font-semibold text-[#a80000] underline">← {text('Tüm ürünler', 'All products')}</Link>}
          <div className="mt-5 grid gap-8 md:grid-cols-2">
            <DetailGallery product={product} language={language}/>
            <section className="pr-detail-info">
              <p className="text-xs font-bold tracking-[.16em] text-[#a80000]">{content(product, 'category', product.category)}</p>
              <h1 className="mt-2 text-4xl font-black">{content(product, 'name', product.name)}</h1>
              <FlavourNotes product={product} language={language}/>
              <ProductLabels product={product} language={language}/>
              <p className="mt-4 leading-7 text-[#80556a]">{content(product, 'description', product.description)}</p>
              <div className="mt-5 flex flex-wrap items-baseline gap-3"><strong className="text-3xl text-[#a80000]">{displayMoney(detailPrice)}</strong>{campaign && detailPrice < product.price && <del className="text-sm text-[#9b647b]">{displayMoney(product.price)}</del>}{product.weight && <span className="text-sm text-[#80556a]">{product.weight}</span>}</div>
              {!campaign && product.stock && <div className="mt-4">
                <CatalogBox key={restoreId} embedded catalog={catalog} language={language} renderProducts={controls=>controls(product)}/>
              </div>}
              <div className="mt-3"><ProductNutrition product={product} english={language === 'en'} detail/></div>
              <a href={inquiry} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#a80000] px-6 py-3 font-bold text-white" style={{ color: '#ffffff' }} >{text('WhatsApp’tan bilgi al', 'Ask on WhatsApp')}</a>
              <p className="mt-3 text-xs leading-5 text-[#80556a]">{text('Bu sayfa ürün tanıtım kataloğudur. Ürünlerin uygunluğu ve teslimat koşulları WhatsApp’ta birebir görüşülür.', 'This page is a product catalogue. Availability and delivery terms are discussed directly on WhatsApp.')}</p>
            </section>
          </div>
          <ProductInformation product={product} language={language}/>
        </main>
        <Footer catalog={catalog} language={language}/>
      </div>
    );
  }

  return (
    <div className="pr-site min-h-screen">
      <Header home={mode==='home'} catalog={catalog} campaign={campaign} language={language} onLanguage={setLanguage}/>
      <main>
        {(mode === 'home' || mode === 'campaign') ? <>
          <FeatureHero catalog={catalog} language={language} campaign={mode === 'campaign' ? campaign : undefined} products={mode === 'campaign' ? products : undefined}/>
          <BrandRibbon language={language}/>
          {mode==='home'&&<BoxOffers catalog={catalog} language={language}/>}
        </> : <>
        <section className="pr-page-intro">
          <p className="pr-eyebrow"><span className="pr-dot"/> PINK ROSE CAFE</p>
          <h1>{title}</h1>
          <p>{variantOnly ? text('Boyut ve lezzet seçeneklerini inceleyin.', 'Explore sizes and flavours.') : text('Tek kişilik cookie’leri ve paylaşmalık seçenekleri inceleyin. Ürün adına veya içeriğine göre arayabilirsiniz.', 'Explore individual cookies and sharing options. Search by product name or ingredient.')}</p>
          {mode === 'cookies' && variantOnly && campaign?.slug === 'vestel' && <Link href={'/kampanya/' + campaign.slug} className="pr-secondary">← {text('Vestel kampanyasına dön', 'Back to the Vestel offer')}</Link>}
        </section>
        </>}
        {mode === 'campaign' && (
          <section className="pr-campaign-prices mx-auto mb-4 max-w-6xl px-4 sm:mb-7">
            <div className="rounded-3xl border border-[#edc7d9] bg-white p-3 shadow-sm sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[9px] font-bold tracking-[.16em] text-[#a80000] sm:text-[10px]">{text('VESTEL KAMPANYASI', 'VESTEL CAMPAIGN')}</p>
                  <h2 className="mt-0.5 text-base font-bold text-[#5b102d] sm:text-xl">{text('Adetli alım fiyatları', 'Multi-item prices')}</h2>
                </div>
                <a href={campaignInquiry} target="_blank" rel="noreferrer" className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-[#a80000] px-3 py-2 text-xs font-bold text-white sm:min-h-11 sm:px-4 sm:text-sm" style={{ color: '#ffffff' }}>{text('WhatsApp’tan sor', 'Ask on WhatsApp')}</a>
              </div>
              <div className="mt-2 grid grid-cols-5 gap-1 sm:mt-3 sm:gap-2">
                {config.packages.map(pack => <div key={pack.qty} className="flex min-w-0 min-h-[3.5rem] flex-col justify-center rounded-xl bg-[#fff2f7] px-1 py-2 text-center sm:min-h-[4.5rem] sm:rounded-2xl sm:px-2"><p className="whitespace-nowrap text-[9px] leading-4 text-[#80556a] sm:text-xs">{pack.qty} {text('adet', 'items')}</p><strong className="block whitespace-nowrap text-[9px] font-bold text-[#5b102d] min-[380px]:text-[10px] sm:text-base">{displayMoney(pack.price)}</strong></div>)}
                <div className="flex min-w-0 min-h-[3.5rem] flex-col justify-center rounded-xl bg-[#5b102d] px-1 py-2 text-center text-white sm:min-h-[4.5rem] sm:rounded-2xl sm:px-2"><p className="whitespace-nowrap text-[9px] leading-4 text-white/80 sm:text-xs" style={{ color: '#ffffff' }}>{text('Tekli', 'Single')}</p><strong className="block whitespace-nowrap text-[9px] font-bold min-[380px]:text-[10px] sm:text-base" style={{ color: '#ffffff' }}>{displayMoney(config.singleItemPrice)}</strong></div>
              </div>
              <details className="mt-2 border-t border-[#f1d3e0] pt-1 text-xs leading-5 text-[#80556a]">
                <summary className="flex min-h-10 cursor-pointer items-center font-semibold text-[#5b102d]">{text('Etkinlik, teslimat ve sipariş bilgileri', 'Event, delivery and ordering details')}</summary>
                <p className="pb-2">{text('Bu sayfa ürün ve kampanya fiyatlarını tanıtan katalogdur; web üzerinden sipariş veya ödeme alınmaz. Satış koşulları WhatsApp üzerinden birebir teyit edilir. ', 'This is a product and campaign catalogue; online orders and payments are not accepted. Sales terms are confirmed directly via WhatsApp. ')}{text('Etkinlik fiyatı', 'Event price')}: {displayMoney(config.eventUnitPrice)} / {text('adet', 'item')}, {text('en az', 'minimum')} {config.eventMinQty} {text('adet', 'items')}. {text('Ücretsiz elden teslimat; teslim noktası ve saat WhatsApp üzerinden netleştirilir.', 'Free hand delivery; the handover point and time are arranged on WhatsApp.')}</p>
              </details>
            </div>
          </section>
        )}
        <section id="urunler" className="pr-products mx-auto max-w-6xl px-4 pb-12 sm:pb-16">
          <div className="mb-4 flex items-end justify-between gap-3 sm:mb-6">
            <div>
              <p className="text-[10px] font-bold tracking-[.16em] text-[#a80000]">{mode === 'campaign' ? text('VESTEL’E ÖZEL', 'SPECIAL FOR VESTEL') : text('PINK ROSE CAFE', 'PINK ROSE CAFE')}</p>
              <h2 className="mt-1 text-2xl font-black text-[#5b102d] sm:text-3xl">{mode === 'campaign' ? text('Kampanya ürünleri', 'Campaign products') : mode === 'home' ? text('Cookie koleksiyonu', 'Cookie collection') : browse ? text('Ürünler', 'Products') : title}</h2>
            </div>
            <p className="hidden pb-1 text-sm text-[#80556a] sm:block">{shownCards.length} {text('ürün seçeneği', 'product choices')}</p>
          </div>
          {mode === 'home' || (familyPrefix && !campaign && shownCards.length > 0) ? <CatalogBox key={restoreId} embedded catalog={catalog} language={language} renderProducts={selectionGrid}/> :
          <div className="pr-product-grid grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {shownCards.map(group => {
              const useCampaignPrice = mode === 'campaign' || (campaign?.slug === 'vestel' && variantOnly);
              const priceFor = (item: Product) => {
                const isVariant = item.id.startsWith('share-cookie-') || item.id.startsWith('cup-cookie-');
                return useCampaignPrice ? (isVariant ? sharingCampaignPrice(item) : config.singleItemPrice) : item.price;
              };
              return <ProductCard key={group.key} product={group.product} variants={group.variants} campaign={mode === 'campaign' || variantOnly} getCampaignPrice={priceFor} campaignSlug={campaign?.slug === 'vestel' ? campaign.slug : undefined} language={language}/>;
            })}
          </div>}
          {mode !== 'campaign' && <div className="mt-8 rounded-3xl bg-[#fff2f7] p-5 text-center sm:mt-10 sm:p-7"><h2 className="text-xl font-bold">{text('Ürünler hakkında bilgi', 'Product information')}</h2><p className="mx-auto mt-2 max-w-2xl text-sm text-[#80556a]">{text('Ürün içeriği, stok durumu, hazırlık süresi ve teslimat koşulları için WhatsApp üzerinden birebir iletişim kurabilirsiniz.', 'Contact us directly via WhatsApp for ingredients, availability, preparation time and delivery terms.')}</p><a href={inquiry} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#a80000] px-6 py-3 font-bold text-white" style={{ color: '#ffffff' }}>{text('WhatsApp’tan bilgi al', 'Ask on WhatsApp')}</a></div>}
        </section>
        {mode === 'home' && <StoryFeature catalog={catalog} language={language}/>}
      </main>
      <Footer catalog={catalog} language={language}/>
    </div>
  );
}

function Footer({ catalog, language }: { catalog: Catalog; language: Language }) {
  const text = (tr: string, en: string) => language === 'en' ? en : tr;
  return <footer className="pr-footer">
    <div className="pr-footer-inner">
      <div><Link href="/" className="pr-brand"><RoseMark/><span>PINK ROSE <small>CAFE</small></span></Link>
        <p>{text('Manisa’dan el yapımı cookie ve kurabiyeler.', 'Handmade cookies and biscuits from Manisa.')}</p>
      </div>
      <nav aria-label={text('Yasal ve iletişim bağlantıları', 'Legal and contact links')}>
        <Link href="/iletisim">{text('İletişim', 'Contact')}</Link>
        <Link href="/yasal/gizlilik">{text('Gizlilik', 'Privacy')}</Link><Link href="/yasal/kvkk">KVKK</Link>
        <Link href="/yasal/cerezler">{text('Çerez politikası', 'Cookie policy')}</Link><Link href="/yasal/iptal-iade">{text('İptal ve iade', 'Cancellation & returns')}</Link>
        <Link href="/yasal/teslimat-odeme">{text('Teslimat ve ödeme', 'Delivery & payment')}</Link><Link href="/yasal/on-bilgilendirme">{text('Ön bilgilendirme', 'Pre-contract information')}</Link>
        <Link href="/yasal/mesafeli-satis">{text('Mesafeli satış', 'Distance sales')}</Link><Link href="/yasal/ticari-ileti">{text('Ticari ileti', 'Commercial messages')}</Link>
        <Link href="/yasal/kullanim">{text('Kullanım koşulları', 'Terms of use')}</Link>
        <a href={catalog.settings.instagram || 'https://www.instagram.com/pinkrosecafe.tr/'} target="_blank" rel="noreferrer">Instagram ↗</a>
      </nav>
    </div>
  </footer>;
}

export function BrandPageChrome({ catalog, children }: { catalog: Catalog; children: ReactNode }) {
  return <div className="pr-site pr-standalone min-h-screen">
    <Header catalog={catalog} language="tr" onLanguage={() => {}} showLanguages={false}/>
    {children}
    <Footer catalog={catalog} language="tr"/>
  </div>;
}
