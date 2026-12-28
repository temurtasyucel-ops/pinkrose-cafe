'use client';
import {useState} from 'react';
import type {Catalog} from '../../lib/types';
import {boxOffers,cleanNotices,defaultNotices,destinations,maxNotices,type Notice} from '../../lib/home-notices';

export default function NoticeEditor({catalog,draft,onChange,busy,onSave}:{
  catalog:Catalog;draft:Notice[]|null;onChange:(items:Notice[])=>void;
  busy:boolean;onSave:(items:Notice[])=>Promise<boolean>;
}){
  const [editing,setEditing]=useState<number|null>(null);
  const [error,setError]=useState('');
  const items=draft??catalog.notices??defaultNotices;
  const offer=boxOffers(catalog,'tr');
  const changed=JSON.stringify(items)!==JSON.stringify(catalog.notices??defaultNotices);
  function update(index:number,patch:Partial<Notice>){
    setError('');
    onChange(items.map((item,i)=>i===index?{...item,...patch}:item));
  }
  return <form className="notice-editor" onSubmit={async event=>{
    event.preventDefault();
    try{
      const clean=cleanNotices(items);
      if(await onSave(clean)){setEditing(null);setError('');}
    }catch(e){setError((e as Error).message);}
  }}>
    <h2>Ana sayfa duyuruları</h2>
    <p>Üst şeritte açık duyurular 5 saniyede bir değişir. Duyuruyu kapatmak ürün fiyatını veya indirimi değiştirmez.</p>
    <fieldset disabled={busy}>
      <button type="button" className="outline-button" disabled={items.length>=maxNotices} onClick={()=>{
        onChange([{source:'custom',tr:'',en:'',href:'',enabled:true},...items]);
        setEditing(0);setError('');
      }}>+ Yeni duyuru</button>
      {items.map((item,i)=>{
        const custom=item.source==='custom';
        const automatic=item.source==='extra'?offer?.extraText:offer?.rows.find(row=>String(row.qty)===item.source)?.line;
        const title=item.tr||automatic||(custom?'Yeni duyuru':'Fiyat bilgisi yok');
        return <div className="notice-row" key={i}>
          <div className="notice-head">
            <button type="button" aria-expanded={editing===i} onClick={()=>setEditing(editing===i?null:i)}>
              <strong>{title}</strong>
              <small>{custom?'Özel duyuru':item.tr?'Özel kutu metni':'Otomatik fiyat'} · {editing===i?'Kapat':'Düzenle'}</small>
            </button>
            <button type="button" role="switch" aria-checked={item.enabled} aria-label={title+' duyurusu'}
              onClick={()=>update(i,{enabled:!item.enabled})}>{item.enabled?'Açık':'Kapalı'}</button>
          </div>
          {editing===i&&<div className="notice-fields">
            <label>Duyuru metni
              <textarea maxLength={96} required={custom} rows={2} value={item.tr}
                placeholder={automatic||'Kampanya metnini yazın'} onChange={e=>update(i,{tr:e.target.value})}/>
            </label>
            {!custom&&<small>Otomatik fiyat için metin alanlarını boş bırakın. Yazdığınız sabit fiyatlar kendiliğinden değişmez.</small>}
            <label>İngilizce metin (isteğe bağlı)
              <input maxLength={96} value={item.en} lang="en" onChange={e=>update(i,{en:e.target.value})}/>
            </label>
            <label>Dokununca açılacak sayfa
              <select value={item.href} onChange={e=>update(i,{href:e.target.value as Notice['href']})}>
                {Object.entries(destinations).map(([key,label])=><option key={key} value={key}>{label}</option>)}
              </select>
            </label>
            <div className="notice-preview">{item.enabled?title:'Bu duyuru kapalı'}</div>
            {custom&&<button type="button" className="outline-button" onClick={()=>{
              if(!window.confirm('Bu duyuru silinsin mi?'))return;
              onChange(items.filter((_,index)=>index!==i));setEditing(null);setError('');
            }}>Duyuruyu sil</button>}
          </div>}
        </div>;
      })}
    </fieldset>
    <div className="notice-save">
      {error&&<p role="alert">{error}</p>}
      <button className="button" disabled={!changed||busy}>{busy?'Kaydediliyor…':'Duyuruları kaydet'}</button>
    </div>
  </form>;
}
