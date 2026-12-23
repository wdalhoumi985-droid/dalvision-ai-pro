/* DALVISION AI — stable release. Update BUILD for every published revision. */
'use strict';
const RELEASE='17.1.0';
const BUILD="9ee78fb87f4d44f09ebaf54f5b3c0888";
const ASSETS=[{"path":"index.html","size":873763,"sha256":"26a745eafb9b2cafbdda3b70a5b3b75c24447869eac7a041e6af8ebba1eac433"},{"path":"manifest.webmanifest","size":703,"sha256":"1796b97ea6b89778d4b7899d395ba66c4623597cdc5c4c4be2a020d64b41774e"},{"path":"icons/icon-192.png","size":1757,"sha256":"3ad74d87c7f35f7ebc8afe2836561c3ff4079cc03e356b1ce0dd4b2de5be63a0"},{"path":"icons/icon-512.png","size":4864,"sha256":"3d14a17a8b5b468be05843377f8e1be0e1b0ab9886fa26d52730d45401b9aad5"},{"path":"icons/maskable-512.png","size":4864,"sha256":"3d14a17a8b5b468be05843377f8e1be0e1b0ab9886fa26d52730d45401b9aad5"},{"path":"icons/apple-touch-icon.png","size":1637,"sha256":"e82b3c729d1274708539a27b4cbee1072b2d0d6d9a65674030a1ba241b8c55ca"}];
const scope=new URL(self.registration.scope);
const prefix='dalvision-pwa:'+scope.href+':';
const cacheName=prefix+RELEASE+':'+BUILD;
const assets=new Map(ASSETS.map(x=>[new URL(x.path,scope).href,x]));
const index=new URL('index.html',scope).href;
async function digest(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')}
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
 // Validate every static file before writing any. Never cache projects or requests outside the release.
 const verified=await Promise.all([...assets].map(async([url,entry])=>{
  const res=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error'});
  if(!res.ok||res.type==='opaque')throw Error('Release unavailable: '+entry.path);
  const body=await res.clone().arrayBuffer();
  if(body.byteLength!==entry.size||await digest(body)!==entry.sha256)throw Error('Release integrity mismatch: '+entry.path);
  return [url,res];
 }));
 const cache=await caches.open(cacheName);
 try{for(const [url,res] of verified)await cache.put(url,res);}
 catch(e){await caches.delete(cacheName);throw e;}
 // Deliberately no skipWaiting here. New releases wait for explicit confirmation or last old window to close.
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('message',ev=>{
 const src=ev.source;
 if(ev.data?.type==='DALVISION_ACTIVATE'&&src?.url&&src.url.startsWith(scope.href)&&src.type==='window')ev.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',ev=>{
 const req=ev.request;if(req.method!=='GET')return;
 const u=new URL(req.url);if(u.origin!==scope.origin)return;
 let key=null;
 if(req.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===new URL(index).pathname))key=index;
 else if(assets.has(u.href))key=u.href;
 if(!key)return;
 ev.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  const cached=await cache.match(key);
  if(cached)return cached;
  // Do not mix mismatched release assets or cache arbitrary network responses.
  return new Response('DALVISION : cache incomplet. Réouvrez l’application en ligne puis vérifiez les mises à jour.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
 })());
});
