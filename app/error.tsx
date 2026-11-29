'use client';
import Link from 'next/link';
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="message"><h1>Kısa bir aksaklık oldu.</h1><p>Sayfayı yeniden yüklemeyi deneyebilirsiniz.</p><button className="button" onClick={reset}>Tekrar dene</button> <Link href="/" className="text-link">Ana sayfaya dön</Link></main>;}
