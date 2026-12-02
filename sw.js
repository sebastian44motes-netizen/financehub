/* FinanceHub – Offline-Speicher. Bei jeder neuen App-Version die Nummer erhöhen. */
const VERSION = 'financehub-v303';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  /* App selbst: erst Netz (damit Updates ankommen), ohne Netz aus dem Speicher */
  if (url.origin === location.origin) {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return r; }).catch(() => caches.match(req).then(m => m || caches.match('./index.html'))));
    return;
  }
  /* Schriften, Logos usw.: aus dem Speicher, im Hintergrund aktualisieren */
  e.respondWith(caches.match(req).then(m => { const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return r; }).catch(() => m); return m || net; }));
});

/* Benachrichtigungen im Hintergrund (Android/Chrome, installierte App) */
async function fhNotify(){try{const c=await caches.open('fh-notify');const r=await c.match('notify.json');if(!r)return;const d=await r.json();const sent=new Set(d.sent||[]);const now=Date.now();let ch=false;
  for(const n of (d.list||[])){if(n.when<=now&&!sent.has(n.id)&&now-n.when<3*864e5){sent.add(n.id);ch=true;await self.registration.showNotification(n.title,{body:n.body,tag:n.id,icon:'icons/icon-192.png',badge:'icons/icon-192.png',data:{url:n.url||'./'}})}}
  if(ch)await c.put('notify.json',new Response(JSON.stringify({list:d.list,sent:[...sent]}),{headers:{'Content-Type':'application/json'}}))}catch(e){}}
self.addEventListener('periodicsync',e=>{if(e.tag==='fh-notify')e.waitUntil(fhNotify())});
self.addEventListener('notificationclick',e=>{e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const c of list){if('focus' in c){if(/inbox/.test(url)&&c.navigate)return c.navigate(url).then(x=>x&&x.focus());return c.focus()}}return self.clients.openWindow(url)}))});
