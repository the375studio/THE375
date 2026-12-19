// Тест по расстановкам WAC — офлайн-кэш. Данные матчей хранятся отдельно (IndexedDB/localStorage) и кэш их не трогает.
const CACHE='wact-v10';
const FILES=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-mask.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Сначала сеть (чтобы подхватывать обновления), при отсутствии сети или ответе дольше 3 с — копия из кэша.
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const net=fetch(r,{cache:'no-store'}).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res});
    const cached=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('index.html'):null);
    if(!cached)return net.catch(()=>new Response('Offline',{status:503}));
    const timeout=new Promise(ok=>setTimeout(()=>ok(cached),3000));
    return Promise.race([net.catch(()=>cached),timeout]);
  })());
});
