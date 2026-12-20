"""Local HTTP smoke check against an isolated fake Supabase service; no real data."""
import subprocess, os, time, json, threading, urllib.request, urllib.error, uuid, base64, datetime
from concurrent.futures import ThreadPoolExecutor
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse
records, orders, images = {}, {}, {}
faults={'order_save':False}
class Mock(BaseHTTPRequestHandler):
 def do_PATCH(self):
  data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  query=parse_qs(urlparse(self.path).query); key=query['id'][0].removeprefix('eq.')
  target=records if self.path.startswith('/rest/v1/records') else {row['id']:row for row in orders.values()}
  row=target.get(key); updated=[]
  if row and ('data' not in query or row['data']==json.loads(query['data'][0].removeprefix('eq.'))):
   row.update(data); updated=[row]
  self.out(updated[0] if len(updated)==1 and 'vnd.pgrst.object' in self.headers.get('Accept','') else updated)
 def log_message(self, *args): pass
 def out(self, data, status=200):
  self.send_response(status); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(json.dumps(data).encode())
 def do_POST(self):
  if self.path.startswith('/storage/v1/object/'):
   image=self.rfile.read(int(self.headers.get('Content-Length','0')))
   content_type=self.headers.get('Content-Type','')
   if not image.startswith(b'\x89PNG\r\n\x1a\n') or content_type!='image/png':
    return self.out({'statusCode':'400','error':'StorageError','message':'Invalid fixture'},400)
   key=self.path.rsplit('/',1)[-1]
   images[key]=image
   return self.out({'Key':'product-images/'+key,'Id':key},200)
  data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  if self.path.startswith('/rest/v1/rpc/consume_rate_limit'): return self.out(True)
  if self.path.startswith('/rest/v1/records'):
   for row in data if isinstance(data, list) else [data]:
    if row['id'] in records:
     if 'resolution=ignore-duplicates' in self.headers.get('Prefer',''): continue
     if 'on_conflict' not in self.path:return self.out({'code':'23505','message':'duplicate'},409)
    records[row['id']]=row
   return self.out(None, 201)
  if self.path.startswith('/rest/v1/orders'):
   if faults['order_save']:return self.out({'code':'23503','message':'PRIVATE-DIAGNOSTIC-CUSTOMER-TOKEN'},500)
   orders.setdefault(data['request_key'], data); return self.out(None, 201)
  self.out({'error': 'unexpected'}, 500)
 def do_GET(self):
  if self.path.startswith('/auth/v1/user'):return self.out({'id':'11111111-1111-4111-8111-111111111111','aud':'authenticated','role':'authenticated','email':'test@example.invalid','app_metadata':{},'user_metadata':{},'created_at':'2026-01-01T00:00:00Z'})
  if self.path.startswith('/rest/v1/admin_users'):return self.out([{'user_id':'11111111-1111-4111-8111-111111111111'}])
  if self.path.startswith('/rest/v1/records'):
   q=parse_qs(urlparse(self.path).query); rows=list(records.values())
   for key in ['id','kind']:
    for rule in q.get(key,[]):
     if rule.startswith('eq.'): rows=[r for r in rows if r[key]==rule[3:]]
     elif rule.startswith('in.('): rows=[r for r in rows if r[key] in rule[4:-1].split(',')]
   if q.get('data->>published')==['eq.true']: rows=[r for r in rows if r['data'].get('published') is True]
   return self.out(rows)
  if self.path.startswith('/rest/v1/orders'):
   q=parse_qs(urlparse(self.path).query); rows=list(orders.values())
   for key in ['id','request_key']:
    if key in q:rows=[r for r in rows if r[key]==q[key][0].removeprefix('eq.')]
   if 'data->>trackingToken' in q:rows=[r for r in rows if r['data'].get('trackingToken')==q['data->>trackingToken'][0].removeprefix('eq.')]
   if q.get('data->>status')==['eq.Teslim edildi']:rows=[r for r in rows if r['data'].get('status')=='Teslim edildi']
   if q.get('data->>demo')==['eq.false']:rows=[r for r in rows if r['data'].get('demo') is False]
   offset=int(q.get('offset',['0'])[0]); limit=int(q.get('limit',['1000'])[0]); return self.out(rows[offset:offset+limit])
  self.out({'error': 'unexpected'}, 500)
