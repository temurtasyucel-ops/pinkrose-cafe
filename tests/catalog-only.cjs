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
const legal = read('app/yasal/[slug]/page.tsx');
const contact = read('app/iletisim/page.tsx');
const faq = read('app/sss/page.tsx');
const orderApi = read('app/api/orders/route.ts');
const inquiryApi = read('app/api/inquiries/route.ts');
const insightsApi = read('app/api/insights/route.ts');
const boxRoute = read('app/kutunu-olustur/page.tsx');
const boxPicker = read('components/catalog-box.tsx');
const sitemap = read('app/sitemap.ts');
const robots = read('app/robots.ts');

for (const [name, source] of [['home', home], ['listing', listing], ['product', product], ['campaign', campaign], ['events', events]]) {
  assert.match(source, /CatalogStorefront/, name + ' must use the read-only catalogue');
  assert.doesNotMatch(source, /<Storefront\b|CampaignStorefront|SharingCookieBuilder|CupCookieBuilder/, name + ' must not mount ordering UI');
}
assert.doesNotMatch(story, /Storefront|CampaignStorefront|<form|Sepete ekle|Siparişi tamamla/, 'story page must remain informational only');
assert.match(story, /ürün tanıtım kataloğudur/, 'story page must identify the site as a catalogue');
assert.doesNotMatch(storefront, /add to basket|Add to basket|Sepete ekle|Siparişi tamamla|Sipariş talebini oluştur|<form\b|\/api\/orders/, 'catalog UI must not expose checkout or order submission');
assert.match(storefront, /Allergen information|Alerjen bilgisi/, 'catalog product cards must expose product-specific allergen details');
assert.match(storefront, /≈' \+ selectedProduct\.calories/, 'catalogue calorie values must be marked approximate');
for (const legalPath of ['/yasal/gizlilik','/yasal/kvkk','/yasal/cerezler','/yasal/iptal-iade','/yasal/teslimat-odeme','/yasal/on-bilgilendirme','/yasal/mesafeli-satis','/yasal/ticari-ileti','/yasal/kullanim']) assert.ok(storefront.includes(legalPath), 'footer must link to ' + legalPath);
assert.ok(legal.includes('on dört gün'), 'legal policy must explain the general 14-day withdrawal right');
assert.ok(legal.includes('PINKROSE_LEGAL_NAME'), 'KVKK page must require the configured data-controller identity');
assert.ok(legal.includes('6698 sayılı Kanun’un 9. maddesinde öngörülen yeterlilik kararı, uygun güvence'), 'KVKK notice must state the Article 9 transfer conditions');
assert.ok(legal.includes('en geç 30 gün içinde'), 'KVKK notice must state the statutory response deadline');
assert.ok(legal.includes('Münhasıran otomatik sistemlerle analiz'), 'KVKK notice must list the complete Article 11 rights');
assert.ok(legal.includes('EU West (İrlanda)'), 'KVKK notice must identify the configured Supabase primary region');
assert.ok(legal.includes('Cloudflare Workers üzerinde barındırılır; Cloudflare site trafiğini ve hizmetin işletilmesi için gerekli teknik güvenlik kayıtlarını işleyebilir'), 'KVKK notice must describe Cloudflare hosting and technical processing');
assert.ok(legal.includes('WhatsApp mesajı tek başına Tebliğ’de sayılan resmî başvuru yöntemlerinden biri olarak sunulmamaktadır'), 'KVKK notice must not misrepresent WhatsApp as a formal application method');
assert.ok(legal.includes('T.C. kimlik numarası'), 'KVKK notice must describe identity data collected for formal applications');
assert.ok(contact.includes('tebligata esas posta adresini ve başvuru usulünü WhatsApp üzerinden talep edebilirsiniz'), 'contact page must explain how to obtain the formal KVKK postal application route');
assert.ok(faq.includes('14 günlük cayma hakkı'), 'FAQ must accurately describe the general withdrawal period');
assert.match(orderApi, /status:\s*410/, 'website order API must be permanently disabled');
assert.match(inquiryApi, /status:\s*410/, 'website inquiry API must be permanently disabled');
assert.match(insightsApi, /status:\s*410/, 'legacy storefront analytics API must be permanently disabled');
assert.ok(!robots.includes('/kampanya/'), 'noindex campaign pages must remain crawlable so search engines can read the noindex directive');
assert.ok(robots.includes("sitemap:'https://www.pinkrosecafe.com.tr/sitemap.xml'"), 'robots.txt must declare the canonical sitemap');
assert.ok(read('app/kampanya/[slug]/page.tsx').includes('robots:{index:false,follow:false}'), 'campaign pages must stay noindex');
assert.match(boxRoute, /CatalogStorefront[^\n]+mode="box"/, 'box page must use the catalogue shell');
assert.match(boxPicker, /https:\/\/wa\.me\//, 'selection can only be shared as a WhatsApp draft');
assert.ok(boxPicker.includes("const summaryOpenedKey='pinkrose-selection-summary-opened';"));
assert.ok(boxPicker.includes("const tabSelectionKey='pinkrose-tab-selection-v1';"));
assert.ok(boxPicker.includes('const draft={boxes:boxes.map(box=>box.selection),extras};'));
const selectionCode = boxPicker
  .replace('window.sessionStorage.getItem(tabSelectionKey)', '')
  .replace('window.sessionStorage.setItem(tabSelectionKey,JSON.stringify(draft))', '')
  .replace('window.sessionStorage.removeItem(tabSelectionKey)', '')
  .replace('window.localStorage.getItem(summaryOpenedKey)', '')
  .replace("window.localStorage.setItem(summaryOpenedKey,'1')", '');
assert.doesNotMatch(selectionCode, /<form\b|<input\b|\bfetch\b|XMLHttpRequest|sendBeacon|\/api\/orders|localStorage|sessionStorage/, 'only product quantities may survive reload in the current tab');
assert.match(sitemap, /kutunu-olustur/, 'public box selection page belongs in the sitemap');
console.log('PASS: catalog box uses WhatsApp handoff only, and the public order API returns 410.');
