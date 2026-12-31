/* ===== mod_cloudbak.js — نسخة احتياطية يومية تلقائية إلى قاعدة المالك (REST / Firebase RTDB) ===== */
function cloudBakCfg(){const o=DB.settings.other=DB.settings.other||{};o.cloudBak=Object.assign({on:true,url:'',keep:30},o.cloudBak||{});return o.cloudBak}
function cloudBakUrl(){const c=cloudBakCfg();const r=DB.meta.remote||{};return String(c.url||r.backupUrl||'').trim().replace(/\/+$/,'')}
async function gzipB64(s){
 if(typeof CompressionStream==='undefined')return null;
 const cs=new CompressionStream('gzip'),w=cs.writable.getWriter();w.write(new TextEncoder().encode(s));w.close();
 const buf=new Uint8Array(await new Response(cs.readable).arrayBuffer());let bin='';
 for(let i=0;i<buf.length;i+=0x8000)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+0x8000));
 return btoa(bin);
}
async function cbHttp(method,path,body){
 const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),60000);
 try{const u=cloudBakUrl();const url=u.includes('?')?u.replace('?','/'+path+'.json?'):u+'/'+path+'.json';
  const r=await fetch(url,{method,body:body===undefined?undefined:JSON.stringify(body),signal:ctl.signal,headers:body===undefined?{}:{'Content-Type':'application/json'}});
  if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}
}
let CBAK_BUSY=false;
async function cloudBackupRun(force){
 const c=cloudBakCfg();const url=cloudBakUrl();
 if(!url||(!c.on&&!force)||!navigator.onLine||CBAK_BUSY||!DB)return false;
 const st=DB.meta.cloudBak=DB.meta.cloudBak||{};const d=today();
 const changed=st.ops!==DB.meta.ops;
 if(!force&&st.date===d&&!(changed&&Date.now()-(st.ts||0)>3*3600e3))return false;
 CBAK_BUSY=true;
 try{
  const key=DB.meta.device,raw=dbPayload(false),gz=await gzipB64(raw);
  const data=gz?'gz:'+gz:raw;
  const rec={ts:Date.now(),date:d,client:DB.settings.personal.name||'',app:brandName(),device:key,bytes:data.length,rawBytes:raw.length,enc:gz?'gzip-b64':'raw',data};
  await cbHttp('PUT',`backups/${key}/${d}`,rec);
  const {data:_x,...meta}=rec;await cbHttp('PUT',`backups_meta/${key}/${d}`,meta);
  st.date=d;st.ts=rec.ts;st.ops=DB.meta.ops;st.err='';st.bytes=rec.bytes;
  /* حذف الأقدم من المدة المحددة */
  try{const keys=Object.keys((await cbHttp('GET',`backups_meta/${key}`))||{}).sort();const keep=Math.max(3,+c.keep||30);
   for(const k of keys.slice(0,Math.max(0,keys.length-keep))){await cbHttp('DELETE',`backups/${key}/${k}`);await cbHttp('DELETE',`backups_meta/${key}/${k}`)}}catch(e){}
  await flush(true);
  if(force)toast('تم رفع النسخة الاحتياطية ✔','ok');
  return true;
 }catch(e){st.err=String(e.message||e);try{await flush(true)}catch(_){}if(force)toast('تعذّر الرفع: '+st.err,'err');return false}
 finally{CBAK_BUSY=false}
}
function cloudBakInit(){
 window.addEventListener('online',()=>setTimeout(()=>cloudBackupRun(false),3000));
 setInterval(()=>{if(navigator.onLine&&!document.hidden)cloudBackupRun(false)},3600e3);
}
function saveCloudBak(){const c=cloudBakCfg();c.on=V('cb_on')==='1';c.url=V('cb_url').trim();c.keep=Math.max(3,Math.min(365,N('cb_keep')||30));commit();toast('تم الحفظ ✔','ok');render()}
function cloudBakCardHtml(){const c=cloudBakCfg(),st=DB.meta.cloudBak||{},eff=cloudBakUrl();
 return `<div class="card"><h4 class="sech">☁️ النسخة الاحتياطية اليومية لدى المالك</h4>
 <div class="note">يرفع التطبيق نسخة كاملة مضغوطة من بياناتك مرة يومياً (وعند اتصال الإنترنت) إلى قاعدة المالك، فإن تعطّل جهازك تُسترجع بياناتك من هناك. الرابط يأتيك تلقائياً من ملف الترخيص، أو أدخله يدوياً.</div>
 <div class="grid3">${fld('الرفع التلقائي',sel('cb_on',[['1','مفعّل'],['0','متوقف']],c.on?'1':'0'))}${fld('رابط القاعدة',inp('cb_url',c.url,'dir="ltr" placeholder="'+(DB.meta.remote&&DB.meta.remote.backupUrl?'(من ملف الترخيص)':'https://xxxx-default-rtdb.firebaseio.com')+'"'))}${fld('الاحتفاظ (يوم)',numInp('cb_keep',c.keep))}</div>
 <p class="muted">الرابط الفعّال: ${eff?'<span dir="ltr">'+esc(eff)+'</span>':'غير مضبوط'} • آخر رفع: ${st.ts?new Date(st.ts).toLocaleString('ar-YE'):'—'}${st.err?' • <span style="color:#ffb070">خطأ: '+esc(st.err)+'</span>':''}</p>
 <div class="actions"><button class="btn orange" onclick="saveCloudBak()">💾 حفظ</button><button class="btn gold" onclick="cloudBackupRun(true)">⬆️ رفع نسخة الآن</button></div></div>`}
