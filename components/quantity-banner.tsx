import Link from 'next/link';
import type {Catalog} from '@/lib/types';
import type {Language} from '@/lib/i18n';
import {quantityOffer} from '@/lib/pricing';
import styles from './quantity-banner.module.css';

export default function QuantityBanner({catalog,ready,language,money}:{catalog:Catalog;ready:boolean;language:Language;money:(price:number)=>string}) {
  const offer=ready?quantityOffer(catalog):null;
  if(!offer)return null;
  const en=language==='en';
  const ladder=offer.tiers.map((tier)=>`${tier.minQty===2?'2–3':tier.minQty===4?'4–5':tier.minQty===6?'6–7':'8'}: ${money(tier.unitPrice)}`).join(' · ');
  return <section className={styles.banner} aria-label={en?'Cookie quantity offer':'Kurabiye adet avantajı'}>
    <div className={styles.copy}>
      <p><b>{en?'Multi-buy savings: ':'Çoklu alımda avantaj: '}</b><span>{ladder}{offer.extraUnitPrice?` · ${en?'8+ extra':'8+ ek'}: ${money(offer.extraUnitPrice)}`:''}</span></p>
      <small>{en?'Mix and match your favourite flavours.':'Farklı çeşitleri dilediğin gibi karıştırabilirsin.'}</small>
    </div>
    <Link href="/kutunu-olustur" className={styles.link}>{en?'Build your box':'Kutunu oluştur'} <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 17 17 7M7 7h10v10"/></svg></Link>
  </section>;
}
