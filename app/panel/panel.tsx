'use client';
import Link from 'next/link';
import NoticeEditor from './notice-editor';
import type {Notice} from '@/lib/home-notices';
import CalendarManagement from '@/components/calendar-management';
import {trackingUrl} from '@/lib/order-tracking';
import {useState,useEffect,useRef} from 'react';
import {PanelPrice, ProductPhotos, preparePanelPhoto} from './panel-inputs';
import {Plus,Store,Package,ShoppingBag,Settings as SettingsIcon,Megaphone,LayoutGrid} from 'lucide-react';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/tabs';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {Switch} from '@/components/ui/switch';
import {Toaster} from '@/components/ui/sonner';
import {readJson} from '@/lib/http';
import {boxEligible,bulkPackagePrice} from '@/lib/pricing';
import OrderPlanner from '@/components/order-planner';
import DailyWork from '@/components/daily-work';
import ShopManagement,{type ShopManagementData} from '@/components/shop-management';
import plannerStyles from '@/components/order-planner.module.css';
import {localSchedule,parseSchedule,scheduleLabel} from '@/lib/order-planning';
import HeroVisual from '@/components/hero-visual';
import {heroSelection,heroImagePath} from '@/lib/hero';
import {moveProduct} from '@/lib/product-order';
import {toast} from 'sonner';
import {Catalog,Product,Campaign,Order,money,statuses,Settings,orderStatus,customerWhatsApp,filterOrders,orderSummary,paymentWhatsApp} from '@/lib/types';
const freshProduct:Product={id:'',name:'',description:'',ingredients:'',allergens:'',category:'Kurabiyeler',price:20000,oldPrice:0,image:'',active:true,stock:true,boxEligible:true,featured:false,sort:99};
type ShareProductDraft=Product&{variantPrices:{medium:number;large:number};variantWeights:{medium:string;large:string};variantCalories:{medium:number|null;large:number|null}};
type CupProductDraft=Product&{variantPrices:Record<'medium-classic'|'medium-cocoa'|'large-classic'|'large-cocoa',number>;variantWeights:Record<'medium-classic'|'medium-cocoa'|'large-classic'|'large-cocoa',string>;variantCalories:Record<'medium-classic'|'medium-cocoa'|'large-classic'|'large-cocoa',number|null>};
const freshCampaign:Campaign={id:'',title:'',text:'',discount:0,start:'',end:'',active:false,slug:'',targetGroup:'cookies',pricing:{singleItemPrice:20000,eventUnitPrice:15000,eventMinQty:8,packages:[{qty:2,price:36000},{qty:4,price:68000},{qty:6,price:99000},{qty:8,price:128000}]}};
function Choice({value,onChange,values}:{value:string;onChange:(v:string)=>void;values:string[]}){return <Select value={value} onValueChange={onChange}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent>{values.map(v=><SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent></Select>;}

const panelGroups = [
  { value: 'overview', label: 'Günlük işler', icon: LayoutGrid },
  { value: 'orders', label: 'Siparişler', icon: ShoppingBag },
  { value: 'products', label: 'Ürünler', icon: Package },
  { value: 'settings', label: 'Site ayarları', icon: SettingsIcon },
] as const;

function mainSection(tab: string) {
  if (tab === 'calendar') return 'overview';
  if (tab === 'packages' || tab === 'categories') return 'products';
  if (tab === 'notices' || tab === 'campaigns' || tab === 'experience') return 'settings';
  return tab;
}

function PanelTabs({ label, items }: { label: string; items: [string, string][] }) {
  return (
    <TabsList className="admin-subtabs" aria-label={label}>
      {items.map(([value, name]) => <TabsTrigger value={value} key={value}>{name}</TabsTrigger>)}
    </TabsList>
  );
}
export default function AdminPanel() {
const [tab,setTab]=useState('overview');
const [productSearch,setProductSearch]=useState('');
const productTitle = useRef<HTMLHeadingElement>(null);
const [statusDraft,setStatusDraft]=useState('');
const [statusExpected,setStatusExpected]=useState('');
const [updatedAt,setUpdatedAt]=useState('');
const [manualCopy,setManualCopy]=useState(false);
const [calendarDirty,setCalendarDirty]=useState(false);
const [confirmed,setConfirmed]=useState(''),[scheduleExpected,setScheduleExpected]=useState('');
const [search,setSearch]=useState(''),[statusFilter,setStatusFilter]=useState('Tümü'),[modeFilter,setModeFilter]=useState('Canlı'),[deliveryAmount,setDeliveryAmount]=useState(''),[deliveryFilter,setDeliveryFilter]=useState('Tümü');
const [data,setData]=useState<(Catalog&{orders:Order[];shop:ShopManagementData})|null>(null),[error,setError]=useState(''),[product,setProduct]=useState<Product|null>(null),[campaign,setCampaign]=useState<Campaign|null>(null),[busy,setBusy]=useState(false),[upload,setUpload]=useState(false),[order,setOrder]=useState<Order|null>(null),[category,setCategory]=useState(''),[settings,setSettings]=useState<Settings|null>(null);
const [saved,setSaved]=useState({settings:'',packages:'',product:'',campaign:'',delivery:'',schedule:''});
const json=JSON.stringify;
const packageDraft=data?json({packages:data.packages,bulkPricing:data.bulkPricing}):'';
const productDirty=!!product&&json(product)!==saved.product;
const campaignDirty=!!campaign&&json(campaign)!==saved.campaign;
const orderDirty=!!order&&(deliveryAmount!==saved.delivery||confirmed!==saved.schedule||statusDraft!==statusExpected);
const [noticeDraft,setNoticeDraft]=useState<Notice[]|null>(null);
const dirty=(tab==='notices'&&noticeDraft!==null&&json(noticeDraft)!==json(data?.notices))||calendarDirty||productDirty||campaignDirty||(tab==='settings'&&!!settings&&json(settings)!==saved.settings)||(tab==='packages'&&!!data&&packageDraft!==saved.packages)||(tab==='categories'&&!!category.trim())||orderDirty;
function allowLeave(changed=dirty){return !changed||window.confirm('Kaydedilmemiş değişiklikleriniz var. Kaydetmeden devam etmek istiyor musunuz?');}
function editProduct(p:Product){setSaved(s=>({...s,product:json(p)}));setProduct(p);}
function editShareProduct(){const variants=data?.products.filter(p=>p.id.startsWith('share-cookie-'))||[];const medium=variants.find(p=>p.id==='share-cookie-medium-classic')||variants[0];const large=variants.find(p=>p.id==='share-cookie-large-classic')||variants[3]||medium;if(!medium||!large)return;const draft={...medium,id:'share-cookie-config',name:'Kaşıkta Aşk',price:medium.price,oldPrice:0,image:medium.image||'',insideImage:medium.insideImage||'',sort:20,boxEligible:false,variantPrices:{medium:medium.price,large:large.price},variantWeights:{medium:medium.weight||'480–600 g',large:large.weight||'1.000–1.200 g'},variantCalories:{medium:medium.calories??null,large:large.calories??null}} as ShareProductDraft;setSaved(v=>({...v,product:json(draft)}));setProduct(draft);}
function editCupProduct(){const variants=data?.products.filter(p=>p.id.startsWith('cup-cookie-'))||[];const get=(key:'medium-classic'|'medium-cocoa'|'large-classic'|'large-cocoa')=>variants.find(p=>p.id===`cup-cookie-${key}`);const base=get('medium-classic')||variants[0];if(!base)return;const draft={...base,id:'cup-cookie-config',name:'Bir Bardak Aşk',price:base.price,oldPrice:0,image:base.image||'',insideImage:base.insideImage||'',sort:base.sort,boxEligible:false,variantPrices:{'medium-classic':get('medium-classic')?.price??35000,'medium-cocoa':get('medium-cocoa')?.price??35000,'large-classic':get('large-classic')?.price??60000,'large-cocoa':get('large-cocoa')?.price??60000},variantWeights:{'medium-classic':get('medium-classic')?.weight||'','medium-cocoa':get('medium-cocoa')?.weight||'','large-classic':get('large-classic')?.weight||'','large-cocoa':get('large-cocoa')?.weight||''},variantCalories:{'medium-classic':get('medium-classic')?.calories??null,'medium-cocoa':get('medium-cocoa')?.calories??null,'large-classic':get('large-classic')?.calories??null,'large-cocoa':get('large-cocoa')?.calories??null}} as CupProductDraft;setSaved(v=>({...v,product:json(draft)}));setProduct(draft);}
function editCampaign(c:Campaign){setSaved(s=>({...s,campaign:json(c)}));setCampaign(c);}
function changeTab(next:string){if(next===tab||busy||upload||!allowLeave())return;if(data){setSettings(data.settings);setData({...data,...JSON.parse(saved.packages)});}setCategory('');setNoticeDraft(null);setTab(next);}
useEffect(()=>{if(!dirty)return;const leave=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};const click=(e:MouseEvent)=>{const a=(e.target as Element).closest?.('a[href]') as HTMLAnchorElement|null;if(a&&a.target!=='_blank'&&!allowLeave(true))e.preventDefault();};window.addEventListener('beforeunload',leave);document.addEventListener('click',click,true);return()=>{window.removeEventListener('beforeunload',leave);document.removeEventListener('click',click,true);};},[dirty]);
async function refresh(){if(!allowLeave())return;if(await load()){setProduct(null);setCampaign(null);setCategory('');setOrder(null);}}
async function load(){try{const r=await fetch('/api/admin');if(r.status===401){window.location.assign('/panel/login');return false;}const d=await readJson<Catalog&{orders:Order[];shop:ShopManagementData}>(r);setSaved(s=>({...s,settings:json(d.settings),packages:json({packages:d.packages,bulkPricing:d.bulkPricing})}));setData(d);setNoticeDraft(null);setSettings(d.settings);setUpdatedAt(new Date().toISOString());setError('');return true;}catch(e){setError((e as Error).message);return false;}}
useEffect(()=>{load();},[]);
useEffect(()=>{
 if(!['overview','orders'].includes(tab)||busy)return;
 const controller=new AbortController();
 const timer=setInterval(async()=>{
  if(document.visibilityState!=='visible')return;
  try{const response=await fetch('/api/admin',{signal:controller.signal});if(response.status===401){window.location.assign('/panel/login');return;}const fresh=await readJson<{orders:Order[]}>(response);setData(current=>current?{...current,orders:fresh.orders}:current);setUpdatedAt(new Date().toISOString());setError('');}
  catch{if(!controller.signal.aborted)setError('Sipariş listesi yenilenemedi. Yenile düğmesini kullanın.');}
 },30000);
 return()=>{clearInterval(timer);controller.abort();};
},[tab,busy]);

async function save(kind:string,value:unknown){setBusy(true);try{const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,data:value})});if(r.status===401){window.location.assign('/panel/login');return false;}await readJson(r);if(kind==='settings')setSaved(s=>({...s,settings:json(value)}));if(kind==='packages')setSaved(s=>({...s,packages:json(value)}));if(kind==='delivery')setSaved(s=>({...s,delivery:deliveryAmount}));if(await load())toast.success('Kaydedildi');else toast.success('Kaydedildi. Listeyi yenileyin.');return true;}catch(e){toast.error((e as Error).message);return false;}finally{setBusy(false);}}
async function uploadPhoto(file: File) {
  const body = new FormData();
  body.set('file', await preparePanelPhoto(file));
  const response = await fetch('/api/upload', {method:'POST', body});
  if (response.status === 401) window.location.assign('/panel/login');
  return (await readJson(response) as {url:string}).url;
}

