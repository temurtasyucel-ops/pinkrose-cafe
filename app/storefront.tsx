'use client';
import {useState,useEffect,useRef,FormEvent} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import EarliestDate from '@/components/earliest-date';
import ShopNavigation from '@/components/shop-navigation';
import ProductDetail from '@/components/product-detail';
import ProductQuantity from '@/components/product-quantity';
import CartWeight from '@/components/cart-weight';
import CartChanges from '@/components/cart-changes';
import {cartSnapshotKey,cartChangesKey,cartSnapshot,cleanCartSnapshot,cleanCartChanges,reconcileCart,mergeCartChanges,cartQuote,type CartChange,type CartSnapshot} from '@/lib/cart-review';
import BasketItems from '@/components/basket-items';
import BasketReview from '@/components/basket-review';
import OrderNextSteps from '@/components/order-next-steps';
import {homeSelection,productPath,matchesFlavour,flavourFilters,type ShopPage} from '@/lib/storefront-pages';
import {ShoppingBag,Plus,Minus,Camera as Instagram,Heart,Check,Clock} from 'lucide-react';
import {Sheet,SheetContent,SheetTitle,SheetDescription} from '@/components/ui/sheet';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {Toaster} from '@/components/ui/sonner';
import {toast} from 'sonner';
import {previousBoxKey,previousBoxSelection} from '@/lib/previous-box';
import {cleanCart,submissionKey} from '@/lib/cart';
import {readJson} from '@/lib/http';
import {priceBasket,boxEligible} from '@/lib/pricing';
import ProductGallery from '@/components/product-gallery';
import QuantityBanner from '@/components/quantity-banner';
import {DatePreference,OrderQuestions} from '@/components/order-guidance';
import {ProductOffer,CartOffer} from '@/components/storefront-offers';
import ProductNutrition from '@/components/product-nutrition';
import {CookieSizeIntro} from '@/components/cookie-size';
import HeroVisual from '@/components/hero-visual';
import {BoxBuilder,FlavourNotes,ProductLabels,GiftFields,ShopReviews,GroupOrders,trackShop} from '@/components/shop-experience';
import {productAvailable} from '@/lib/shop-experience';
import {leadDays} from '@/lib/order-date';
declare global {
 interface Window {
  turnstile?: {
   render:(container:HTMLElement,options:{sitekey:string,callback:(token:string)=>void,'expired-callback'?:()=>void,'error-callback'?:()=>void,theme?:string})=>string;
   remove:(widgetId:string)=>void;
  };
 }
 interface Document {
  modelContext?: {
   registerTool?: (
    tool: {
     name: string;
     description: string;
     inputSchema: Record<string, unknown>;
     annotations: Record<string, boolean>;
     execute: (input: { items?: Array<{ id: string; quantity: number }> }) => Promise<{ added: number; cartOpened: boolean }>;
    },
    options: { signal: AbortSignal }
   ) => Promise<void> | void;
  };
 }
}
import {seed} from '@/lib/seed';
import {Catalog,Product,money as trMoney,liveCampaign} from '@/lib/types';
import {Language,translate,localContent} from '@/lib/i18n';

