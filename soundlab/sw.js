const name='uju-lab-v2',home=new URL('./',self.location.href).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(name);await cache.add(new Request(home,{cache:'reload'}));await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('uju-lab-')&&key!==name)await caches.delete(key);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode!=='navigate'||![home,home+'index.html'].includes(u.origin+u.pathname))return;
 e.respondWith((async()=>{
   const cache=await caches.open(name);
   try{const r=await fetch(e.request,{cache:'no-store'});if(r.ok)await cache.put(home,r.clone());return r.ok?r:await cache.match(home)||r}
   catch{return cache.match(home)}
 })());
});
