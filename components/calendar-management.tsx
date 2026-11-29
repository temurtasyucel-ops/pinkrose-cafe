'use client';
import {useEffect,useState} from 'react';
import type {PublicCalendar} from '@/lib/order-calendar';
import {earliestOrderDate} from '@/lib/order-date';
export default function CalendarManagement({calendar,busy,save,onDirty}:{calendar:PublicCalendar;busy:boolean;save:(kind:string,data:unknown)=>Promise<boolean>;onDirty:(dirty:boolean)=>void}){
 const [draft,setDraft]=useState({rev:calendar.revision,limit:calendar.dailyLimit,closed:calendar.closedDates});
 const [date,setDate]=useState('');
 const limit=draft.rev===calendar.revision?draft.limit:calendar.dailyLimit;
 const closed=draft.rev===calendar.revision?draft.closed:calendar.closedDates;
 const setLimit=(next:number)=>setDraft({rev:calendar.revision,limit:next,closed});
 const setClosed=(next:string[])=>setDraft({rev:calendar.revision,limit,closed:next});
 const dirty=limit!==calendar.dailyLimit||JSON.stringify(closed)!==JSON.stringify(calendar.closedDates);
 useEffect(()=>{onDirty(dirty);},[dirty,onDirty]);
 useEffect(()=>()=>onDirty(false),[onDirty]);
 const today=earliestOrderDate(0),days=Array.from({length:14},(_,n)=>earliestOrderDate(n));
 return <section className="calendar-admin shop-admin-card"><h2>Sipariş takvimi ve kapasite</h2><p>Kapasite, kutuya dahil kurabiye adedidir. Bekleyen canlı talepler de yer tutar; iptal edildiğinde yer açılır. Deneme siparişleri kapasiteyi kullanmaz. Kesin teslim günü atanırsa kapasite o güne taşınır.</p><form onSubmit={async e=>{e.preventDefault();await save('calendar',{config:{dailyLimit:limit,closedDates:closed},expected:calendar.revision});}}><label>Günlük kurabiye kapasitesi<input type="number" min={0} max={100000} step={1} required value={limit} onChange={e=>setLimit(Number(e.target.value))}/><small>0: adet sınırı yok. Kapalı günler yine uygulanır.</small></label><label>Siparişe kapatılacak gün<input type="date" min={today} value={date} onChange={e=>setDate(e.target.value)}/></label><button type="button" className="outline-button" disabled={!date||closed.includes(date)||busy} onClick={()=>{setClosed([...closed,date].sort());setDate('');}}>Günü listeye ekle</button><div className="closed-days">{closed.map(day=><button className="outline-button" type="button" key={day} onClick={()=>setClosed(closed.filter(d=>d!==day))}>{day} · Yeniden aç ×</button>)}</div>{!closed.length&&<p>Kapalı gün yok.</p>}<button className="button" disabled={busy||!dirty}>{busy?'Kaydediliyor…':'Takvimi kaydet'}</button></form><p className="small-note">Bir günü kapatmak mevcut siparişleri iptal etmez. Kapasiteyi mevcut toplamın altına indirirseniz o güne yeni talep alınmaz. Tarihi olmayan eski siparişlere Siparişler bölümünden kesin teslim günü atayın.</p><h3>Önümüzdeki 14 gün</h3><div className="calendar-days">{days.map(day=><div key={day}><b>{new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',weekday:'short',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'))}</b><span>{calendar.closedDates.includes(day)?'Kapalı':`${calendar.booked[day]||0} adet${calendar.dailyLimit?' / '+calendar.dailyLimit:' · sınır yok'}`}</span></div>)}</div><button type="button" className="text-link" disabled={busy||dirty} onClick={()=>save('calendar-repair',{})}>Takvim toplamlarını siparişlerle eşitle</button><p className="small-note">Yarım kalmış işlemleri kontrol ederek toplamları yeniler. Son 15 dakika içindeki işlemlerin yeri korunur.</p></section>;
}
