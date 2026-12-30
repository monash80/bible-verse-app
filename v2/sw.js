// Serve from cache at once, refresh in the background. ESV API requests are never cached here.
const C='verse2-v2';
const FILES=['./','index.html','app.js','parse.js','manifest.webmanifest','../icon-180.png','../icon-192.png','../icon-512.png','lib/pdf.min.mjs','lib/pdf.worker.min.mjs','lib/mammoth.browser.min.js','lib/fflate.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('verse2-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).hostname==='api.esv.org')return;
  e.respondWith(caches.open(C).then(async c=>{
    const hit=await c.match(e.request);
    const net=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r});
    if(hit&&e.request.url.includes('/v2/lib/'))return hit; // large, unchanging files
    if(hit){e.waitUntil(net.catch(()=>{}));return hit}
    return net;
  }));
});
