'use client';
import {useState} from 'react';
import type {Product,Settings} from '@/lib/types';
import {heroSelection} from '@/lib/hero';
import StorefrontImage from './storefront-image';
import styles from './hero-visual.module.css';
export default function HeroVisual({settings,products,english=false}:{settings:Settings;products:Product[];english?:boolean}){
 const visual=heroSelection(settings,products);
 const [failed,setFailed]=useState('');
 const selection=visual.image&&failed===visual.image?heroSelection({...settings,heroMode:'collection'},products):visual;
 return <div className={'hero-photo '+styles.frame}>
  {selection.mode==='collection'?<div className={styles.collection} aria-label={english?'The Pink Rose selection':'Pink Rose seçkisi'}><div className={styles.photos}>{selection.products.map((p,index)=><div className={styles.tile} key={p.id}><StorefrontImage src={p.image} alt={'Pink Rose · '+(english?(p.english?.name||p.name):p.name)} width={600} height={750} sizes="(max-width: 700px) 28vw, (max-width: 1100px) 24vw, 220px" loading={index===0?'eager':'lazy'} fetchPriority={index===0?'high':'auto'}/></div>)}</div></div>:<StorefrontImage className={styles.single} src={selection.image} alt={selection.alt} width={1200} height={1500} sizes="(max-width: 700px) 46vw, 560px" loading="eager" fetchPriority="high" onError={()=>setFailed(selection.image)}/>}
 </div>;
}
