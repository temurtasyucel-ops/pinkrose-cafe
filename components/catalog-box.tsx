'use client';

import {useState} from 'react';
import StorefrontImage from '@/components/storefront-image';
import {catalogVariantFamilies,variantFlavourLabel,variantParts,variantSizeLabel} from '@/lib/catalog-variants';
import {localContent,type Language} from '@/lib/i18n';
import {normalizePhoneForRateLimit} from '@/lib/phone';
import {boxEligible,boxPriceRange} from '@/lib/pricing';
import {boxSelection} from '@/lib/shop-experience';
import type {Catalog,Product} from '@/lib/types';
import styles from './catalog-box.module.css';

type Selection=Record<string,number>;
type VariantFamily=(typeof catalogVariantFamilies)[number];
const countSelected=(selection:Selection)=>Object.values(selection).reduce((sum,qty)=>sum+qty,0);
const sizeLabels:Record<number,string>={2:'2’li',4:'4’lü',6:'6’lı',8:'8’li'};

function variantLabel(product:Product,family:VariantFamily,language:Language){
  const {size,flavour}=variantParts(product.id,family.prefix);
  return family[language]+' · '+variantSizeLabel(size,family.prefix,language)+' · '+variantFlavourLabel(flavour,language);
}

function SpecialProduct({family,products,language,money,onAdd}:{
  family:VariantFamily;
  products:Product[];
  language:Language;
  money:(cents:number)=>string;
  onAdd:(id:string)=>void;
}){
  const [selectedId,setSelectedId]=useState(products[0].id);
  const current=products.find(product=>product.id===selectedId)??products[0];
  const options=products.map(product=>({product,...variantParts(product.id,family.prefix)}));
  const selected=variantParts(current.id,family.prefix);
  const sizes=[...new Set(options.map(option=>option.size))];
  const flavours=[...new Set(options.filter(option=>option.size===selected.size).map(option=>option.flavour))];
  const image=current.image||products.find(product=>product.image)?.image;
  const text=(tr:string,en:string)=>language==='en'?en:tr;
  const headingId=family.prefix+'heading';
  const addLabel=text('Seçime ekle','Add to selection');

  function chooseSize(size:string){
    const matches=options.filter(option=>option.size===size);
    const option=matches.find(item=>item.flavour===selected.flavour)??matches[0];
    if(option)setSelectedId(option.product.id);
  }

  return <article className={styles.special} aria-labelledby={headingId}>
    <div className={styles.specialTitle}>
      {image&&<StorefrontImage className={styles.thumb} src={image} alt="" width={88} height={88} sizes="54px"/>}
      <h3 id={headingId}>{family[language]}</h3>
    </div>
    <fieldset>
      <legend>{text('Boy','Size')}</legend>
      <div className={styles.options}>
        {sizes.map(size=><button key={size} type="button" aria-pressed={size===selected.size} onClick={()=>chooseSize(size)}>
          {variantSizeLabel(size,family.prefix,language)}
        </button>)}
      </div>
    </fieldset>
    <fieldset>
      <legend>{text('Lezzet','Flavour')}</legend>
      <div className={styles.options}>
        {flavours.map(flavour=><button key={flavour} type="button" aria-pressed={flavour===selected.flavour}
          onClick={()=>{
            const option=options.find(item=>item.size===selected.size&&item.flavour===flavour);
            if(option)setSelectedId(option.product.id);
          }}>
          {variantFlavourLabel(flavour,language)}
        </button>)}
      </div>
    </fieldset>
    <div className={styles.specialAction}>
      <strong aria-live="polite">{money(current.price)}</strong>
      <button type="button" className={styles.add} aria-label={addLabel+' · '+variantLabel(current,family,language)} onClick={()=>onAdd(current.id)}>
        {addLabel}
      </button>
    </div>
  </article>;
}