async function heroPhoto(file: File | undefined) {
  if (!file) return;
  setUpload(true);
  try {
    const url = await uploadPhoto(file);
    setSettings(current => current ? {...current, heroImage:url} : current);
    toast.success('Görsel yüklendi. Ayarları kaydedin.');
  } catch (error) {
    toast.error((error as Error).message);
  } finally {
    setUpload(false);
  }
}
async function saveShareProduct(draft:ShareProductDraft){
 setBusy(true);
 try{
  const flavours=['classic','white','mix'];
  for(const size of ['medium','large'] as const){
   for(const [index,flavour] of flavours.entries()){
    const id=`share-cookie-${size}-${flavour}`;
    const existing=data?.products.find(p=>p.id===id);
    if(!existing)throw new Error('Kaşıkta Aşk varyantı bulunamadı: '+id);
    const updated={...existing,name:`Kaşıkta Aşk · ${size==='medium'?'Orta':'Büyük'} · ${flavour==='classic'?'Klasik':flavour==='white'?'Beyaz Çikolatalı':'Mix'}`,price:draft.variantPrices[size],weight:draft.variantWeights[size],calories:draft.variantCalories[size],image:draft.image,insideImage:draft.insideImage,active:draft.active,stock:draft.stock,boxEligible:false};
    const response=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'product',data:updated})});
    if(response.status===401){window.location.assign('/panel/login');return false;}
    await readJson(response);
   }
  }
  await load();toast.success('Kaşıkta Aşk kaydedildi. Altı lezzet-boyut seçeneği güncellendi.');return true;
 }catch(e){toast.error((e as Error).message);return false;}finally{setBusy(false);}
}
async function saveCupProduct(draft:CupProductDraft){setBusy(true);try{for(const key of ['medium-classic','medium-cocoa','large-classic','large-cocoa'] as const){const id=`cup-cookie-${key}`;const existing=data?.products.find(p=>p.id===id);if(!existing)throw new Error('Bir Bardak Aşk varyantı bulunamadı: '+id);const updated={...existing,name:`Bir Bardak Aşk · ${key.startsWith('medium')?'Orta Boy':'Büyük Boy'} · ${key.endsWith('classic')?'Klasik':'Kakaolu'}`,price:draft.variantPrices[key],weight:draft.variantWeights[key],calories:draft.variantCalories[key],image:draft.image,insideImage:draft.insideImage,active:draft.active,stock:draft.stock,boxEligible:false};const response=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'product',data:updated})});if(response.status===401){window.location.assign('/panel/login');return false;}await readJson(response);}await load();toast.success('Bir Bardak Aşk kaydedildi. Dört boyut-lezzet seçeneği güncellendi.');return true;}catch(e){toast.error((e as Error).message);return false;}finally{setBusy(false);}}
async function photo(file: File, field: 'image' | 'insideImage') {
  setUpload(true);
  try {
    const url = await uploadPhoto(file);
    setProduct(current => current ? {...current, [field]:url} : current);
  } finally {
    setUpload(false);
  }
}
const selectedOrder=data?.orders.find(o=>o.id===order?.id)||order;
const paymentChat=selectedOrder&&data?paymentWhatsApp(selectedOrder,data.settings.paymentUrl||''):null;
const unsavedSchedule=!!selectedOrder&&confirmed!==saved.schedule;
const unsavedDelivery=!!selectedOrder&&selectedOrder.type==='Teslimat'&&deliveryAmount!==saved.delivery;
const customerChat=selectedOrder?customerWhatsApp(selectedOrder):null;
const visibleOrders=filterOrders(data?.orders||[],search,statusFilter,modeFilter,deliveryFilter);
const heroIds=settings?.heroProductIds??heroSelection({},data?.products||[]).products.map(p=>p.id);
const shareVariants=data?.products.filter(p=>p.id.startsWith('share-cookie-'))||[];
const shareDraft=shareVariants.length?{...shareVariants[0],id:'share-cookie-config',name:'Kaşıkta Aşk',price:shareVariants.find(p=>p.id==='share-cookie-medium-classic')?.price||69000,image:shareVariants[0].image,insideImage:shareVariants[0].insideImage}:null;
const cupVariants=data?.products.filter(p=>p.id.startsWith('cup-cookie-'))||[];
const cupDraft=cupVariants.length?{...cupVariants[0],id:'cup-cookie-config',name:'Bir Bardak Aşk',price:cupVariants.find(p=>p.id==='cup-cookie-medium-classic')?.price||35000,image:cupVariants[0].image,insideImage:cupVariants[0].insideImage}:null;
const visibleProducts=[...(data?.products.filter(p=>!p.id.startsWith('share-cookie-')&&!p.id.startsWith('cup-cookie-'))||[]),...(shareDraft?[shareDraft as Product]:[]),...(cupDraft?[cupDraft as Product]:[])];
async function copyOrder(o:Order){try{await navigator.clipboard.writeText(orderSummary(o));setManualCopy(false);toast.success('Sipariş özeti kopyalandı');}catch{setManualCopy(true);toast.info('Özeti aşağıdaki alandan seçip kopyalayabilirsiniz.');}}
function openOrder(o:Order){if(order&&!allowLeave(orderDirty))return;setManualCopy(false);const schedule=localSchedule(o.confirmedAt);const amount=o.deliveryFeePending?'':String(o.deliveryFee/100);setSaved(s=>({...s,schedule,delivery:amount}));setConfirmed(schedule);setScheduleExpected(o.confirmedAt||'');setStatusDraft(orderStatus(o.status));setStatusExpected(orderStatus(o.status));setOrder(o);setDeliveryAmount(amount);}

