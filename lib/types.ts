import {trackingUrl} from './order-tracking.ts';
import type {PublicCalendar} from './order-calendar';
import type {GiftDetails} from './shop-experience';
import type {PublicReview} from './shop-insights';
export type Product={flavourNotes?:string;isNew?:boolean;lastOrderDate?:string;english?:Record<string,string>;id:string;name:string;category:string;description:string;ingredients:string;allergens:string;price:number;oldPrice:number;image:string;insideImage?:string;weight?:string;calories?:number|null;active:boolean;stock:boolean;featured:boolean;seasonal?:boolean;boxEligible?:boolean;storageInfo?:string;heatingInfo?:string;sort:number};
export type CampaignPricing={singleItemPrice:number;eventUnitPrice:number;eventMinQty:number;packages:{qty:number;price:number}[]};
export type Campaign={english?:Record<string,string>;id:string;title:string;text:string;discount:number;start:string;end:string;active:boolean;slug?:string;targetGroup?:'cookies'|'sharing-cookie';pricing?:CampaignPricing};
export type Settings={heroMode?:'collection'|'product'|'custom';heroProductId?:string;heroProductIds?:string[];heroImage?:string;heroAlt?:string;english?:Record<string,string>;whatsapp:string;instagram:string;deliveryText:string;deliveryFee:number;deliveryQuoted?:boolean;pickupAddress?:string;pickupHours?:string;pickupMapUrl?:string;ordersPaused?:boolean;pauseMessage?:string;paymentUrl?:string;paymentText?:string;preparationText?:string;leadDays?:number;storageInfo?:string;heatingInfo?:string;demo:boolean};
export type Catalog={notices?:import('./home-notices').Notice[];calendar?:PublicCalendar;reviews?:PublicReview[];products:Product[];categories:string[];campaigns:Campaign[];settings:Settings;bulkPricing:{minQty:number;unitPrice:number;tiers?:{minQty:number;unitPrice:number}[];extraUnitPrice?:number};packages:{english?:Record<string,string>;qty:number;name:string;price:number}[]};
export type Order={legalAcknowledgedAt?:string;legalDocumentVersion?:string;trackingToken?:string;preferredDate?:string;capacityQty?:number;gift?:GiftDetails;statusHistory?:{from:string;to:string;at:string}[];language?:'tr'|'en';id:string;number:string;customer:string;phone:string;type:string;city?:string;deliveryFeePending?:boolean;address:string;note:string;date:string;confirmedAt?:string;items:{id:string;name:string;price:number;qty:number}[];subtotal:number;discount:number;deliveryFee:number;total:number;status:string;created:string;demo:boolean;campaign?:{id:string;slug:string;eventOrder:boolean;quantity:number;normalSubtotal:number;campaignTotal:number;savings:number;breakdown:{qty:number;unitPrice:number;lineTotal:number;label:string}[]}};
export const money=(c:number)=>new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:2}).format(c/100);
export const liveCampaign=(c:Campaign,now=new Date())=>c.active&&(!c.start||new Date(c.start).getTime()<=now.getTime())&&(!c.end||new Date(c.end).getTime()>=now.getTime());
export const statuses=['Onay bekliyor','Ödeme bekleniyor','Ödeme alındı','Onaylandı','Hazırlanıyor','Teslim edildi','İptal'];

export const orderStatus=(status:string)=>status==='Yeni'?'Onay bekliyor':status;
export function customerWhatsApp(order:Order):string|null{
 const digits=order.phone.replace(/\D/g,'');
 const phone=/^05\d{9}$/.test(digits)?'90'+digits.slice(1):/^5\d{9}$/.test(digits)?'90'+digits:digits;
 if(!/^905\d{9}$/.test(phone))return null;
 const message=order.language==='en'?'Hello '+order.customer+', this is Pink Rose Cafe. We would like to discuss your '+(order.demo?'test order':'order request')+' '+order.number+'. '+(order.deliveryFeePending?'Product total (delivery excluded): ':'Total: ')+new Intl.NumberFormat('en-GB',{style:'currency',currency:'TRY'}).format(order.total/100)+(order.deliveryFeePending?'. Let’s confirm the delivery fee for your address.':'.'):'Merhaba '+order.customer+', Pink Rose Cafe’den yazıyoruz. '+order.number+' numaralı '+(order.demo?'deneme siparişiniz':'sipariş talebiniz')+' hakkında sizinle görüşmek istiyoruz. '+(order.deliveryFeePending?'Teslimat hariç ürün toplamı: ':'Toplam: ')+money(order.total)+(order.deliveryFeePending?'. Teslimat ücretini adresinize göre netleştirelim.':'.');
 return 'https://wa.me/'+phone+'?text='+encodeURIComponent(message+(trackingUrl(order)?'\n'+(order.language==='en'?'Order status: ':'Sipariş takibi: ')+trackingUrl(order):''));
}

