/* ===== mod_sync.js — مزامنة متعددة الأجهزة عبر خادم REST (Firebase Realtime DB أو متوافق) ===== */
const SYNC_COLS={boms:'id',prodOrders:'id',accounts:'id',items:'id',invoices:'id',vouchers:'id',journals:'id',exchanges:'id',stockOps:'id',openings:'id',quotes:'id',moves:'id',entries:'id',warehouses:'id',currencies:'code',cashCounts:'id',reminders:'id'};
function canon(o){if(o===null||typeof o!=='object')return JSON.stringify(o);if(Array.isArray(o))return '['+o.map(canon).join(',')+']';return '{'+Object.keys(o).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'}
function fnv(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(36)}
const docHash=d=>fnv(canon(d));

/* دالة دمج نقيّة: local{col:{id:doc}}, remote{col:{id:{u,h,d}|{u,t:1}}}, st{hash,mt}, now */
function syncMerge(local,remote,st,now){
 const apply={},push={},nst={hash:{},mt:{}};
 for(const col of Object.keys(SYNC_COLS)){
  const L=local[col]||{},R=remote[col]||{},H=(st.hash&&st.hash[col])||{},M=(st.mt&&st.mt[col])||{};
  const ids=new Set([...Object.keys(L),...Object.keys(R),...Object.keys(H)]);
  apply[col]={};push[col]={};nst.hash[col]={};nst.mt[col]={};
  for(const id of ids){
   const l=L[id],r=R[id],bh=H[id]===undefined?null:H[id];
   const lh=l?docHash(l):null;
   const lc=l?(lh!==bh):(bh!==null);           // تغيّر محلياً (تعديل/حذف)
   const mt=lc?(M[id]||now):(M[id]||0);
   const setPush=(doc)=>{const h=docHash(doc);push[col][id]={u:mt||now,h,d:doc};nst.hash[col][id]=h;nst.mt[col][id]=mt||now};
   const setTomb=()=>{push[col][id]={u:now,t:1};};
   const takeRemote=()=>{apply[col][id]=r.d;const h=docHash(r.d);nst.hash[col][id]=h;nst.mt[col][id]=r.u||0};
   if(!r){ if(l)setPush(l); continue }
   if(r.t){ if(!l)continue; if(!lc){apply[col][id]=null;continue} setPush(l); continue }
   const rc=(r.h!==bh);
   if(!l){ if(bh!==null){ if(!rc)setTomb(); else takeRemote() } else takeRemote(); continue }
   if(docHash(r.d)===lh){nst.hash[col][id]=lh;nst.mt[col][id]=mt;continue}
   if(!lc){takeRemote();continue}
   if(!rc){setPush(l);continue}
   ( (r.u||0)>mt ? takeRemote : ()=>setPush(l) )();
  }
 }
 return{apply,push,nst};
}

function syncCfg(){const o=DB.settings.other=DB.settings.other||{};o.sync=Object.assign({url:'',room:'',auto:true,last:0},o.sync||{});return o.sync}
function localSnapshot(){const out={};for(const c in SYNC_COLS){const k=SYNC_COLS[c];out[c]={};(DB[c]||[]).forEach(d=>{if(d&&d[k]!==undefined)out[c][d[k]]=d})}return out}
function syncUrl(path){const c=syncCfg();let u=c.url.trim().replace(/\/+$/,'');const q=u.includes('?')?u.slice(u.indexOf('?')):'';if(q)u=u.slice(0,u.indexOf('?'));return `${u}/${encodeURIComponent(c.room)}${path}.json${q}`}
async function syncHttp(method,path,body){
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),20000);
 try{const r=await fetch(syncUrl(path),{method,body:body===undefined?undefined:JSON.stringify(body),signal:ctl.signal,headers:body===undefined?{}:{'Content-Type':'application/json'}});
  if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}
}
let SYNCING=false;
async function syncNow(silent){
 const c=syncCfg();
 if(!c.url||!c.room){if(!silent)toast('اضبط رابط الخادم واسم المجموعة من الإعدادات ← المزامنة','err');return}
 if(!navigator.onLine){if(!silent)toast('لا يوجد اتصال','err');return}
 if(SYNCING)return;SYNCING=true;
 try{
  const remote=(await syncHttp('GET',''))||{};
  const rdata=remote.data||{};
  const st=DB.meta.sync=DB.meta.sync||{hash:{},mt:{}};
  const {apply,push,nst}=syncMerge(localSnapshot(),rdata,st,Date.now());
  let nApply=0,nPush=0;
  for(const col in apply){const k=SYNC_COLS[col];const arr=DB[col]=DB[col]||[];
   for(const id in apply[col]){const d=apply[col][id];const i=arr.findIndex(x=>x[k]===id);
    if(d===null){if(i>=0)arr.splice(i,1)}else if(i>=0)arr[i]=d;else arr.push(d);nApply++}}
  const patch={};
  for(const col in push)for(const id in push[col]){patch['data/'+col+'/'+id]=push[col][id];nPush++}
  /* التسلسلات: الأكبر يفوز */
  const rseq=remote.seq||{},lseq=DB.meta.seq||{},ms={};
  for(const k of new Set([...Object.keys(rseq),...Object.keys(lseq)])){const m=Math.max(rseq[k]||0,lseq[k]||0);ms[k]=m;lseq[k]=m}
  DB.meta.seq=lseq;patch['seq']=ms;
  /* قوائم نصية: اتحاد */
  for(const k of ['units','categories','itemGroups']){const u=[...new Set([...(DB[k]||[]),...(((remote.lists||{})[k])||[])])];DB[k]=u;patch['lists/'+k]=u}
  if(nPush||true)await syncHttp('PATCH','',patch);
  st.hash=nst.hash;st.mt=nst.mt;c.last=Date.now();LEDGER_CACHE=null;
  await flush(true);
  if(nApply||nPush){updateStrip();if(typeof render==='function'&&!document.querySelector('.mback'))render()}
  if(!silent)toast(`اكتملت المزامنة ✔ (وارد ${nApply} • صادر ${nPush})`,'ok');
  updateStrip();
 }catch(e){if(!silent)toast('فشلت المزامنة: '+(e.message||e),'err');console.warn('sync',e)}
 finally{SYNCING=false}
}
/* تهيئة جهاز جديد: استبدال البيانات بالكامل من السحابة */
async function syncPullReplace(){
 if(!await confirmBox('سيتم استبدال كل بيانات هذا الجهاز ببيانات السحابة. متابعة؟'))return;
 try{
  const remote=(await syncHttp('GET',''))||{};const rd=remote.data||{};
  if(!Object.keys(rd).length){toast('السحابة فارغة','err');return}
  for(const col in SYNC_COLS){DB[col]=Object.values(rd[col]||{}).filter(x=>!x.t).map(x=>x.d)}
  for(const k of ['units','categories','itemGroups'])if(remote.lists&&remote.lists[k])DB[k]=remote.lists[k];
  if(remote.seq)DB.meta.seq=remote.seq;
  const st=DB.meta.sync={hash:{},mt:{}};for(const col in SYNC_COLS){st.hash[col]={};st.mt[col]={};const k=SYNC_COLS[col];DB[col].forEach(d=>{st.hash[col][d[k]]=docHash(d);st.mt[col][d[k]]=Date.now()})}
  migrate();ensureSystem();LEDGER_CACHE=null;await flush(true);toast('تم تنزيل البيانات ✔','ok');goHome();
 }catch(e){toast('تعذّر التنزيل: '+(e.message||e),'err')}
}
function syncInit(){
 window.addEventListener('online',()=>{const c=syncCfg();if(c.auto&&c.url)setTimeout(()=>syncNow(true),800)});
 setInterval(()=>{const c=syncCfg();if(c.auto&&c.url&&navigator.onLine&&!document.hidden)syncNow(true)},120000);
 setTimeout(()=>{const c=syncCfg();if(c.auto&&c.url&&navigator.onLine)syncNow(true)},4000);
}
function saveSync(){const c=syncCfg();c.url=V('sy_url').trim();c.room=V('sy_room').trim().replace(/[.$#\[\]\/]/g,'_');c.auto=V('sy_auto')==='1';commit();toast('تم الحفظ ✔','ok');render()}
function syncTabHtml(){const c=syncCfg();
 return `<div class="card"><h4 class="sech">المزامنة التلقائية بين الأجهزة</h4>
 <div class="note">تعمل المزامنة عبر قاعدة بيانات سحابية تملكها أنت (مثل Firebase Realtime Database). ضع رابط القاعدة واسم المجموعة (نفسه في كل الأجهزة). عند توفر الإنترنت تُدمج التغييرات تلقائياً (الأحدث يفوز عند التعارض، والحذف يُنقل). للجهاز الجديد استخدم «تنزيل كامل» أولاً.</div>
 <div class="grid3">${fld('رابط الخادم',inp('sy_url',c.url,'dir="ltr" placeholder="https://xxxx-default-rtdb.firebaseio.com"'))}${fld('اسم المجموعة',inp('sy_room',c.room,'dir="ltr" placeholder="mycompany"'))}${fld('تلقائي',sel('sy_auto',[['1','نعم'],['0','يدوي فقط']],c.auto?'1':'0'))}</div>
 <div class="actions"><button class="btn orange" onclick="saveSync()">💾 حفظ</button><button class="btn gold" onclick="syncNow()">🔄 مزامنة الآن</button><button class="btn" onclick="syncPullReplace()">⬇️ تنزيل كامل (جهاز جديد)</button></div>
 <p class="muted" style="margin-top:8px">آخر مزامنة: ${c.last?new Date(c.last).toLocaleString('ar-YE'):'—'}</p></div>`}
