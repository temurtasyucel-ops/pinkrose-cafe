'use client';

import {useEffect,useRef,useState,type MouseEvent,type PointerEvent,type ReactNode} from 'react';
import StorefrontImage from '@/components/storefront-image';
import {catalogVariantFamilies,variantFlavourLabel,variantParts,variantSizeLabel} from '@/lib/catalog-variants';
import {localContent,type Language} from '@/lib/i18n';
import {normalizePhoneForRateLimit} from '@/lib/phone';
import {boxEligible,boxPriceRange,priceBasket,quantityOffer} from '@/lib/pricing';

import type {Catalog,Product} from '@/lib/types';
import styles from './catalog-box.module.css';

type Selection=Record<string,number>;
type VariantFamily=(typeof catalogVariantFamilies)[number];
type SpecialGroup={family:VariantFamily;products:Product[]};
type SpecialItem={group:SpecialGroup;product:Product;label:string;qty:number;total:number};
type SummarySection='review'|'box'|'extras'|'clear';
type BoxContents={size:number;selection:Selection};
type SelectedBox=BoxContents&{id:number};
type BoxGroup=BoxContents&{key:string;ids:number[];unitTotal:number|null;lines:string[]};
type BoxEdit=BoxContents&{ids:number[]};
type RemovedSelection={kind:'all'|'box'|'extra';boxes:SelectedBox[];extras:Selection};
type UndoEntry=RemovedSelection&{expiresAt:number};
type SummaryPointer={pointerId:number;x:number;y:number};
const initialBoxes:SelectedBox[]=[{id:0,size:0,selection:{}}];
const summarySwipeDistance=72;
const summaryTapTolerance=12;
const summaryOpenedKey='pinkrose-selection-summary-opened';
const tabSelectionKey='pinkrose-tab-selection-v1';

function restoreSelection(value:unknown,allowed:Set<string>):Selection{
  if(!value||typeof value!=='object'||Array.isArray(value))return {};
  return Object.fromEntries(Object.entries(value).filter(([id,qty])=>
    allowed.has(id)&&Number.isSafeInteger(qty)&&qty>0&&qty<=10000));
}

function isSummaryBackdrop(event:MouseEvent<HTMLDialogElement>){
  if(event.target!==event.currentTarget)return false;
  const {left,right,top,bottom}=event.currentTarget.getBoundingClientRect();
  return event.clientX<left||event.clientX>=right||event.clientY<top||event.clientY>=bottom;
}
const undoDuration=10_000;
const countSelected=(selection:Selection)=>Object.values(selection).reduce((sum,qty)=>sum+qty,0);
const sizeLabels:Record<number,string>={2:'2’li',4:'4’lü',6:'6’lı',8:'8’li'};

function boxLabel(size:number,language:Language){
  return language==='en'?size+'-cookie box':(sizeLabels[size]||size+' adetlik')+' kurabiye kutusu';
}

function UndoCountdown({expiresAt,language}:{expiresAt:number;language:Language}){
  const [seconds,setSeconds]=useState(()=>Math.max(0,Math.ceil((expiresAt-Date.now())/1000)));

  useEffect(()=>{
    let timer=0;
    function update(){
      const remaining=Math.max(0,expiresAt-Date.now());
      const secondsLeft=Math.ceil(remaining/1000);
      setSeconds(secondsLeft);
      if(remaining>0)timer=window.setTimeout(update,remaining-(secondsLeft-1)*1000);
    }
    update();
    return ()=>window.clearTimeout(timer);
  },[expiresAt]);

  return <span id="selection-undo-time" className={styles.undoCountdown} role="timer" aria-live="off">
    <span aria-hidden="true"> · {seconds} {language==='en'?'s':'sn'}</span>
    <span className="sr-only">{language==='en'?seconds+' seconds left':seconds+' saniye kaldı'}</span>
  </span>;
}

function ReviewActions({label,quantity,editing,language,onEdit,onIncrease,onRemove}:{
  label:string;
  quantity:number;
  editing:boolean;
  language:Language;
  onEdit:()=>void;
  onIncrease?:()=>void;
  onRemove:()=>void;
}){
  const text=(tr:string,en:string)=>language==='en'?en:tr;
  const editLabel=text('Düzenle','Edit');
  const removeLabel=quantity>1?text('Birini kaldır','Remove one'):text('Kaldır','Remove');
  return <div className={styles.reviewActions}>
    <div className={styles.quantity} role="group" aria-label={label+' · '+text('Adet','Quantity')}>
      <button type="button" aria-label={label+' · '+text('Adedi azalt','Decrease quantity')} disabled={editing} onClick={onRemove}>−</button>
      <span aria-live="polite" aria-atomic="true">{quantity}</span>
      <button type="button" aria-label={label+' · '+text('Adedi artır','Increase quantity')} disabled={editing||!onIncrease} onClick={onIncrease}>+</button>
    </div>
    <div className={styles.reviewRowButtons}>
      <button type="button" className={styles.outlineButton} aria-expanded={editing} aria-label={label+' · '+editLabel} onClick={onEdit}>
        {editLabel}
      </button>
      <button type="button" className={styles.clearBox} aria-label={label+' · '+removeLabel} onClick={onRemove}>
        {removeLabel}
      </button>
    </div>
  </div>;
}

