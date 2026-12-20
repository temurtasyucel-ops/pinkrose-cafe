import CatalogStorefront from '@/components/catalog-storefront';
import {catalog} from '@/db/store';
import {seed} from '@/lib/seed';
import {buildPageMetadata} from '@/lib/seo';

export const dynamic='force-dynamic';
export const metadata=buildPageMetadata({
  title:'Kutunu Oluştur | Pink Rose Cafe',
  description:'Pink Rose kurabiyeleriyle 2’li, 4’lü, 6’lı veya 8’li kutunu oluştur. Seçim toplamını gör ve seçimini WhatsApp’ta paylaş.',
  path:'/kutunu-olustur',
});

export default async function Page(){
  const current=await catalog().catch(()=>null);
  return <CatalogStorefront catalog={current||{...seed,products:[],packages:[]}} mode="box"/>;
}