mock=HTTPServer(('127.0.0.1',3102),Mock); threading.Thread(target=mock.serve_forever,daemon=True).start()
env={**os.environ,'NEXT_PUBLIC_SUPABASE_URL':'http://127.0.0.1:3102','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY':'test-key','SUPABASE_SECRET_KEY':'test-secret','HTTP_PROXY':'','HTTPS_PROXY':'','http_proxy':'','https_proxy':''}
log=open('/tmp/pinkrose-migration-test.log','w')
p=subprocess.Popen(['node','node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3101'],env=env,stdout=log,stderr=log)
base='http://127.0.0.1:3101'
def encoded(v):return base64.urlsafe_b64encode(json.dumps(v).encode()).decode().rstrip('=')
token=encoded({'alg':'HS256','typ':'JWT'})+'.'+encoded({'sub':'11111111-1111-4111-8111-111111111111','aud':'authenticated','role':'authenticated','exp':int(time.time())+3600,'iat':int(time.time()),'iss':'http://127.0.0.1:3102/auth/v1'})+'.c2lnbmF0dXJl'
cookie='sb-127-auth-token=base64-'+encoded({'access_token':token,'refresh_token':'test-only','expires_at':int(time.time())+3600,'token_type':'bearer','user':{'id':'11111111-1111-4111-8111-111111111111'}})
def call(path,data=None,origin=base,admin=False):
 req=urllib.request.Request(base+path,data=json.dumps(data).encode() if data is not None else None,headers={'Content-Type':'application/json','Origin':origin,**({'Cookie':cookie} if admin else {})})
 try: r=urllib.request.urlopen(req,timeout=15)
 except urllib.error.HTTPError as e: r=e
 body=r.read(); return r.status,json.loads(body) if r.headers.get('Content-Type','').startswith('application/json') else body
