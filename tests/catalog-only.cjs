const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = path => fs.readFileSync(require('node:path').join(__dirname, '..', path), 'utf8');

const home = read('app/page.tsx');
const listing = read('app/kurabiyeler/page.tsx');
const product = read('app/kurabiyeler/[slug]/page.tsx');
const campaign = read('app/kampanya/[slug]/page.tsx');
const events = read('app/kutlama-etkinlik/page.tsx');
const story = read('app/hikayemiz/page.tsx');
const storefront = read('components/catalog-storefront.tsx');
const orderApi = read('app/api/orders/route.ts');
const inquiryApi = read('app/api/inquiries/route.ts');
const insightsApi = read('app/api/insights/route.ts');
const boxRoute = read('app/kutunu-olustur/page.tsx');
const boxPicker = read('components/catalog-box.tsx');
const sitemap = read('app/sitemap.ts');

for (const [name, source] of [['home', home], ['listing', listing], ['product', product], ['campaign', campaign], ['events', events]]) {
  assert.match(source, /CatalogStorefront/, name + ' must use the read-only catalogue');
  assert.doesNotMatch(source, /<Storefront\b|CampaignStorefront|SharingCookieBuilder|CupCookieBuilder/, name + ' must not mount ordering UI');
}
assert.doesNotMatch(story, /Storefront|CampaignStorefront|<form|Sepete ekle|Siparişi tamamla/, 'story page must remain informational only');
assert.match(story, /ürün tanıtım kataloğudur/, 'story page must identify the site as a catalogue');
assert.doesNotMatch(storefront, /add to basket|Add to basket|Sepete ekle|Siparişi tamamla|Sipariş talebini oluştur|<form\b|\/api\/orders/, 'catalog UI must not expose checkout or order submission');
assert.match(orderApi, /status:\s*410/, 'website order API must be permanently disabled');
assert.match(inquiryApi, /status:\s*410/, 'website inquiry API must be permanently disabled');
assert.match(insightsApi, /status:\s*410/, 'legacy storefront analytics API must be permanently disabled');
assert.match(boxRoute, /CatalogStorefront[^\n]+mode="box"/, 'box page must use the catalogue shell');
assert.match(boxPicker, /https:\/\/wa\.me\//, 'selection can only be shared as a WhatsApp draft');
assert.doesNotMatch(boxPicker, /<form\b|<input\b|\bfetch\b|XMLHttpRequest|sendBeacon|\/api\/orders|localStorage|sessionStorage/, 'box selection must stay in memory until an explicit WhatsApp handoff');
assert.match(sitemap, /kutunu-olustur/, 'public box selection page belongs in the sitemap');
console.log('PASS: catalog box uses WhatsApp handoff only, and the public order API returns 410.');
