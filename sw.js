// 우리의 우리 우주 — 앱(PWA) 서비스워커. 본섭 play.html 과 그 실행 파일만 다룸 (시험판 test/, soundlab/ 등은 그냥 통과).
// play.html 은 새 판을 먼저 받아오고(인터넷 없으면 저장본), 나머지는 저장본 먼저. VER 는 tools/release.py 가 매번 바꿈.
const VER='f4f0b94c5b';
const CACHE='uju-'+VER;
const CORE=['play.html','vendor/three-0.128.0.min.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('uju-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  const base=new URL('./',self.registration.scope).pathname, rel=u.pathname.startsWith(base)?u.pathname.slice(base.length):null;
  if(rel==null) return;
  const isPage=rel==='play.html';
  if(!isPage&&!CORE.includes(rel)) return;
  if(isPage){ e.respondWith(fetch(e.request).then(r=>{ const cp=r.clone(); caches.open(CACHE).then(c=>c.put('play.html',cp)); return r; }).catch(()=>caches.match('play.html'))); return; }
  e.respondWith(caches.match(rel).then(r=>r||fetch(e.request)));
});
