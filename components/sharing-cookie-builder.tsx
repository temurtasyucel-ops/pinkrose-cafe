'use client';
import {useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import ShopNavigation from '@/components/shop-navigation';
import type {Product} from '@/lib/types';
import {cleanCart} from '@/lib/cart';
import type {Language} from '@/lib/i18n';
import {ShoppingBag,Check} from 'lucide-react';
import StorefrontImage from '@/components/storefront-image';

const names={classic:'Klasik',white:'Beyaz Çikolatalı',mix:'Mix'} as const;
const englishNames={classic:'Classic',white:'White Chocolate',mix:'Mix'} as const;
const descriptions={
 classic:'Klasik hamur, Callebaut bitter çikolata ve fındık-kakao kreması dolgusu.',
 white:'Kakaolu hamur, Callebaut beyaz çikolata ve beyaz çikolata dolgusu.',
 mix:'Klasik ve kakaolu hamur; bitter ve beyaz çikolata, iki farklı dolgu.'
};
const englishDescriptions={
 classic:'Classic buttery dough, Callebaut dark chocolate and hazelnut cocoa spread filling.',
 white:'Cocoa dough, Callebaut white chocolate and white chocolate filling.',
 mix:'Classic and cocoa dough with Callebaut dark and white chocolate and two fillings.'
};
const money=(c:number)=>new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:0}).format(c/100);
export default function SharingCookieBuilder({products,ordersPaused}:{products:Product[];ordersPaused:boolean}){
 const router=useRouter();
 const [size,setSize]=useState<'medium'|'large'>('medium');
 const [flavour,setFlavour]=useState<'classic'|'white'|'mix'>('classic');
 const [language,setLanguage]=useState<Language>('tr');
 const [count,setCount]=useState(0);
 const [added,setAdded]=useState(false);
 const selected=useMemo(()=>products.find(p=>p.id===`share-cookie-${size}-${flavour}`),[products,size,flavour]);
 const mediumProduct=products.find(p=>p.id===`share-cookie-medium-${flavour}`);
 const largeProduct=products.find(p=>p.id===`share-cookie-large-${flavour}`);
 const visualProduct=products.find(p=>Boolean(p.image||p.insideImage));
 const mediumPrice=products.find(p=>p.id==='share-cookie-medium-classic')?.price;
 const largePrice=products.find(p=>p.id==='share-cookie-large-classic')?.price;
 useEffect(()=>{try{if(localStorage.getItem('pinkrose-language')==='en')setLanguage('en');const cart=cleanCart(JSON.parse(localStorage.getItem('pinkrose-cart-v1')||'{}'));setCount(Object.values(cart).reduce((a,b)=>a+b,0));}catch{}},[]);
 function chooseLanguage(next:Language){setLanguage(next);try{localStorage.setItem('pinkrose-language',next);}catch{}}
 function openCart(){router.push('/kurabiyeler?sepet=1');}
 function add(){if(!selected||!selected.active||!selected.stock)return;try{const cart=cleanCart(JSON.parse(localStorage.getItem('pinkrose-cart-v1')||'{}'));cart[selected.id]=Math.min(50,(cart[selected.id]||0)+1);localStorage.setItem('pinkrose-cart-v1',JSON.stringify(cart));setCount(Object.values(cart).reduce((a,b)=>a+b,0));setAdded(true);setTimeout(()=>setAdded(false),1800);}catch{}}
 const en=language==='en';
 return <div className="sharing-page">
  <ShopNavigation language={language} count={count} onLanguage={chooseLanguage} onCart={openCart}/>
  <main className="sharing-main">
   <a className="text-link" href="/kurabiyeler">← {en?'All cookies':'Kurabiyelere dön'}</a>
   <div className="sharing-grid">
    <div className="sharing-visual">{visualProduct?.image||visualProduct?.insideImage?<div className="sharing-photo-grid">{visualProduct?.image&&<figure><StorefrontImage src={visualProduct.image} alt={en?'Kaşıkta Aşk · Outside':'Kaşıkta Aşk · Dış görünüş'} width={900} height={1100} sizes="(max-width: 800px) 100vw, 50vw" loading="eager"/><figcaption>{en?'Outside':'Dış görünüş'}</figcaption></figure>}{visualProduct?.insideImage&&<figure><StorefrontImage src={visualProduct.insideImage} alt={en?'Kaşıkta Aşk · Filling':'Kaşıkta Aşk · İç dolgu'} width={900} height={1100} sizes="(max-width: 800px) 100vw, 50vw" loading="lazy"/><figcaption>{en?'Filling':'İç dolgu'}</figcaption></figure>}</div>:<div className="sharing-coming-soon"><span>Pink Rose Cafe</span><strong>{en?'COMING SOON':'ÇOK YAKINDA'}</strong><small>{en?'Product photo is being prepared':'Ürün görseli hazırlanıyor'}</small></div>}</div>
    <section className="sharing-options">
     <span className="eyebrow">{en?'MADE TO SHARE':'BİRLİKTE PAYLAŞMAK İÇİN'}</span>
     <h1>{en?'Kaşıkta Aşk':'Kaşıkta Aşk'}</h1>
     <p className="sharing-lead">{en?'A warm, spoonable cookie baked in a serving dish, made for sharing.':'Sıcak servis edilen, kaşıkla paylaşılan ve bol dolgulu özel cookie deneyimi.'}</p>
     <div className="sharing-choice"><h2>{en?'1. Choose your size':'1. Boyutunu seç'}</h2><div className="sharing-size-options">
      <button type="button" className={size==='medium'?'selected':''} aria-pressed={size==='medium'} onClick={()=>setSize('medium')}><b>{en?'Small':'Küçük Boy'}</b><span>{mediumProduct?.weight||''}</span><strong>{mediumPrice!==undefined?money(mediumPrice):''}</strong></button>
      <button type="button" className={size==='large'?'selected':''} aria-pressed={size==='large'} onClick={()=>setSize('large')}><b>{en?'Large':'Büyük Boy'}</b><span>{largeProduct?.weight||''}</span><strong>{largePrice!==undefined?money(largePrice):''}</strong></button>
     </div></div>
     <div className="sharing-choice"><h2>{en?'2. Choose your flavour':'2. Lezzetini seç'}</h2><div className="sharing-flavours">
      {(['classic','white','mix'] as const).map(key=><button key={key} type="button" className={flavour===key?'selected':''} aria-pressed={flavour===key} onClick={()=>setFlavour(key)}><b>{en?englishNames[key]:names[key]}</b><span>{en?englishDescriptions[key]:descriptions[key]}</span></button>)}
     </div></div>
     {selected&&<div className="sharing-summary"><div><span>{en?'Approximate weight':'Yaklaşık gramaj'}</span><b>{selected.weight}</b></div><div><span>{en?'Estimated energy':'Tahmini enerji'}</span><b>{selected.calories?.toLocaleString(en?'en-GB':'tr-TR')} kcal</b></div><div className="sharing-total"><span>{en?'Price':'Fiyat'}</span><strong>{money(selected.price)}</strong></div></div>}
     <p className="sharing-note">{en?'Energy values are estimates based on the corresponding reference cookie recipe, multiplied by four for medium and eight for large.':'Kalori değerleri ilgili referans kurabiyenin mevcut kalorisinin orta boy için 4, büyük boy için 8 ile çarpılmasıyla hesaplanan yaklaşık değerlerdir.'}</p>
     {ordersPaused&&<p className="notice" role="status">{en?'Order intake is temporarily paused.':'Sipariş alımı geçici olarak duraklatıldı.'}</p>}
     <p className="sharing-note">{en?'Contains gluten, milk and may contain nuts. Please confirm allergens and cross-contact before ordering.':'Gluten, süt ve seçilen lezzete göre fındık içerir. Alerjen ve çapraz bulaşma bilgisini sipariş öncesinde teyit edin.'}</p>
     <button type="button" className="button sharing-add" disabled={ordersPaused||!selected||!selected.active||!selected.stock} onClick={add}>{added?<><Check size={18}/>{en?'Added to basket':'Sepete eklendi'}</>:<><ShoppingBag size={18}/>{en?'Add to basket':'Sepete ekle'} · {selected?money(selected.price):''}</>}</button>
     <button type="button" className="sharing-cart-link" onClick={openCart}>{en?'View basket':'Sepeti görüntüle'} ({count}) →</button>
    </section>
   </div>
   <section className="sharing-details"><h2>{en?'A spoonful of love':'Her kaşıkta aşk'}</h2><p>{en?'Prepared with Callebaut Belgian chocolate and 100% churned butter. The flowing centre comes from the filling; the dough is baked through.':'Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanır. Akışkan merkez dolgusundan gelir; hamur tamamen pişirilir.'}</p><p>{en?'Baked and served warm in a baking dish.':'Fırın kabında pişirilir ve sıcak servis edilir.'}</p></section>
  </main>
  <div className="sharing-mobile-bar"><div><small>{selected?.weight}</small><b>{selected?money(selected.price):''}</b></div><button className="button" disabled={ordersPaused||!selected||!selected.active||!selected.stock} onClick={add}>{en?'Add to basket':'Sepete ekle'}</button></div>
 </div>;
}
