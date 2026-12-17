export async function POST() {
  return Response.json(
    { error: 'Web sitesi üzerinden talep formu kabul edilmemektedir. Lütfen WhatsApp üzerinden bireysel iletişim kurun.' },
    { status: 410, headers: { 'Cache-Control': 'no-store' } }
  );
}
