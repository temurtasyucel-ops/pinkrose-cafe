'use client';

import {useState} from 'react';
import StorefrontImage from '@/components/storefront-image';
import {localContent,type Language} from '@/lib/i18n';
import {normalizePhoneForRateLimit} from '@/lib/phone';
import {boxEligible,boxPriceRange} from '@/lib/pricing';
import {boxSelection} from '@/lib/shop-experience';
import type {Catalog} from '@/lib/types';
import styles from './catalog-box.module.css';

type Selection=Record<string,number>;
const countSelected=(selection:Selection)=>Object.values(selection).reduce((sum,qty)=>sum+qty,0);
const sizeLabels:Record<number,string>={2:'2’li',4:'4’lü',6:'6’lı',8:'8’li'};

export default function CatalogBox({catalog,language}:{catalog:Catalog;language:Language}){
  const [requestedSize,setSize]=useState<number>();
  const [selection,setSelection]=useState<Selection>({});
  const text=(tr:string,en:string)=>language==='en'?en:tr;
  const format=new Intl.NumberFormat(text('tr-TR','en-GB'),{style:'currency',currency:'TRY'});
  const money=(cents:number)=>format.format(cents/100);
  const packs=catalog.packages.filter(pack=>[2,4,6,8].includes(pack.qty)).sort((a,b)=>a.qty-b.qty);
  const pack=packs.find(item=>item.qty===requestedSize)||packs[0];
  const cookies=catalog.products.filter(product=>product.active&&product.stock&&boxEligible(product));
  const selectedCount=countSelected(selection);
  const remaining=pack?pack.qty-selectedCount:0;
  const quote=pack&&remaining===0&&cookies.length?boxSelection(catalog,selection,pack.qty):null;
  const phone=normalizePhoneForRateLimit(catalog.settings.whatsapp||'905075738349');
  const validPhone=/^905\d{9}$/.test(phone);
  const shareUrl=pack&&quote&&validPhone?makeShareUrl(pack.qty,quote.total):null;

  function makeShareUrl(size:number,total:number){
    const lines=cookies.filter(cookie=>selection[cookie.id]).map(cookie=>
      selection[cookie.id]+' × '+localContent(cookie,'name',cookie.name,language));
    const message=[
      text('Merhaba Pink Rose, hazırladığım kutu hakkında bilgi almak istiyorum.','Hello Pink Rose, I have put together a box and would like some information.'),
      '',
      text(sizeLabels[size]+' kurabiye kutusu',size+'-cookie box'),
      ...lines,
      text('Sitedeki seçim toplamı (teslimat hariç) ','Catalogue selection total (excluding delivery) ')+money(total),
      '',
      text('Güncel uygunluğunu ve teslimat koşullarını paylaşabilir misiniz?','Could you confirm current availability and delivery options?'),
    ].join('\n');
    return 'https://wa.me/'+phone+'?text='+encodeURIComponent(message);
  }

  function changeQuantity(id:string,delta:number){
    if(!pack)return;
    setSelection(previous=>{
      const qty=(previous[id]||0)+delta;
      if(qty<0||delta>0&&countSelected(previous)>=pack.qty)return previous;
      if(qty>0)return {...previous,[id]:qty};
      const next={...previous};
      delete next[id];
      return next;
    });
  }

  return <main>
    <header className="pr-page-intro" data-enter>
      <h1>{text('Kutunu oluştur','Build your box')}</h1>
      <p>{text('Kutu boyunu seç, içini sevdiğin kurabiyelerle doldur.','Choose a box size and fill it with your favourite cookies.')}</p>
    </header>
    {!pack||!cookies.length?<p className={styles.unavailable}>{text('Kutu seçenekleri şu anda görüntülenemiyor.','Box choices are currently unavailable.')}</p>:(
      <div className={styles.layout}>
        <section className={styles.picker} aria-labelledby="box-size-heading">
          <h2 id="box-size-heading">{text('Kutu boyu','Box size')}</h2>
          <div className={styles.sizes} role="group" aria-labelledby="box-size-heading">
            {packs.map(item=>{
              const range=boxPriceRange(catalog,item.qty);
              const label=text(sizeLabels[item.qty]+' kutu',item.qty+'-cookie box');
              return <button key={item.qty} type="button" aria-pressed={pack.qty===item.qty} onClick={()=>setSize(item.qty)}>
                <strong>{label}</strong>
                {range&&<span>{money(range.min)}{range.min<range.max&&text('’den',' and up')}</span>}
              </button>;
            })}
          </div>
          <h2 className={styles.cookiesHeading}>{text('Kurabiyeler','Cookies')}</h2>
          <ul className={styles.cookies}>
            {cookies.map(cookie=>{
              const name=localContent(cookie,'name',cookie.name,language);
              const notes=localContent(cookie,'flavourNotes',cookie.flavourNotes||'',language);
              const qty=selection[cookie.id]||0;
              return <li key={cookie.id} className={styles.cookie}>
                {cookie.image&&<StorefrontImage className={styles.thumb} src={cookie.image} alt="" width={88} height={88} sizes="54px"/>}
                <span className={styles.cookieName}><strong>{name}</strong>{notes&&<small>{notes}</small>}</span>
                <div className={styles.quantity}>
                  <button type="button" disabled={!qty} aria-label={text(name+' adedini azalt','Remove one '+name)} onClick={()=>changeQuantity(cookie.id,-1)}>−</button>
                  <span aria-label={text(qty+' adet',qty+' selected')}>{qty}</span>
                  <button type="button" disabled={remaining<=0} aria-label={text(name+' adedini artır','Add one '+name)} onClick={()=>changeQuantity(cookie.id,1)}>+</button>
                </div>
              </li>;
            })}
          </ul>
        </section>
        <aside className={styles.summary} aria-label={text('Kutu özeti','Box summary')}>
          <div className={styles.totals} aria-live="polite" aria-atomic="true">
            <span>{text('Seçim toplamı','Selection total')}</span>
            <strong>{quote?money(quote.total):'—'}</strong>
            <small>{selectedCount} / {pack.qty} {text('kurabiye', 'cookies')}{remaining>0
              ?text(' · '+remaining+' daha ekle',' · Add '+remaining+' more')
              :remaining<0?text(' · '+(-remaining)+' çıkar',' · Remove '+(-remaining)):' '}</small>
          </div>
          {shareUrl?<a className={'pr-primary '+styles.share} href={shareUrl} target="_blank" rel="noopener noreferrer">
            {text('Seçimimi WhatsApp’ta paylaş','Share my box on WhatsApp')} <span aria-hidden="true">↗</span>
          </a>:<button className={styles.share} type="button" disabled>
            {text('Seçimimi WhatsApp’ta paylaş','Share my box on WhatsApp')}
          </button>}
          <p className={styles.note}>{validPhone
            ?text('Uygunluk ve teslimat WhatsApp’ta teyit edilir.','Confirm availability and delivery on WhatsApp.')
            :text('WhatsApp iletişimi şu anda kullanılamıyor.','WhatsApp contact is currently unavailable.')}</p>
        </aside>
      </div>
    )}
  </main>;
}
