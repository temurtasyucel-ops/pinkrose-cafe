'use client';

import {useRef,useState} from 'react';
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
type SpecialGroup={family:VariantFamily;products:Product[]};
type SpecialItem={group:SpecialGroup;product:Product;label:string;qty:number;total:number};
type SummarySection='box'|'extras';
const countSelected=(selection:Selection)=>Object.values(selection).reduce((sum,qty)=>sum+qty,0);
const sizeLabels:Record<number,string>={2:'2’li',4:'4’lü',6:'6’lı',8:'8’li'};

function BoxPicker({catalog,packs,size,cookies,selection,remaining,language,money,onSize,onQuantity,compact=false}:{
  catalog:Catalog;
  packs:Catalog['packages'];
  size:number;
  cookies:Product[];
  selection:Selection;
  remaining:number;
  language:Language;
  money:(cents:number)=>string;
  onSize:(size:number)=>void;
  onQuantity:(id:string,delta:number)=>void;
  compact?:boolean;
}){
  const text=(tr:string,en:string)=>language==='en'?en:tr;
  const headingId=compact?'summary-box-size-heading':'box-size-heading';

  return <section className={compact?styles.compactPicker:undefined} aria-labelledby={headingId}>
    <h2 id={headingId}>{text('Kutu boyu','Box size')}</h2>
    <div className={styles.sizes} role="group" aria-labelledby={headingId}>
      {packs.map(item=>{
        const range=boxPriceRange(catalog,item.qty);
        const label=text(sizeLabels[item.qty]+' kutu',item.qty+'-cookie box');
        return <button key={item.qty} type="button" aria-pressed={size===item.qty} onClick={()=>onSize(item.qty)}>
          <strong>{label}</strong>
          {range&&<span>{money(range.min)}{range.min<range.max&&text('’den',' and up')}</span>}
        </button>;
      })}
    </div>
    <h2 className={styles.cookiesHeading}>{compact?text('Kutunun içi','Cookies in the box'):text('Kurabiyeler','Cookies')}</h2>
    {compact&&<p className={styles.boxProgress} aria-live="polite">
      {size-remaining} / {size} {text('kurabiye','cookies')}
      {remaining>0?text(' · '+remaining+' tane daha ekle',' · Add '+remaining+' more')
        :remaining<0?text(' · '+(-remaining)+' kurabiye çıkar',' · Choose '+(-remaining)+' cookies to remove'):''}
    </p>}
    <ul className={styles.cookies}>
      {cookies.map(cookie=>{
        const name=localContent(cookie,'name',cookie.name,language);
        const notes=compact?'':localContent(cookie,'flavourNotes',cookie.flavourNotes||'',language);
        const qty=selection[cookie.id]||0;
        return <li key={cookie.id} className={styles.cookie}>
          {cookie.image&&<StorefrontImage className={styles.thumb} src={cookie.image} alt="" width={88} height={88} sizes={compact?'42px':'54px'}/>}
          <span className={styles.cookieName}><strong>{name}</strong>{notes&&<small>{notes}</small>}</span>
          <div className={styles.quantity}>
            <button type="button" disabled={!qty} aria-label={text(name+' adedini azalt','Remove one '+name)} onClick={()=>onQuantity(cookie.id,-1)}>−</button>
            <span aria-label={text(qty+' adet',qty+' selected')}>{qty}</span>
            <button type="button" disabled={remaining<=0} aria-label={text(name+' adedini artır','Add one '+name)} onClick={()=>onQuantity(cookie.id,1)}>+</button>
          </div>
        </li>;
      })}
    </ul>
  </section>;
}

function variantLabel(product:Product,family:VariantFamily,language:Language){
  const {size,flavour}=variantParts(product.id,family.prefix);
  return family[language]+' · '+variantSizeLabel(size,family.prefix,language)+' · '+variantFlavourLabel(flavour,language);
}

function VariantOptions({family,products,current,language,onChange}:SpecialGroup&{
  current:Product;
  language:Language;
  onChange:(product:Product)=>void;
}){
  const options=products.map(product=>({product,...variantParts(product.id,family.prefix)}));
  const selected=variantParts(current.id,family.prefix);
  const sizes=[...new Set(options.map(option=>option.size))];
  const flavours=[...new Set(options.filter(option=>option.size===selected.size).map(option=>option.flavour))];
  const text=(tr:string,en:string)=>language==='en'?en:tr;

  function chooseSize(size:string){
    const matches=options.filter(option=>option.size===size);
    const option=matches.find(item=>item.flavour===selected.flavour)??matches[0];
    if(option)onChange(option.product);
  }

  return <>
    <fieldset className={styles.variantField}>
      <legend>{text('Boy','Size')}</legend>
      <div className={styles.options}>
        {sizes.map(size=><button key={size} type="button" aria-pressed={size===selected.size} onClick={()=>chooseSize(size)}>
          {variantSizeLabel(size,family.prefix,language)}
        </button>)}
      </div>
    </fieldset>
    <fieldset className={styles.variantField}>
      <legend>{text('Lezzet','Flavour')}</legend>
      <div className={styles.options}>
        {flavours.map(flavour=><button key={flavour} type="button" aria-pressed={flavour===selected.flavour}
          onClick={()=>{
            const option=options.find(item=>item.size===selected.size&&item.flavour===flavour);
            if(option)onChange(option.product);
          }}>
          {variantFlavourLabel(flavour,language)}
        </button>)}
      </div>
    </fieldset>
  </>;
}

