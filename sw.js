/* Keeps a copy of the website in the browser, so the app opens without internet.
   With internet the newest page is used, and the copy is replaced by it. Meals are not stored here. */
const OURS='home-cooked-meals-',CACHE=OURS+'1',HOME=new URL('./',location).href;
const FILES=[HOME,'style.css','app.js','meals.js','art.js','foods.js','calc.js','paste.js','me.js','manifest.webmanifest','icon-192.png','icon-512.png',
  'fonts/literata.woff2','fonts/literata-ext.woff2','fonts/hanken.woff2','fonts/hanken-ext.woff2'].map(f=>new URL(f,HOME).href);
const PATIENCE=4000;   // how long a slow connection may take before the copy is shown

self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));
});
/* Other sites under the same address keep their own caches, so only this app's old ones are removed. */
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(OURS)&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);url.search=url.hash='';
  const file=url.href===HOME+'index.html'?HOME:url.href;
  if(!FILES.includes(file))return;   // anything else is left to the browser
  const fresh=(async()=>{
    const res=await fetch(file,{cache:'no-cache'});
    if(!res.ok)throw new Error(res.status);
    await (await caches.open(CACHE)).put(file,res.clone());return res;
  })();
  e.waitUntil(fresh.catch(()=>{}));
  e.respondWith((async()=>{
    const copy=await caches.match(file,{cacheName:CACHE});
    if(!copy)return fresh;
    return Promise.race([fresh.catch(()=>copy),new Promise(r=>setTimeout(r,PATIENCE,copy))]);
  })());
});
