import type {Language} from '@/lib/i18n';

export const catalogVariantFamilies=[
  {prefix:'share-cookie-',tr:'Kaşıkta Aşk',en:'Love by the Spoon'},
  {prefix:'cup-cookie-',tr:'Bir Bardak Aşk',en:'A Cup of Love'},
] as const;

type VariantFamilyPrefix=(typeof catalogVariantFamilies)[number]['prefix'];

export function variantParts(id:string,prefix:string){
  const [size='',flavour='']=(prefix?id.slice(prefix.length):'').split('-');
  return {size,flavour};
}

export function variantSizeLabel(size:string,prefix:VariantFamilyPrefix,language:Language){
  if(size==='large')return language==='en'?'Large':'Büyük';
  if(prefix==='cup-cookie-')return language==='en'?'Medium':'Orta';
  return language==='en'?'Small':'Küçük';
}

const flavours:Record<string,Record<Language,string>>={
  classic:{tr:'Klasik',en:'Classic'},
  white:{tr:'Beyaz çikolatalı',en:'White chocolate'},
  mix:{tr:'Mix',en:'Mix'},
  cocoa:{tr:'Kakaolu',en:'Cocoa'},
};

export function variantFlavourLabel(flavour:string,language:Language){
  return flavours[flavour]?.[language]??flavour;
}
