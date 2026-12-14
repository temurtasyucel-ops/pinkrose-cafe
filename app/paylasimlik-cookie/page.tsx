import type {Metadata} from 'next';
import {catalog} from '@/db/store';
import SharingCookieBuilder from '@/components/sharing-cookie-builder';
import {buildPageMetadata} from '@/lib/seo';
export const dynamic='force-dynamic';
export async function generateMetadata():Promise<Metadata>{
 return buildPageMetadata({title:'Paylaşımlık Cookie | Pink Rose Cafe',description:'Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan, kaşıkla paylaşılan özel cookie. Orta ve büyük boy seçenekleri.',path:'/paylasimlik-cookie'});
}
export default async function SharingCookiePage(){
 const c=await catalog();
 const products=c.products.filter(p=>p.id.startsWith('share-cookie-')&&p.active);
 return <SharingCookieBuilder products={products} ordersPaused={!!c.settings.ordersPaused}/>;
}
