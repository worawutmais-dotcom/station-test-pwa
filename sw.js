const CACHE = 'station-test-v15';
const ASSETS = ['./','./index.html','./styles.css','./map.css','./professional.css','./minimal.css','./media-id.js','./field-state.js','./app.js','./manifest.webmanifest','./assets/station-test-map-21.png','./assets/icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET') return;
  const appShell=e.request.mode==='navigate'||ASSETS.some(asset=>new URL(asset,self.location).href===e.request.url);
  if(!appShell) return;
  e.respondWith(fetch(e.request).then(res=>{caches.open(CACHE).then(c=>c.put(e.request,res.clone()));return res;}).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('./index.html'))));
});
