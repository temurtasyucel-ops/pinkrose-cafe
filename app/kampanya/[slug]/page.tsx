import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { catalog } from '@/db/store';
import { liveCampaign } from '@/lib/types';
import { boxEligible } from '@/lib/pricing';
import CatalogStorefront from '@/components/catalog-storefront';

export const dynamic = 'force-dynamic';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;const c=await catalog();const campaign=c.campaigns.find(v=>v.slug===slug&&liveCampaign(v));
 if(!campaign)return {title:'Kampanya bulunamadı | Pink Rose Cafe',robots:{index:false,follow:false}};
 return {title:(campaign.title||'Vestel çalışanlarına özel ürün kataloğu')+' | Pink Rose Cafe',description:campaign.text||'Pink Rose Cafe ürün kataloğu ve Vestel’e özel fiyatlar.',robots:{index:false,follow:false}};
}
export default async function CampaignPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const c=await catalog();const campaign=c.campaigns.find(v=>v.slug===slug&&liveCampaign(v));
 if(!campaign)notFound();
 const target=campaign.targetGroup==='sharing-cookie'?'sharing-cookie':'cookies';
 const includeSharing=campaign.slug==='vestel'&&target==='cookies';
 const products=c.products.filter(p=>p.active&&p.stock&&(target==='sharing-cookie'?p.id.startsWith('share-cookie-'):boxEligible(p)&&!p.id.startsWith('share-cookie-')||includeSharing&&(p.id.startsWith('share-cookie-')||p.id.startsWith('cup-cookie-'))));
 return <CatalogStorefront catalog={c} mode="campaign" campaign={campaign} campaignProducts={products}/>;
}
