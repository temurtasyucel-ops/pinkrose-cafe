import assert from 'node:assert/strict';
import {cleanNotices,defaultNotices,noticeLines} from '../lib/home-notices.ts';

const catalog={
  products:[{id:'cookie-1',price:16000,stock:true,active:true}],
  bulkPricing:{minQty:2,unitPrice:15000,extraUnitPrice:13000,
    tiers:[15000,14500,14000,13500].map((unitPrice,i)=>({minQty:2*i+2,unitPrice}))}
};
const initial=noticeLines(catalog,'tr');
assert.equal(initial.length,5);
assert.equal(initial[0].text,'2 adetlik kutuda tanesi 150 TL');
const custom={source:'custom',enabled:true,tr:' Yeni lezzet ',en:'New flavour',href:'/kurabiyeler'};
catalog.notices=cleanNotices([custom,...defaultNotices]);
assert.deepEqual(noticeLines(catalog,'tr')[0],{text:'Yeni lezzet',href:'/kurabiyeler'});
assert.equal(noticeLines(catalog,'en')[0].text,'New flavour');
catalog.notices[0].enabled=false;
assert.deepEqual(noticeLines(catalog,'tr'),initial);
catalog.notices[1].tr='İkili kutular';
assert.equal(noticeLines(catalog,'tr')[0].text,'İkili kutular');
catalog.notices[1].tr='';
catalog.bulkPricing.tiers[0].unitPrice=14900;
assert.equal(noticeLines(catalog,'tr')[0].text,'2 adetlik kutuda tanesi 149 TL');
catalog.notices.forEach(item=>item.enabled=false);
assert.deepEqual(noticeLines(catalog,'tr'),[]);
for(const invalid of [{tr:' '},{en:'x'.repeat(97)},{enabled:'true'},{source:'bad'},{href:'https://example.com'}]){
  assert.throws(()=>cleanNotices([{...custom,...invalid}]));
}
assert.throws(()=>cleanNotices([...defaultNotices,...defaultNotices]));
console.log('PASS: announcement defaults, editing, visibility, pricing and input validation');
