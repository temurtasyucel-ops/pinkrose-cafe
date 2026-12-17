import assert from 'node:assert/strict';
import {productAllergenDeclaration} from '../lib/allergens.ts';

const expected={
  'cookie-1':['ceviz','walnut'],
  'cookie-2':['soya','soy'],
  'cookie-3':['soya','soy'],
  'cookie-4':['badem','almond'],
  'cookie-5':['fındık','hazelnut'],
  'cookie-6':['fındık','hazelnut'],
  'cookie-7':['fındık','hazelnut'],
  'cookie-8':['soya','soy'],
  'cookie-9':['ceviz','walnut'],
  'share-cookie-medium-classic':['fındık','hazelnut'],
  'share-cookie-medium-white':['soya','soy'],
  'share-cookie-medium-mix':['fındık','hazelnut'],
  'share-cookie-large-classic':['fındık','hazelnut'],
  'share-cookie-large-white':['soya','soy'],
  'share-cookie-large-mix':['fındık','hazelnut'],
  'cup-cookie-medium-classic':['soya','soy'],
  'cup-cookie-medium-cocoa':['soya','soy'],
  'cup-cookie-large-classic':['soya','soy'],
  'cup-cookie-large-cocoa':['soya','soy'],
};
for(const [id,[tr,en]] of Object.entries(expected)){
  const turkish=productAllergenDeclaration(id,'tr');
  const english=productAllergenDeclaration(id,'en');
  assert.ok(turkish?.includes('Buğday (gluten)')&&turkish.includes('yumurta')&&turkish.includes('süt')&&turkish.includes(tr),id+' Turkish allergens');
  assert.ok(turkish.includes('çapraz bulaşma riski her zaman vardır'),id+' Turkish cross-contact warning');
  assert.ok(english?.includes('wheat (gluten)')&&english.includes('egg')&&english.includes('milk')&&english.includes(en),id+' English allergens');
  assert.ok(english.includes('There is always a risk of cross-contact with other allergens'),id+' English cross-contact warning');
}
assert.equal(productAllergenDeclaration('unknown-product','tr'),null);
assert.equal(productAllergenDeclaration('unknown-product','en'),null);
console.log('PASS: all standard, sharing-cookie and mini-cookie allergen declarations are product-specific in Turkish and English.');