function SelectionReview({groups,extras,language,money,renderBoxActions,renderExtraActions}:{
  groups:BoxGroup[];
  extras:SpecialItem[];
  language:Language;
  money:(cents:number)=>string;
  renderBoxActions:(group:BoxGroup,index:number)=>ReactNode;
  renderExtraActions:(item:SpecialItem)=>ReactNode;
}){
  const text=(tr:string,en:string)=>language==='en'?en:tr;
  if(!groups.length&&!extras.length)return <p className={styles.emptyDialog}>{text('Seçim boş.','Your selection is empty.')}</p>;
  return <div className={styles.review}>
    {groups.length>0&&<section aria-labelledby="review-boxes-heading">
      <h3 id="review-boxes-heading">{text('Kutular','Boxes')}</h3>
      <ul className={styles.reviewList}>
        {groups.map((group,index)=><li key={group.key}>
          <div className={styles.reviewLine}>
            <h4>{group.ids.length} × {boxLabel(group.size,language)}</h4>
            {group.unitTotal!==null&&<strong>{money(group.unitTotal*group.ids.length)}</strong>}
          </div>
          {group.ids.length>1&&<p className={styles.reviewHint}>{text('Her kutunun içeriği','Contents per box')}</p>}
          <ul className={styles.reviewCookies}>
            {group.lines.map((line,index)=><li key={index}>{line}</li>)}
          </ul>
          {group.unitTotal===null&&<p className={styles.reviewHint}>{text('Kutuyu tamamla veya kaldır.','Complete or remove this box.')}</p>}
          {renderBoxActions(group,index)}
        </li>)}
      </ul>
    </section>}
    {extras.length>0&&<section aria-labelledby="review-extras-heading">
      <h3 id="review-extras-heading">{text('Ek ürünler','Extras')}</h3>
      <ul className={styles.reviewList}>
        {extras.map(item=><li key={item.product.id}>
          <div className={styles.reviewLine}>
            <span>{item.qty} × {item.label}</span><strong>{money(item.total)}</strong>
          </div>
          {renderExtraActions(item)}
        </li>)}
      </ul>
    </section>}
  </div>;
}

function adjustCookies(selection:Selection,id:string,delta:number,size:number){
  const qty=(selection[id]??0)+delta;
  if(qty<0||delta>0&&size>0&&countSelected(selection)+delta>size)return selection;
  if(qty>0)return {...selection,[id]:qty};
  const next={...selection};
  delete next[id];
  return next;
}

