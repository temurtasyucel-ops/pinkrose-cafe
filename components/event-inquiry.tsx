'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { Language } from '@/lib/i18n';

export default function EventInquiry({ phone, language }: { phone: string; language: Language }) {
  const en = language === 'en';
  const text = (tr: string, english: string) => en ? english : tr;
  const [today, setToday] = useState('');
  const [dateUnknown, setDateUnknown] = useState(false);
  useEffect(() => {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const part = (type: string) => parts.find(p => p.type === type)?.value || '';
    setToday(part('year') + '-' + part('month') + '-' + part('day'));
  }, []);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) || '').trim();
    const lines = [
      text('Merhaba Pink Rose Cafe, etkinliğim için bilgi almak istiyorum.', 'Hello Pink Rose Cafe, I would like to ask about my event.'),
      text('Etkinlik', 'Event') + ': ' + value('type'),
      text('Kişi sayısı', 'Guests') + ': ' + value('guests'),
      text('Tarih', 'Date') + ': ' + (dateUnknown ? text('Henüz netleşmedi', 'Not confirmed yet') : value('date')),
      value('city') && text('İl / ilçe', 'City / district') + ': ' + value('city'),
      value('product') && text('Ürün tercihi', 'Product preference') + ': ' + value('product'),
      value('notes') && text('Ek bilgi', 'Notes') + ': ' + value('notes'),
    ].filter(Boolean);
    let digits = phone.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('0')) digits = '90' + digits.slice(1);
    if (digits.length === 10 && digits.startsWith('5')) digits = '90' + digits;
    window.location.assign('https://wa.me/' + digits + '?text=' + encodeURIComponent(lines.join('\n')));
  };
  return <main className="pr-event-page">
    <div className="pr-event-layout">
      <section className="pr-event-intro">
        <p className="pr-eyebrow"><span className="pr-dot"/> PINK ROSE CAFE</p>
        <h1>{text('Etkinliğinize özel ikramlar', 'Treats for your event')}</h1>
        <p>{text('Doğum günü, ofis buluşması veya kutlamanız için bilgileri paylaşın. Adet, ürün ve teslimat koşullarını WhatsApp üzerinden birlikte netleştirelim.', 'Share the details of your birthday, office gathering or celebration. We can discuss quantities, products and delivery on WhatsApp.')}</p>
      </section>
      <form className="pr-event-form" onSubmit={submit}>
        <h2>{text('Etkinlik bilgileri', 'Event details')}</h2>
        <div className="pr-form-grid">
          <label>{text('Etkinlik türü', 'Event type')} <select name="type" required defaultValue="">
            <option value="" disabled>{text('Seçin', 'Select')}</option>
            {(en ? ['Birthday', 'Office gathering', 'Wedding or engagement', 'Celebration', 'Other'] : ['Doğum günü', 'Ofis etkinliği', 'Düğün veya nişan', 'Kutlama', 'Diğer']).map(type => <option key={type}>{type}</option>)}
          </select></label>
          <label>{text('Yaklaşık kişi sayısı', 'Approximate number of guests')} <input name="guests" type="number" min="1" max="10000" required placeholder={text('Örneğin 25', 'For example 25')}/></label>
          <label>{text('Etkinlik tarihi', 'Event date')} <input name="date" type="date" min={today || undefined} required={!dateUnknown} disabled={dateUnknown}/></label>
          <label>{text('İl / ilçe (isteğe bağlı)', 'City / district (optional)')} <input name="city" maxLength={100} placeholder={text('Örneğin Manisa', 'For example Manisa')}/></label>
          <label className="pr-form-check"><input type="checkbox" checked={dateUnknown} onChange={event => setDateUnknown(event.target.checked)}/> {text('Tarih henüz net değil', 'Date not confirmed yet')}</label>
          <label className="pr-form-wide">{text('Ürün tercihi (isteğe bağlı)', 'Product preference (optional)')} <input name="product" maxLength={160} placeholder={text('Örneğin Gülpembe veya karışık cookie', 'For example Gülpembe or assorted cookies')}/></label>
          <label className="pr-form-wide">{text('Ek bilgiler (isteğe bağlı)', 'Additional details (optional)')} <textarea name="notes" maxLength={800} rows={3} placeholder={text('Teslim saati, özel istekler veya alerjen soruları', 'Time, special requests or allergen questions')}/></label>
        </div>
        <button type="submit" className="pr-primary">{text('WhatsApp’ta devam et', 'Continue to WhatsApp')} <span aria-hidden="true">↗</span></button>
        <p className="pr-form-note">{text('Bilgiler WhatsApp mesajına eklenir. Mesajı göndermeden önce kontrol edebilirsiniz.', 'Your details are added to a WhatsApp message. You can review it before sending.')}</p>
      </form>
    </div>
  </main>;
}