export function deliveryQuote(order:Order,fee:number):Order{
 if(order.type!=='Teslimat')throw Error('Gel-al siparişine teslimat ücreti eklenemez.');
 if(!Number.isSafeInteger(fee)||fee<0||fee>10000000)throw Error('Geçerli teslimat bedeli girin.');
 return {...order,deliveryFee:fee,deliveryFeePending:false,total:order.subtotal-order.discount+fee};
}
export function filterOrders(orders:Order[],query:string,status:string,mode:string,delivery='Tümü'):Order[]{
 const q=query.trim().toLocaleLowerCase('tr-TR'),digits=q.replace(/\D/g,'');
 return orders.filter(o=>(delivery==='Tümü'||(delivery==='Gel-al'?o.type==='Gel-al':o.type==='Teslimat'&&o.city===delivery))&&(status==='Tümü'||orderStatus(o.status)===status)&&(mode==='Tümü'||(mode==='Deneme'?o.demo:!o.demo))&&(!q||[o.number,o.customer,o.phone].some(v=>v.toLocaleLowerCase('tr-TR').includes(q))||(/^\+?[\d\s()-]+$/.test(q)&&digits.length>0&&o.phone.replace(/\D/g,'').includes(digits))));
}

export function confirmedTime(o:Order,english=false){return o.confirmedAt&&Number.isFinite(Date.parse(o.confirmedAt))?new Intl.DateTimeFormat(english?'en-GB':'tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'medium',timeStyle:'short'}).format(new Date(o.confirmedAt)):'';}
export function orderSummary(o:Order){
 return [o.demo?'Pink Rose · Deneme siparişi':'Pink Rose · Sipariş talebi',o.number,'Müşteri: '+o.customer,'Telefon: '+o.phone,'Durum: '+orderStatus(o.status),o.type+(o.city?' · '+o.city:''),o.type==='Teslimat'&&o.address?'Adres: '+o.address:'',o.date?'Zaman tercihi: '+o.date:'',confirmedTime(o)?'Kesin teslim zamanı: '+confirmedTime(o):'',...o.items.map(p=>p.qty+' × '+p.name+' · '+money(p.price*p.qty)),...(o.campaign?['Kampanya: '+(o.campaign.eventOrder?'Etkinlik siparişi':'Vestel çalışan kampanyası'),...o.campaign.breakdown.map(v=>v.qty+' adet · '+v.label+' · '+money(v.lineTotal))]:[]),'Ara toplam: '+money(o.subtotal),'İndirim: '+money(o.discount),'Teslimat: '+(o.type==='Gel-al'?'Ücretsiz':o.deliveryFeePending?'Ücret henüz belirlenmedi':money(o.deliveryFee)),(o.deliveryFeePending?'Teslimat hariç ürün toplamı: ':'Toplam: ')+money(o.total),...giftSummary(o),o.note?'Not: '+o.note:''].filter(Boolean).join('\n');
}

export function customerOrderMessage(o:Order){
 if(o.language==='en'){
  const amount=(c:number)=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'TRY'}).format(c/100);
  return ['Hello Pink Rose, here are my order details.','',o.demo?'Pink Rose · Test order':'Pink Rose · Order request',o.number,'Customer: '+o.customer,'Phone: '+o.phone,o.type==='Gel-al'?'Collection':'Delivery'+(o.city?' · '+o.city:''),o.type==='Teslimat'&&o.address?'Address: '+o.address:'','Preferred date/time: '+(o.date||'Not specified'),...(confirmedTime(o,true)?['Confirmed date/time: '+confirmedTime(o,true)]:[]),...o.items.map(p=>p.qty+' × '+p.name+' · '+amount(p.price*p.qty)),'Subtotal: '+amount(o.subtotal),'Discount: '+amount(o.discount),'Delivery: '+(o.type==='Gel-al'?'Free collection':o.deliveryFeePending?'Fee to be confirmed':amount(o.deliveryFee)),(o.deliveryFeePending?'Product total (delivery excluded): ':'Total: ')+amount(o.total),...giftSummary(o,true),'Notes: '+(o.note||'None'),trackingUrl(o)?'Order status: '+trackingUrl(o):'', '',o.demo?'This is a test order.':'Please confirm the final total, collection or delivery time and bank details. I understand preparation starts after payment has been received and verified.',o.deliveryFeePending?'Please confirm the delivery fee for my address.':''].filter(line=>line!==undefined).join('\n');
 }

 return 'Merhaba Pink Rose, sipariş bilgilerim aşağıdaki gibidir.\n\n'+orderSummary(o)+'\n'+(!o.date?'Zaman tercihi: Belirtilmedi\n':'')+(!o.note?'Not: Yok\n':'')+'\n'+(o.demo?'Bu bir deneme siparişidir.':'Kesin toplamı, teslim zamanını ve ödeme için IBAN bilgilerini öğrenmek istiyorum. Ödeme kontrolünden sonra hazırlığa başlanacağını biliyorum.')+(o.deliveryFeePending?' Teslimat ücretini adresime göre netleştirelim.':'')+(trackingUrl(o)?'\nSipariş takibi: '+trackingUrl(o):'');
}

