import type {Catalog} from './types';
import type {Language} from './i18n';
import {boxPriceRange,quantityOffer} from './pricing.ts';

export function boxOffers(catalog:Catalog,language:Language) {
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

export const destinations={
  '':'Bağlantı yok',
  '#kutu-fiyatlari':'Kutu fiyatları',
  '/kutunu-olustur':'Kutunu oluştur',
  '/kurabiyeler':'Ürünler',
  '/kurabiyeler/kasikta-ask':'Kaşıkta Aşk',
  '/kurabiyeler/bir-bardak-ask':'Bir Bardak Aşk',
  '/kutlama-etkinlik':'Etkinlikler',
};
export type Notice={source:string;tr:string;en:string;href:keyof typeof destinations;enabled:boolean};
export const autoSources=['2','4','6','8','extra'];
export const defaultNotices:Notice[]=autoSources.map(source=>({source,tr:'',en:'',href:'#kutu-fiyatlari',enabled:true}));
export const maxNotices=25;
export function cleanNotices(input:unknown):Notice[]{
  if(!Array.isArray(input)||input.length>maxNotices)throw Error('Duyuru listesini kontrol edin.');
  const seen=new Set<string>();
  return input.map(item=>{
    if(!item||typeof item.enabled!=='boolean'||typeof item.href!=='string'||!Object.hasOwn(destinations,item.href)
      ||typeof item.tr!=='string'||typeof item.en!=='string'||item.tr.length>96||item.en.length>96)
      throw Error('Duyuru metni ve bağlantısını kontrol edin.');
    const {source,enabled,href}=item;
    const tr=item.tr.trim(),en=item.en.trim();
    if(source==='custom'){
      if(!tr)throw Error('Duyuru metnini yazın.');
    }else{
      if(!autoSources.includes(source)||seen.has(source))throw Error('Kutu duyurularını kontrol edin.');
      seen.add(source);
    }
    return {source,enabled,href,tr,en};
  });
}

export function noticeLines(catalog:Catalog,language:Language){
  const offer=boxOffers(catalog,language);
  return (catalog.notices??defaultNotices).filter(n=>n.enabled).flatMap(n=>{
    const auto=n.source==='extra'?offer?.extraText:offer?.rows.find(row=>String(row.qty)===n.source)?.line;
    if(n.source!=='custom'&&!auto)return [];
    const text=(language==='en'&&n.en)||n.tr||auto;
    return text?[{text,href:n.href==='#kutu-fiyatlari'&&!offer?'':n.href}]:[];
  });
}
