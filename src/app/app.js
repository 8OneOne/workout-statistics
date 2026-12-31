/* Автономний застосунок: сховище на пристрої (IndexedDB) і робота без інтернету.
   На тому самому домені живе й фінансовий застосунок, тому всі назви тут мають префікс tj або trenuvannia */
(()=>{
const open=new Promise((ok,no)=>{const r=indexedDB.open('trenuvannia',1);r.onupgradeneeded=()=>r.result.createObjectStore('docs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const d=await open;return new Promise((ok,no)=>{const t=d.transaction('docs',mode,mode==='readwrite'?{durability:'strict'}:undefined),q=fn(t.objectStore('docs'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error)})};
const md={fromCache:false,hasPendingWrites:false},subs=[],last=p=>p.split('/').pop(),snap=(id,v)=>({id,exists:v!==undefined,data:()=>v,metadata:md});
const all=async c=>{const r=IDBKeyRange.bound(c+'/',c+'/\uffff'),[k,v]=await Promise.all([tx('readonly',s=>s.getAllKeys(r)),tx('readonly',s=>s.getAll(r))]);return{docs:k.map((x,i)=>snap(last(x),v[i])),metadata:md}};
const get=async p=>snap(last(p),await tx('readonly',s=>s.get(p))),fire=p=>subs.forEach(f=>f(p));
const listen=(hit,read,next,error)=>{const go=p=>{if(p==null||hit(p))read().then(next,e=>error?.({code:'revoked',message:String(e)}))};subs.push(go);go(null);return()=>subs.splice(subs.indexOf(go),1)};
/* той самий набір функцій, що й у сховища claude.ai, тож сторінка працює без змін */
const db={doc:p=>({get:()=>get(p),set:async v=>{await tx('readwrite',s=>{s.put(JSON.parse(JSON.stringify(v)),p)});fire(p)},delete:async()=>{await tx('readwrite',s=>{s.delete(p)});fire(p)},onSnapshot:(n,e)=>listen(x=>x===p,()=>get(p),n,e)}),collection:c=>({onSnapshot:(n,e)=>listen(x=>x.startsWith(c+'/'),()=>all(c),n,e)})};
/* на телефоні файл віддаємо через «Поділитися», в інших браузерах звичайним завантаженням */
const downloads={async save({filename,data}){const f=new File([data],filename,{type:data.type});if(/iPhone|iPad|Android/.test(navigator.userAgent)&&navigator.canShare?.({files:[f]}))return navigator.share({files:[f]});const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}};
window.claude={use:async n=>n==='db'?open.then(()=>db,()=>null):n==='downloads'?downloads:null};
/* шрифт приходить із приватного файлу копії */
const wear=async s=>{try{const f=new FontFace('UAF Sans',Uint8Array.from(atob(s),c=>c.charCodeAt(0)));await f.load();document.fonts.add(f);dispatchEvent(new Event('resize'))}catch{}};
const font=async s=>{if(s===undefined)return tx('readonly',q=>q.get('font'));await tx('readwrite',q=>{q.put(s,'font')});wear(s)};font().then(s=>s&&wear(s)).catch(()=>{});
const alone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches,ls=(k,v)=>{try{return v===undefined?localStorage.getItem(k):localStorage.setItem(k,v)}catch{return null}};
if(!ls('tj-copy'))ls('tj-copy',Date.now());
const APP=window.TJ_APP={font,install:/iPhone|iPad/.test(navigator.userAgent)&&!alone,offline:false,copyAge:()=>(Date.now()-(+ls('tj-copy')||Date.now()))/864e5,copied:()=>ls('tj-copy',Date.now())};
navigator.storage?.persist?.().catch(()=>{});
/* Оновлення коду: перевіряємо під час відкриття й щопівгодини. Застосунок перезавантажується, лише коли нічого не вводять */
let touched=0;for(const x of['pointerdown','keydown'])addEventListener(x,()=>touched=Date.now(),true);
APP.version=document.querySelector('meta[name="tj-ver"]')?.content||'';APP.updated=!!(ls('tj-ver')&&ls('tj-ver')!==APP.version);ls('tj-ver',APP.version);
APP.reload=()=>location.reload();
const swap=()=>{if(!APP.fresh)return;if((APP.idle?.()??false)&&Date.now()-touched>4000)APP.reload();else APP.onFresh?.()};
if('serviceWorker'in navigator){const sw=navigator.serviceWorker,had=!!sw.controller;let reg=null,seen=0;
  const check=()=>{if(reg&&navigator.onLine&&Date.now()-seen>6e4){seen=Date.now();reg.update().catch(()=>{})}};
  sw.addEventListener('controllerchange',()=>{if(!had)return;APP.fresh=true;setTimeout(swap,600)});
  sw.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;check()}).catch(()=>{});sw.ready.then(()=>{APP.offline=true;APP.onReady?.()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){swap();check()}});addEventListener('online',check);setInterval(()=>{if(!document.hidden){swap();check()}},18e5)}
})();
