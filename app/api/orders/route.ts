export const runtime = 'nodejs';
export async function POST() {
  return Response.json(
    { error: 'Web sitesi üzerinden sipariş kabul edilmemektedir. Ürün bilgileri için WhatsApp üzerinden bireysel iletişim kurun.' },
    { status: 410, headers: { 'Cache-Control': 'no-store' } }
  );
}
