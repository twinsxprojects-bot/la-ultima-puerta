// Sirve los assets binarios guardados como texto base64 (.b64) en el repo,
// porque la herramienta de publicación solo sube archivos UTF-8.
const TYPES={mp4:'video/mp4',jpg:'image/jpeg',mp3:'audio/mpeg'};
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  const m=url.pathname.match(/\/assets\/(guardian|musica|voz)\/([^/]+)\.(mp4|jpg|mp3)$/);
  if(!m||url.origin!==self.location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open('ultima-puerta-assets-v1');
    const hit=await cache.match(e.request.url);
    if(hit)return hit;
    const r=await fetch(e.request.url+'.b64');
    if(!r.ok)return r;
    const b64=(await r.text()).trim();
    const bin=atob(b64);const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
    const resp=new Response(bytes,{headers:{'Content-Type':TYPES[m[3]],'Content-Length':String(bytes.length)}});
    cache.put(e.request.url,resp.clone());
    return resp;
  })());
});