export default function CatalogBox({catalog,language}:{catalog:Catalog;language:Language}){
  const [requestedSize,setSize]=useState<number>();
  const [selection,setSelection]=useState<Selection>({});
  const [extras,setExtras]=useState<Selection>({});
  const text=(tr:string,en:string)=>language==='en'?en:tr;
  const format=new Intl.NumberFormat(text('tr-TR','en-GB'),{style:'currency',currency:'TRY'});
  const money=(cents:number)=>format.format(cents/100);
  const packs=catalog.packages.filter(pack=>[2,4,6,8].includes(pack.qty)).sort((a,b)=>a.qty-b.qty);
  const pack=packs.find(item=>item.qty===requestedSize)||packs[0];
  const available=catalog.products.filter(product=>product.active&&product.stock);
  const specialGroups=catalogVariantFamilies.map(family=>({
    family,
    products:available.filter(product=>product.id.startsWith(family.prefix)),
  })).filter(group=>group.products.length);
  const specialItems=specialGroups.flatMap(({family,products})=>products.filter(product=>extras[product.id]>0).map(product=>({
    id:product.id,
    label:variantLabel(product,family,language),
    qty:extras[product.id],
    total:extras[product.id]*product.price,
  })));
  const cookies=available.filter(product=>boxEligible(product)&&!catalogVariantFamilies.some(family=>product.id.startsWith(family.prefix)));
  const canBuildBox=Boolean(pack&&cookies.length);
  const selectedCount=countSelected(selection);
  const remaining=pack?pack.qty-selectedCount:0;
  const quote=pack&&remaining===0&&cookies.length?boxSelection(catalog,selection,pack.qty):null;
  const extrasTotal=specialItems.reduce((sum,item)=>sum+item.total,0);
  const boxIncomplete=selectedCount>0&&!quote;
  const total=!boxIncomplete&&(quote!==null||specialItems.length>0)?(quote?.total??0)+extrasTotal:null;
  const phone=normalizePhoneForRateLimit(catalog.settings.whatsapp||'905075738349');
  const validPhone=/^905\d{9}$/.test(phone);
  const shareUrl=total!==null&&validPhone?makeShareUrl(total):null;

  function makeShareUrl(total:number){
    const boxLines=pack&&quote?[
      text(sizeLabels[pack.qty]+' kurabiye kutusu',pack.qty+'-cookie box'),
      ...cookies.filter(cookie=>selection[cookie.id]).map(cookie=>
        selection[cookie.id]+' × '+localContent(cookie,'name',cookie.name,language)),
      text('Kutu toplamı ','Box subtotal ')+money(quote.total),
      '',
    ]:[];
    const specialLines=specialItems.length?[
      text('Kutu dışı ürünler','Separate products'),
      ...specialItems.map(item=>item.qty+' × '+item.label+' — '+money(item.total)),
      '',
    ]:[];
    const message=[
      text('Merhaba Pink Rose, katalogdaki seçimim hakkında bilgi almak istiyorum.','Hello Pink Rose, I would like to ask about my selection from your catalogue.'),
      '',
      ...boxLines,
      ...specialLines,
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

  function changeExtraQuantity(id:string,delta:number){
    setExtras(previous=>{
      const qty=(previous[id]??0)+delta;
      if(qty<0)return previous;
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
      {specialGroups.length>0&&<a className={styles.jump} href="#kutu-disi-urunler">{specialGroups.map(({family})=>family[language]).join(text(' ve ',' and '))}</a>}
    </header>
    {!canBuildBox&&!specialGroups.length?<p className={styles.unavailable}>{text('Kutu seçenekleri şu anda görüntülenemiyor.','Box choices are currently unavailable.')}</p>:(
      <div className={styles.layout}>
        <div className={styles.picker}>
        {pack&&canBuildBox&&<section aria-labelledby="box-size-heading">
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
        </section>}
        {specialGroups.length>0&&<section className={styles.specials} aria-labelledby="kutu-disi-urunler">
          <h2 id="kutu-disi-urunler">{text('Kutu dışı ürünler','Separate products')}</h2>
          <p>{text('Boy ve lezzeti seçip aynı WhatsApp mesajına ekle.','Choose a size and flavour to include in the same WhatsApp message.')}</p>
          <div className={styles.specialGrid}>
            {specialGroups.map(({family,products})=><SpecialProduct key={family.prefix} family={family} products={products}
              language={language} money={money} onAdd={id=>changeExtraQuantity(id,1)}/>)}
          </div>
          {specialItems.length>0&&<ul className={styles.extraLines} aria-label={text('Seçilen kutu dışı ürünler','Selected separate products')}>
            {specialItems.map(item=><li key={item.id}>
              <span>{item.label}<strong>{money(item.total)}</strong></span>
              <div className={styles.quantity}>
                <button type="button" aria-label={text(item.label+' adedini azalt','Remove one '+item.label)} onClick={()=>changeExtraQuantity(item.id,-1)}>−</button>
                <span aria-label={text(item.qty+' adet',item.qty+' selected')}>{item.qty}</span>
                <button type="button" aria-label={text(item.label+' adedini artır','Add one '+item.label)} onClick={()=>changeExtraQuantity(item.id,1)}>+</button>
              </div>
            </li>)}
          </ul>}
        </section>}
        </div>
        <aside className={styles.summary} aria-label={text('Kutu özeti','Box summary')}>
          <div className={styles.totals} aria-live="polite" aria-atomic="true">
            <span>{text('Genel toplam','Total')}</span>
            <strong>{total!==null?money(total):'—'}</strong>
            {pack&&canBuildBox&&<div className={styles.boxStatus}>
              <small>{selectedCount} / {pack.qty} {text('kurabiye', 'cookies')}{remaining>0
                ?text(' · '+remaining+' daha ekle',' · Add '+remaining+' more')
                :remaining<0?text(' · '+(-remaining)+' çıkar',' · Remove '+(-remaining)):''}
                {quote&&specialItems.length>0&&' · '+money(quote.total)}
              </small>
              {selectedCount>0&&<button type="button" className={styles.clearBox} onClick={()=>setSelection({})}>{text('Kutuyu kaldır','Remove box')}</button>}
            </div>}
            {specialItems.length>0&&<small>{text('Kutu dışı ürünler','Separate products')} · {money(extrasTotal)}</small>}
          </div>
          {shareUrl?<a className={'pr-primary '+styles.share} href={shareUrl} target="_blank" rel="noopener noreferrer">
            {text('Seçimimi WhatsApp’ta paylaş','Share my box on WhatsApp')} <span aria-hidden="true">↗</span>
          </a>:<button className={styles.share} type="button" disabled>
            {text('Seçimimi WhatsApp’ta paylaş','Share my box on WhatsApp')}
          </button>}
          <p className={styles.note}>{!validPhone
            ?text('WhatsApp iletişimi şu anda kullanılamıyor.','WhatsApp contact is currently unavailable.')
            :boxIncomplete&&specialItems.length>0
              ?text('Paylaşmak için kutuyu tamamla veya kaldır.','Complete or remove the box to share.')
              :text('Uygunluk ve teslimat WhatsApp’ta teyit edilir.','Confirm availability and delivery on WhatsApp.')}</p>
        </aside>
      </div>
    )}
  </main>;
}
