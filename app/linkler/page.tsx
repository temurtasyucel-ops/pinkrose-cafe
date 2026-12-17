import type { Metadata } from 'next';
import { ArrowUpRight, Camera, Heart, Home, MessageCircle } from 'lucide-react';
import { catalog } from '@/db/store';
import { buildPageMetadata } from '@/lib/seo';
import styles from './links.module.css';

const description = 'Pink Rose Cafe ürün kataloğu, Instagram hesabı ve WhatsApp bilgi hattı tek yerde.';
export const metadata: Metadata = buildPageMetadata({ title: 'Pink Rose Cafe | Tüm Bağlantılar', description, path: '/linkler' });
export const dynamic = 'force-dynamic';

export default async function LinksPage() {
  const data = await catalog().catch(() => null);
  let phone = (data?.settings.whatsapp || '905075738349').replace(/\D/g, '');
  if (phone.length === 11 && phone.startsWith('0')) phone = '90' + phone.slice(1);
  if (phone.length === 10 && phone.startsWith('5')) phone = '90' + phone;
  const message = encodeURIComponent('Merhaba, Pink Rose Cafe ürünleri hakkında bilgi almak istiyorum.');
  const links = [
    { name: 'Ana Sayfa', detail: 'Ürün kataloğunu keşfet', href: '/', icon: Home },
    { name: 'Instagram', detail: '@pinkrosecafe.tr', href: 'https://www.instagram.com/pinkrosecafe.tr/', icon: Camera },
    { name: 'WhatsApp', detail: 'Ürün bilgisi için bize yaz', href: 'https://wa.me/' + phone + '?text=' + message, icon: MessageCircle },
  ];
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="links-title">
        <div className={styles.emblem} aria-hidden="true"><Heart size={30} strokeWidth={1.5} /></div>
        <header className={styles.header}>
          <h1 id="links-title">Pink Rose</h1>
          <span className={styles.cafe}>CAFE</span>
          <p>Küçük bir mola. Kocaman bir mutluluk.</p>
        </header>
        <nav className={styles.links} aria-label="Pink Rose bağlantıları">
          {links.map(({ name, detail, href, icon: Icon }) => (
            <a className={styles.link} key={name} href={href}>
              <span className={styles.icon} aria-hidden="true"><Icon size={25} strokeWidth={1.7} /></span>
              <span className={styles.label}><strong>{name}</strong><span>{detail}</span></span>
              <ArrowUpRight className={styles.arrow} size={21} aria-hidden="true" />
            </a>
          ))}
        </nav>
        <p className={styles.footer}>Manisa’dan, sevgiyle.<br /><span>pinkrosecafe.com.tr</span></p>
      </section>
    </main>
  );
}
