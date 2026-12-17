import Link from 'next/link';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo';

const title = 'Hikâyemiz | Pink Rose Cafe';
const description = 'Pink Rose Cafe’nin Manisa’da başlayan ev mutfağı hikâyesini ve el yapımı cookie anlayışını keşfedin.';
export const metadata: Metadata = buildPageMetadata({ title, description, path: '/hikayemiz' });

export default function StoryPage() {
  return <main className="min-h-screen bg-[#fff9fc] px-4 py-10 text-[#5b102d] sm:py-16">
    <div className="mx-auto max-w-3xl">
      <Link href="/" className="text-sm font-semibold text-[#a80000] underline">← Pink Rose Cafe</Link>
      <section className="mt-6 rounded-3xl border border-[#edc7d9] bg-white p-6 shadow-sm sm:p-10">
        <p className="text-xs font-bold tracking-[.2em] text-[#a80000]">BİR MUTFAK. BİR HİKÂYE.</p>
        <h1 className="mt-3 text-4xl font-black">Sevdiğimiz şeyi, sizinle paylaşıyoruz.</h1>
        <p className="mt-5 leading-8 text-[#80556a]">Pink Rose Cafe, Manisa’da ev mutfağında başlayan bir kurabiye hikâyesi. Arife Betül Boztepe’nin hazırladığı el yapımı lezzetler; Callebaut Belçika çikolatası ve %100 yayık tereyağıyla, küçük molalara eşlik etmek için hazırlanıyor.</p>
        <p className="mt-4 leading-8 text-[#80556a]">Her ürünün tarifi, dolgusu ve karakteri ayrı. Ürün kataloğunda çeşitleri, gramajları, kalori ve içerik bilgilerini inceleyebilirsiniz.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/kurabiyeler" className="rounded-full bg-[#a80000] px-6 py-3 font-bold text-white">Ürün kataloğu</Link>
          <a href="https://wa.me/905075738349?text=Merhaba%2C%20Pink%20Rose%20Cafe%20hakk%C4%B1nda%20bilgi%20almak%20istiyorum." target="_blank" rel="noreferrer" className="rounded-full border border-[#a80000] px-6 py-3 font-bold text-[#a80000]">WhatsApp’tan bilgi al</a>
        </div>
        <p className="mt-5 text-xs leading-5 text-[#80556a]">Bu internet sitesi ürün tanıtım kataloğudur. Web sitesi üzerinden sepet, sipariş veya ödeme işlemi yapılmaz; satış koşulları bireysel WhatsApp iletişiminde görüşülür.</p>
      </section>
    </div>
  </main>;
}