const editingProductFamily = product?.id === 'share-cookie-config' || product?.id === 'cup-cookie-config';
const group = mainSection(tab);
const pendingOrders = data?.orders.filter(o => !o.demo && orderStatus(o.status) === 'Onay bekliyor').length ?? 0;
const productQuery = productSearch.trim().toLocaleLowerCase('tr');
const matchingProducts = visibleProducts.filter(p => `${p.name} ${p.category}`.toLocaleLowerCase('tr').includes(productQuery));
const sortableProductIds = visibleProducts.filter(p => p.id !== 'share-cookie-config' && p.id !== 'cup-cookie-config').map(p => p.id);

return (
  <div className="admin" onInvalidCapture={e => {
    for (let el = (e.target as Element).parentElement; el; el = el.parentElement) {
      if (el instanceof HTMLDetailsElement) el.open = true;
    }
  }}>
    <Toaster theme="light" position="top-center"/>
    <header className="admin-header">
      <Link className="wordmark" href="/panel" aria-label="Pink Rose yönetim paneli">Pink Rose<span>YÖNETİM PANELİ</span></Link>
      <Link className="outline-button" href="/" target="_blank" rel="noreferrer"><Store size={16}/>Siteyi aç</Link>
      <form action="/api/auth/logout" method="post" onSubmit={e => { if (!allowLeave()) e.preventDefault(); }}>
        <button type="submit" className="outline-button">Çıkış</button>
      </form>
    </header>
    <main className="admin-main">
      <div className="admin-title">
        <h1>Yönetim paneli</h1>
        {data?.settings.ordersPaused && <span className="admin-mode">Sipariş alımı duraklatıldı</span>}
        {data?.settings.demo && !data.settings.ordersPaused && <span className="admin-mode">Deneme modu</span>}
      </div>
      {error && <div className="notice admin-error" role="alert">{error}<button type="button" className="outline-button" onClick={refresh}>Tekrar dene</button></div>}
      {!data && !error && <p role="status">Panel yükleniyor…</p>}
      {data && (
        <Tabs value={group} onValueChange={changeTab} activationMode="manual">
          <TabsList className="admin-tabs" aria-label="Panel bölümleri">
            {panelGroups.map(({value,label,icon: Icon}) => (
              <TabsTrigger value={value} key={value}>
                <Icon aria-hidden="true"/>{label}
                {value === 'orders' && pendingOrders > 0 && <span className="order-count" aria-label={pendingOrders + ' onay bekleyen sipariş'}>{pendingOrders}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="overview">
            <Tabs value={tab} onValueChange={changeTab} activationMode="manual">
              <PanelTabs label="Günlük işler" items={ [['overview','İş listesi'],['calendar','Takvim ve kapasite']] }/>
              <TabsContent value="overview">
                <DailyWork orders={data.orders} updatedAt={updatedAt} onOpen={openOrder} onOrders={() => {
                  setSearch(''); setStatusFilter('Tümü'); setModeFilter('Canlı'); setDeliveryFilter('Tümü'); changeTab('orders');
                }}/>
                <details className="admin-details">
                  <summary>Teslimat planı ve üretim özeti</summary>
                  <OrderPlanner orders={data.orders} onOpen={openOrder}/>
                </details>
              </TabsContent>
              <TabsContent value="calendar">
                {data.calendar ? <CalendarManagement key={updatedAt} calendar={data.calendar} busy={busy} save={save} onDirty={setCalendarDirty}/> : <p>Takvim bilgisi yüklenemedi. <button type="button" className="text-link" onClick={refresh}>Yenile</button></p>}
              </TabsContent>
            </Tabs>
          </TabsContent>
          <TabsContent value="products">
            <Tabs value={tab} onValueChange={changeTab} activationMode="manual">
              <PanelTabs label="Ürün yönetimi" items={ [['products','Ürün listesi'],['packages','Paket fiyatları'],['categories','Kategoriler']] }/>
              <TabsContent value="products">
                <div className="panel-heading">
                  <h2>Ürünler <small>{visibleProducts.length} ürün</small></h2>
                  <button type="button" className="button" disabled={busy} onClick={() => editProduct({...freshProduct,category:data.categories[0]||'Kurabiyeler'})}><Plus size={18}/>Yeni ürün</button>
                </div>
                <label className="admin-search">Ürün ara
                  <input type="search" placeholder="Ürün adı veya kategori" value={productSearch} onChange={e => setProductSearch(e.target.value)}/>
                </label>
                {matchingProducts.length === 0 && <p className="admin-empty" role="status">{productQuery ? 'Aramanızla eşleşen ürün yok.' : 'Henüz ürün eklenmedi.'}</p>}
                <ul className="admin-records" aria-label="Ürünler">
                  {matchingProducts.map(p => {
                    const index = sortableProductIds.indexOf(p.id);
                    const family = p.id === 'share-cookie-config' ? shareVariants : p.id === 'cup-cookie-config' ? cupVariants : [];
                    const prices = [...new Set(family.map(variant => variant.price))].sort((a,b) => a-b);
                    const price = prices.length > 1 ? money(prices[0])+' – '+money(prices[prices.length-1]) : money(prices[0] ?? p.price);
                    const reorder = (direction: -1 | 1) => save('product-order', {ids:moveProduct(sortableProductIds,p.id,direction),expected:sortableProductIds});
                    return (
                      <li className="admin-record admin-product" key={p.id}>
                        <div className="table-product">
                          {p.image ? <img src={p.image} alt="" loading="lazy"/> : <div className="mini-initial">{p.name[0]}</div>}
                          <div><b>{p.name}</b><small>{p.category}</small></div>
                        </div>
                        <div className="admin-record-meta">
                          <strong>{price}</strong>
                          <span className="admin-record-status" data-tone={!p.active ? 'muted' : p.stock ? 'available' : 'attention'}>
                            {!p.active ? 'Gizli' : p.stock ? 'Stokta' : 'Tükendi'}
                          </span>
                        </div>
                        <div className="admin-record-actions">
                          {index >= 0 && !productQuery && (
                            <div className={plannerStyles.sortButtons} aria-label="Ürün sırası">
                              <button type="button" aria-label={p.name+' yukarı taşı'} disabled={busy||index===0} onClick={() => reorder(-1)}>↑</button>
                              <button type="button" aria-label={p.name+' aşağı taşı'} disabled={busy||index===sortableProductIds.length-1} onClick={() => reorder(1)}>↓</button>
                            </div>
                          )}
                          <button type="button" className="outline-button" disabled={busy} aria-label={p.name+' ürününü düzenle'} onClick={() => {
                            if (p.id === 'share-cookie-config') editShareProduct();
                            else if (p.id === 'cup-cookie-config') editCupProduct();
                            else editProduct({...p});
                          }}>Düzenle</button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </TabsContent>
<TabsContent value="packages">
<form className="settings-form" onSubmit={async e=>{e.preventDefault();await save('packages',{packages:data.packages,bulkPricing:data.bulkPricing});}}>
<h2>Adet bazlı fiyatlandırma</h2>
<p className="small-note">Kutuya dahil kurabiyelerin birim fiyatı seçilen adede göre hesaplanır.</p>
{(data.bulkPricing.tiers||[{minQty:2,unitPrice:18000},{minQty:4,unitPrice:17000},{minQty:6,unitPrice:16500},{minQty:8,unitPrice:16000}]).map((tier,i)=>{
 const tierLabel=['2–3 adet','4–5 adet','6–7 adet','8 adet'][i];
 return <label key={tier.minQty}>{tierLabel} birim fiyatı (TL)
 <input type="number" min="0.01" max="100000" step="0.01" required value={tier.unitPrice/100} onChange={e=>{
  const current=data.bulkPricing.tiers||[{minQty:2,unitPrice:18000},{minQty:4,unitPrice:17000},{minQty:6,unitPrice:16500},{minQty:8,unitPrice:16000}];
  const tiers=current.map((v,j)=>j===i?{...v,unitPrice:Math.round(Number(e.target.value)*100)}:v);
  setData({...data,bulkPricing:{...data.bulkPricing,minQty:2,unitPrice:tiers[0].unitPrice,tiers}});
 }}/>
 </label>;
})}
<label>8 adet üzerindeki her ek kurabiye (TL)
<input type="number" min="0.01" max="100000" step="0.01" required value={(data.bulkPricing.extraUnitPrice??15000)/100} onChange={e=>setData({...data,bulkPricing:{...data.bulkPricing,extraUnitPrice:Math.round(Number(e.target.value)*100)}})}/>
</label>
<p className="small-note">Kutu toplamları birim fiyatlara göre hesaplanır.</p>
<details className="admin-details"><summary>Paket toplamları ve İngilizce adları</summary>{data.packages.map((p,i)=><div key={p.qty}>
<p><b>{p.name}</b> · {money(bulkPackagePrice(p.qty,data.bulkPricing))}</p>
<label>Paket adı — English
<input lang="en" maxLength={100} placeholder="Boş bırakırsanız mevcut çeviri kullanılır." value={p.english?.name||''} onChange={e=>{
 const packages=data.packages.map((v,j)=>j===i?{...v,english:{...v.english,name:e.target.value}}:v);
 setData({...data,packages});
}}/>
</label>
</div>)}</details>
<button className="button" disabled={busy}>Fiyatları kaydet</button>
</form>
</TabsContent>
<TabsContent value="categories"><div className="panel-heading"><h2>Kategoriler</h2></div><form className="category-form" onSubmit={async e=>{e.preventDefault();if(await save('categories',[...data.categories,category]))setCategory('');}}><label className="sr-only" htmlFor="category">Yeni kategori</label><input id="category" placeholder="Kategori adı" value={category} onChange={e=>setCategory(e.target.value)} required maxLength={100}/><button className="button" disabled={busy}>Kategori ekle</button></form><div className="category-tags">{data.categories.map(c=><span key={c}>{c}</span>)}</div></TabsContent>
</Tabs></TabsContent>

          <TabsContent value="orders">
            <div className="panel-heading">
              <h2>Siparişler</h2><button type="button" className="outline-button" disabled={busy} onClick={refresh}>Yenile</button>
            </div>
            <div className="order-filters">
              <label>Sipariş ara<input type="search" placeholder="Ad, telefon veya sipariş numarası" value={search} onChange={e => setSearch(e.target.value)}/></label>
              <label>Durum<Choice value={statusFilter} onChange={setStatusFilter} values={['Tümü',...statuses]}/></label>
              <label>Tür<Choice value={modeFilter} onChange={setModeFilter} values={['Canlı','Deneme','Tümü']}/></label>
              <label>Teslimat<Choice value={deliveryFilter} onChange={setDeliveryFilter} values={['Tümü','Gel-al','Manisa','İzmir']}/></label>
              {(search || statusFilter !== 'Tümü' || modeFilter !== 'Canlı' || deliveryFilter !== 'Tümü') &&
                <button type="button" className="outline-button" onClick={() => {
                  setSearch(''); setStatusFilter('Tümü'); setModeFilter('Canlı'); setDeliveryFilter('Tümü');
                }}>Filtreleri sıfırla</button>}
            </div>
            {visibleOrders.length === 0 && <p className="admin-empty" role="status">{data.orders.length ? 'Bu filtrelerle eşleşen sipariş yok.' : 'Henüz sipariş yok.'}</p>}
            <ul className="admin-records" aria-label="Siparişler">
              {visibleOrders.map(o => (
                <li className="admin-record admin-order" key={o.id}>
                  <div className="admin-order-identity">
                    <b>{o.number}</b>{o.demo && <span className="admin-record-status" data-tone="muted">Deneme</span>}
                    <span>{o.customer}</span>
                    <small>{new Date(o.created).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}</small>
                  </div>
                  <div className="admin-record-meta">
                    <strong>{money(o.total)}</strong>
                    {o.deliveryFeePending && <small>Teslimat hariç</small>}
                    <span>{o.type}{o.city && ' · '+o.city}</span>
                    <small>{scheduleLabel(o.confirmedAt)||'Kesin tarih atanmadı'}</small>
                  </div>
                  <div className="admin-record-actions">
                    <span className="admin-record-status" data-tone={orderStatus(o.status) === 'Onay bekliyor' ? 'attention' : undefined}>{orderStatus(o.status)}</span>
                    <button type="button" className="outline-button" aria-label={o.number+' sipariş ayrıntıları'} onClick={() => openOrder(o)}>Ayrıntılar</button>
                  </div>
                </li>
              ))}
            </ul>
            {data.orders.length > 0 && <p className="small-note" aria-live="polite">{visibleOrders.length} / {data.orders.length} sipariş · Son 500 kayıt</p>}
          </TabsContent>

          <TabsContent value="settings">
            <Tabs value={tab} onValueChange={changeTab} activationMode="manual">
              <PanelTabs label="Site yönetimi" items={ [['settings','Genel ayarlar'],['notices','Duyurular'],['campaigns','Kampanyalar'],['experience','Yorumlar ve talepler']] }/>
<TabsContent value="settings">{settings&&<> <div className="panel-heading"><h2>Site ayarları</h2></div><form className="settings-form" onSubmit={async e=>{e.preventDefault();await save('settings',settings);}}><details className="hero-settings admin-details"><summary>Ana sayfa görseli</summary><p className="small-note">İlk bölümde gösterilecek görseli seçin. Kaydettikten sonra ana sayfada görünür.</p><label>Görsel türü<Select value={settings.heroMode||'collection'} onValueChange={value=>setSettings({...settings,heroMode:value as Settings['heroMode']})}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="collection">Üç ürünlü seçki</SelectItem><SelectItem value="product">Tek ürün fotoğrafı</SelectItem><SelectItem value="custom">Özel görsel</SelectItem></SelectContent></Select></label>{(settings.heroMode||'collection')==='collection'&&<><p className="small-note">En fazla üç farklı ürün seçin. Sıraları buradaki seçim sırasına göre belirlenir.</p>{[0,1,2].map(index=><label key={index}>{index+1}. ürün<Select value={heroIds[index]||'none'} onValueChange={value=>{const ids=[...heroIds];ids[index]=value==='none'?'':value;setSettings({...settings,heroProductIds:ids.filter(Boolean)});}}><SelectTrigger><SelectValue placeholder="Ürün seçin"/></SelectTrigger><SelectContent><SelectItem value="none">Boş bırak</SelectItem>{data.products.filter(p=>p.active&&heroImagePath(p.image)).map(p=><SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></label>)}</>}{settings.heroMode==='product'&&<label>Ana sayfada gösterilecek ürün<Select value={settings.heroProductId||'none'} onValueChange={value=>setSettings({...settings,heroProductId:value==='none'?'':value})}><SelectTrigger><SelectValue placeholder="Ürün seçin"/></SelectTrigger><SelectContent><SelectItem value="none">Ürün seçin</SelectItem>{data.products.filter(p=>p.active&&heroImagePath(p.image)).map(p=><SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></label>}{settings.heroMode==='custom'&&<><label>Özel ana sayfa görseli<input type="file" accept="image/*,.heic,.heif" disabled={upload||busy} onChange={e=>heroPhoto(e.target.files?.[0])}/><small>Büyük fotoğraflar yükleme için küçültülür. Dikey veya kare görseller uygundur.</small></label>{upload&&<p role="status">Görsel yükleniyor…</p>}<label>Görsel açıklaması<input maxLength={200} value={settings.heroAlt||''} onChange={e=>setSettings({...settings,heroAlt:e.target.value})} placeholder="Örn. Pink Rose kurabiye seçkisi"/><small>Ekran okuyucu kullanan ziyaretçiler için fotoğrafı kısaca anlatın.</small></label>{settings.heroImage&&<button type="button" className="outline-button" onClick={()=>setSettings({...settings,heroImage:''})}>Seçilen özel görseli kaldır</button>}</>}<div className="hero-settings-preview"><HeroVisual settings={settings} products={data.products}/></div><p className="small-note">Vitrinden kaldırılan ürünler ilk görselde gösterilmez. Seçilen ürün artık uygun değilse mevcut ürün seçkisi kullanılır.</p></details><details className="admin-details" open><summary>İletişim ve teslimat</summary><label className="switch-row">Yeni sipariş alımını geçici durdur<Switch checked={!!settings.ordersPaused} onCheckedChange={v=>setSettings({...settings,ordersPaused:v})}/></label><p className="small-note">Durdurduğunuzda menü görüntülenebilir; yeni canlı ve deneme siparişleri alınmaz. Mevcut siparişler korunur.</p><label>Mola mesajı<textarea maxLength={500} value={settings.pauseMessage||''} placeholder="Şu an yeni sipariş alamıyoruz. Lütfen daha sonra tekrar deneyin." onChange={e=>setSettings({...settings,pauseMessage:e.target.value})}/></label><label className="switch-row">Canlı sipariş taleplerini aç<Switch checked={!settings.demo} onCheckedChange={v=>setSettings({...settings,demo:!v})}/></label><p className="small-note">{settings.demo?'Deneme modu açık.':'Canlı talepler panele kaydedilir. Müşterinin WhatsApp üzerinden onay istemesi gerekir; çevrim içi ödeme alınmaz.'}</p><label>WhatsApp numarası<input value={settings.whatsapp} onChange={e=>setSettings({...settings,whatsapp:e.target.value})} placeholder="905xxxxxxxxx" type="tel"/><small>90 ile başlayan numara girildiğinde WhatsApp düğmesi açılır.</small></label><label>Instagram bağlantısı<input type="url" value={settings.instagram} onChange={e=>setSettings({...settings,instagram:e.target.value})}/></label><label>Teslimat açıklaması<textarea value={settings.deliveryText} onChange={e=>setSettings({...settings,deliveryText:e.target.value})}/></label><label className="switch-row">Teslimat ücreti adrese göre netleşir<Switch checked={!!settings.deliveryQuoted} onCheckedChange={v=>setSettings({...settings,deliveryQuoted:v})}/></label>{settings.deliveryQuoted?<p className="small-note">Gel-al ücretsiz. Manisa ve İzmir teslimatları ücretli; tutar sipariş onayında belirlenir.</p>:<label>Teslimat bedeli (TL)<input type="number" min="0" step="0.01" value={settings.deliveryFee/100} onChange={e=>setSettings({...settings,deliveryFee:Math.round(Number(e.target.value)*100)})}/></label>}</details><details className="admin-details"><summary>Sipariş ve kurabiye bilgileri</summary><label>Ödeme bilgileri bağlantısı<input type="url" maxLength={500} value={settings.paymentUrl||''} placeholder="https://dokunuver.com.tr/i/…" onChange={e=>setSettings({...settings,paymentUrl:e.target.value})}/><small>Sipariş detayından hazırlanan ödeme mesajına eklenir.</small></label><label>Ödeme ve hazırlık talimatı<textarea maxLength={1000} value={settings.paymentText||''} onChange={e=>setSettings({...settings,paymentText:e.target.value})}/></label><label>Minimum hazırlık süresi (gün)<input type="number" min="0" max="30" step="1" required value={settings.leadDays??2} onChange={e=>setSettings({...settings,leadDays:Number(e.target.value)})}/><small>Takvimde bugün dahil bu süre dolmadan tarih seçilemez. Tarih tercihi WhatsApp üzerinden ayrıca onaylanır.</small></label><label>Hazırlık ve ön sipariş bilgisi<textarea maxLength={500} value={settings.preparationText||''} onChange={e=>setSettings({...settings,preparationText:e.target.value})}/></label><label>Kurabiyeler için genel saklama bilgisi<textarea maxLength={1000} value={settings.storageInfo||''} onChange={e=>setSettings({...settings,storageInfo:e.target.value})}/></label><label>Kurabiyeler için genel ısıtma bilgisi<textarea maxLength={1000} value={settings.heatingInfo||''} onChange={e=>setSettings({...settings,heatingInfo:e.target.value})}/></label><p className="small-note">Ürüne özel bir talimat yazıldığında genel metnin yerine gösterilir. Raf ömrü ve saklama talimatını dolgunun tarifine göre belirleyin; ısıtma süresini kendi ürününüzde kontrol edin.</p></details><details className="admin-details"><summary>Gel-al bilgileri</summary><p className="small-note">Doldurduğunuz bilgiler sitede müşterilere gösterilir.</p><label>Teslim alma adresi<textarea maxLength={500} value={settings.pickupAddress||''} onChange={e=>setSettings({...settings,pickupAddress:e.target.value})}/></label><label>Gel-al saatleri<input maxLength={300} placeholder="Örn. randevu ile teslim" value={settings.pickupHours||''} onChange={e=>setSettings({...settings,pickupHours:e.target.value})}/></label><label>Harita bağlantısı<input type="url" maxLength={1000} placeholder="https://…" value={settings.pickupMapUrl||''} onChange={e=>setSettings({...settings,pickupMapUrl:e.target.value})}/></label></details><details className="english-fields admin-details"><summary>İngilizce site metinleri</summary><p className="small-note">Mevcut standart metinlerin İngilizcesi hazırdır. Türkçe metni değiştirirseniz İngilizcesini de buraya yazın. Boş alanlarda mevcut çeviri veya Türkçe metin gösterilir.</p>{(['deliveryText','pauseMessage','preparationText','paymentText','storageInfo','heatingInfo','pickupHours','pickupAddress'] as const).map((key,i)=><label key={key}>{['Teslimat','Mola mesajı','Ön sipariş','Ödeme','Saklama','Isıtma','Gel-al saatleri','Gel-al adresi'][i]} — English<textarea lang="en" maxLength={1000} value={settings.english?.[key]||''} onChange={e=>setSettings({...settings,english:{...settings.english,[key]:e.target.value}})}/></label>)}</details><button className="button" disabled={busy||upload}>Ayarları kaydet</button></form></>}</TabsContent>
<TabsContent value="notices">
  <NoticeEditor catalog={data} draft={noticeDraft} onChange={setNoticeDraft} busy={busy}
    onSave={items=>save('home-notices',{items})}/>
</TabsContent>
<TabsContent value="campaigns"><div className="panel-heading"><h2>Kampanyalar</h2><button className="button" onClick={()=>editCampaign({...freshCampaign})}><Plus size={18}/>Yeni kampanya</button></div>{data.campaigns.length===0?<div className="panel-empty"><Megaphone size={32}/><h3>İlk kampanyanızı hazırlayın.</h3><p>Kampanya fiyatlarını ve tarihlerini belirleyin.</p></div>:data.campaigns.map(c=><div className="campaign-row" key={c.id}><div><h3>{c.title}</h3><p>{c.text}</p><small>{c.slug?'/kampanya/'+c.slug+' · ':''}{c.pricing?'Sabit fiyatlı · ':''}{c.active?'Aktif':'Pasif'}</small></div><button className="outline-button" onClick={()=>editCampaign({...c})}>Düzenle</button></div>)}</TabsContent>
<TabsContent value="experience">
  <div className="panel-heading"><h2>Yorumlar ve talepler</h2><button type="button" className="outline-button" disabled={busy} onClick={refresh}>Yenile</button></div>
  {data.shop && <ShopManagement catalog={data} orders={data.orders} shop={data.shop} busy={busy} save={save}/>}
</TabsContent>
</Tabs></TabsContent>
</Tabs>)}
</main>
<Dialog open={!!product} onOpenChange={o=>{if(!o&&!busy&&!upload&&allowLeave(productDirty))setProduct(null);}}><DialogContent className="edit-dialog admin-dialog panel-product-dialog" onOpenAutoFocus={e => {
    e.preventDefault();
    productTitle.current?.focus({preventScroll:true});
  }}>
  <DialogTitle ref={productTitle} tabIndex={-1}>{product?.id ? product.name : 'Yeni ürün'}</DialogTitle>
  <DialogDescription>Fiyat, stok ve fotoğraf değişikliklerini kaydedin.</DialogDescription>{product&&<form id="panel-product-form" className="edit-form panel-product-form" onSubmit={async e=>{e.preventDefault();if(product.id==='share-cookie-config'?await saveShareProduct(product as ShareProductDraft):product.id==='cup-cookie-config'?await saveCupProduct(product as CupProductDraft):await save('product',product))setProduct(null);}}><fieldset className="panel-product-fields" disabled={busy}><label>Ürün adı<input value={product.name} onChange={e=>setProduct({...product,name:e.target.value})} required maxLength={100} readOnly={product.id==='share-cookie-config'||product.id==='cup-cookie-config'}/></label>{product.id!=='share-cookie-config'&&product.id!=='cup-cookie-config'&&<label>Kategori<Choice value={product.category} onChange={v=>setProduct({...product,category:v})} values={data?.categories||[]}/></label>}<div className="admin-switches">{(['stock','active'] as const).map((field,index)=>{
     const label = ['Stokta mevcut', 'Vitrinde göster'][index];
     return <label className="switch-row panel-product-switch" key={field}>{label}<Switch aria-label={label} checked={product[field]} disabled={busy} onCheckedChange={checked=>setProduct(current=>current?{...current,[field]:checked}:current)}/></label>;
   })}</div>{editingProductFamily&&<ProductPhotos image={product.image} insideImage={product.insideImage} disabled={busy||upload} onPhoto={photo}/>}{product.id==='cup-cookie-config'?<section className="shop-admin-card"><h3>Boyut ve lezzet seçenekleri</h3><p className="small-note">Her seçenek kendi fiyat, gramaj ve kalori bilgisine sahiptir. İki fotoğraf tüm seçeneklerde ortak kullanılır.</p>{(['medium-classic','medium-cocoa','large-classic','large-cocoa'] as const).map((key)=>{const label=key.startsWith('medium')?'Orta Boy':'Büyük Boy';const flavour=key.endsWith('classic')?'Klasik':'Kakaolu';const draft=product as CupProductDraft;return <div className="shop-admin-card" key={key}><h4>{label} · {flavour}</h4><div className="form-columns"><PanelPrice label="Fiyat (TL)" disabled={busy} value={draft.variantPrices[key]} onChange={value=>setProduct({...product,variantPrices:{...draft.variantPrices,[key]:value}} as CupProductDraft)}/><label>Gramaj<input value={draft.variantWeights[key]} maxLength={50} placeholder="Örn. 250–300 g" onChange={e=>setProduct({...product,variantWeights:{...draft.variantWeights,[key]:e.target.value}} as CupProductDraft)}/></label></div><label>Kalori (kcal)<input type="number" min="1" max="10000" step="1" value={draft.variantCalories[key]??''} onChange={e=>setProduct({...product,variantCalories:{...draft.variantCalories,[key]:e.target.value===''?null:Number(e.target.value)}} as CupProductDraft)}/></label></div>;})}</section>:product.id==='share-cookie-config'?<section className="shop-admin-card"><h3>Boyuta göre fiyatlar</h3><p className="small-note">Bu fiyatlar üç lezzet seçeneğinin tamamına uygulanır.</p><div className="form-columns"><PanelPrice label="Orta · 480–600 g (TL)" disabled={busy} value={(product as ShareProductDraft).variantPrices.medium} onChange={value=>setProduct({...product,variantPrices:{...(product as ShareProductDraft).variantPrices,medium:value}} as ShareProductDraft)}/><PanelPrice label="Büyük · 1.000–1.200 g (TL)" disabled={busy} value={(product as ShareProductDraft).variantPrices.large} onChange={value=>setProduct({...product,variantPrices:{...(product as ShareProductDraft).variantPrices,large:value}} as ShareProductDraft)}/></div><div className="form-columns"><label>Orta · gramaj<input value={(product as ShareProductDraft).variantWeights.medium} maxLength={50} placeholder="480–600 g" onChange={e=>setProduct({...product,variantWeights:{...(product as ShareProductDraft).variantWeights,medium:e.target.value}} as ShareProductDraft)}/></label><label>Büyük · gramaj<input value={(product as ShareProductDraft).variantWeights.large} maxLength={50} placeholder="1.000–1.200 g" onChange={e=>setProduct({...product,variantWeights:{...(product as ShareProductDraft).variantWeights,large:e.target.value}} as ShareProductDraft)}/></label></div><div className="form-columns"><label>Orta · kalori (kcal)<input type="number" min="1" max="10000" step="1" value={(product as ShareProductDraft).variantCalories.medium??''} onChange={e=>setProduct({...product,variantCalories:{...(product as ShareProductDraft).variantCalories,medium:e.target.value===''?null:Number(e.target.value)}} as ShareProductDraft)}/></label><label>Büyük · kalori (kcal)<input type="number" min="1" max="10000" step="1" value={(product as ShareProductDraft).variantCalories.large??''} onChange={e=>setProduct({...product,variantCalories:{...(product as ShareProductDraft).variantCalories,large:e.target.value===''?null:Number(e.target.value)}} as ShareProductDraft)}/></label></div><p className="small-note">Gramaj ve kalori değerleri boyuta göre üç lezzet seçeneğinin tamamına uygulanır. Kaloriyi boş bırakırsanız sitede gösterilmez.</p><p className="small-note">Klasik, Beyaz Çikolatalı ve Mix lezzetleri bu boyut fiyatlarını kullanır.</p></section>:<div className="form-columns"><PanelPrice label="Fiyat (TL)" value={product.price} disabled={busy} onChange={price=>setProduct({...product,price})}/><PanelPrice label="Eski fiyat (TL)" value={product.oldPrice} minimum={0} disabled={busy} onChange={oldPrice=>setProduct({...product,oldPrice})}/></div>}{!editingProductFamily&&<ProductPhotos image={product.image} insideImage={product.insideImage} disabled={busy||upload} onPhoto={photo}/>}{!editingProductFamily&&<><details className="admin-details"><summary>Açıklama, içerik ve besin bilgileri</summary>{product.id!=='share-cookie-config'&&product.id!=='cup-cookie-config'&&<><label>Açıklama<textarea value={product.description} onChange={e=>setProduct({...product,description:e.target.value})} maxLength={1000}/></label><label>Kısa lezzet etiketleri<input maxLength={120} placeholder="Örn. Bitter çikolata · Vişne" value={product.flavourNotes||''} onChange={e=>setProduct({...product,flavourNotes:e.target.value})}/><small>Ürün kartında ve kutu seçiminde gösterilir. Alerjen beyanı yerine geçmez.</small></label><label>Lezzet içeriği<textarea value={product.ingredients} onChange={e=>setProduct({...product,ingredients:e.target.value})} maxLength={1000}/></label><label>Alerjenler<textarea value={product.allergens} onChange={e=>setProduct({...product,allergens:e.target.value})} maxLength={1000}/></label><label>Ürüne özel saklama bilgisi<textarea maxLength={1000} value={product.storageInfo||''} placeholder="Boş bırakırsanız kurabiyelerin genel saklama bilgisi gösterilir." onChange={e=>setProduct({...product,storageInfo:e.target.value})}/></label><label>Ürüne özel ısıtma bilgisi<textarea maxLength={1000} value={product.heatingInfo||''} placeholder="Boş bırakırsanız kurabiyelerin genel ısıtma bilgisi gösterilir." onChange={e=>setProduct({...product,heatingInfo:e.target.value})}/></label><details className="english-fields"><summary>İngilizce ürün metinleri</summary><p className="small-note">Ürün isimlerini Türkçe bırakabilirsiniz. Yeni veya değişen açıklamalar için İngilizce metinleri girin.</p>{(['name','category','description','ingredients','allergens','storageInfo','heatingInfo','flavourNotes'] as const).map((key,i)=><label key={key}>{['Ürün adı','Kategori','Açıklama','İçerik','Alerjenler','Saklama','Isıtma','Kısa lezzet etiketleri'][i]} — English<textarea lang="en" maxLength={1000} value={product.english?.[key]||''} onChange={e=>setProduct({...product,english:{...product.english,[key]:e.target.value}})}/></label>)}</details></>}{product.id!=='share-cookie-config'&&product.id!=='cup-cookie-config'&&<><label>Yaklaşık enerji (kcal / adet)<input type="number" min="1" max="10000" step="1" value={product.calories??''} onChange={e=>setProduct({...product,calories:e.target.value===''?null:Number(e.target.value)})}/></label><p className="small-note">Bir adet için tariften hesaplanan değer. Sitede en yakın 10 kcal’a yuvarlanır. Boş bırakırsanız kalori gösterilmez.</p></>}{product.id!=='cup-cookie-config'&&<label>Gramaj<input value={product.weight||''} placeholder="120–150 g" maxLength={50} onChange={e=>setProduct({...product,weight:e.target.value})}/></label>}</details><details className="admin-details"><summary>Vitrin ve sipariş seçenekleri</summary>{product.id!=='share-cookie-config'&&product.id!=='cup-cookie-config'&&<label className="switch-row">Kutu paketlerine dahil<Switch checked={boxEligible(product)} onCheckedChange={v=>setProduct({...product,boxEligible:v})}/></label>}<label className="switch-row">Yeni ürün rozeti<Switch checked={!!product.isNew} onCheckedChange={v=>setProduct({...product,isNew:v})}/></label><label>Son sipariş tarihi (isteğe bağlı)<input type="date" value={product.lastOrderDate||''} onChange={e=>setProduct({...product,lastOrderDate:e.target.value})}/><small>Türkiye saatine göre bu tarih dahil sipariş alınır. Ertesi gün stok açık olsa da yeni siparişe kapanır. Yeniden açmak için tarihi temizleyin veya ileri alın.</small></label><label className="switch-row">Bu sezonun lezzeti<Switch checked={!!product.seasonal} onCheckedChange={v=>setProduct({...product,seasonal:v})}/></label><label className="switch-row">Pink Rose seçkisi<Switch checked={product.featured} onCheckedChange={v=>setProduct({...product,featured:v})}/></label></details></>}</fieldset></form>}
    <div className="panel-product-actions">
      <button type="submit" form="panel-product-form" className="button" disabled={busy||upload||!productDirty}>
        {busy ? 'Kaydediliyor…' : upload ? 'Fotoğraf yükleniyor…' : 'Ürünü kaydet'}
      </button>
    </div>
  </DialogContent>
</Dialog>
<Dialog open={!!campaign} onOpenChange={o=>{if(!o&&!busy&&allowLeave(campaignDirty))setCampaign(null);}}><DialogContent className="edit-dialog admin-dialog"><DialogTitle>Kampanya</DialogTitle><DialogDescription>Bu kampanya yalnızca kendi bağlantısı üzerinden açılır; ana vitrinde otomatik yayımlanmaz.</DialogDescription>{campaign&&<form className="edit-form" onSubmit={async e=>{e.preventDefault();if(await save('campaign',campaign))setCampaign(null);}}><label>Başlık<input value={campaign.title} onChange={e=>setCampaign({...campaign,title:e.target.value})} required/></label><label>Metin<textarea value={campaign.text} onChange={e=>setCampaign({...campaign,text:e.target.value})}/></label><label>Kampanya bağlantı adı (slug)<input value={campaign.slug||''} onChange={e=>setCampaign({...campaign,slug:e.target.value})} placeholder="ornek-kampanya"/></label><label>Kampanya ürün grubu<Choice value={campaign.targetGroup||'cookies'} onChange={v=>setCampaign({...campaign,targetGroup:v as Campaign['targetGroup']})} values={['cookies','sharing-cookie']}/><small>“cookies” kurabiyeleri, “sharing-cookie” Kaşıkta Aşk seçeneklerini kapsar.</small></label><section className="edit-form"><h3>Sabit kampanya fiyatları</h3><p className="small-note">Tüm tutarlar TL olarak girilir. Kaydederken kuruşa çevrilir.</p><label>Tekli / ek ürün fiyatı (TL)<input type="number" min="0.01" step="0.01" value={((campaign.pricing?.singleItemPrice??15000)/100).toFixed(2)} onChange={e=>setCampaign({...campaign,pricing:{...(campaign.pricing||{singleItemPrice:15000,eventUnitPrice:12500,eventMinQty:8,packages:[{qty:2,price:30000},{qty:4,price:60000},{qty:6,price:80000},{qty:8,price:100000}]}),singleItemPrice:Math.round(Number(e.target.value)*100)}})}/></label>{([2,4,6,8] as const).map(qty=><label key={qty}>{qty} adet paket fiyatı (TL)<input type="number" min="0.01" step="0.01" value={(((campaign.pricing?.packages||[{qty:2,price:30000},{qty:4,price:60000},{qty:6,price:80000},{qty:8,price:100000}]).find(p=>p.qty===qty)?.price||0)/100).toFixed(2)} onChange={e=>{const base=campaign.pricing||{singleItemPrice:15000,eventUnitPrice:12500,eventMinQty:8,packages:[{qty:2,price:30000},{qty:4,price:60000},{qty:6,price:80000},{qty:8,price:100000}]};setCampaign({...campaign,pricing:{...base,packages:base.packages.map(p=>p.qty===qty?{...p,price:Math.round(Number(e.target.value)*100)}:p)}})}}/></label>)}<label>Etkinlik siparişi birim fiyatı (TL)<input type="number" min="0.01" step="0.01" value={((campaign.pricing?.eventUnitPrice??12500)/100).toFixed(2)} onChange={e=>setCampaign({...campaign,pricing:{...(campaign.pricing||{singleItemPrice:15000,eventUnitPrice:12500,eventMinQty:8,packages:[{qty:2,price:30000},{qty:4,price:60000},{qty:6,price:80000},{qty:8,price:100000}]}),eventUnitPrice:Math.round(Number(e.target.value)*100)}})}/></label><label>Etkinlik siparişi minimum adet<input type="number" min="1" max="100" step="1" value={campaign.pricing?.eventMinQty??8} onChange={e=>setCampaign({...campaign,pricing:{...(campaign.pricing||{singleItemPrice:15000,eventUnitPrice:12500,eventMinQty:8,packages:[{qty:2,price:30000},{qty:4,price:60000},{qty:6,price:80000},{qty:8,price:100000}]}),eventMinQty:Number(e.target.value)}})}/></label></section><label>Başlangıç<input type="datetime-local" value={campaign.start?campaign.start.slice(0,16):''} onChange={e=>setCampaign({...campaign,start:e.target.value?e.target.value+':00+03:00':''})}/></label><label>Bitiş<input type="datetime-local" value={campaign.end?campaign.end.slice(0,16):''} onChange={e=>setCampaign({...campaign,end:e.target.value?e.target.value+':00+03:00':''})}/></label><label className="switch-row">Kampanya aktif<Switch checked={campaign.active} onCheckedChange={v=>setCampaign({...campaign,active:v})}/></label><p className="small-note">Tarihler Türkiye saatine göredir. Boş tarihler süre sınırı koymaz.</p><label>Kampanya başlığı — English<input lang="en" maxLength={100} value={campaign.english?.title||''} onChange={e=>setCampaign({...campaign,english:{...campaign.english,title:e.target.value}})}/></label><label>Kampanya açıklaması — English<textarea lang="en" maxLength={1000} value={campaign.english?.text||''} onChange={e=>setCampaign({...campaign,english:{...campaign.english,text:e.target.value}})}/></label><button className="button" disabled={busy}>Kampanyayı kaydet</button></form>}</DialogContent></Dialog>
<Dialog open={!!order} onOpenChange={o=>{if(!o&&!busy&&allowLeave(orderDirty))setOrder(null);}}><DialogContent className="edit-dialog admin-dialog"><DialogTitle>{selectedOrder?.number}</DialogTitle><DialogDescription>Sipariş ayrıntıları</DialogDescription>{selectedOrder&&<>
    <form className="panel-order-status" onSubmit={async e => {
      e.preventDefault();
      if (busy || statusDraft === statusExpected) return;
      if (await save('status', {id:selectedOrder.id, status:statusDraft, expected:statusExpected})) {
        setStatusExpected(statusDraft);
      }
    }}>
      <label>Sipariş durumu
        <select value={statusDraft} onChange={e => setStatusDraft(e.target.value)} disabled={busy}>
          {statuses.map(status => <option key={status} value={status}>{status}</option>)}
        </select>
      </label>
      <button type="submit" className="button" disabled={busy || statusDraft === statusExpected}>Durumu kaydet</button>
      {statusDraft !== statusExpected && <small role="status">Yeni durum kaydedilmeyi bekliyor.</small>}
    </form>
<p className="status">{selectedOrder.demo?'Deneme siparişi':'Canlı sipariş talebi'}</p><button className="outline-button" onClick={()=>copyOrder(selectedOrder)}>Sipariş özetini kopyala</button>{manualCopy&&<label>Sipariş özeti<textarea className="copy-summary" readOnly value={orderSummary(selectedOrder)} onFocus={e=>e.target.select()} aria-label="Kopyalanacak sipariş özeti"/></label>}{selectedOrder.campaign&&<section className="shop-admin-card"><h3>Kampanya özeti</h3><p>{selectedOrder.campaign.eventOrder?'Etkinlik siparişi':'Sabit paket kampanyası'} · {selectedOrder.campaign.quantity} adet</p><p>Normal toplam: <b>{money(selectedOrder.campaign.normalSubtotal)}</b></p><p>Kampanya indirimi: <b>{money(selectedOrder.campaign.savings)}</b></p><p>Ödenecek kampanya tutarı: <b>{money(selectedOrder.campaign.campaignTotal)}</b></p><ul>{selectedOrder.campaign.breakdown.map((v,i)=><li key={i}>{v.qty} adet · {v.label} · {money(v.lineTotal)}</li>)}</ul></section>}<p><b>{selectedOrder.customer}</b><br/>{selectedOrder.phone}</p>{customerChat&&<a className="button" href={customerChat} target="_blank" rel="noreferrer">Müşteriye WhatsApp’tan yaz</a>}{paymentChat&&!unsavedDelivery&&!unsavedSchedule&&!error&&!busy?<a className="outline-button" href={paymentChat} target="_blank" rel="noreferrer">Ödeme bilgilerini gönder</a>:<><button className="outline-button" disabled>Ödeme bilgilerini gönder</button><p className="small-note">{selectedOrder.demo?'Deneme siparişlerinde ödeme talep edilmez.':selectedOrder.deliveryFeePending?'Önce teslimat ücretini belirleyip kaydedin.':unsavedDelivery?'Önce değiştirdiğiniz teslimat ücretini kaydedin.':unsavedSchedule?'Önce değiştirdiğiniz kesin teslim zamanını kaydedin.':error?'Sipariş bilgilerini yenileyip tekrar deneyin.':!data?.settings.paymentUrl?'Ayarlar bölümünden ödeme bağlantısını ekleyin.':'Bu siparişin durumu veya telefon bilgisi ödeme mesajına uygun değil.'}</p></>}<p className="small-note">Mesajı WhatsApp’ta kontrol edip gönderin. Kesin tutar ve IBAN bilgilerini ilettikten sonra Ödeme bekleniyor seçin. Hesabınıza gelen parayı doğrulamadan hazırlığa başlamayın. Sipariş durumu otomatik değişmez.</p><p>{selectedOrder.type}{selectedOrder.city&&' · '+selectedOrder.city}</p><p><b>Müşterinin tarih / saat tercihi:</b> {selectedOrder.date||'Belirtilmedi'}</p><p><b>Kesin teslim zamanı:</b> {scheduleLabel(selectedOrder.confirmedAt)||'Henüz atanmadı'}</p><form className={plannerStyles.schedule} onSubmit={async e=>{e.preventDefault();if(await save('schedule',{id:selectedOrder.id,value:confirmed,expected:scheduleExpected})){setSaved(s=>({...s,schedule:confirmed}));setScheduleExpected(parseSchedule(confirmed));}}}><label>Onaylanan teslim tarihi ve saati<input type="datetime-local" value={confirmed} onChange={e=>setConfirmed(e.target.value)} disabled={busy}/></label><p>Türkiye saatine göre girin. WhatsApp’ta netleştirdiğiniz zamanı kaydedin; müşterinin tercihi korunur. Alanı boş bırakıp kaydetmek kesin zamanı kaldırır. Bu işlem ödeme veya sipariş durumunu değiştirmez.</p><button type="submit" className="button" disabled={busy||!unsavedSchedule}>{busy?'Kaydediliyor…':'Kesin teslim zamanını kaydet'}</button></form><p>{selectedOrder.address}</p>{selectedOrder.items.map(p=><div className="order-line" key={p.id}><span>{p.qty} × {p.name}</span><b>{money(p.price*p.qty)}</b></div>)}{selectedOrder.type==='Teslimat'&&<form className="settings-form" onSubmit={async e=>{e.preventDefault();if(deliveryAmount.trim()==='')return;await save('delivery',{id:selectedOrder.id,fee:Math.round(Number(deliveryAmount)*100)});}}><label>Teslimat ücreti (TL)<input type="number" min="0" max="100000" step="0.01" required value={deliveryAmount} onChange={e=>setDeliveryAmount(e.target.value)}/></label><p className="small-note">Kaydedince ücret toplam tutara eklenir. Yeni ücret eskisinin yerini alır. Müşteriye WhatsApp üzerinden bildirin.</p><button className="button" disabled={busy}>{busy?'Kaydediliyor…':'Teslimat ücretini kaydet'}</button></form>}<p>İndirim: {money(selectedOrder.discount)} · Teslimat: {selectedOrder.deliveryFeePending?'Adrese göre ücretli · tutar bekleniyor':selectedOrder.type==='Gel-al'?'Ücretsiz':money(selectedOrder.deliveryFee)}</p><h3>{selectedOrder.deliveryFeePending?'Teslimat hariç ürün toplamı':'Toplam'}: {money(selectedOrder.total)}</h3>{selectedOrder.gift&&<section className="shop-admin-card"><h3>Hediye siparişi</h3><p>Alıcı: {selectedOrder.gift.recipient}</p>{selectedOrder.gift.phone&&<p>Alıcı telefonu: {selectedOrder.gift.phone}</p>}<p style={{whiteSpace:'pre-wrap'}}>Kart notu: {selectedOrder.gift.message||'Not belirtilmedi'}</p></section>}{selectedOrder.note&&<p>Not: {selectedOrder.note}</p>}<details className={"admin-details "+plannerStyles.history}><summary>Durum geçmişi</summary><p>Sipariş oluşturuldu · {new Date(selectedOrder.created).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}</p>{selectedOrder.statusHistory?.length?<ol>{selectedOrder.statusHistory.map((entry,i)=><li key={i}><b>{entry.from} → {entry.to}</b><small>{new Date(entry.at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}</small></li>)}</ol>:<p>Henüz kaydedilmiş durum değişikliği yok.</p>}<small>Geçmiş kayıtları bu özellik eklendikten sonraki değişiklikleri içerir; eski değişikliklerin tarihleri bilinmiyor.</small></details><details className="admin-details"><summary>Müşteri takip bağlantısı</summary>{trackingUrl(selectedOrder)?<><a className="text-link" href={trackingUrl(selectedOrder)} target="_blank" rel="noreferrer">Müşterinin takip sayfasını aç</a><label>Özel takip bağlantısı<input readOnly value={trackingUrl(selectedOrder)} onFocus={e=>e.target.select()}/></label></>:<button className="outline-button" disabled={busy} onClick={()=>save('tracking',{id:selectedOrder.id})}>Bu sipariş için takip bağlantısı oluştur</button>}<p className="small-note">Yalnızca ilgili müşteriyle paylaşın. Adres, telefon ve özel notlar bu sayfada gösterilmez. Yeni siparişlerde bağlantı otomatik oluşur ve WhatsApp mesajına eklenir.</p></details></>}</DialogContent></Dialog>
  </div>
);
}
