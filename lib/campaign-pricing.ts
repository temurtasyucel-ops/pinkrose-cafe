import type {Campaign,Product} from './types';
import {priceBasket,boxEligible} from './pricing.ts';

export const vestelCampaignDefaults={
  slug:'vestel',
  singleItemPrice:15000,
  eventUnitPrice:12500,
  eventMinQty:8,
  packages:[{qty:2,price:30000},{qty:4,price:60000},{qty:6,price:80000},{qty:8,price:100000}]
} as const;

export type CampaignPriceResult={
  quantity:number;
  normalSubtotal:number;
  campaignTotal:number;
  savings:number;
  discountPercent:number;
  eventOrder:boolean;
  breakdown:{qty:number;unitPrice:number;lineTotal:number;label:string}[];
};

export function validCampaignPricing(value:unknown):value is NonNullable<Campaign['pricing']>{
  const p=value as Campaign['pricing']|undefined;
  return !!p&&Number.isSafeInteger(p.singleItemPrice)&&p.singleItemPrice>0&&
    Number.isSafeInteger(p.eventUnitPrice)&&p.eventUnitPrice>0&&
    Number.isSafeInteger(p.eventMinQty)&&p.eventMinQty>=1&&p.eventMinQty<=100&&
    Array.isArray(p.packages)&&p.packages.length===4&&
    p.packages.every((v,i)=>v.qty===[2,4,6,8][i]&&Number.isSafeInteger(v.price)&&v.price>0);
}

export const sharingCampaignPrice=(p:Product)=>p.id.startsWith('share-cookie-')||p.id.startsWith('cup-cookie-')?Math.round(p.price*0.85):0;

export function campaignPricing(campaign:Campaign,products:Product[],quantities:Record<string,number>,eventOrder=false,bulkPricing:{minQty:number;unitPrice:number}={minQty:2,unitPrice:16000}):CampaignPriceResult{
  const config=validCampaignPricing(campaign.pricing)?campaign.pricing:vestelCampaignDefaults;
  const target=campaign.targetGroup==='sharing-cookie'?'sharing-cookie':'cookies';
  const includeSharing=campaign.slug==='vestel'&&target==='cookies';
  const requested=Object.entries(quantities).filter(([,qty])=>Number.isInteger(qty)&&qty>0);
  if(!requested.length)throw new Error('En az bir ürün seçin.');
  const productById=new Map(products.map(p=>[p.id,p]));
  const selected=requested.map(([id])=>productById.get(id)).filter((p):p is Product=>!!p&&p.active&&p.stock&&(target==='sharing-cookie'?p.id.startsWith('share-cookie-'):boxEligible(p)||includeSharing&&(p.id.startsWith('share-cookie-')||p.id.startsWith('cup-cookie-'))));
  if(selected.length!==requested.length)throw new Error('Seçtiğin ürünlerden biri artık aktif veya stokta değil. Sayfayı yenileyip tekrar dene.');
  const quantity=selected.reduce((sum,p)=>sum+quantities[p.id],0);
  if(quantity>100)throw new Error('Tek siparişte en fazla 100 ürün seçilebilir.');
  const shareItems=includeSharing?selected.filter(p=>p.id.startsWith('share-cookie-')||p.id.startsWith('cup-cookie-')):[];
  const cookieItems=selected.filter(p=>!shareItems.includes(p));
  const shareNormal=shareItems.reduce((sum,p)=>sum+p.price*quantities[p.id],0);
  const shareCampaign=shareItems.reduce((sum,p)=>sum+sharingCampaignPrice(p)*quantities[p.id],0);
  if(shareItems.some(p=>!sharingCampaignPrice(p)))throw new Error('Özel ürün kampanya fiyatı bulunamadı.');
  const normalQuote=priceBasket({products,bulkPricing} as Pick<import('./types').Catalog,'products'|'bulkPricing'> as import('./types').Catalog,cookieItems.map(p=>({id:p.id,price:p.price,qty:quantities[p.id]})));
  const normalSubtotal=normalQuote.total+shareNormal;
  const cookieQuantity=cookieItems.reduce((sum,p)=>sum+quantities[p.id],0);
  let cookieCampaignTotal=0;
  let cookieBreakdown:CampaignPriceResult['breakdown']=[];
  let appliedEventOrder=false;
  if(cookieQuantity>0&&eventOrder){
    if(cookieQuantity<config.eventMinQty)throw new Error(`Etkinlik siparişi en az ${config.eventMinQty} standart kurabiye olmalıdır.`);
    const requestedTotal=cookieQuantity*config.eventUnitPrice;
    cookieCampaignTotal=Math.min(requestedTotal,normalQuote.total);
    appliedEventOrder=requestedTotal<=normalQuote.total;
    cookieBreakdown=appliedEventOrder?[{qty:cookieQuantity,unitPrice:config.eventUnitPrice,lineTotal:requestedTotal,label:'Etkinlik siparişi'}]:cookieItems.map(p=>({qty:quantities[p.id],unitPrice:p.price,lineTotal:p.price*quantities[p.id],label:'Güncel normal fiyat'}));
  }else if(cookieQuantity>0){
    let remaining=cookieQuantity,requestedTotal=0;
    for(const pack of [...config.packages].sort((a,b)=>b.qty-a.qty)){
      const count=Math.floor(remaining/pack.qty);
      if(count>0){for(let n=0;n<count;n++)cookieBreakdown.push({qty:pack.qty,unitPrice:Math.round(pack.price/pack.qty),lineTotal:pack.price,label:`${pack.qty}’li paket`});requestedTotal+=count*pack.price;remaining-=count*pack.qty;}
    }
    if(remaining>0){const lineTotal=remaining*config.singleItemPrice;cookieBreakdown.push({qty:remaining,unitPrice:config.singleItemPrice,lineTotal,label:'Ek ürün'});requestedTotal+=lineTotal;}
    cookieCampaignTotal=Math.min(requestedTotal,normalQuote.total);
    if(requestedTotal>normalQuote.total)cookieBreakdown=cookieItems.map(p=>({qty:quantities[p.id],unitPrice:p.price,lineTotal:p.price*quantities[p.id],label:'Güncel normal fiyat'}));
  }
  const shareBreakdown=shareItems.map(p=>({qty:quantities[p.id],unitPrice:sharingCampaignPrice(p),lineTotal:sharingCampaignPrice(p)*quantities[p.id],label:p.id.startsWith('cup-cookie-')?(p.id.includes('-medium-')?'Bir Bardak Aşk · Orta Boy':'Bir Bardak Aşk · Büyük Boy'):(p.id.includes('-medium-')?'Kaşıkta Aşk · Orta':'Kaşıkta Aşk · Büyük')}));
  const campaignTotal=cookieCampaignTotal+shareCampaign;
  const savings=normalSubtotal-campaignTotal;
  return {quantity,normalSubtotal,campaignTotal,savings,discountPercent:normalSubtotal?savings/normalSubtotal*100:0,eventOrder:appliedEventOrder,breakdown:[...cookieBreakdown,...shareBreakdown]};
}
