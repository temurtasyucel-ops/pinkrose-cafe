import assert from 'node:assert/strict';
import {campaignPricing,sharingCampaignPrice} from '../lib/campaign-pricing.ts';

const medium={id:'share-cookie-medium-classic',name:'Kaşıkta Aşk · Orta · Klasik',price:69000,active:true,stock:true,boxEligible:false};
const large={id:'share-cookie-large-classic',name:'Kaşıkta Aşk · Büyük · Klasik',price:125000,active:true,stock:true,boxEligible:false};
const campaign={id:'vestel',slug:'vestel',targetGroup:'cookies',title:'Vestel',text:'',discount:0,start:'',end:'',active:true,pricing:{singleItemPrice:15000,eventUnitPrice:13000,eventMinQty:8,packages:[{qty:2,price:30000},{qty:4,price:58000},{qty:6,price:84000},{qty:8,price:108000}]}};
const cupMedium={id:'cup-cookie-medium-classic',name:'Bir Bardak Aşk · Orta Boy · Klasik',price:35000,active:true,stock:true,boxEligible:false};
const cupLarge={id:'cup-cookie-large-cocoa',name:'Bir Bardak Aşk · Büyük Boy · Kakaolu',price:60000,active:true,stock:true,boxEligible:false};
const products=[medium,large,cupMedium,cupLarge];
const bulkPricing={minQty:2,unitPrice:16000};

assert.equal(sharingCampaignPrice(medium),58650);
assert.equal(sharingCampaignPrice(large),106250);
assert.equal(sharingCampaignPrice({...medium,id:'cookie-1'}),0);
assert.equal(sharingCampaignPrice(cupMedium),29750);
assert.equal(sharingCampaignPrice(cupLarge),51000);

const mediumQuote=campaignPricing(campaign,products,{[medium.id]:1},false,bulkPricing);
assert.equal(mediumQuote.normalSubtotal,69000);
assert.equal(mediumQuote.campaignTotal,58650);
assert.equal(mediumQuote.savings,10350);
assert.equal(mediumQuote.discountPercent,15);
assert.equal(mediumQuote.breakdown[0].unitPrice,58650);

const largeQuote=campaignPricing(campaign,products,{[large.id]:1},false,bulkPricing);
assert.equal(largeQuote.normalSubtotal,125000);
assert.equal(largeQuote.campaignTotal,106250);
assert.equal(largeQuote.savings,18750);
assert.equal(largeQuote.discountPercent,15);

const cupQuote=campaignPricing(campaign,products,{[cupMedium.id]:1,[cupLarge.id]:1},false,bulkPricing);
assert.equal(cupQuote.normalSubtotal,95000);
assert.equal(cupQuote.campaignTotal,80750);
assert.equal(cupQuote.savings,14250);
assert.equal(cupQuote.discountPercent,15);
assert.deepEqual(cupQuote.breakdown.map(v=>v.label),['Bir Bardak Aşk · Orta Boy','Bir Bardak Aşk · Büyük Boy']);

const shareOnlyEventQuote=campaignPricing(campaign,products,{[medium.id]:8},true,bulkPricing);
assert.equal(shareOnlyEventQuote.eventOrder,false);
assert.equal(shareOnlyEventQuote.campaignTotal,8*58650);
console.log('PASS: Vestel Kaşıkta Aşk and Bir Bardak Aşk variants use live catalogue prices with exactly 15% off, and special-cookie quantities do not satisfy the standard-cookie event minimum.');