try:
 for _ in range(50):
  try:
   if call('/')[0]==200: break
  except Exception: time.sleep(.1)
 status,home_page=call('/'); assert status==200 and b'Pink Rose Cafe' in home_page
 response=urllib.request.urlopen(base+'/',timeout=15)
 assert response.headers.get('X-Content-Type-Options')=='nosniff'
 assert response.headers.get('X-Frame-Options')=='DENY'
 assert response.headers.get('Strict-Transport-Security')=='max-age=63072000'
 assert response.headers.get('Permissions-Policy')=='camera=(), microphone=(), geolocation=()'
 csp=response.headers.get('Content-Security-Policy-Report-Only','')
 assert "default-src 'self'" in csp and "frame-ancestors 'none'" in csp,csp
 assert call('/panel/login')[0]==200
 assert b'noindex' in call('/panel/login')[1]
 sitemap=call('/sitemap.xml')[1]; assert b'https://www.pinkrosecafe.com.tr' in sitemap and b'/kurabiyeler/kasikta-ask' in sitemap and b'/kurabiyeler/bir-bardak-ask' in sitemap and b'/kurabiyeler/share-cookie-medium-classic' not in sitemap and b'/kurabiyeler/bir-bardak-ask-cup-cookie-' not in sitemap
 assert b'Disallow: /panel' in call('/robots.txt')[1]
 assert call('/missing-page')[0]==404
 assert call('/api/admin')[0]==401
 assert call('/api/upload',{})[0]==401
 status,c=call('/api/catalog'); assert status==200 and len(c['products'])==19,(status,c)
 now=datetime.datetime.now(datetime.timezone.utc)
 future=(now+datetime.timedelta(days=1)).isoformat()
 past=(now-datetime.timedelta(days=1)).isoformat()
 campaign_rows=[
  ('campaign-inactive',{'id':'campaign-inactive','title':'Hidden inactive','text':'test','discount':50,'start':'','end':'','active':False}),
  ('campaign-future',{'id':'campaign-future','title':'Hidden future','text':'test','discount':50,'start':future,'end':'','active':True}),
  ('campaign-expired',{'id':'campaign-expired','title':'Hidden expired','text':'test','discount':50,'start':'','end':past,'active':True}),
  ('campaign-live',{'id':'campaign-live','title':'Visible live','text':'test','discount':10,'start':past,'end':future,'active':True}),
 ]
 for campaign_id,campaign in campaign_rows: records[campaign_id]={'id':campaign_id,'kind':'campaign','data':campaign}
 status,public_catalog=call('/api/catalog')
 assert status==200 and [x['title'] for x in public_catalog['campaigns']]==['Visible live'],public_catalog['campaigns']
 status,admin_catalog=call('/api/admin',admin=True)
 assert status==200 and {x['title'] for x in admin_catalog['campaigns']}=={'Hidden inactive','Hidden future','Hidden expired','Visible live'},admin_catalog.get('campaigns')
 for campaign_id,_ in campaign_rows: records.pop(campaign_id,None)
 status,c=call('/api/catalog'); assert status==200 and not c['campaigns'],c.get('campaigns')
 status,health=call('/api/health'); assert status==200 and health=={'status':'ok'},(status,health)

 # Public storefront routes and box selection are catalog-only.
 for route in ['/kurabiyeler','/kutunu-olustur','/kutlama-etkinlik','/hikayemiz','/kurabiyeler/kasikta-ask','/kurabiyeler/bir-bardak-ask']:
  status,page=call(route); assert status==200,(route,status)
  assert ('https://www.pinkrosecafe.com.tr'+route).encode() in page
 box_page=call('/kutunu-olustur')
 assert box_page[0]==200 and 'Kutunu oluştur'.encode() in box_page[1]
 assert b'<form' not in box_page[1] and b'name="customer"' not in box_page[1]
 home=call('/')[1]
 assert 'Ürünleri keşfet'.encode() in home and b'WhatsApp' in home
 assert home.count(b'<article class="catalog-product-card')==5
 assert home.count(b'class="pr-gallery-toggle"')==3
 assert b'pr-gallery-outside' in home and b'pr-gallery-inside' in home
 assert b'href="/kampanya/vestel"' not in home
 menu=call('/kurabiyeler')[1]
 assert menu.count(b'<article class="catalog-product-card')==11
 assert 'Kaşıkta Aşk'.encode() in menu and 'Bir Bardak Aşk'.encode() in menu
 sharing=call('/kurabiyeler/kasikta-ask')[1]
 assert sharing.count(b'<article class="catalog-product-card')==1
 assert 'Kaşıkta Aşk'.encode() in sharing and 'Boyut'.encode() in sharing and 'Lezzet'.encode() in sharing
 assert all(label.encode() in sharing for label in ['Küçük','Büyük','Klasik','Beyaz çikolatalı','Mix'])
 cup_page=call('/kurabiyeler/bir-bardak-ask')[1]
 assert cup_page.count(b'<article class="catalog-product-card')==1
 assert 'Bir Bardak Aşk'.encode() in cup_page and 'Boyut'.encode() in cup_page and 'Lezzet'.encode() in cup_page
 assert all(label.encode() in cup_page for label in ['Orta','Büyük','Klasik','Kakaolu'])
 legacy=urllib.request.urlopen(base+'/paylasimlik-cookie',timeout=15); assert legacy.geturl().endswith('/kurabiyeler/kasikta-ask')
 status,detail=call('/kurabiyeler/kara-sevda'); assert status==200
 assert b'kara-sevda-dis.webp' in detail and b'kara-sevda-ic.webp' in detail and b'170' in detail
 assert call('/kurabiyeler/olmayan-urun')[0]==404
 assert call('/kurabiyeler/pamuk-prenses')[0]==200
 assert b'/kutunu-olustur' in call('/sitemap.xml')[1]
 records['cookie-3']['data']['active']=False
 assert call('/kurabiyeler/kara-sevda')[0]==404
 assert b'/kurabiyeler/kara-sevda' not in call('/sitemap.xml')[1]
 records['cookie-3']['data']['active']=True
 assert b'/kurabiyeler/kara-sevda' in call('/sitemap.xml')[1]
 event=call('/kutlama-etkinlik')[1]
 assert b'class="pr-event-form"' in event and b'name="guests"' in event and b'name="date"' in event
 assert b'<article class="catalog-product-card' not in event
 print('PASS: catalog-only homepage, product catalogue, box picker, product details, Vestel-compatible routing, event page, redirects and sitemap.')

 # No public web endpoint can create an order, event inquiry or tracking insight.
 status,disabled_order=call('/api/orders',{'key':str(uuid.uuid4())})
 assert status==410 and 'Web sitesi üzerinden sipariş kabul edilmemektedir' in disabled_order['error'],(status,disabled_order)
 assert call('/api/inquiries',{'customer':'Test','phone':'05060584705','quantity':30,'occasion':'Etkinlik / davet'})[0]==410
 assert call('/api/insights',{'event':'product_view','productId':'cookie-1','quantity':1})[0]==410
 print('PASS: public order, event inquiry and analytics write APIs are disabled (HTTP 410).')
 # Verify a valid photo upload, its product reference, price/stock changes, and
 # an explicit status update against the isolated service.
 assert call('/panel',admin=True)[0]==200
 fixture=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXn0AAAAASUVORK5CYII=')
 boundary='pinkrose-panel-fixture'
 multipart=(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="fixture.png"\r\nContent-Type: image/png\r\n\r\n'.encode()
            +fixture+f'\r\n--{boundary}--\r\n'.encode())
 req=urllib.request.Request(base+'/api/upload',data=multipart,headers={'Origin':base,'Cookie':cookie,'Content-Type':'multipart/form-data; boundary='+boundary})
 with urllib.request.urlopen(req,timeout=15) as response:
  uploaded=json.load(response)['url']
 assert uploaded.startswith('/api/images/') and images[uploaded.rsplit('/',1)[-1]]==fixture
 product={**records['cookie-1']['data'],'image':uploaded,'price':20750,'stock':False}
 assert call('/api/admin',{'kind':'product','data':product},admin=True)[0]==200
 updated=next(p for p in call('/api/admin',admin=True)[1]['products'] if p['id']=='cookie-1')
 assert updated['image']==uploaded and updated['price']==20750 and updated['stock'] is False

 order_id=str(uuid.uuid4())
 order={'id':order_id,'number':'TEST-PANEL','customer':'Fixture','phone':'','status':'Onay bekliyor',
        'demo':True,'created':now.isoformat(),'type':'Gel-al','address':'','note':'','date':'','items':[],
        'subtotal':0,'discount':0,'deliveryFee':0,'total':0}
 orders[order_id]={'id':order_id,'created':order['created'],'request_key':order_id,'data':order}
 change={'kind':'status','data':{'id':order_id,'status':'Hazırlanıyor','expected':'Onay bekliyor'}}
 assert call('/api/admin',change,admin=True)[0]==200
 assert orders[order_id]['data']['status']=='Hazırlanıyor'
 assert orders[order_id]['data']['statusHistory'][-1]['from']=='Onay bekliyor'
 assert call('/api/admin',change,admin=True)[0]==400
 print('PASS: panel photo upload, price and stock save, and order status history with stale-write rejection.')
finally:
 p.terminate(); p.wait(timeout=10); mock.shutdown(); log.close()