function SpecialProduct({family,products,language,money,onAdd}:SpecialGroup&{
  language:Language;
  money:(cents:number)=>string;
  onAdd:(id:string)=>void;
}){
  const [selectedId,setSelectedId]=useState(products[0].id);
  const current=products.find(product=>product.id===selectedId)??products[0];
  const image=current.image||products.find(product=>product.image)?.image;
  const headingId=family.prefix+'heading';
  const addLabel=language==='en'?'Add to selection':'Seçime ekle';

  return <article className={styles.special} aria-labelledby={headingId}>
    <div className={styles.specialTitle}>
      {image&&<StorefrontImage className={styles.thumb} src={image} alt="" width={88} height={88} sizes="54px"/>}
      <h3 id={headingId}>{family[language]}</h3>
    </div>
    <VariantOptions family={family} products={products} current={current} language={language} onChange={product=>setSelectedId(product.id)}/>
    <div className={styles.specialAction}>
      <strong aria-live="polite">{money(current.price)}</strong>
      <button type="button" className={styles.add} aria-label={addLabel+' · '+variantLabel(current,family,language)} onClick={()=>onAdd(current.id)}>
        {addLabel}
      </button>
    </div>
  </article>;
}

function ExtraVariantEditor({item,language,money,onCancel,onApply}:{
  item:SpecialItem;
  language:Language;
  money:(cents:number)=>string;
  onCancel:()=>void;
  onApply:(newId:string,all:boolean)=>void;
}){
  const [selectedId,setSelectedId]=useState(item.product.id);
  const current=item.group.products.find(product=>product.id===selectedId)??item.product;
  const unchanged=current.id===item.product.id;
  const text=(tr:string,en:string)=>language==='en'?en:tr;

  return <div className={styles.variantEditor}>
    <VariantOptions {...item.group} current={current} language={language} onChange={product=>setSelectedId(product.id)}/>
    <p className={styles.unitPrice} aria-live="polite">{text('Birim fiyat','Unit price')} <strong>{money(current.price)}</strong></p>
    <div className={styles.editorActions}>
      <button type="button" className={styles.add} disabled={unchanged} onClick={()=>onApply(current.id,true)}>
        {item.qty>1?text(item.qty+' adedi güncelle','Update all '+item.qty):text('Güncelle','Update')}
      </button>
      {item.qty>1&&<button type="button" className={styles.outlineButton} disabled={unchanged} onClick={()=>onApply(current.id,false)}>
        {text('Bir adedi güncelle','Update one')}
      </button>}
      <button type="button" className={styles.outlineButton} onClick={onCancel}>{text('Vazgeç','Cancel')}</button>
    </div>
  </div>;
}