export function paymentWhatsApp(o:Order,paymentUrl:string):string|null{
 if(o.demo||o.deliveryFeePending||['Ödeme alındı','Hazırlanıyor','Teslim edildi','İptal'].includes(orderStatus(o.status)))return null;
 try{if(new URL(paymentUrl).protocol!=='https:')return null;}catch{return null;}
 const chat=customerWhatsApp(o);if(!chat)return null;
 const message=['Merhaba '+o.customer+', Pink Rose Cafe’den yazıyoruz.','Siparişiniz: '+o.number,...o.items.map(p=>p.qty+' × '+p.name),'Teslimat: '+o.type+(o.city?' · '+o.city:''),o.date?'Tarih / saat tercihiniz: '+o.date:'Teslim gününü ve saatini birlikte netleştirelim.',...(confirmedTime(o)?['Kesin teslim zamanı: '+confirmedTime(o)]:[]),'Kesin toplam: '+money(o.total)+(o.type==='Teslimat'?' (teslimat dahil)':' (gel-al ücretsiz)'),'Ödeme bilgileri: '+paymentUrl,'Havale/EFT açıklamasına '+o.number+' yazın. Ödemeniz hesabımıza ulaşıp kontrol edildikten sonra siparişiniz kesinleşir ve hazırlığa alınır.'].join('\n');
 const englishMessage=['Hello '+o.customer+', this is Pink Rose Cafe.','Your order: '+o.number,...o.items.map(p=>p.qty+' × '+p.name),'Fulfilment: '+(o.type==='Gel-al'?'Collection':'Delivery'+(o.city?' · '+o.city:'')),o.date?'Preferred date/time: '+o.date:'Let’s confirm the date and time together.',...(confirmedTime(o,true)?['Confirmed date/time: '+confirmedTime(o,true)]:[]),'Final total: '+new Intl.NumberFormat('en-GB',{style:'currency',currency:'TRY'}).format(o.total/100)+(o.type==='Teslimat'?' (delivery included)':' (free collection)'),'Bank details: '+paymentUrl,'Include '+o.number+' in your bank transfer reference. Your order is confirmed and preparation begins after we have received and verified your payment.'].join('\n');
 const url=new URL(chat);url.searchParams.set('text',(o.language==='en'?englishMessage:message)+(trackingUrl(o)?'\n'+(o.language==='en'?'Order status: ':'Sipariş takibi: ')+trackingUrl(o):''));return url.toString();
}

export function giftSummary(order:Order,en=false){
 const g=order.gift;if(!g)return [];
 return [en?'Gift order':'Hediye siparişi',(en?'Recipient: ':'Alıcı: ')+g.recipient,g.phone?(en?'Recipient phone: ':'Alıcı telefonu: ')+g.phone:'',g.message?(en?'Gift note: ':'Hediye notu: ')+g.message:''].filter(Boolean);
}
