import type {MetadataRoute} from 'next';
import {catalog} from '@/db/store';
import {siteOrigin,productPath} from '@/lib/storefront-pages';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const pages=['','/kurabiyeler','/kutunu-olustur','/kutlama-etkinlik','/hikayemiz','/linkler','/iletisim','/sss','/yasal/kvkk','/yasal/gizlilik','/yasal/cerezler','/yasal/iptal-iade','/yasal/teslimat-odeme','/yasal/on-bilgilendirme','/yasal/mesafeli-satis','/yasal/kullanim','/yasal/ticari-ileti'];
 const result:MetadataRoute.Sitemap=pages.map(path=>({url:siteOrigin+path}));
 try{
  const c=await catalog();
  for(const p of c.products.filter(product=>product.active&&!product.id.startsWith('share-cookie-')&&!product.id.startsWith('cup-cookie-'))){
   const images=[p.image,p.insideImage].filter((img):img is string=>Boolean(img)).map(img=>new URL(img,siteOrigin).toString());
   result.push({url:siteOrigin+productPath(p),...(images.length?{images}:{})});
  }
 }catch{}
 result.push({url:siteOrigin+'/kurabiyeler/kasikta-ask'});
 result.push({url:siteOrigin+'/kurabiyeler/bir-bardak-ask'});
 return result;
}