function digitsOnly(value:string){return value.split('').filter(character=>character>='0'&&character<='9').join('');}
function formatPhoneForDisplay(value:string){
const digits=digitsOnly(value);
if(digits.length===12&&digits.startsWith('90'))return '+90 '+digits.slice(2,5)+' '+digits.slice(5,8)+' '+digits.slice(8,10)+' '+digits.slice(10,12);
return value;
}
function firstSentence(value:string){for(let i=0;i<value.length-1;i++){if('.!?'.includes(value[i])&&value[i+1].trim()==='')return value.slice(0,i+1);}return value;}
export default function Storefront({initialCatalog,page='home',productId}:{initialCatalog?:Catalog;page?:ShopPage;productId?:string}){
const router=useRouter();
const routeKey=`${page}:${productId||''}`;
const [filterState,setFilterState]=useState({route:routeKey,category:'Tümü',flavour:'all'});
const category=filterState.route===routeKey?filterState.category:'Tümü';
const flavour=filterState.route===routeKey?filterState.flavour:'all';
const setCategory=(next:string)=>setFilterState({route:routeKey,category:next,flavour:'all'});
const setFlavour=(next:string)=>setFilterState(s=>({route:routeKey,category:s.route===routeKey?s.category:'Tümü',flavour:next}));
const [occasion,setOccasion]=useState('Ofis / kurumsal');
const [gift,setGift]=useState(false);
const [previousBox,setPreviousBox]=useState<Record<string,number>>({});
const checkoutActive=useRef(false);
const [cartChanges,setCartChanges]=useState<CartChange[]>([]);
const cartRuntime=useRef({cart:{} as Record<string,number>,snapshot:null as CartSnapshot|null,checked:false,reviewRequired:false,busy:false});
const catalogRequest=useRef<Promise<Catalog|null>|null>(null);
const heroCtaRef=useRef<HTMLAnchorElement>(null);
const [heroOutOfView,setHeroOutOfView]=useState(false);
function noteCartChanges(changes:CartChange[]){if(!changes.length)return;cartRuntime.current.reviewRequired=true;setCartChanges(old=>{const merged=mergeCartChanges(old,changes);try{sessionStorage.setItem(cartChangesKey,JSON.stringify(merged));}catch{}return merged;});}
function acceptCartChanges(){cartRuntime.current.reviewRequired=false;setCartChanges([]);try{sessionStorage.removeItem(cartChangesKey);}catch{}}
function changeCheckout(next:boolean,completed=false){if(next&&cartRuntime.current.reviewRequired)return;if(next&&!fulfilmentChosen){setFulfilmentError(true);fulfilmentRef.current?.querySelector<HTMLButtonElement>('button')?.focus();return;}if(next&&!checkoutActive.current)trackShop('checkout_start');if(!next&&checkoutActive.current&&!completed)trackShop('checkout_exit');checkoutActive.current=next;setCheckout(next);}
function rememberBox(selection:Record<string,number>){const clean=previousBoxSelection(selection);setPreviousBox(clean);try{localStorage.setItem(previousBoxKey,JSON.stringify(clean));}catch{}}
function forgetBox(){setPreviousBox({});try{localStorage.removeItem(previousBoxKey);}catch{}}
const [fulfilmentChosen,setFulfilmentChosen]=useState(false),[fulfilmentError,setFulfilmentError]=useState(false);
const fulfilmentRef=useRef<HTMLDivElement>(null),checkoutNameRef=useRef<HTMLInputElement>(null);
const [turnstileToken,setTurnstileToken]=useState('');
const turnstileWidgetRef=useRef<HTMLDivElement>(null);
const [language,setLanguage]=useState<Language>('tr');
const t=(text:string)=>translate(text,language);
const money=(c:number)=>language==='tr'?trMoney(c):new Intl.NumberFormat('en-GB',{style:'currency',currency:'TRY'}).format(c/100);
const content=(source:{english?:Record<string,string>},field:string,text:string)=>localContent(source,field,text,language);
const setting=(field:string)=>content(data.settings,field,String(data.settings[field as keyof typeof data.settings]||''));
useEffect(()=>{
 const id=requestAnimationFrame(()=>{
  try{if(localStorage.getItem('pinkrose-language')==='en')setLanguage('en');}catch{}
 });
 return()=>cancelAnimationFrame(id);
},[]);
useEffect(()=>{document.documentElement.lang=language;return()=>{document.documentElement.lang='tr';};},[language]);
function chooseLanguage(next:Language){setLanguage(next);try{localStorage.setItem('pinkrose-language',next);}catch{}}

const [data,setData]=useState<Catalog>(initialCatalog||seed),[ready,setReady]=useState(!!initialCatalog),[error,setError]=useState(''),[cart,setCart]=useState<Record<string,number>>({}),[open,setOpen]=useState(false),[checkout,setCheckout]=useState(false),[busy,setBusy]=useState(false),[type,setType]=useState('Teslimat'),[city,setCity]=useState('Manisa'),[success,setSuccess]=useState<{number:string;total:number;deliveryFeePending?:boolean;demo:boolean;whatsappMessage?:string;trackingPath?:string}|null>(null);const submission=useRef<{payload:string;key:string}|null>(null);const [cartLoaded,setCartLoaded]=useState(false);
useEffect(()=>{if(checkout)checkoutNameRef.current?.focus();},[checkout]);
useEffect(()=>{
 if(page!=='home'||typeof IntersectionObserver==='undefined')return;
 const el=heroCtaRef.current;
 if(!el)return;
 const io=new IntersectionObserver(([entry])=>setHeroOutOfView(!entry.isIntersecting),{threshold:0.05});
 io.observe(el);
 return()=>io.disconnect();
},[page]);
useEffect(()=>{
 const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
 if(!checkout||!siteKey)return;
 let cancelled=false,widgetId:string|undefined;
 const render=()=>{if(cancelled||!window.turnstile||!turnstileWidgetRef.current)return;try{widgetId=window.turnstile.render(turnstileWidgetRef.current,{sitekey:siteKey,theme:'light',callback:(token)=>setTurnstileToken(token),'expired-callback':()=>setTurnstileToken(''),'error-callback':()=>setTurnstileToken('')});}catch{setTurnstileToken('');}};
 if(window.turnstile)render();
 else{
  let script=document.querySelector<HTMLScriptElement>('script[data-pinkrose-turnstile]');
  if(!script){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true;script.dataset.pinkroseTurnstile='true';document.head.appendChild(script);}
  script.addEventListener('load',render);
 }
 return()=>{cancelled=true;if(widgetId&&window.turnstile)window.turnstile.remove(widgetId);setTurnstileToken('');};
},[checkout]);

useEffect(()=>{if(!ready||typeof window==='undefined')return;const fragment=window.location.hash.slice(1);if(!fragment)return;let targetId=fragment;try{targetId=decodeURIComponent(fragment);}catch{}const target=document.getElementById(targetId);if(!target)return;requestAnimationFrame(()=>target.scrollIntoView({behavior:'auto',block:'start'}));},[ready,page]);
useEffect(()=>{cartRuntime.current.cart=cart;cartRuntime.current.busy=busy;},[cart,busy]);
function load():Promise<Catalog|null>{
 if(catalogRequest.current)return catalogRequest.current;
 catalogRequest.current=(async()=>{try{
  setError('');const r=await fetch('/api/catalog',{cache:'no-store'});const c=await readJson(r) as Catalog;
  const review=reconcileCart(c,cartRuntime.current.cart,cartRuntime.current.snapshot);
  cartRuntime.current.checked=true;cartRuntime.current.snapshot=review.snapshot;cartRuntime.current.cart=review.cart;
  noteCartChanges(review.changes);setData(c);setCart(review.cart);setReady(true);return c;
 }catch(e){setError((e as Error).message);setReady(false);return null;}finally{catalogRequest.current=null;}})();
 return catalogRequest.current;
}
useEffect(()=>{
 const id=requestAnimationFrame(()=>{
  try{const saved=cleanCart(JSON.parse(localStorage.getItem('pinkrose-cart-v1')||'{}'));cartRuntime.current.cart=saved;setCart(saved);}catch{}
  try{cartRuntime.current.snapshot=cleanCartSnapshot(JSON.parse(localStorage.getItem(cartSnapshotKey)||'null'));}catch{}
  try{const pending=cleanCartChanges(JSON.parse(sessionStorage.getItem(cartChangesKey)||'[]'));setCartChanges(pending);cartRuntime.current.reviewRequired=pending.length>0;}catch{}
  try{setPreviousBox(previousBoxSelection(JSON.parse(localStorage.getItem(previousBoxKey)||'{}')));}catch{}
  try{setGift(sessionStorage.getItem('pinkrose-gift-mode')==='1');}catch{}
  setCartLoaded(true);
  if(new URLSearchParams(window.location.search).get('sepet')==='1')setOpen(true);
  void load();
 });
 return()=>cancelAnimationFrame(id);
},[]);
useEffect(()=>{if(!cartLoaded)return;try{localStorage.setItem('pinkrose-cart-v1',JSON.stringify(cart));if(ready&&cartRuntime.current.checked){const snapshot=cartSnapshot(data,cart);cartRuntime.current.snapshot=snapshot;localStorage.setItem(cartSnapshotKey,JSON.stringify(snapshot));}}catch{}},[cart,cartLoaded,data,ready]);
useEffect(()=>{const refresh=()=>{if(document.visibilityState==='visible'&&!cartRuntime.current.busy&&Object.values(cartRuntime.current.cart).some(q=>q>0))void load();};window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);const timer=setInterval(refresh,60000);return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);clearInterval(timer);};},[]);
useEffect(()=>{if(open&&!cartRuntime.current.busy)void load();},[open]);
useEffect(()=>{if(!cartLoaded)return;try{if(gift)sessionStorage.setItem('pinkrose-gift-mode','1');else sessionStorage.removeItem('pinkrose-gift-mode');}catch{}},[gift,cartLoaded]);
useEffect(()=>{const leave=()=>{if(checkoutActive.current){checkoutActive.current=false;trackShop('checkout_exit');}};window.addEventListener('pagehide',leave);return()=>{window.removeEventListener('pagehide',leave);leave();};},[]);
function add(id:string,quantity=1,notify=true){if(!Number.isInteger(quantity)||quantity<1||quantity>50)throw Error(t("Geçersiz miktar."));if(!ready||data.settings.ordersPaused||!data.products.find(p=>p.id===id&&productAvailable(p)))throw Error(t("Ürün bulunamadı veya tükendi."));setSuccess(null);setCart(c=>({...c,[id]:Math.min(50,(c[id]||0)+quantity)}));if(notify)toast.success(t("Sepetinize eklendi"),{action:{label:language==='en'?'View basket':'Sepete git',onClick:()=>{changeCheckout(false);setOpen(true);}}});trackShop('cart_add',id,quantity);}
function remove(id:string){if(busy)return;setCart(c=>({...c,[id]:Math.max(0,(c[id]||0)-1)}));}
function inspectProduct(product:Product){router.push(productPath(product));}
function addBox(selection:Record<string,number>){
 const entries=Object.entries(selection).filter(([,qty])=>qty>0);
 if(!ready||paused||entries.some(([id,qty])=>!data.products.some(p=>p.id===id&&productAvailable(p))||qty+(cart[id]||0)>50)){toast.error(language==='en'?'Review your basket: up to 50 of each product.':'Sepetini kontrol et: her üründen en fazla 50 adet eklenebilir.');return false;}
 setSuccess(null);setCart(old=>{const next={...old};for(const [id,qty] of entries)next[id]=(old[id]||0)+qty;return next;});
 rememberBox(selection);
 for(const [id,qty] of entries)trackShop('cart_add',id,qty);
 changeCheckout(false);setOpen(true);return true;
}
const selectedProduct=data.products.find(p=>p.id===productId);
const viewedProduct=useRef('');
useEffect(()=>{if(page==='product'&&selectedProduct&&viewedProduct.current!==selectedProduct.id){viewedProduct.current=selectedProduct.id;trackShop('product_view',selectedProduct.id);}},[page,selectedProduct]);
useEffect(()=>{const sync=(event:StorageEvent)=>{if(event.key===previousBoxKey){try{setPreviousBox(previousBoxSelection(JSON.parse(event.newValue||'{}')));}catch{}}if(event.key==='pinkrose-cart-v1'){try{const saved=cleanCart(JSON.parse(event.newValue||'{}'));cartRuntime.current.cart=saved;try{cartRuntime.current.snapshot=cleanCartSnapshot(JSON.parse(localStorage.getItem(cartSnapshotKey)||'null'));}catch{}setCart(saved);void load();}catch{}}};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);},[]);
const visibleCatalogProducts=data.products.filter(p=>!p.id.startsWith('share-cookie-')&&!p.id.startsWith('cup-cookie-'));
const sharingProducts=data.products.filter(p=>p.id.startsWith('share-cookie-')&&p.active);
const cupProducts=data.products.filter(p=>p.id.startsWith('cup-cookie-')&&p.active);
const cupVisual=cupProducts.find(p=>p.image||p.insideImage)||cupProducts[0];
const sharingVisual=sharingProducts.find(p=>p.image||p.insideImage)||sharingProducts[0];
const shownProducts=page==='home'?homeSelection(visibleCatalogProducts):visibleCatalogProducts.filter(p=>(category==='Tümü'||p.category===category)&&matchesFlavour(p,flavour));
const paused=ready&&!!data.settings.ordersPaused,whatsappDigits=digitsOnly(String(data.settings.whatsapp||'')),phoneHref='tel:+'+whatsappDigits,whatsappHref='https://wa.me/'+whatsappDigits;
const pauseMessage=setting('pauseMessage')||t("Şu an yeni sipariş alamıyoruz. Lütfen daha sonra tekrar deneyin.");
const live=data.campaigns.filter(c=>liveCampaign(c)&&c.targetGroup!=='sharing-cookie'),discountPct=Math.max(0,...live.map(c=>c.discount)),items=data.products.filter(p=>cart[p.id]>0),subtotal=items.reduce((n,p)=>n+p.price*cart[p.id],0),packageDiscount=priceBasket(data,items.map(p=>({id:p.id,price:p.price,qty:cart[p.id]}))).packageDiscount,campaignDiscount=Math.round((items.filter(p=>boxEligible(p)).reduce((n,p)=>n+p.price*cart[p.id],0)-priceBasket(data,items.filter(p=>boxEligible(p)).map(p=>({id:p.id,price:p.price,qty:cart[p.id]}))).packageDiscount)*discountPct/100),discount=packageDiscount+campaignDiscount,deliveryPending=fulfilmentChosen&&type==='Teslimat'&&!!data.settings.deliveryQuoted,delivery=fulfilmentChosen&&type==='Teslimat'&&!deliveryPending?data.settings.deliveryFee:0,total=subtotal-discount+delivery,count=items.reduce((n,p)=>n+cart[p.id],0);
const multipleCategories=data.categories.filter(c=>c!=='Paylaşımlık Cookie'&&visibleCatalogProducts.some(p=>p.active&&p.category===c)).length>1;
useEffect(()=>{if(!count&&checkout){checkoutActive.current=false;const id=requestAnimationFrame(()=>setCheckout(false));return()=>cancelAnimationFrame(id);}},[count,checkout]);
const actions=useRef({add,data,cart,setOpen});
useEffect(()=>{actions.current={add,data,cart,setOpen};});
useEffect(()=>{const mc=document.modelContext;if(!mc?.registerTool)return;const abort=new AbortController();Promise.resolve(mc.registerTool({name:'add_products_to_cart',description:'Seçilen ürünleri görünür sepete ekler; sipariş oluşturmaz.',inputSchema:{type:'object',properties:{items:{type:'array',minItems:1,maxItems:20,items:{type:'object',properties:{id:{type:'string'},quantity:{type:'integer',minimum:1,maximum:50}},required:['id','quantity'],additionalProperties:false}}},required:['items'],additionalProperties:false},annotations:{readOnlyHint:false,untrustedContentHint:false},execute:async(input)=>{if(!Array.isArray(input?.items)||!input.items.length||input.items.length>20)throw Error('Geçersiz ürün listesi.');const a=actions.current;for(const i of input.items)if(!a.data.products.some(p=>p.id===i.id&&p.stock)||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>50)throw Error('Geçersiz ürün veya miktar.');for(const i of input.items)a.add(i.id,i.quantity);a.setOpen(true);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {added:input.items.length,cartOpened:true};}},{signal:abort.signal})).catch(console.error);return()=>abort.abort();},[]);
async function order(e:FormEvent<HTMLFormElement>){
 e.preventDefault();if(!ready||busy||paused||cartRuntime.current.reviewRequired)return;if(!fulfilmentChosen){setFulfilmentError(true);changeCheckout(false);return;}setBusy(true);
 const f=new FormData(e.currentTarget),expected=cartQuote(data,cart,type);
 try{
  const fresh=await load();if(!fresh)return;
  const currentCart=cartRuntime.current.cart,quote=cartQuote(fresh,currentCart,type);
  if(cartRuntime.current.reviewRequired)return;
  if(quote!==expected){noteCartChanges([{kind:'terms',id:'terms',name:'',englishName:''}]);return;}
  if(fresh.settings.ordersPaused)return;
  const payload=JSON.stringify({website:f.get('website'),turnstileToken,legalAck:f.get('legalAck')==='on',customer:f.get('customer'),phone:f.get('phone'),type,city,address:f.get('address'),note:f.get('note'),gift:gift?{recipient:f.get('recipient'),phone:f.get('recipientPhone'),message:f.get('giftMessage')}:undefined,preferredDate:f.get('preferredDate'),preferredTime:f.get('preferredTime'),items:fresh.products.filter(p=>currentCart[p.id]>0).map(p=>({id:p.id,qty:currentCart[p.id]}))});
  // Quote is deliberately excluded from retry identity: an uncertain saved order must keep its original request key.
  submission.current=submissionKey(submission.current,payload,()=>crypto.randomUUID());
  const response=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...JSON.parse(payload),language,key:submission.current.key,quote})});
  const o=await readJson(response);const last=Object.fromEntries(fresh.products.filter(p=>boxEligible(p)&&currentCart[p.id]>0).map(p=>[p.id,currentCart[p.id]]));if(fresh.packages.some(p=>p.qty===Object.values(last).reduce((n,q)=>n+q,0)))rememberBox(last);setSuccess(o);setCart({});cartRuntime.current.cart={};acceptCartChanges();setGift(false);setFulfilmentChosen(false);setFulfilmentError(false);changeCheckout(false,true);submission.current=null;
 }catch(e){toast.error(t((e as Error).message));await load();}finally{setBusy(false);}
}

