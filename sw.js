/* 教檢教甄題庫 service worker（GitHub 版）
   - 網頁、data.js、fonts.css、manifest：網路優先（每次都向伺服器確認），離線才用快取 → 有新版一定拿到新版，不會卡在舊版。
   - 字型檔、vendor、題目附圖、圖示：先用快取，背景再更新。
   - status.json（維修公告／新版本輪詢）、其他網域（Firebase、Google）、非 GET 請求：完全不經過這裡。 */
const VER='fb99a6489b';
const C_MAIN='texam-main-'+VER,C_ASSET='texam-asset-'+VER;
const PRE=['./','data.js','fonts/fonts.css','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();
 e.waitUntil(caches.open(C_MAIN).then(c=>Promise.all(PRE.map(u=>fetch(u,{cache:'no-cache'}).then(r=>r.ok&&c.put(key(new URL(u,self.registration.scope)),r)).catch(()=>{})))))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('texam-')&&k!==C_MAIN&&k!==C_ASSET).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
const SCOPE=()=>new URL(self.registration.scope);
/* 快取的 key：網頁一律存成「scope 根目錄」，data.js 去掉 ?v=，避免同一檔存很多份 */
function key(u){u=new URL(u);const p=u.pathname.slice(SCOPE().pathname.length);
 if(p===''||p==='index.html')return SCOPE().href;
 if(p==='data.js'||p==='fonts/fonts.css'||p==='manifest.webmanifest')return u.origin+u.pathname;
 return u.href}
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin)return;
 if(!u.pathname.startsWith(SCOPE().pathname))return;
 const p=u.pathname.slice(SCOPE().pathname.length);
 if(/(^|\/)status\.json$/.test(p)||p==='sw.js'||p.startsWith('beta/'))return;
 const nav=r.mode==='navigate'||p===''||p==='index.html';
 if(nav||p==='data.js'||p==='fonts/fonts.css'||p==='manifest.webmanifest')e.respondWith(netFirst(r,nav));
 else if(/^(fonts|vendor|figs)\/|^icon-.*\.png$|^apple-touch-icon\.png$/.test(p))e.respondWith(cacheFirst(r));
});
async function netFirst(r,nav){const k=key(r.url);
 try{const res=await fetch(nav?new Request(r.url,{cache:'no-cache',credentials:'same-origin'}):new Request(r,{cache:'no-cache'}));
  if(res&&res.ok&&res.type==='basic'){const c=await caches.open(C_MAIN);c.put(k,res.clone())}
  return res}
 catch(err){const c=await caches.open(C_MAIN);const hit=await c.match(k)||await caches.match(r,{ignoreSearch:true})||(nav?await c.match(SCOPE().href):null);
  if(hit)return hit;
  return new Response(nav?'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>離線中</title><body style="font-family:sans-serif;padding:32px;line-height:1.7"><h2>目前沒有網路</h2><p>這台裝置還沒存到網站內容。連上網路、打開一次網站之後，就可以離線使用。</p></body>':'',{status:nav?200:504,headers:{'Content-Type':'text/html; charset=utf-8'}})}}
async function cacheFirst(r){const c=await caches.open(C_ASSET);const hit=await c.match(r);
 const net=fetch(r).then(res=>{if(res&&res.ok&&res.type==='basic')c.put(r,res.clone());return res}).catch(()=>null);
 if(hit)return hit;const res=await net;return res||new Response('',{status:504})}
