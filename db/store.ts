import {defaultNotices,type Notice} from '@/lib/home-notices';
import {calendarState,reserveCalendar,settleCalendar} from '@/db/order-calendar';
import {ServiceFailure,logFailure} from '@/lib/diagnostics';
import {publicCalendar,orderBooking} from '@/lib/order-calendar';
import {flavourDefaults,productAvailable} from '@/lib/shop-experience';
import {publicReview} from '@/lib/shop-insights';
import type {ShopReview,ShopInsight,GroupInquiry} from '@/lib/shop-insights';
import {calorieEstimate} from '@/lib/nutrition';
import {setConfirmedSchedule,recordStatusChange} from '@/lib/order-planning';
import {sortedProducts,validateProductOrder} from '@/lib/product-order';
import {service} from '@/lib/supabase/service';
import {orderStatus,deliveryQuote,liveCampaign} from '@/lib/types';
import {defaultBulkPricing,validBulkPricing,normalizeBulkPricing,bulkPackagePrice} from '@/lib/pricing';
import {seed} from '@/lib/seed';
import type {Catalog,Order,Product,Campaign} from '@/lib/types';

function check(error:{message:string;code?:string}|null){if(error)throw new ServiceFailure('Veri işlemi tamamlanamadı. Lütfen tekrar deneyin.',error.code);}
export async function initialize(){
  const rows=[
    {id:'settings',kind:'settings',data:seed.settings},
    {id:'categories',kind:'categories',data:seed.categories},
    {id:'packages',kind:'packages',data:{packages:seed.packages,bulkPricing:seed.bulkPricing}},
    ...seed.products.map(p=>({id:p.id,kind:'product',data:p}))
  ];
  const {error}=await service().from('records').upsert(rows,{onConflict:'id',ignoreDuplicates:true});check(error);
}
export async function catalog(all=false):Promise<Catalog>{
  await initialize();
  const {data,error}=await service().from('records').select('id,kind,data').in('kind',['settings','categories','packages','product','product-order','campaign','home-notices']);check(error);
  const rows=data || [];
  const record=(id:string)=>rows.find(r=>r.id===id)?.data;
  const sharingNames:Record<string,string>={'share-cookie-medium-classic':'Kaşıkta Aşk · Küçük Boy · Klasik','share-cookie-medium-white':'Kaşıkta Aşk · Küçük Boy · Beyaz Çikolatalı','share-cookie-medium-mix':'Kaşıkta Aşk · Küçük Boy · Mix','share-cookie-large-classic':'Kaşıkta Aşk · Büyük Boy · Klasik','share-cookie-large-white':'Kaşıkta Aşk · Büyük Boy · Beyaz Çikolatalı','share-cookie-large-mix':'Kaşıkta Aşk · Büyük Boy · Mix'};
  const cupNames:Record<string,string>={'cup-cookie-medium-classic':'Bir Bardak Aşk · Orta Boy · Klasik','cup-cookie-medium-cocoa':'Bir Bardak Aşk · Orta Boy · Kakaolu','cup-cookie-large-classic':'Bir Bardak Aşk · Büyük Boy · Klasik','cup-cookie-large-cocoa':'Bir Bardak Aşk · Büyük Boy · Kakaolu'};
  const products=rows.filter(r=>r.kind==='product').map(r=>({...r.data,...(sharingNames[r.id]?{name:sharingNames[r.id],category:'Kurabiyeler'}:{}),...(cupNames[r.id]?{name:cupNames[r.id],category:'Kurabiyeler'}:{}),flavourNotes:r.data.flavourNotes??flavourDefaults[r.id]??'',calories:calorieEstimate(r.data as Product)}) as Product);
  const orderedProducts=sortedProducts(products,record('product-order')).filter(p=>all || p.active).map(p=>all?p:{...p,stock:productAvailable(p)});
  const packageRecord=record('packages');
  const bulkPricing=normalizeBulkPricing(packageRecord.bulkPricing);
  const packageData={packages:packageRecord.packages.map((p:Catalog['packages'][number])=>({...p,price:bulkPackagePrice(p.qty,bulkPricing)})),bulkPricing};
  if(!validBulkPricing(packageRecord.bulkPricing)||!packageRecord.bulkPricing.tiers||Object.keys(packageRecord).some(key=>!['packages','bulkPricing'].includes(key))||packageRecord.packages.some((p:Catalog['packages'][number])=>p.price!==bulkPackagePrice(p.qty,bulkPricing))){
    const {error:cleanupError}=await service().from('records').update({data:packageData}).eq('id','packages').eq('data',JSON.stringify(packageRecord));
    check(cleanupError);
  }
  const [reviewResult,deliveredOrderResult]=await Promise.all([
    service().from('records').select('data').eq('kind','review').eq('data->>published','true').limit(50),
    service().from('orders').select('id').eq('data->>status','Teslim edildi').eq('data->>demo','false').limit(500),
  ]);
  if(reviewResult.error)logFailure('catalog','reviews',reviewResult.error,503);
  if(deliveredOrderResult.error)logFailure('catalog','review-orders',deliveredOrderResult.error,503);
  const deliveredOrderIds=new Set((deliveredOrderResult.data||[]).map(row=>String(row.id)));
  const reviews=(reviewResult.data||[]).map(row=>publicReview(row.data as ShopReview,deliveredOrderIds)).filter((r):r is NonNullable<typeof r>=>!!r);
  const notices:Notice[]=record('home-notices')?.items??defaultNotices;
  return {notices:all?notices:notices.filter(item=>item.enabled),calendar:publicCalendar(await calendarState()),reviews,...packageData,products:orderedProducts,categories:[...new Set(((Array.isArray(record('categories'))?record('categories'):seed.categories) as string[]).filter(name=>name!=='Paylaşımlık Cookie'))],settings:{...seed.settings,...record('settings')},campaigns:rows.filter(r=>r.kind==='campaign').map(r=>r.data as Campaign).filter(campaign=>all||liveCampaign(campaign))};
}
export async function put(id:string,kind:string,data:unknown){
  const {error}=await service().from('records').upsert({id,kind,data},{onConflict:'id'});check(error);
}
export async function getOrders():Promise<Order[]>{
  const {data,error}=await service().from('orders').select('data').order('created',{ascending:false}).limit(500);check(error);
  return (data || []).map(r=>({...r.data,status:orderStatus(r.data.status)}) as Order);
}
export async function orderByKey(key:string):Promise<Order|null>{
  const {data,error}=await service().from('orders').select('data').eq('request_key',key).maybeSingle();check(error);
  return data?.data || null;
}
export async function saveOrder(key:string,order:Order):Promise<Order>{
  const {error}=await service().from('orders').upsert({id:order.id,request_key:key,data:order,created:order.created},{onConflict:'request_key',ignoreDuplicates:true});check(error);
  const saved=await orderByKey(key);if(!saved)throw Error('Sipariş kaydedilemedi.');return saved;
}
async function changeOrder(id:string,change:(order:Order)=>Order){
 const client=service();
 const {data,error}=await client.from('orders').select('data').eq('id',id).maybeSingle();check(error);
 if(!data)throw Error('Sipariş bulunamadı.');
 const next=change(data.data as Order),before=orderBooking(data.data as Order),after=orderBooking(next),hold='hold:'+crypto.randomUUID();
 if(after&&JSON.stringify(before)!==JSON.stringify(after))await reserveCalendar(hold,after);
 try{
  const {data:updated,error:updateError}=await client.from('orders').update({data:next}).eq('id',id).eq('data',JSON.stringify(data.data)).select('id').maybeSingle();check(updateError);
  if(!updated)throw Error('Sipariş başka bir işlemle güncellendi. Yenileyip tekrar deneyin.');
 }finally{await settleCalendar(hold,id);}
}
export async function updateStatus(id:string,status:string,expected:string){await changeOrder(id,o=>recordStatusChange(o,status,expected));}
export async function updateDelivery(id:string,fee:number){await changeOrder(id,o=>deliveryQuote(o,fee));}

