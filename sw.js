/* Panel Lab offline cache: app files from the network when online (always newest), from the cache when offline */
const C='panellab-v2';
const CORE=['./','./index.html','./cad.html','./cad-kernel.js','./electronics.html','./elec-sim.js','./elec-examples.js','./live.html','./admins.js','./approved.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png',
 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js','https://cdn.jsdelivr.net/npm/mqtt@5/dist/mqtt.min.js'];
const CACHE_HOSTS=['cdnjs.cloudflare.com','cdn.jsdelivr.net','www.gstatic.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{}))))) ;self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const same=u.origin===location.origin,cdn=CACHE_HOSTS.includes(u.hostname)&&!u.pathname.includes('/firebasejs/')||(u.hostname==='www.gstatic.com'&&u.pathname.includes('/firebasejs/'));
 if(!same&&!cdn)return;
 if(same){e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})))});