const showMobileBar=!open&&!success&&(page!=='home'||count>0||heroOutOfView);

return <><Toaster theme="light" position="top-center"/>{ready&&data.settings.demo&&<div className="preview-bar">{t("ÖNİZLEME")} <span>{t("Gerçek Pink Rose menüsü ve fiyatları. Siparişler deneme amaçlıdır.")}</span></div>}
<ShopNavigation language={language} count={count} onLanguage={chooseLanguage} onCart={()=>setOpen(true)}/>
<QuantityBanner catalog={data} ready={ready} language={language} money={money}/>
<main id="main-content">{cartChanges.length>0&&!open&&<div className="notice cart-review-link"><b>{language==='en'?'Your basket has changed.':'Sepetin güncellendi.'}</b><button type="button" onClick={()=>setOpen(true)}>{language==='en'?'Review your basket':'Güncel sepetini incele'}</button></div>}{paused&&<div className="notice order-pause" role="status"><b>{t("Sipariş alımına kısa bir mola")}</b><p>{pauseMessage}</p></div>}
{error&&<div className="notice catalog-error" role="alert">{t(error)} <button onClick={load}>{t("Tekrar dene")}</button></div>}
{page==='home'&&<><section className="hero"><div className="hero-copy"><div className="eyebrow">{t("MANİSA’DAN, SEVGİYLE")}</div><h1>{language==='en'?<>Handmade cookies<br/>baked in <i>Manisa.</i></>:<>Manisa’da el yapımı<br/><i>cookie</i> ve kurabiye.</>}</h1><p className="hero-quality">{language==='en'?<>Made to order with <strong>Callebaut Belgian chocolate</strong> and <strong>100% churned butter.</strong></>:<><strong>Callebaut Belçika çikolatası</strong> ve <strong>%100 yayık tereyağı</strong> ile siparişe özel hazırlanır.</>}</p><div className="hero-actions"><Link ref={heroCtaRef} href="/kurabiyeler" className="button">{language==='en'?'Start your order':'Siparişe başla'}</Link><Link href="/kutunu-olustur" className="outline-button">{language==='en'?'Build your box':'Kutunu oluştur'}</Link></div><div className="hero-foot"><Heart size={16}/><span>{t("Arife Betül Boztepe’nin mutfağından")}</span></div></div><HeroVisual settings={data.settings} products={data.products} english={language==='en'}/></section><section className="order-steps-bar" aria-label={language==='en'?'How ordering works':'Sipariş nasıl verilir'}><ol className="order-steps-list"><li><span className="step-num" aria-hidden="true">1</span><div><strong>{language==='en'?'Pick your cookies':'Kurabiyeni seç'}</strong><small>{language==='en'?'Add singles or mix a box':'Tekli ekle veya kutunu oluştur'}</small></div></li><li><span className="step-num" aria-hidden="true">2</span><div><strong>{language==='en'?'Pickup or delivery':'Gel-al veya teslimat'}</strong><small>{language==='en'?'Free pickup · Manisa / İzmir delivery':'Gel-al ücretsiz · Manisa / İzmir teslimat'}</small></div></li><li><span className="step-num" aria-hidden="true">3</span><div><strong>{language==='en'?'Confirm on WhatsApp':'WhatsApp’ta onayla'}</strong><small>{language==='en'?'No online payment on this page':'Bu sayfada ödeme yok'}{leadDays(data.settings)>0?(language==='en'?` · ${leadDays(data.settings)}+ days ahead`:` · En az ${leadDays(data.settings)} gün önce`):''}</small></div></li></ol></section></>}
{(page==='home'||page==='cookies')&&<section className={'menu section '+(page==='home'?'home-menu':'catalog-menu')} id="menu"><div className="menu-heading">{page==='home'?<h2>{language==='en'?'The Pink Rose selection':'Pink Rose seçkisi'}</h2>:<h1>{t('Kurabiyelerimiz')}</h1>}{page==='cookies'&&<details className="quick-order-info"><summary><Clock size={14}/>{language==='en'?'Order and delivery information':'Sipariş ve teslimat bilgileri'}</summary><div><p>{setting('preparationText')}</p><p>{setting('deliveryText')}</p></div></details>}</div><CookieSizeIntro products={data.products} english={language==='en'}/>

{page==='cookies'&&<>{multipleCategories&&<div className="filters">{['Tümü',...data.categories.filter(c=>c!=='Paylaşımlık Cookie'&&visibleCatalogProducts.some(p=>p.active&&p.category===c))].map(c=><button key={c} className={category===c?'selected':''} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c==='Tümü'?t(c):content(data.products.find(p=>p.category===c)||{},'category',c)}</button>)}</div>}<div className="filters flavour-filters" role="group" aria-label={language==='en'?'Filter by flavour':'Lezzete göre filtrele'}>{flavourFilters.filter(f=>f.id==='all'||visibleCatalogProducts.some(p=>(category==='Tümü'||p.category===category)&&matchesFlavour(p,f.id))).map(f=><button key={f.id} className={flavour===f.id?'selected':''} aria-pressed={flavour===f.id} onClick={()=>setFlavour(f.id)}>{language==='en'?f.en:f.tr}</button>)}</div><p className="filter-note">{language==='en'?'Flavour groups describe taste; check each product’s allergens before ordering.':'Bu gruplar lezzete göredir; alerjen bilgisini ürün detayından kontrol et.'}</p></>}
<div className="product-grid">{shownProducts.map((p,i)=><article className="product" key={p.id}><ProductGallery compact={page==='home'} language={language} product={{...p,name:content(p,'name',p.name)}} tone={i%3} onInspect={()=>inspectProduct(p)}/><div className="product-info">{multipleCategories&&<span className="eyebrow">{content(p,'category',p.category)}</span>}<Link className="product-name" href={productPath(p)}><h3>{content(p,'name',p.name)}</h3></Link><ProductNutrition product={p} english={language==='en'}/><FlavourNotes product={p} language={language}/><ProductLabels product={p} language={language}/><p className="product-description">{firstSentence(content(p,'ingredients',p.ingredients)||content(p,'description',p.description))}</p><div className="product-bottom"><div className="price">{p.oldPrice>p.price&&<del>{money(p.oldPrice)}</del>}<strong>{money(p.price)}</strong><ProductOffer catalog={data} ready={ready} language={language} money={money} product={p}/></div><ProductQuantity name={content(p,'name',p.name)} quantity={cart[p.id]||0} language={language} disabled={!ready||!cartLoaded||busy} available={!paused&&productAvailable(p)} onAdd={()=>add(p.id,1,!cart[p.id])} onRemove={()=>remove(p.id)}/></div></div></article>)}{(page==='home'||(page==='cookies'&&category==='Tümü'&&flavour==='all'))&&sharingProducts.length>0&&<article className="product kasikta-ask-card"><div className="product-card-gallery"><ProductGallery compact={page==='home'} language={language} product={{...sharingVisual,name:'Kaşıkta Aşk'}} tone={shownProducts.length%3} onInspect={()=>router.push('/kurabiyeler/kasikta-ask')}/></div><div className="product-info"><span className="eyebrow">{language==='en'?'MADE TO SHARE':'PAYLAŞMAK İÇİN'}</span><Link className="product-name" href="/kurabiyeler/kasikta-ask"><h3>Kaşıkta Aşk</h3></Link><p className="product-description">{language==='en'?'A warm, spoonable cookie with three flavour choices.':'Sıcak servis edilen, kaşıkla paylaşılan özel cookie. Üç lezzet seçeneği.'}</p><div className="product-bottom"><div className="price"><strong>{money(Math.min(...sharingProducts.map(p=>p.price)))} – {money(Math.max(...sharingProducts.map(p=>p.price)))}</strong><small>{language==='en'?'480 g – 1.2 kg':'480 g – 1,2 kg'}</small></div><Link className="button" href="/kurabiyeler/kasikta-ask">{language==='en'?'Choose options':'Seçenekleri gör'}</Link></div></div></article>}</div>{(page==='home'||(page==='cookies'&&category==='Tümü'&&flavour==='all'))&&cupProducts.length>0&&<article className="product bir-bardak-ask-card"><div className="product-card-gallery"><ProductGallery compact={page==='home'} language={language} product={{...cupVisual!,name:'Bir Bardak Aşk'}} tone={1} onInspect={()=>router.push('/kurabiyeler/bir-bardak-ask')}/></div><div className="product-info"><span className="eyebrow">BARDAKTA MİNİ COOKIE</span><Link className="product-name" href="/kurabiyeler/bir-bardak-ask"><h3>Bir Bardak Aşk</h3></Link><p className="product-description">10’ar gramlık mini cookie’ler; klasik hamur-bitter veya kakaolu hamur-beyaz çikolata seçeneğiyle.</p><div className="product-bottom"><div className="price"><strong>{money(Math.min(...cupProducts.map(p=>p.price)))} – {money(Math.max(...cupProducts.map(p=>p.price)))}</strong><small>Orta Boy / Büyük Boy</small></div><Link className="button" href="/kurabiyeler/bir-bardak-ask">Seçenekleri gör</Link></div></div></article>}{shownProducts.length===0&&<p className="notice">{language==='en'?'No products match this selection.':'Bu seçimde gösterilecek ürün bulunamadı.'}</p>}{page==='home'&&<div className="all-cookies-link"><Link className="outline-button" href="/kurabiyeler">{language==='en'?`See all ${visibleCatalogProducts.length+(sharingProducts.length?1:0)+(cupProducts.length?1:0)} cookies`:`Tüm ${visibleCatalogProducts.length+1+(sharingProducts.length?1:0)} kurabiyeyi gör`} →</Link></div>}</section>}
{page==='home'&&<><section className="shop-shortcuts section" aria-labelledby="order-ways-heading"><div className="shop-shortcuts-head"><h2 id="order-ways-heading">{language==='en'?'Boxes and celebrations':'Kutu ve etkinlik siparişleri'}</h2><Link className="button" href="/kurabiyeler">{language==='en'?'Start your order':'Siparişe başla'}</Link></div><div className="shop-shortcuts-grid"><Link href="/kutunu-olustur" id="kutunu-olustur"><span id="paketler"/><h3>{language==='en'?'Build your box':'Kutunu oluştur'}</h3><p>{language==='en'?'Choose a size, mix your flavours.':'Boyunu seç, çeşitlerini karıştır.'}</p><span>{language==='en'?'Choose flavours':'Çeşitleri seç'} →</span></Link><Link href="/kutlama-etkinlik"><h3>{language==='en'?'Celebrations & events':'Kutlama & Etkinlik'}</h3><p>{language==='en'?'Birthday treats and office sharing.':'Doğum günleri ve ofis ikramları için.'}</p><span>{language==='en'?'Plan with us':'Birlikte planlayalım'} →</span></Link></div></section><ShopReviews catalog={data} language={language}/></>}
{page==='box'&&<section className="dedicated-page section"><div className="page-intro"><span className="eyebrow">PINK ROSE</span><h1>{language==='en'?'Your box, your favourites.':'Senin kutun, senin favorilerin.'}</h1><p>{language==='en'?'Choose a box size, then add any mix of available flavours. Prices and quantity discounts are calculated from your selection.':'Kutu boyunu seç, siparişe açık çeşitleri dilediğin gibi karıştır. Fiyat ve adet avantajı seçimlerine göre hesaplanır.'}</p></div><EarliestDate catalog={data} language={language} quantity={data.packages[0]?.qty||1}/><div className="box-gift-choice"><label><input type="checkbox" checked={gift} onChange={e=>setGift(e.target.checked)}/><span>{language==='en'?'I am sending this as a gift':'Hediye gönderiyorum'}</span></label><p>{language==='en'?'Add the recipient and card message at checkout. Presentation and delivery are confirmed on WhatsApp.':'Alıcıyı ve kart notunu sipariş adımında ekleyebilirsin. Sunumu ve teslimatı WhatsApp’ta netleştiririz.'}</p></div><BoxBuilder catalog={data} ready={ready} language={language} money={money} onAdd={addBox} previous={previousBox} onForget={forgetBox} onRefresh={load}/><div className="box-portion-guide"><h2>{language==='en'?'A generous sweet break':'Dolu dolu bir tatlı molası'}</h2><CookieSizeIntro products={data.products} english={language==='en'}/><p>{language==='en'?'Approximate total weights are shown on each box size. Add a recipient and gift card note at checkout if this is a gift.':'Her kutu boyunda yaklaşık toplam gramajı görebilirsin. Hediye gönderiyorsan sipariş bilgilerinde alıcı ve kart notunu ekleyebilirsin.'}</p></div><Link className="text-link" href="/kurabiyeler">{language==='en'?'Explore the cookies first':'Önce kurabiyeleri incele'} →</Link></section>}
{page==='events'&&<section className="dedicated-page events-page section"><div className="page-intro"><span className="eyebrow">PINK ROSE</span><h1>{language==='en'?'A sweet addition to your celebration.':'Kutlamana tatlı bir dokunuş.'}</h1><p>{language==='en'?'For birthdays, office treats and events with 10 cookies or more, tell us your plans. We will confirm quantity, timing, presentation and price together.':'Doğum günü, ofis ikramı ve etkinlikler için 10 adet ve üzeri talebini paylaş. Adet, zaman, sunum ve fiyatı birlikte netleştirelim.'}</p></div><div className="occasion-options" role="group" aria-label={language==='en'?'Choose an occasion':'Etkinlik amacını seç'}>{['Doğum günü','Ofis / kurumsal','Etkinlik / davet'].map((v,i)=><button type="button" key={v} aria-pressed={occasion===v} onClick={()=>setOccasion(v)}>{language==='en'?['Birthday','Office / corporate','Event / celebration'][i]:v}</button>)}</div><GroupOrders catalog={data} ready={ready} language={language} expanded occasion={occasion} onOccasionChange={setOccasion}/><div className="event-order-note"><h2>{language==='en'?'We plan your order together':'Siparişini birlikte planlayalım'}</h2><p>{setting('preparationText')}</p><p>{language==='en'?'Large quantities and special presentation requests depend on our production capacity. Sending a request does not reserve a date or confirm an order.':'Yüksek adetler ve özel sunum talepleri üretim kapasitesine göre değerlendirilir. Talep göndermek tarihi ayırmaz ve siparişi kesinleştirmez.'}</p><p>{setting('deliveryText')}</p></div></section>}
{page==='story'&&<section className="dedicated-page story-page section" id="story"><div className="page-intro"><span className="eyebrow">{t('BİZİM HİKÂYEMİZ')}</span><h1>{language==='en'?'Made with care, in every detail.':'Her ayrıntısında özen var.'}</h1></div><p>{language==='en'?'Pink Rose Cafe began with a simple idea: to bring care to every cookie we make. To us, a good cookie is more than a sweet treat; it is a little moment of happiness, thoughtfully prepared from ingredients to the final bake.':'Pink Rose Cafe, cookie ve kurabiyeye duyduğumuz özeni her ürüne yansıtmak için doğdu. Bizim için güzel bir cookie yalnızca tatlı bir atıştırmalık değil; malzemesinden hazırlanışına kadar her ayrıntısı düşünülen küçük bir mutluluk.'}</p><p>{language==='en'?'We choose our ingredients with flavour and quality in mind, and prepare each recipe with care. With every order, we want to offer you a treat that feels a little special.':'Kullandığımız malzemeleri seçerken lezzeti ve kaliteyi ön planda tutuyor, tariflerimizi özenle hazırlıyoruz. Her siparişte aynı özeni göstermek ve sana kendini özel hissettiren bir lezzet sunmak istiyoruz.'}</p><h2>{language==='en'?'Prepared for your order':'Siparişine özel hazırlık'}</h2><p>{setting('preparationText')}</p><p>{setting('paymentText')}</p><Link className="button" href="/kurabiyeler">{language==='en'?'Find your favourite':'Favori kurabiyeni bul'}</Link></section>}
{page==='product'&&(selectedProduct?<ProductDetail product={selectedProduct} catalog={data} ready={ready} language={language} money={money} quantity={cart[selectedProduct.id]||0} cartLoaded={cartLoaded} busy={busy} onAdd={()=>add(selectedProduct.id,1,!cart[selectedProduct.id])} onRemove={()=>remove(selectedProduct.id)} onCart={()=>{changeCheckout(false);setOpen(true);}}/>:<p className="notice catalog-error">{language==='en'?'Product information is loading.':'Ürün bilgileri yükleniyor.'}</p>)}
{page==='cookies'&&<><section className="local-order-info section" aria-labelledby="local-order-heading"><span className="eyebrow">{language==='en'?'MADE TO ORDER IN MANISA':'MANİSA’DA SİPARİŞE ÖZEL'}</span><h2 id="local-order-heading">{language==='en'?'Handmade cookies in Manisa':'Manisa’da el yapımı cookie ve kurabiye siparişi'}</h2><p>{language==='en'?'Pink Rose Cafe prepares handmade cookies to order in Manisa, using Callebaut Belgian chocolate and 100% churned butter. Explore the flavours above and check each product page for ingredients and allergen information.':'Pink Rose Cafe, Manisa’da sipariş üzerine el yapımı cookie ve kurabiyeler hazırlar. Ürünlerimizde Callebaut Belçika çikolatası ve %100 yayık tereyağı kullanırız. Yukarıdaki çeşitleri inceleyebilir, içerik ve alerjen bilgilerini her ürünün sayfasında kontrol edebilirsin.'}</p><p>{language==='en'?'Collection is arranged in advance in Manisa. Paid delivery is available in Manisa and selected areas of İzmir; delivery details are confirmed with you before the order is finalised.':'Manisa’da gel-al teslimatı önceden anlaşarak yapılır. Manisa ve İzmir’de uygun bölgelere ücretli teslimat seçeneği bulunur; teslimat ayrıntıları sipariş kesinleşmeden önce seninle netleştirilir.'}</p><p className="local-order-links">{language==='en'?'Planning a birthday, office treat or larger order?':'Doğum günü, ofis ikramı veya toplu sipariş mi planlıyorsun?'} <Link href="/kutlama-etkinlik">{language==='en'?'Explore celebration and event orders':'Kutlama ve etkinlik siparişlerini incele'}</Link>.</p></section><div className="site-information"><OrderQuestions catalog={data} ready={ready} language={language}/></div></>}
</main>
<footer>
  <div className="footer-top">
    <Link className="wordmark" href="/">Pink Rose<span>CAFE</span></Link>
    <div className="footer-site-links">
      <Link href="/kurabiyeler">{t('Kurabiyelerimiz')}</Link>
      <Link href="/kutunu-olustur">{language==='en'?'Build a box':'Kutunu oluştur'}</Link>
      <Link href="/kutlama-etkinlik">{language==='en'?'Celebrations & events':'Kutlama & Etkinlik'}</Link>
      <Link href="/hikayemiz">{t('Hikâyemiz')}</Link>
      <Link href="/kurabiyeler#order-questions">{language==='en'?'Ordering & delivery':'Sipariş ve teslimat'}</Link>
    </div>
    <div className="footer-contact">
      <a href={data.settings.instagram} target="_blank" rel="noreferrer">Instagram</a>
      {whatsappDigits ? (
        <>
          <a href={phoneHref}>{language==='en'?'Call · ':'Ara · '}{formatPhoneForDisplay(data.settings.whatsapp)}</a>
          <a href={whatsappHref} target="_blank" rel="noreferrer">WhatsApp · {formatPhoneForDisplay(data.settings.whatsapp)}</a>
        </>
      ) : null}
    </div>
  </div>
  <div className="footer-legal-links">
    <div><strong>Müşteri bilgileri</strong><Link href="/iletisim">İletişim</Link><Link href="/yasal/teslimat-odeme">Teslimat ve ödeme</Link><Link href="/yasal/iptal-iade">İptal, iade ve cayma</Link><Link href="/sss">Sıkça sorulan sorular</Link></div>
    <div><strong>Yasal</strong><Link href="/yasal/on-bilgilendirme">Ön bilgilendirme</Link><Link href="/yasal/mesafeli-satis">Mesafeli satış sözleşmesi</Link><Link href="/yasal/kvkk">KVKK aydınlatma</Link><Link href="/yasal/gizlilik">Gizlilik</Link><Link href="/yasal/cerezler">Çerez politikası</Link><Link href="/yasal/kullanim">Kullanım koşulları</Link><Link href="/yasal/ticari-ileti">Ticari ileti politikası</Link></div>
  </div>
  <div className="footer-bottom">
    <span>© {new Date().getFullYear()} Pink Rose Cafe · Manisa</span>
    {ready && data.settings.demo ? <span>{t('Önizleme sürümü')}</span> : null}
  </div>
