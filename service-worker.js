const CACHE_NAME = "time-by-pass-art-v5";
const CORE = ["./","./index.html","./style.css?v=art-20261225-1","./app.js","./Map.jpeg","./manifest.webmanifest","./assets/races/dwarf-warrior.svg","./assets/races/elf-archer.svg","./assets/races/human-mage.svg","./assets/races/orc-berserker.svg"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  const url=new URL(event.request.url);
  const externalArt=["cdn.getassetpack.com","img.itch.zone"].includes(url.hostname);
  if(url.origin!==self.location.origin&&!externalArt)return;
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
    if(response.ok||response.type==="opaque"){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy));}
    return response;
  }).catch(()=>externalArt?caches.match(event.request).then(cached=>cached||Response.error()):caches.match("./index.html"))));
});