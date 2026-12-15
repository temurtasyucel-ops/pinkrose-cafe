import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {catalog} from '@/db/store';
import {liveCampaign} from '@/lib/types';
import {boxEligible} from '@/lib/pricing';
import CampaignStorefront from '@/components/campaign-storefront';

export const dynamic='force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;const c=await catalog();const campaign=c.campaigns.find(v=>v.slug===slug&&liveCampaign(v));
 if(!campaign)return {title:'Kampanya bulunamadı | Pink Rose Cafe',robots:{index:false,follow:false}};
 const sharing=campaign.targetGroup==='sharing-cookie';
 return {title:(campaign.title|| (sharing?'Paylaşımlık Cookie kampanyası':'Vestel çalışanlarına özel kampanya'))+' | Pink Rose Cafe',description:campaign.text||'Pink Rose Cafe kampanya fiyatları.',robots:{index:false,follow:false}};
}
export default async function CampaignPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;
 const c=await catalog();
 const campaign=c.campaigns.find(v=>v.slug===slug&&liveCampaign(v));
 if(!campaign)notFound();
 // Kampanya vitrini yalnızca kampanyanın hedef ürün grubunu gösterir.
 const target=campaign.targetGroup==='sharing-cookie'?'sharing-cookie':'cookies';
 const includeSharing=campaign.slug==='vestel'&&target==='cookies';
 const products=c.products.filter(p=>p.active&&p.stock&&(target==='sharing-cookie'?p.id.startsWith('share-cookie-'):boxEligible(p)&&!p.id.startsWith('share-cookie-')||includeSharing&&(p.id.startsWith('share-cookie-')||p.id.startsWith('cup-cookie-'))));
 return <CampaignStorefront campaign={campaign} products={products} whatsapp={c.settings.whatsapp} bulkPricing={c.bulkPricing} deliveryText={c.settings.deliveryText} pickupAddress={c.settings.pickupAddress} preparationText={c.settings.preparationText}/>;
}