export async function updateSchedule(id:string,value:unknown,expected:string){await changeOrder(id,o=>setConfirmedSchedule(o,value,expected));}
export async function reorderProducts(ids:unknown,expected:unknown){
 const client=service();
 const {data:record,error}=await client.from('records').select('data').eq('id','product-order').maybeSingle();check(error);
 const current=await catalog(true);
 const order=validateProductOrder(current.products,ids,expected);
 if(record){
  const {data:updated,error:updateError}=await client.from('records').update({data:order}).eq('id','product-order').eq('data',JSON.stringify(record.data)).select('id').maybeSingle();check(updateError);
  if(!updated)throw Error('Ürün sıralaması başka bir işlemle değişti. Yenileyip tekrar deneyin.');
 }else{
  const {error:insertError}=await client.from('records').insert({id:'product-order',kind:'product-order',data:order});
  if(insertError?.code==='23505')throw Error('Ürün sıralaması başka bir işlemle değişti. Yenileyip tekrar deneyin.');check(insertError);
 }
}

export async function getShopManagement(){
 const client=service(),cutoff=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
 const [reviews,inquiries,insights]=await Promise.all([
  client.from('records').select('data').eq('kind','review').limit(200),
  client.from('records').select('data').eq('kind','inquiry').order('id',{ascending:false}).limit(200),
  client.from('records').select('data').eq('kind','insight').gte('data->>day',cutoff).limit(5000)
 ]);
 for(const r of [reviews,inquiries,insights])check(r.error);
 return {reviews:(reviews.data||[]).map(r=>r.data as ShopReview),inquiries:(inquiries.data||[]).map(r=>r.data as GroupInquiry),insights:(insights.data||[]).map(r=>r.data as ShopInsight),since:cutoff,limited:(insights.data||[]).length===5000};
}
export async function orderById(id:string):Promise<Order|null>{
 const {data,error}=await service().from('orders').select('data').eq('id',id).maybeSingle();check(error);return data?.data||null;
}

export async function ensureTracking(id:string){await changeOrder(id,o=>({...o,trackingToken:o.trackingToken||crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')}));}
