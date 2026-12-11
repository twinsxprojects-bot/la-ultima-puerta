// Sirve los assets binarios guardados como texto base64 (.b64) en el repo,
// porque la herramienta de publicación solo sube archivos UTF-8.
// Soporta peticiones Range (206) para que Chrome reproduzca MP4/MP3.
const TYPES={mp4:'video/mp4',jpg:'image/jpeg',mp3:'audio/mpeg'};
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim())});
async function assetBytes(url){
  const cache=await caches.open('ultima-puerta-assets-v2');
  const hit=await cache.match(url);
  if(hit)return new Uint8Array(await hit.arrayBuffer());
  const r=await fetch(url+'.b64');
  if(!r.ok)return null;
  const b64=(await r.text()).trim();
  const bin=atob(b64);const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  cache.put(url,new Response(bytes.slice()));
  return bytes;
}
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  const m=url.pathname.match(/\/assets\/(guardian|musica|voz)\/([^/]+)\.(mp4|jpg|mp3)$/);
  if(!m||url.origin!==self.location.origin)return;
  e.respondWith((async()=>{
    const bytes=await assetBytes(e.request.url);
    if(!bytes)return new Response('Not found',{status:404});
    const type=TYPES[m[3]],total=bytes.length;
    const range=e.request.headers.get('range');
    const rm=range&&range.match(/^bytes=(\d*)-(\d*)$/);
    if(rm&&(rm[1]!==''||rm[2]!=='')){
      let start,end;
      if(rm[1]===''){const n=parseInt(rm[2],10);start=Math.max(0,total-n);end=total-1;}
      else{start=parseInt(rm[1],10);end=rm[2]===''?total-1:Math.min(parseInt(rm[2],10),total-1);}
      if(start>end||start>=total)
        return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
      const slice=bytes.slice(start,end+1);
      return new Response(slice,{status:206,headers:{
        'Content-Type':type,'Content-Length':String(slice.length),
        'Content-Range':'bytes '+start+'-'+end+'/'+total,'Accept-Ranges':'bytes'}});
    }
    return new Response(bytes,{headers:{
      'Content-Type':type,'Content-Length':String(total),'Accept-Ranges':'bytes'}});
  })());
});
