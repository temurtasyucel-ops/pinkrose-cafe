export type AllergenLanguage = 'tr' | 'en';

const declarations: Record<string, { tr: string; en: string }> = {
  'cookie-1': { tr: 'Buğday (gluten), yumurta, süt, soya ve ceviz içerir.', en: 'Contains wheat (gluten), egg, milk, soy and walnut.' },
  'cookie-2': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'cookie-3': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'cookie-4': { tr: 'Buğday (gluten), yumurta, süt, soya ve badem içerir.', en: 'Contains wheat (gluten), egg, milk, soy and almond.' },
  'cookie-5': { tr: 'Buğday (gluten), yumurta, süt, soya ve fındık içerir.', en: 'Contains wheat (gluten), egg, milk, soy and hazelnut.' },
  'cookie-6': { tr: 'Buğday (gluten), yumurta, süt, soya ve fındık içerir.', en: 'Contains wheat (gluten), egg, milk, soy and hazelnut.' },
  'cookie-7': { tr: 'Buğday (gluten), yumurta, süt, soya ve fındık içerir.', en: 'Contains wheat (gluten), egg, milk, soy and hazelnut.' },
  'cookie-8': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'cookie-9': { tr: 'Buğday (gluten), yumurta, süt, soya ve ceviz içerir.', en: 'Contains wheat (gluten), egg, milk, soy and walnut.' },
  'share-cookie-medium-classic': { tr: 'Buğday (gluten), yumurta, süt, soya ve fındık içerir.', en: 'Contains wheat (gluten), egg, milk, soy and hazelnut.' },
  'share-cookie-medium-white': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'share-cookie-medium-mix': { tr: 'Buğday (gluten), yumurta, süt, soya ve fındık içerir.', en: 'Contains wheat (gluten), egg, milk, soy and hazelnut.' },
  'share-cookie-large-classic': { tr: 'Buğday (gluten), yumurta, süt, soya ve fındık içerir.', en: 'Contains wheat (gluten), egg, milk, soy and hazelnut.' },
  'share-cookie-large-white': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'share-cookie-large-mix': { tr: 'Buğday (gluten), yumurta, süt, soya ve fındık içerir.', en: 'Contains wheat (gluten), egg, milk, soy and hazelnut.' },
  'cup-cookie-medium-classic': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'cup-cookie-medium-cocoa': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'cup-cookie-large-classic': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
  'cup-cookie-large-cocoa': { tr: 'Buğday (gluten), yumurta, süt ve soya içerir.', en: 'Contains wheat (gluten), egg, milk and soy.' },
};

export function productAllergenDeclaration(id: string, language: AllergenLanguage): string | null {
  const declaration = declarations[id];
  if (!declaration) return null;
  const crossContact = language === 'en'
    ? 'There is always a risk of cross-contact with other allergens because shared production areas and equipment are used.'
    : 'Ortak üretim alanı ve ekipman kullanımı nedeniyle diğer alerjenlerle çapraz bulaşma riski her zaman vardır.';
  return declaration[language] + ' ' + crossContact;
}