export default function CatalogBox({catalog,language}:{catalog:Catalog;language:Language}){
  const [requestedSize,setSize]=useState<number>();
  const [selection,setSelection]=useState<Selection>({});
  const [extras,setExtras]=useState<Selection>({});
  const [editingId,setEditingId]=useState<string>();
  const [summarySection,setSummarySection]=useState<SummarySection>();
  const summaryDialog=useRef<HTMLDialogElement>(null);
  const closeDialog=useRef<HTMLButtonElement>(null);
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
  const specialItems:SpecialItem[]=specialGroups.flatMap(group=>group.products.filter(product=>extras[product.id]>0).map(product=>({
    group,
    product,
    label:variantLabel(product,group.family,language),
    qty:extras[product.id],
    total:extras[product.id]*product.price,
  })));
  const cookies=available.filter(product=>boxEligible(product)&&!catalogVariantFamilies.some(family=>product.id.startsWith(family.prefix)));
  const canBuildBox=Boolean(pack&&cookies.length);
  const selectedCount=countSelected(selection);
  const remaining=pack?pack.qty-selectedCount:0;
  const boxPickerProps=pack&&canBuildBox?{catalog,packs,size:pack.qty,cookies,selection,remaining,language,money,onSize:setSize,onQuantity:changeQuantity}:null;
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

  function replaceExtra(item:SpecialItem,newId:string,all:boolean){
    const oldId=item.product.id;
    if(newId===oldId||!item.group.products.some(product=>product.id===newId))return;
    setExtras(previous=>{
      const qty=previous[oldId]??0;
      if(!qty)return previous;
      const moved=all?qty:1;
      const next={...previous,[newId]:(previous[newId]??0)+moved};
      if(moved===qty)delete next[oldId];
      else next[oldId]=qty-moved;
      return next;
    });
    setEditingId(undefined);
    closeDialog.current?.focus({preventScroll:true});
  }

  function showSummary(section:SummarySection){
    setSummarySection(section);
    setEditingId(undefined);
    const dialog=summaryDialog.current;
    if(dialog&&!dialog.open)dialog.showModal();
    dialog?.scrollTo(0,0);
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
        {boxPickerProps&&<BoxPicker {...boxPickerProps}/>}
        {specialGroups.length>0&&<section className={styles.specials} aria-labelledby="kutu-disi-urunler">
          <h2 id="kutu-disi-urunler">{text('Kutu dışı ürünler','Separate products')}</h2>
          <p>{text('Boy ve lezzeti seçip aynı WhatsApp mesajına ekle.','Choose a size and flavour to include in the same WhatsApp message.')}</p>
          <div className={styles.specialGrid}>
            {specialGroups.map(({family,products})=><SpecialProduct key={family.prefix} family={family} products={products}
              language={language} money={money} onAdd={id=>changeExtraQuantity(id,1)}/>)}
          </div>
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
              <button type="button" className={styles.summaryEdit} aria-haspopup="dialog" onClick={()=>showSummary('box')}>
                {text('Kutuyu düzenle','Edit box')}
              </button>
            </div>}
            {specialItems.length>0&&<div className={styles.boxStatus}>
              <small>{text('Kutu dışı ürünler','Separate products')} · {money(extrasTotal)}</small>
              <button type="button" className={styles.summaryEdit} aria-haspopup="dialog" onClick={()=>showSummary('extras')}>
                {text('Ürünleri düzenle','Edit products')}
              </button>
            </div>}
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
          <dialog ref={summaryDialog} className={styles.summaryDialog} aria-labelledby="selection-summary-heading" onClose={()=>{
            setSummarySection(undefined);
            setEditingId(undefined);
          }}>
            <header className={styles.dialogHeader}>
              <div className={styles.dialogTitle}>
                <h2 id="selection-summary-heading">{text('Seçim özeti','Selection summary')}</h2>
                <button type="button" ref={closeDialog} className={styles.outlineButton} onClick={()=>summaryDialog.current?.close()}>{text('Kapat','Close')}</button>
              </div>
              {canBuildBox&&specialItems.length>0&&<div className={styles.dialogSections} role="group" aria-label={text('Düzenlenecek seçim','Selection to edit')}>
                <button type="button" aria-pressed={summarySection==='box'} onClick={()=>showSummary('box')}>{text('Kurabiye kutusu','Cookie box')}</button>
                <button type="button" aria-pressed={summarySection==='extras'} onClick={()=>showSummary('extras')}>{text('Kutu dışı ürünler','Separate products')}</button>
              </div>}
            </header>
            {summarySection==='box'&&boxPickerProps&&<>
              <BoxPicker {...boxPickerProps} compact/>
              {selectedCount>0&&<button type="button" className={styles.clearBox} onClick={()=>setSelection({})}>{text('Kutuyu kaldır','Remove box')}</button>}
            </>}
            {summarySection==='extras'&&(specialItems.length>0?<ul className={styles.extraLines}>
              {specialItems.map(item=>{
                const id=item.product.id;
                const editing=id===editingId;
                return <li key={id}>
                  <div className={styles.extraLine}>
                    <span>{item.label}<strong>{money(item.total)}</strong></span>
                    <div className={styles.quantity}>
                      <button type="button" aria-label={text(item.label+' adedini azalt','Remove one '+item.label)} onClick={()=>{
                        changeExtraQuantity(id,-1);
                        if(editing&&item.qty===1)setEditingId(undefined);
                      }}>−</button>
                      <span aria-label={text(item.qty+' adet',item.qty+' selected')}>{item.qty}</span>
                      <button type="button" aria-label={text(item.label+' adedini artır','Add one '+item.label)} onClick={()=>changeExtraQuantity(id,1)}>+</button>
                    </div>
                    <button type="button" className={styles.editLine} aria-expanded={editing} aria-label={text(item.label+' boy ve lezzet değiştir','Change size and flavour for '+item.label)}
                      onClick={()=>setEditingId(editing?undefined:id)}>{text('Boy ve lezzet değiştir','Change size and flavour')}</button>
                  </div>
                  {editing&&<ExtraVariantEditor item={item} language={language} money={money} onCancel={()=>{
                    setEditingId(undefined);
                    closeDialog.current?.focus({preventScroll:true});
                  }}
                    onApply={(newId,all)=>replaceExtra(item,newId,all)}/>}
                </li>;
              })}
            </ul>:<p className={styles.emptyDialog}>{text('Kutu dışı ürün seçilmedi.','No separate products selected.')}</p>)}
            <footer className={styles.dialogFooter} aria-live="polite">
              <div>
                <span>{total!==null||extrasTotal===0?text('Genel toplam','Total'):text('Kutu dışı ürünler','Separate products')}</span>
                {summarySection==='box'&&remaining!==0&&<small>{remaining>0
                  ?text(remaining+' kurabiye daha ekle','Add '+remaining+' more cookies')
                  :text((-remaining)+' kurabiye çıkar','Remove '+(-remaining)+' cookies')}</small>}
              </div>
              <strong>{total!==null||extrasTotal>0?money(total??extrasTotal):'—'}</strong>
            </footer>
          </dialog>
        </aside>
      </div>
    )}
  </main>;
}