</footer>
{showMobileBar&&<nav className="mobile-order-bar" aria-label={language==='en'?'Quick order':'Hızlı sipariş'}>{count>0?<><Link href="/kurabiyeler" className="mobile-more">{language==='en'?'Add more':'Ürün ekle'}</Link><button className="button" onClick={()=>{changeCheckout(false);setOpen(true);}}><ShoppingBag size={18}/><span>{language==='en'?`Basket (${count}) · Continue`:`Sepetim (${count}) · Devam et`}</span><b>{money(subtotal-discount)}</b></button></>:<><Link href="/kutunu-olustur" className="mobile-more">{language==='en'?'Build a box':'Kutu oluştur'}</Link><Link className="button" href="/kurabiyeler"><ShoppingBag size={18}/>{language==='en'?'Start your order':'Siparişe başla'}</Link></>}</nav>}
{!open&&!success&&count>0&&<div className="desktop-cart-bar" role="region" aria-label={language==='en'?'Basket summary':'Sepet özeti'}><button type="button" className="desktop-cart-trigger" onClick={()=>{changeCheckout(false);setOpen(true);}}><ShoppingBag size={18}/><span>{language==='en'?`${count} ${count===1?'item':'items'}`:`${count} ürün`} · <b>{money(subtotal-discount)}</b></span><em>{language==='en'?'Complete order →':'Siparişi tamamla →'}</em></button></div>}

