const CACHE="goldfish-tank-v1.2";
const FILES=["./", "./index.html", "./app.js", "./style.css", "./manifest.webmanifest", "./assets/ClassicFish0.png", "./assets/ClassicFish1.png", "./assets/ClassicFish2.png", "./assets/ClassicFish3.png", "./assets/Cyberpunk.png", "./assets/Goldfish0.png", "./assets/Goldfish1.png", "./assets/Goldfish10.png", "./assets/Goldfish11.png", "./assets/Goldfish2.png", "./assets/Goldfish3.png", "./assets/Goldfish4.png", "./assets/Goldfish5.png", "./assets/Goldfish6.png", "./assets/Goldfish7.png", "./assets/Goldfish8.png", "./assets/Goldfish9.png", "./assets/Japanese.png", "./assets/Normal.png", "./assets/SharkPixels.png", "./assets/Visitor0.png", "./assets/Visitor1.png", "./assets/Visitor2.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('goldfish-tank-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