function selectionPrice(catalog:Catalog,selection:Selection){
  const items=Object.entries(selection).map(([id,qty])=>({id,qty,price:catalog.products.find(product=>product.id===id)!.price}));
  return priceBasket(catalog,items).total;
}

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
    {compact&&<><h2 id={headingId}>{text('Kutu boyu','Box size')}</h2>
    <div className={styles.sizes} role="group" aria-labelledby={headingId}>
      <button type="button" aria-pressed={!size} onClick={()=>onSize(0)}><strong>{text('Serbest adet','Any quantity')}</strong></button>
      {packs.map(item=>{
        const range=boxPriceRange(catalog,item.qty);
        const label=text(sizeLabels[item.qty]+' kutu',item.qty+'-cookie box');
        return <button key={item.qty} type="button" aria-pressed={size===item.qty} onClick={()=>onSize(item.qty)}>
          <strong>{label}</strong>
          {range&&<span>{money(range.min)}{range.min<range.max&&text('’den',' and up')}</span>}
        </button>;
      })}
    </div></>}
    <h2 id={compact?undefined:headingId} className={styles.cookiesHeading}>{compact?text('Kutunun içi','Cookies in the box'):text('Kurabiyeler','Cookies')}</h2>
    {compact&&<p className={styles.boxProgress} aria-live="polite">
      {countSelected(selection)}{size?' / '+size:''} {text('kurabiye','cookies')}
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
          <span className={styles.cookieName}><strong>{name}</strong>{!compact&&<small>{money(cookie.price)} · {text('tekli','single')}</small>}{notes&&<small>{notes}</small>}</span>
          <div className={styles.quantity}>
            <button type="button" disabled={!qty} aria-label={text(name+' adedini azalt','Remove one '+name)} onClick={()=>onQuantity(cookie.id,-1)}>−</button>
            <span aria-label={text(qty+' adet',qty+' selected')}>{qty}</span>
            <button type="button" disabled={size>0&&remaining<=0} aria-label={text(name+' adedini artır','Add one '+name)} onClick={()=>onQuantity(cookie.id,1)}>+</button>
            {!size&&<button type="button" aria-label={text(name+' 2 adet ekle','Add 2 '+name)} onClick={()=>onQuantity(cookie.id,2)}>+2</button>}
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

function SpecialProduct({family,products,language,money,onAdd,extras}:SpecialGroup&{
  extras:Selection;
  language:Language;
  money:(cents:number)=>string;
  onAdd:(id:string)=>void;
}){
  const [selectedId,setSelectedId]=useState(()=>products.find(item=>extras[item.id])?.id??products[0].id);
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

export default function CatalogBox({catalog,language,renderProducts,embedded=false}:{embedded?:boolean;catalog:Catalog;language:Language;renderProducts?:(controls:(product:Product)=>ReactNode,extras:Selection)=>ReactNode}){
  const [boxes,setBoxes]=useState<SelectedBox[]>(initialBoxes);
  const [boxEdit,setBoxEdit]=useState<BoxEdit>();
  const nextBoxId=useRef(1);
  const [extras,setExtras]=useState<Selection>({});
  const [undoHistory,setUndoHistory]=useState<UndoEntry[]>([]);
  const [editingId,setEditingId]=useState<string>();
  const [summarySection,setSummarySection]=useState<SummarySection>();
  const [restoredCatalog,setRestoredCatalog]=useState<Catalog>();
  const [restoreVariants,setRestoreVariants]=useState(false);
  const summaryDialog=useRef<HTMLDialogElement>(null);
  const summaryBody=useRef<HTMLDivElement>(null);
  const summaryArrow=useRef<HTMLSpanElement>(null);
  const summaryHint=useRef<HTMLSpanElement>(null);
  const summaryArrowHintShown=useRef(false);
  const closeDialog=useRef<HTMLButtonElement>(null);
  const summaryBackdropPressed=useRef(false);
  const summaryReturnPosition=useRef<{left:number;top:number}|null>(null);
  const summaryDrag=useRef<SummaryPointer|null>(null);
  const summaryTriggerDrag=useRef<SummaryPointer|null>(null);
  const ignoreSummaryTap=useRef(false);
  const text=(tr:string,en:string)=>language==='en'?en:tr;
  const format=new Intl.NumberFormat(text('tr-TR','en-GB'),{style:'currency',currency:'TRY'});
  const money=(cents:number)=>format.format(cents/100);
  const packs=catalog.packages.filter(pack=>[2,4,6,8].includes(pack.qty)).sort((a,b)=>a.qty-b.qty);
  const primary=boxes[0];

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
  const canBuildBox=cookies.length>0;
  const selectedCount=countSelected(primary.selection);
  const pickerProps={catalog,packs,cookies,language,money};
  const groups=new Map<string,BoxGroup>();
  for(const box of canBuildBox?boxes:[]){
    const size=countSelected(box.selection);
    if(size===0)continue;
    const key=JSON.stringify([size,Object.entries(box.selection).sort(([left],[right])=>left.localeCompare(right))]);
    const existing=groups.get(key);
    if(existing){
      existing.ids.push(box.id);
      continue;
    }
    groups.set(key,{
      key,size,selection:box.selection,ids:[box.id],
      unitTotal:selectionPrice(catalog,box.selection),
      lines:cookies.filter(cookie=>box.selection[cookie.id]).map(cookie=>
        box.selection[cookie.id]+' × '+localContent(cookie,'name',cookie.name,language)),
    });
  }
  const boxGroups=[...groups.values()];
  const boxCount=boxGroups.reduce((sum,group)=>sum+group.ids.length,0);
  const boxTotal=boxGroups.reduce((sum,group)=>sum+(group.unitTotal??0)*group.ids.length,0);
  const offer=quantityOffer(catalog);
  const bestTier=offer?.tiers.at(-1);
  const savings=boxGroups.reduce((sum,group)=>{
    const regular=cookies.reduce((cost,item)=>cost+(group.selection[item.id]||0)*item.price,0);
    return sum+Math.max(0,regular-(group.unitTotal??regular))*group.ids.length;
  },0);
  const nextTier=offer?.tiers.find(tier=>tier.minQty>selectedCount);
  const currentRate=offer?.tiers.filter(tier=>tier.minQty<=selectedCount).at(-1)?.unitPrice??offer?.singleMax;
  const shortPrice=(amount:number)=>new Intl.NumberFormat(text('tr-TR','en-GB'),{maximumFractionDigits:2}).format(amount/100)+' TL';
  const nextHint=selectedCount>0&&offer&&offer.singleMin===offer.singleMax&&currentRate&&nextTier&&nextTier.unitPrice<Math.min(currentRate,offer.singleMin)
    ?text((boxCount>1?'İlk kutuya ':'')+(nextTier.minQty-selectedCount)+' tane daha ekle, tanesi '+shortPrice(nextTier.unitPrice)+' olsun.',
          'Add '+(nextTier.minQty-selectedCount)+' more to '+(boxCount>1?'the first box':'your box')+' for '+shortPrice(nextTier.unitPrice)+' each.')
    :selectedCount>=8&&offer?.extraUnitPrice&&bestTier&&offer.extraUnitPrice<Math.min(bestTier.unitPrice,offer.singleMin)
      ?text('8’den sonraki her kurabiye ','Each cookie after 8 costs ')+shortPrice(offer.extraUnitPrice):'';
  const boxIncomplete=boxGroups.some(group=>group.unitTotal===null);
  const editCount=boxEdit?countSelected(boxEdit.selection):0;
  const editRemaining=boxEdit?.size?boxEdit.size-editCount:0;
  const editTotal=boxEdit&&editCount>0&&editRemaining===0?selectionPrice(catalog,boxEdit.selection):null;
  const cookieCount=boxGroups.reduce((sum,group)=>sum+group.size*group.ids.length,0);
  const extrasCount=specialItems.reduce((sum,item)=>sum+item.qty,0);
  const selectionCounts=text(boxCount+' kutu',boxCount===1?'1 box':boxCount+' boxes')+' · '+
    text(extrasCount+' ek ürün',extrasCount===1?'1 extra':extrasCount+' extras');
  const extrasTotal=specialItems.reduce((sum,item)=>sum+item.total,0);
  const hasSelection=boxCount>0||extrasCount>0;
  useEffect(()=>{
    if(!catalog.products.length)return;
    try{
      const raw=window.sessionStorage.getItem(tabSelectionKey);
      if(raw){
        const saved=JSON.parse(raw);
        const cookieIds=new Set(cookies.map(item=>item.id));
        const extraIds=new Set(specialGroups.flatMap(group=>group.products.map(item=>item.id)));
        const restored:SelectedBox[]=Array.isArray(saved?.boxes)?saved.boxes.map((item:unknown,id:number)=>{
          const selection=restoreSelection(item,cookieIds);
          return {id,selection,size:countSelected(selection)};
        }):[];
        const items=restoreSelection(saved?.extras,extraIds);
        nextBoxId.current=Math.max(1,restored.length);
        setBoxes(restored.length?restored.filter(box=>!box.id||box.size):initialBoxes);
        setExtras(items);
        setRestoreVariants(Object.keys(items).length>0);
      }
    }catch{
      // Browsers may disable tab storage. Keep the in-memory picker usable.
    }
    setRestoredCatalog(catalog);
  },[catalog]);

  useEffect(()=>{
    if(restoredCatalog!==catalog)return;
    try{
      if(hasSelection){
        const draft={boxes:boxes.map(box=>box.selection),extras};
        window.sessionStorage.setItem(tabSelectionKey,JSON.stringify(draft));
      }else window.sessionStorage.removeItem(tabSelectionKey);
    }catch{
      // A storage error must not prevent reviewing or sharing a selection.
    }
  },[catalog,restoredCatalog,boxes,extras,hasSelection]);
  const total=boxIncomplete?null:boxTotal+extrasTotal;
  const phone=normalizePhoneForRateLimit(catalog.settings.whatsapp||'905075738349');
  const validPhone=/^905\d{9}$/.test(phone);
  const reviewing=summarySection==='review';
  const confirmingClear=summarySection==='clear';
  const editingSelection=Boolean(boxEdit||editingId);
  const reviewEditing=reviewing&&editingSelection;
  const shareUrl=reviewing&&hasSelection&&!reviewEditing&&total!==null&&validPhone?makeShareUrl(total):null;
  const latestUndo=undoHistory.at(-1);

  useEffect(()=>{
    if(!hasSelection||summaryArrowHintShown.current)return;
    summaryArrowHintShown.current=true;
    try{
      if(window.localStorage.getItem(summaryOpenedKey)==='1')return;
    }catch{
      // The hint can still be dismissed for this page when storage is blocked.
    }
    const arrow=summaryArrow.current;
    const hint=summaryHint.current;
    if(!hint||!arrow?.getClientRects().length)return;
    hint.hidden=false;
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      arrow.animate?.([
        {translate:'0 0'},
        {translate:'0 -4px',offset:0.45},
        {translate:'0 0'},
      ],{duration:480,easing:'ease-in-out'});
    }
    const timer=window.setTimeout(()=>{hint.hidden=true;},3000);
    return ()=>{
      window.clearTimeout(timer);
      hint.hidden=true;
    };
  },[hasSelection]);

  useEffect(()=>{
    const oldestUndo=undoHistory[0];
    if(!oldestUndo)return;
    const timer=window.setTimeout(()=>{
      const now=Date.now();
      setUndoHistory(current=>current.filter(entry=>entry.expiresAt>now));
    },Math.max(0,oldestUndo.expiresAt-Date.now()));
    return ()=>window.clearTimeout(timer);
  },[undoHistory]);

  function makeShareUrl(total:number){
    const boxLines=boxGroups.flatMap(group=>group.unitTotal===null?[]:[
      group.ids.length+' × '+boxLabel(group.size,language),
      ...(group.ids.length>1?[text('Her kutunun içeriği','Contents per box')]:[]),
      ...group.lines.map(line=>'  '+line),
      text('Kutu toplamı ','Box subtotal ')+money(group.unitTotal*group.ids.length),
      '',
    ]);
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

  function updatePrimary(update:(current:SelectedBox)=>SelectedBox){
    setBoxes(previous=>[update(previous[0]),...previous.slice(1)]);
  }

  function addBox(contents:BoxContents){
    const id=nextBoxId.current++;
    setBoxes(previous=>countSelected(previous[0].selection)===0
      ? [{...contents,id:0},...previous.slice(1)]
      : [...previous,{...contents,id}]);
  }

  function removeBox(group:BoxGroup){
    const id=group.ids[group.ids.length-1];
    rememberRemoval({kind:'box',boxes:[{id,size:group.size,selection:group.selection}],extras:{}});
    setBoxes(previous=>id===0
      ? [{...previous[0],selection:{}},...previous.slice(1)]
      : previous.filter(box=>box.id!==id));
  }

  function beginBoxEdit(group?:BoxGroup){
    if(!canBuildBox)return;
    setBoxEdit(group?{size:0,selection:group.selection,ids:group.ids}:{size:0,selection:{},ids:[]});
    if(!reviewing)scrollSummaryToTop();
  }

  function finishBoxEdit(all:boolean){
    if(!boxEdit||editTotal===null)return;
    const contents={size:editCount,selection:boxEdit.selection};
    if(boxEdit.ids.length===0)addBox(contents);
    else{
      const targets=new Set(all?boxEdit.ids:boxEdit.ids.slice(0,1));
      setBoxes(previous=>previous.map(box=>targets.has(box.id)?{...contents,id:box.id}:box));
    }
    setBoxEdit(undefined);
    if(!reviewing)scrollSummaryToTop();
    closeDialog.current?.focus({preventScroll:true});
  }

  function changeExtraQuantity(id:string,delta:number){
    if(delta<0&&(extras[id]??0)>=-delta)rememberRemoval({kind:'extra',boxes:[],extras:{[id]:-delta}});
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

  function scrollSummaryToTop(){
    summaryDialog.current?.scrollTo(0,0);
    summaryBody.current?.scrollTo(0,0);
  }

  function summaryDragDistance(event:PointerEvent<HTMLDivElement>){
    const start=summaryDrag.current;
    if(!start||start.pointerId!==event.pointerId)return 0;
    const distance=event.clientY-start.y;
    return distance>Math.abs(event.clientX-start.x)?distance:0;
  }

  function resetSummaryDrag(){
    summaryDrag.current=null;
    summaryDialog.current?.style.removeProperty('--summary-drag-offset');
  }

  function cancelSummaryDrag(event:PointerEvent<HTMLDivElement>){
    if(summaryDrag.current?.pointerId===event.pointerId)resetSummaryDrag();
  }

  function trackSummaryTriggerDrag(event:PointerEvent<HTMLButtonElement>){
    const start=summaryTriggerDrag.current;
    if(!start||start.pointerId!==event.pointerId)return 0;
    const horizontal=event.clientX-start.x;
    const upward=start.y-event.clientY;
    if(Math.hypot(horizontal,upward)>summaryTapTolerance)ignoreSummaryTap.current=true;
    return upward>Math.abs(horizontal)?upward:0;
  }

  function resetSummaryTriggerDrag(event:PointerEvent<HTMLButtonElement>){
    if(summaryTriggerDrag.current?.pointerId===event.pointerId)summaryTriggerDrag.current=null;
  }

  function showSummary(section:SummarySection){
    const dialog=summaryDialog.current;
    if(!dialog||(dialog.open&&summarySection===section))return;
    setSummarySection(section);
    setEditingId(undefined);
    setBoxEdit(undefined);
    if(!dialog.open){
      summaryArrowHintShown.current=true;
      if(summaryHint.current)summaryHint.current.hidden=true;
      summaryReturnPosition.current={left:window.scrollX,top:window.scrollY};
      dialog.showModal();
      try{
        window.localStorage.setItem(summaryOpenedKey,'1');
      }catch{
        // Opening the summary does not depend on storage.
      }
    }
    scrollSummaryToTop();
  }

  function returnToReview(){
    showSummary('review');
    closeDialog.current?.focus({preventScroll:true});
  }

  function rememberRemoval(selection:RemovedSelection){
    const now=Date.now();
    const entry={...selection,expiresAt:now+undoDuration};
    setUndoHistory(history=>[...history.filter(item=>item.expiresAt>now),entry]);
  }

  function clearSelection(){
    if(!confirmingClear)return;
    const clearedBoxes=boxes;
    rememberRemoval({kind:'all',boxes:clearedBoxes,extras});
    setBoxes(initialBoxes);
    setExtras({});
    returnToReview();
  }

  function undoRemoval(){
    const now=Date.now();
    if(!latestUndo||editingSelection)return;
    setUndoHistory(history=>history.filter(entry=>entry!==latestUndo&&entry.expiresAt>now));
    if(now>=latestUndo.expiresAt)return;

    if(latestUndo.boxes.length){
      const restoredPrimaryId=nextBoxId.current++;
      setBoxes(current=>{
        // The main picker owns box id 0, even when it is empty.
        const replacement=countSelected(current[0].selection)===0?latestUndo.boxes.find(box=>box.id===0):undefined;
        const otherBoxes=latestUndo.boxes.flatMap(box=>{
          if(box.id!==0)return [box];
          return replacement||countSelected(box.selection)===0?[]:[{...box,id:restoredPrimaryId}];
        });
        return [replacement??current[0],...[...current.slice(1),...otherBoxes].sort((left,right)=>left.id-right.id)];
      });
    }
    if(Object.keys(latestUndo.extras).length)setExtras(current=>{
      const restored={...current};
      for(const [id,quantity] of Object.entries(latestUndo.extras))restored[id]=(restored[id]??0)+quantity;
      return restored;
    });
    if(summarySection)closeDialog.current?.focus({preventScroll:true});
  }

  const undoNotice=latestUndo&&<div className={styles.undoNotice}>
    <span role="status">{latestUndo.kind==='box'?text('Bir kutu kaldırıldı.','One box removed.')
      :latestUndo.kind==='extra'?text('Bir ek ürün kaldırıldı.','One extra removed.')
      :text('Seçim temizlendi.','Selection cleared.')}</span>
    <button type="button" className={styles.outlineButton} aria-label={text('Geri al','Undo')} aria-describedby="selection-undo-time"
      disabled={editingSelection} onClick={undoRemoval}>
      {text('Geri al','Undo')}
      <UndoCountdown key={latestUndo.expiresAt} expiresAt={latestUndo.expiresAt} language={language}/>
    </button>
  </div>;

  const draftPicker=boxEdit&&<BoxPicker {...pickerProps} compact size={boxEdit.size} selection={boxEdit.selection} remaining={editRemaining}
    onSize={size=>setBoxEdit(current=>current&&{...current,size})}
    onQuantity={(id,delta)=>setBoxEdit(current=>current&&{...current,selection:adjustCookies(current.selection,id,delta,current.size)})}/>;
  const boxEditActions=boxEdit&&<div className={styles.editorActions}>
    <button type="button" className={styles.add} disabled={editTotal===null} onClick={()=>finishBoxEdit(false)}>
      {boxEdit.ids.length===0?text('Kutuyu ekle','Add box')
        :boxEdit.ids.length===1?text('Kutuyu güncelle','Update box'):text('Bir kutuyu güncelle','Update one box')}
    </button>
    {boxEdit.ids.length>1&&<button type="button" className={styles.outlineButton} disabled={editTotal===null}
      onClick={()=>finishBoxEdit(true)}>{text(boxEdit.ids.length+' kutuyu güncelle','Update all '+boxEdit.ids.length+' boxes')}</button>}
    <button type="button" className={styles.outlineButton} onClick={()=>setBoxEdit(undefined)}>{text('Vazgeç','Cancel')}</button>
  </div>;

  function renderBoxReviewActions(group:BoxGroup,index:number){
    const editing=boxEdit?.ids[0]===group.ids[0];
    return <>
      <ReviewActions label={(index+1)+'. '+boxLabel(group.size,language)} quantity={group.ids.length} editing={editing} language={language}
        onIncrease={group.unitTotal===null?undefined:()=>addBox({size:group.size,selection:group.selection})}
        onEdit={()=>{
          setEditingId(undefined);
          if(editing)setBoxEdit(undefined);
          else beginBoxEdit(group);
        }}
        onRemove={()=>{
          if(editing)setBoxEdit(undefined);
          removeBox(group);
        }}/>
      {editing&&<div className={styles.reviewBoxEditor}>
        {draftPicker}
        <p className={styles.unitPrice} aria-live="polite">
          {text('Bir kutunun fiyatı','Price per box')} <strong>{editTotal===null?'—':money(editTotal)}</strong>
        </p>
        {boxEditActions}
      </div>}
    </>;
  }

  function renderExtraReviewActions(item:SpecialItem){
    const id=item.product.id;
    const editing=editingId===id;
    return <>
      <ReviewActions label={item.label} quantity={item.qty} editing={editing} language={language}
        onIncrease={()=>changeExtraQuantity(id,1)}
        onEdit={()=>{
          setBoxEdit(undefined);
          setEditingId(editing?undefined:id);
        }}
        onRemove={()=>{
          if(editing)setEditingId(undefined);
          changeExtraQuantity(id,-1);
        }}/>
      {editing&&<ExtraVariantEditor item={item} language={language} money={money} onCancel={()=>setEditingId(undefined)}
        onApply={(newId,all)=>replaceExtra(item,newId,all)}/>}
    </>;
  }

  function changeCookie(id:string,delta:number){
    updatePrimary(box=>{
      const selection=adjustCookies(box.selection,id,delta,0);
      return {...box,selection,size:countSelected(selection)};
    });
  }

  function productControls(product:Product){
    const isCookie=cookies.some(item=>item.id===product.id);
    if(!isCookie&&!specialGroups.some(group=>group.products.some(item=>item.id===product.id)))return null;
    const qty=(isCookie?primary.selection:extras)[product.id]||0;
    const change=(delta:number)=>(isCookie?changeCookie:changeExtraQuantity)(product.id,delta);
    const name=localContent(product,'name',product.name,language);
    return <>
    {isCookie&&bestTier&&bestTier.unitPrice<product.price&&<p className={styles.priceHint}>
      {text(bestTier.minQty+' adetlik kutuda tanesi ','In a box of '+bestTier.minQty+' · ')+shortPrice(bestTier.unitPrice)}
    </p>}
    <div className={styles.cardControls}>
      <strong>{isCookie?text('Kutuma ekle','Add to box'):text('Seçime ekle','Add to selection')}</strong>
      <div className={styles.quantity}>
        <button type="button" disabled={!qty} aria-label={text(name+' adedini azalt','Remove one '+name)} onClick={()=>change(-1)}>−</button>
        <span aria-live="polite">{qty}</span>
        <button type="button" aria-label={text(name+' adedini artır','Add one '+name)} onClick={()=>change(1)}>+</button>
        <button type="button" aria-label={text(name+' 2 adet ekle','Add 2 '+name)} onClick={()=>change(2)}>+2</button>
      </div>
    </div></>;
  }

  const Container=embedded?'div':'main';
  return <Container>
    {!embedded&&<header className="pr-page-intro" data-enter>
      <h1>{renderProducts?text('Ürünler','Products'):text('Kutunu oluştur','Build your box')}</h1>
      <p>{text('İstediğin lezzetleri + veya +2 ile ekle. Adet arttıkça kutu fiyatı otomatik güncellenir.','Use + or +2 to mix your favourites. Box pricing updates automatically.')}</p>
      {!renderProducts&&specialGroups.length>0&&<a className={styles.jump} href="#kutu-disi-urunler">{specialGroups.map(({family})=>family[language]).join(text(' ve ',' and '))}</a>}
    </header>}
    {!canBuildBox&&!specialGroups.length?<p className={styles.unavailable}>{text('Kutu seçenekleri şu anda görüntülenemiyor.','Box choices are currently unavailable.')}</p>:(
      <div className={embedded?styles.layout+" "+styles.homeLayout:styles.layout}>
        <div className={embedded?undefined:styles.picker} key={restoreVariants?'restored':'initial'}>
        {renderProducts?renderProducts(productControls,extras):<>
        {canBuildBox&&<BoxPicker {...pickerProps} size={0} selection={primary.selection} remaining={0}
          onSize={()=>{}} onQuantity={changeCookie}/>}
        {specialGroups.length>0&&<section className={styles.specials} aria-labelledby="kutu-disi-urunler">
          <h2 id="kutu-disi-urunler">{text('Kutu dışı ürünler','Separate products')}</h2>
          <p>{text('Boy ve lezzeti seçip aynı WhatsApp mesajına ekle.','Choose a size and flavour to include in the same WhatsApp message.')}</p>
          <div className={styles.specialGrid}>
            {specialGroups.map(({family,products})=><SpecialProduct extras={extras} key={family.prefix} family={family} products={products}
              language={language} money={money} onAdd={id=>changeExtraQuantity(id,1)}/>)}
          </div>
        </section>}
        </>}
        </div>
        <aside className={styles.summary} aria-label={text('Kutu özeti','Box summary')}>
          {(nextHint||savings>0)&&<div className={styles.offerStatus} aria-live="polite">
            {nextHint&&<span>{nextHint}</span>}
            {savings>0&&<strong>{text('Kazancın ','You save ')+shortPrice(savings)}</strong>}
          </div>}
          <div className={styles.selectionStatus}>
            {canBuildBox&&<div className={styles.boxStatus}>
              <small>{cookieCount+text(' kurabiye',' cookies')}{boxCount>1&&text(' · İlk kutu ',' · First box ')+selectedCount}</small>
              <button type="button" className={styles.summaryEdit} aria-haspopup="dialog" onClick={()=>showSummary('box')}>
                {text('Kutuları düzenle','Edit boxes')}
              </button>
            </div>}
            {specialItems.length>0&&<div className={styles.boxStatus}>
              <small>{text('Kutu dışı ürünler','Separate products')} · {money(extrasTotal)}</small>
              <button type="button" className={styles.summaryEdit} aria-haspopup="dialog" onClick={()=>showSummary('extras')}>
                {text('Ürünleri düzenle','Edit products')}
              </button>
            </div>}
          </div>
          <button type="button" className={'pr-primary '+styles.summaryTrigger}
            aria-haspopup="dialog" aria-controls="selection-summary"
            onPointerDown={event=>{
              if(!event.isPrimary||event.button!==0)return;
              ignoreSummaryTap.current=false;
              if(!window.matchMedia('(max-width:760px)').matches)return;
              summaryTriggerDrag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY};
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={trackSummaryTriggerDrag}
            onPointerUp={event=>{
              const lift=trackSummaryTriggerDrag(event);
              resetSummaryTriggerDrag(event);
              if(lift>=summarySwipeDistance){
                event.currentTarget.focus({preventScroll:true});
                showSummary('review');
              }
            }}
            onPointerCancel={resetSummaryTriggerDrag} onLostPointerCapture={resetSummaryTriggerDrag}
            onClick={event=>{
              if(event.detail===0||!ignoreSummaryTap.current)showSummary('review');
              ignoreSummaryTap.current=false;
            }}>
            <span>
              <span>{text('Seçimi incele','Review selection')}</span>
              <strong>{selectionCounts}</strong>
            </span>
            <span className={styles.triggerTotal}>
              <span>{text('Genel toplam','Total')}</span>
              <strong>{total!==null?money(total):'—'}</strong>
            </span>
            <span className={styles.summaryCue} aria-hidden="true">
              <span ref={summaryArrow} className={styles.summaryArrow}/>
              <span ref={summaryHint} className={styles.summaryHint} hidden>
                {text('Özeti açmak için yukarı kaydır','Swipe up to open the summary')}
              </span>
            </span>
          </button>
          {!summarySection&&undoNotice}
          <dialog id="selection-summary" ref={summaryDialog} className={styles.summaryDialog}
            aria-labelledby={confirmingClear?'clear-selection-heading':'selection-summary-heading'}
            aria-describedby={confirmingClear?'clear-selection-description':undefined}
            onPointerDown={event=>{
              summaryBackdropPressed.current=event.isPrimary&&event.button===0&&isSummaryBackdrop(event);
            }}
            onClick={event=>{
              const startedOutside=summaryBackdropPressed.current;
              summaryBackdropPressed.current=false;
              if(startedOutside&&isSummaryBackdrop(event))event.currentTarget.close();
            }}
            onCancel={event=>{
              if(!confirmingClear)return;
              event.preventDefault();
              returnToReview();
            }}
            onClose={()=>{
              if(summaryDialog.current?.open)return;
              resetSummaryDrag();
              setSummarySection(undefined);
              setEditingId(undefined);
              setBoxEdit(undefined);
              const position=summaryReturnPosition.current;
              summaryReturnPosition.current=null;
              if(position)window.scrollTo({...position,behavior:'instant'});
            }}>
            <header className={styles.dialogHeader}>
              <div className={styles.summaryGrip} aria-hidden="true"
                onPointerDown={event=>{
                  if(!event.isPrimary||event.button!==0)return;
                  summaryDrag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY};
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={event=>{
                  if(summaryDrag.current?.pointerId!==event.pointerId)return;
                  summaryDialog.current?.style.setProperty('--summary-drag-offset',summaryDragDistance(event)+'px');
                }}
                onPointerUp={event=>{
                  if(summaryDrag.current?.pointerId!==event.pointerId)return;
                  const dismiss=summaryDragDistance(event)>=summarySwipeDistance;
                  resetSummaryDrag();
                  if(dismiss)summaryDialog.current?.close();
                }}
                onPointerCancel={cancelSummaryDrag} onLostPointerCapture={cancelSummaryDrag}/>
              <div className={styles.dialogTitle}>
                <h2 id="selection-summary-heading">{text('Seçim özeti','Selection summary')}</h2>
                <button type="button" ref={closeDialog} className={styles.outlineButton} onClick={()=>summaryDialog.current?.close()}>{text('Kapat','Close')}</button>
              </div>
              {hasSelection&&!confirmingClear&&<div className={styles.dialogSections} role="group" aria-label={text('Seçim bölümleri','Selection sections')}>
                <button type="button" aria-pressed={reviewing} onClick={()=>showSummary('review')}>{text('Özet','Review')}</button>
                {canBuildBox&&<button type="button" aria-pressed={summarySection==='box'} onClick={()=>showSummary('box')}>{text('Kutular','Boxes')}</button>}
                {specialItems.length>0&&<button type="button" aria-pressed={summarySection==='extras'} onClick={()=>showSummary('extras')}>{text('Ek ürünler','Extras')}</button>}
              </div>}
            </header>
            <div ref={summaryBody} className={styles.dialogBody}>
              {reviewing&&<>
                {hasSelection&&<div className={styles.clearSelection}>
                  <button type="button" className={styles.outlineButton} disabled={reviewEditing} onClick={()=>showSummary('clear')}>
                    {text('Tümünü temizle','Clear all')}
                  </button>
                </div>}
                <SelectionReview groups={boxGroups} extras={specialItems} language={language} money={money}
                  renderBoxActions={renderBoxReviewActions} renderExtraActions={renderExtraReviewActions}/>
              </>}
              {confirmingClear&&<section className={styles.clearConfirmation} aria-labelledby="clear-selection-heading">
                <h3 id="clear-selection-heading">{text('Tüm seçim temizlensin mi?','Clear the entire selection?')}</h3>
                <p id="clear-selection-description">{text('Tüm kutular ve ek ürünler seçimden kaldırılacak.','All boxes and extras will be removed from your selection.')}</p>
                <div className={styles.editorActions}>
                  <button type="button" className={styles.outlineButton} autoFocus onClick={returnToReview}>{text('Vazgeç','Cancel')}</button>
                  <button type="button" className={styles.add} onClick={clearSelection}>{text('Seçimi temizle','Clear selection')}</button>
                </div>
              </section>}
              {summarySection==='box'&&canBuildBox&&(boxEdit
                ? draftPicker
                : <div className={styles.boxList}>
                  {boxGroups.length>0&&<ul className={styles.extraLines} aria-label={text('Seçilen kutular','Selected boxes')}>
                    {boxGroups.map((group,index)=>{
                      const label=(index+1)+'. '+boxLabel(group.size,language);
                      return <li key={group.key}>
                        <h3>{label}</h3>
                        <p>{group.lines.join(' · ')}</p>
                        <strong className={styles.lineAmount}>{text(group.ids.length+' kutu',group.ids.length===1?'1 box':group.ids.length+' boxes')+' · '}
                          {group.unitTotal===null?text('Kutu tamamlanmalı','Complete the box'):money(group.unitTotal*group.ids.length)}
                        </strong>
                        <div className={styles.editorActions}>
                          <button type="button" className={styles.outlineButton} aria-label={label+' · '+text('Düzenle','Edit')} onClick={()=>beginBoxEdit(group)}>
                            {text('Düzenle','Edit')}
                          </button>
                          {group.unitTotal!==null&&<button type="button" className={styles.outlineButton} aria-label={label+' · '+text('Aynısından ekle','Add another')}
                            onClick={()=>addBox({size:group.size,selection:group.selection})}>{text('Aynısından ekle','Add another')}</button>}
                          <button type="button" className={styles.clearBox} aria-label={label+' · '+text('Bir kutuyu kaldır','Remove one box')}
                            onClick={()=>removeBox(group)}>{group.ids.length>1?text('Birini kaldır','Remove one'):text('Kaldır','Remove')}</button>
                        </div>
                      </li>;
                    })}
                  </ul>}
                  <button type="button" className={styles.add} onClick={()=>beginBoxEdit()}>{text('Yeni kutu oluştur','Build another box')}</button>
                </div>)}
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
            </div>
            <footer className={styles.dialogFooter}>
              <div className={styles.dialogTotal} aria-live="polite">
                <div>
                  <span>{boxEdit&&!reviewing?text('Bir kutunun fiyatı','Price per box')
                    :reviewing||confirmingClear||total!==null||extrasTotal===0?text('Genel toplam','Total'):text('Kutu dışı ürünler','Separate products')}</span>
                  {reviewing&&<small>{selectionCounts}</small>}
                  {reviewing&&savings>0&&<small className={styles.priceHint}>{text('Toplam kazancın ','Total savings ')+shortPrice(savings)}</small>}
                  {boxEdit&&!reviewing&&editRemaining!==0&&<small>{editRemaining>0
                    ?text(editRemaining+' kurabiye daha ekle','Add '+editRemaining+' more cookies')
                    :text((-editRemaining)+' kurabiye çıkar','Remove '+(-editRemaining)+' cookies')}</small>}
                </div>
                <div className={styles.dialogAmount}>
                  <strong>{boxEdit&&!reviewing?(editTotal===null?'—':money(editTotal))
                    :total!==null?money(total):!reviewing&&!confirmingClear&&extrasTotal>0?money(extrasTotal):'—'}</strong>
                  {reviewing&&hasSelection&&total!==null&&<small>{text('Teslimat hariç','Excluding delivery')}</small>}
                </div>
              </div>
              {summarySection&&!confirmingClear&&undoNotice}
              {reviewing&&<div className={styles.reviewShare}>
                {shareUrl?<a className={'pr-primary '+styles.share} href={shareUrl} target="_blank" rel="noopener noreferrer">
                  {text('WhatsApp’ta devam et','Continue on WhatsApp')} <span aria-hidden="true">↗</span>
                </a>:<button className={styles.share} type="button" disabled>
                  {text('WhatsApp’ta devam et','Continue on WhatsApp')}
                </button>}
                {hasSelection&&<p className={styles.note}>{!validPhone
                  ?text('WhatsApp iletişimi şu anda kullanılamıyor.','WhatsApp contact is currently unavailable.')
                  :reviewEditing
                    ?text('Paylaşmadan önce düzenlemeyi tamamla.','Finish editing before sharing.')
                    :boxIncomplete
                    ?text('Paylaşmak için eksik kutuyu tamamla veya kaldır.','Complete or remove the unfinished box to share.')
                    :text('Uygunluk ve teslimat WhatsApp’ta teyit edilir.','Confirm availability and delivery on WhatsApp.')}</p>}
              </div>}
              {!reviewing&&boxEditActions}
            </footer>
          </dialog>
        </aside>
      </div>
    )}
  </Container>;
}