<Sheet open={open} onOpenChange={next=>{setOpen(next);if(!next)changeCheckout(false);}}><SheetContent className="cart-sheet"><SheetTitle className="cart-title">{success?t("Siparişiniz kaydedildi"):checkout?t("Sipariş bilgileri"):t("Tatlı molanız")}</SheetTitle><SheetDescription>{success?(success.demo?t("Deneme siparişiniz panelde görünecek."):t("Sipariş talebiniz alındı. WhatsApp üzerinden onaylayalım.")):data.settings.demo?t("Gerçek menümüzle deneme siparişi oluşturabilirsiniz."):checkout?(language==='en'?'Fill in your contact details; no payment is taken on this page.':'İletişim bilgilerini gir; bu sayfada ödeme alınmaz.'):t("Sepetinizi kontrol edin.")}</SheetDescription>
{!success&&count>0&&<div className="cart-steps" aria-label={language==='en'?'Order steps':'Sipariş adımları'}><button type="button" className={!checkout?'is-active':''} disabled={!checkout||busy} onClick={()=>changeCheckout(false)}><span>1</span>{language==='en'?'Basket':'Sepetim'}</button><span className="cart-steps-sep" aria-hidden="true">→</span><span className={checkout?'cart-step-label is-active':'cart-step-label'}><span>2</span>{language==='en'?'Details':'Bilgiler'}</span></div>}
{!success&&<CartChanges changes={cartChanges} language={language} money={money} onAccept={acceptCartChanges}/>}
{success?<div className="success"><div className="success-icon"><Check/></div><h2>{success.number}</h2><p>{success.deliveryFeePending?t("Ürün toplamı: "):t("Toplam: ")}{money(success.total)}</p>{success.deliveryFeePending&&<p>{t("Teslimat ücretlidir. Adresinize göre ücret WhatsApp üzerinden onay sırasında netleşir; ürün toplamına dahil değildir.")}</p>}<OrderNextSteps language={language} demo={success.demo} trackingAvailable={!!success.trackingPath}/>{whatsappDigits&&<a className="button" href={'https://wa.me/'+whatsappDigits+'?text='+encodeURIComponent(success.whatsappMessage||('Merhaba Pink Rose, '+success.number+(success.demo?' numaralı deneme siparişimi oluşturdum. ':' numaralı sipariş talebimi oluşturdum. Kesin toplamı, teslim zamanını ve ödeme için IBAN bilgilerini öğrenmek istiyorum. ')+(success.deliveryFeePending?'Teslimat hariç ürün toplamı: ':t("Toplam: "))+money(success.total)+(success.deliveryFeePending?'. Teslimat ücretini adresime göre öğrenmek istiyorum.':'')))} target="_blank" rel="noreferrer">{success.demo?t("WhatsApp’ta görüş"):t("WhatsApp’tan onay iste")}</a>}{success.trackingPath&&<Link className="outline-button" href={success.trackingPath}>{language==='en'?'View order status':'Sipariş durumunu görüntüle'}</Link>}<button className="text-link" onClick={()=>{setSuccess(null);setOpen(false);}}>{t("Alışverişe dön")}</button></div>:count===0?<div className="empty-cart"><ShoppingBag size={48}/><h3>{t("Henüz bir tat seçmediniz.")}</h3><p>{t("Favori kurabiyeniz sizi bekliyor.")}</p><button className="button" onClick={()=>{setOpen(false);router.push("/kurabiyeler");}}>{t("Kurabiyeleri keşfet")}</button></div>:<><BasketReview compact={checkout} count={count} total={(deliveryPending?t("Ürün toplamı"):t("Toplam"))+': '+money(total)} deliveryNote={type==='Gel-al'?t("Gel-al · Ücretsiz"):deliveryPending?(language==='en'?'Delivery fee confirmed separately':'Teslimat ücreti ayrıca netleşir'):(language==='en'?'Paid delivery':'Ücretli teslimat')} language={language}><BasketItems catalog={data} cart={cart} language={language} money={money} busy={busy} ready={ready} onDecrease={remove} onIncrease={id=>add(id,1,false)}/><CartOffer catalog={data} ready={ready} language={language} money={money} cart={cart} onExplore={()=>{setOpen(false);changeCheckout(false);router.push("/kurabiyeler");}}/><CartWeight products={data.products} cart={cart} english={language==='en'}/><div className="fulfilment-choices" ref={fulfilmentRef}><p>{language==='en'?'How would you like your order?':'Siparişini nasıl almak istersin?'}</p><div role="group" aria-label={t('Teslimat tercihi')} aria-describedby={fulfilmentError?'fulfilment-error':undefined}>{['Gel-al','Teslimat'].map(v=><button type="button" className={type===v&&fulfilmentChosen?'selected':''} key={v} disabled={busy} aria-pressed={type===v&&fulfilmentChosen} onClick={()=>{setType(v);setFulfilmentChosen(true);setFulfilmentError(false);}}>{v==='Gel-al'?t('Gel-al · Ücretsiz'):t('Ücretli teslimat · Manisa / İzmir')}</button>)}</div>{fulfilmentError&&<p className="fulfilment-error" id="fulfilment-error" role="alert">{language==='en'?'Choose collection or delivery to continue.':'Devam etmek için gel-al veya teslimat seç.'}</p>}<small>{!fulfilmentChosen?(language==='en'?'Choose collection or delivery. Collection is free; Manisa / İzmir delivery is paid.':'Gel-al veya teslimat seç. Gel-al ücretsiz; Manisa / İzmir teslimatı ücretlidir.'):type==='Gel-al'?(setting('pickupAddress')||(language==='en'?'Akgedik or Keçiliköy OSB, Yunusemre; exact location and time confirmed on WhatsApp.':'Manisa Yunusemre, Akgedik veya Keçiliköy OSB; güne göre konum ve saat WhatsApp’ta netleşir.')):setting('deliveryText')}</small></div>{!checkout&&data.products.some(p=>productAvailable(p)&&!cart[p.id]&&p.category!==items[0]?.category)&&<section className="cart-companions"><h3>{language==='en'?'Something alongside?':'Yanına bir şey daha?'}</h3>{data.products.filter(p=>productAvailable(p)&&!cart[p.id]&&p.category!==items[0]?.category).slice(0,3).map(p=><button key={p.id} type="button" disabled={!ready||paused} onClick={()=>add(p.id)}>{content(p,'name',p.name)} · {money(p.price)} <Plus size={16}/></button>)}</section>}<div className="totals"><p><span>{packageDiscount>0?(language==='en'?'Before quantity discount':'Adet avantajı öncesi'):t("Ara toplam")}</span><b>{money(subtotal)}</b></p>{packageDiscount>0&&<p><span>{t("Adet avantajı")}</span><b>−{money(packageDiscount)}</b></p>}{campaignDiscount>0&&<p><span>{t("Kampanya indirimi")}</span><b>−{money(campaignDiscount)}</b></p>}<p><span>{t("Teslimat bedeli")}</span><b>{!fulfilmentChosen?(language==='en'?'Choose an option':'Tercihini seç'):type==='Gel-al'?t("Gel-al ücretsiz"):deliveryPending?t("Adrese göre ücretli"):money(delivery)}</b></p>{deliveryPending&&<p className="small-note">{t("Manisa ve İzmir teslimat ücreti adresinize göre sipariş onayında netleşir. Aşağıdaki tutara dahil değildir.")}</p>}<p className="total"><span>{!fulfilmentChosen||deliveryPending?t("Ürün toplamı"):t("Toplam")}</span><b>{money(total)}</b></p></div></BasketReview>
{paused&&<p className="notice" role="status">{pauseMessage}</p>}{checkout?<form className="checkout-form" onSubmit={order}><label className="order-honeypot" aria-hidden="true">Website<input name="website" autoComplete="off" tabIndex={-1}/></label>{process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&<div className="turnstile-widget" ref={turnstileWidgetRef} aria-label={language==='en'?'Security verification':'Güvenlik doğrulaması'}/>}<label>{t("Ad soyad")}<input ref={checkoutNameRef} name="customer" autoComplete="name" required minLength={2} maxLength={100}/></label><label>{t("Cep telefonu")}<input name="phone" type="tel" autoComplete="tel" placeholder="05xx xxx xx xx" required/></label>{type==='Teslimat'&&<label>{t("Teslimat şehri")}<Select value={city} onValueChange={setCity}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="Manisa">Manisa</SelectItem><SelectItem value="İzmir">İzmir</SelectItem></SelectContent></Select></label>}{type==='Teslimat'&&<label>{t("Teslimat adresi")}<textarea name="address" autoComplete="street-address" required minLength={10} maxLength={500}/></label>}<DatePreference catalog={data} language={language} quantity={items.reduce((n,p)=>n+(boxEligible(p)?cart[p.id]:0),0)}/>{!data.settings.demo&&data.settings.paymentText&&<details className="notice checkout-payment"><summary>{t("Ödeme ve hazırlık")}</summary><p>{setting('paymentText')}</p></details>}<GiftFields language={language} checked={gift} onChange={setGift}/><label>{t("Sipariş notu")}<textarea name="note" placeholder={t("Eklemek istediğiniz bir not var mı?")} maxLength={500}/></label><p className="small-note">{data.settings.demo?t("Deneme siparişi oluşturulacaktır."):t("Bilgileriniz sipariş ve iletişim için kullanılır. Siparişiniz havale/EFT ödemeniz kontrol edildikten sonra kesinleşir ve hazırlanır; bu sayfada ödeme alınmaz.")}</p><p className="small-note">Alerjiniz varsa ürün içeriklerini ve çapraz bulaşma riskini sipariş öncesinde WhatsApp üzerinden teyit edin.</p><label className="legal-ack"><input type="checkbox" name="legalAck" required className="h-4 w-4 accent-[#a80000]"/><span>Sipariş talebimi göndermeden önce <Link href="/yasal/on-bilgilendirme" target="_blank" className="underline">Ön Bilgilendirme Formu</Link>, <Link href="/yasal/mesafeli-satis" target="_blank" className="underline">Mesafeli Satış Sözleşmesi</Link> ve <Link href="/yasal/kvkk" target="_blank" className="underline">KVKK Aydınlatma Metni</Link>’ni inceledim.</span></label><button className="button" disabled={busy||!ready||paused||cartChanges.length>0}>{busy?t("Kaydediliyor…"):data.settings.demo?t("Deneme siparişini oluştur"):t("Sipariş talebini oluştur")}</button><button className="text-link" type="button" disabled={busy} onClick={()=>changeCheckout(false)}>{t("Sepete dön")}</button></form>:<div className="cart-sticky-cta"><div className="cart-sticky-summary"><span>{!fulfilmentChosen||deliveryPending?t("Ürün toplamı"):t("Toplam")}</span><b>{money(total)}</b></div><button className="button" disabled={!ready||paused||cartChanges.length>0} onClick={()=>changeCheckout(true)}>{paused?t("Sipariş alımı duraklatıldı"):ready?(!fulfilmentChosen?(language==='en'?'Choose pickup or delivery':'Gel-al veya teslimat seç'):(language==='en'?'Enter order details →':'Sipariş bilgilerini gir →')):t("Ürünler yükleniyor…")}</button></div>}</>}
</SheetContent></Sheet></>;
}
