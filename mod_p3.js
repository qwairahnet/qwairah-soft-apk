/* ===== mod_p3.js — الإرسال التلقائي، جهات الاتصال، الحاسبة، الكاميرا، إعدادات الميزات المتقدمة ===== */
const P3_DEF={auto:true,autoCh:'wa',autoMode:'img_text',welcome:false,smsDirect:false,
 contactsTap:false,calc:true,camDocs:true,camFacing:'environment',camBarcode:true,speakOps:false,
 hidePhoneStrip:true,chIcons:true,accDocs:true,vpager:true,hpager:true,hideEmpty:false,grpOrder:[],
 ai_pdf:true,ai_jpg:true,ai_png:true,ai_xls:true,ai_print:true,ai_share:true,ai_auth:true,ai_notice:true,ai_send:true,
 ui:'ar',country:'YE',lang2:'en',bilingual:true,
 secOn:false,secCam:true,secVideo:false,secWebAuthn:false,secLive:false,secStrict:false,secAiUrl:'',
 emails:'',emailActive:'',openFile:'share',simpleAuto:true};
function p3c(){const s=DB.settings;s.p3=Object.assign({},P3_DEF,s.p3||{});if(!s.p3.waMig){s.p3.waMig=1;s.p3.auto=true;s.p3.autoCh='wa';s.p3.autoMode='img_text'}return s.p3}
const p3Style=document.createElement('style');
p3Style.textContent=`
.p3calcb{border:0;background:#0d6e3f;color:#fff;border-radius:8px;width:30px;height:30px;font-size:16px;cursor:pointer;flex:0 0 auto;margin-inline-start:4px;padding:0;line-height:30px}
.p3wrap{display:flex;align-items:center;gap:0;width:100%}.p3wrap>input{flex:1 1 auto;min-width:0}
.p3calc{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.p3calc button{padding:14px 0;font-size:20px;border-radius:10px;border:1px solid #d5ddd8;background:#f4f7f5;cursor:pointer}
.p3calc button.op{background:#e8f1ec;font-weight:700}.p3calc button.eq{background:#0d6e3f;color:#fff}
.p3disp{direction:ltr;text-align:right;font-size:26px;font-weight:700;padding:10px;background:#f4f7f5;border-radius:10px;min-height:48px;margin-bottom:8px;word-break:break-all}
.p3cam video{width:100%;max-height:60vh;border-radius:10px;background:#000}
.p3hp{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;gap:0}.p3hp::-webkit-scrollbar{display:none}
.p3hp>.p3pg{flex:0 0 100%;scroll-snap-align:start;min-width:0;padding:2px}
.p3chips{display:flex;gap:6px;overflow-x:auto;padding:4px 0 8px;scrollbar-width:none}.p3chips::-webkit-scrollbar{display:none}
.p3chip{flex:0 0 auto;padding:7px 12px;border-radius:18px;background:#e8f1ec;border:1px solid #cfe0d6;font-size:13px;cursor:pointer;white-space:nowrap}.p3chip.on{background:#0d6e3f;color:#fff}
.p3acc{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px;border:1px solid #e1e8e4;border-radius:12px;margin:6px 0;background:#fff}
.p3acc small{display:block;color:#6b7a72}.p3acc .acts{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
.p3vp{display:flex;flex-direction:column;max-height:132px;overflow-y:auto;scroll-snap-type:y mandatory;scrollbar-width:none}.p3vp::-webkit-scrollbar{display:none}
.p3vp>.bcard{scroll-snap-align:start;flex:0 0 120px;margin:0 0 6px}
.p3vp.sel .bcard.cursel{outline:3px solid #d9a21b}
.p3chrow{display:flex;gap:10px;justify-content:center;margin:10px 0}.p3chrow button{width:48px;height:48px;border-radius:50%;border:0;font-size:22px;color:#fff;cursor:pointer}
.p3thumb{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #ccc}
.p3tabs{display:flex;gap:8px;margin-bottom:8px}.p3tabs button{flex:1;padding:12px;border-radius:12px;border:1px solid #cfe0d6;background:#e8f1ec;font-size:16px;font-weight:700}.p3tabs button.on{background:#0d6e3f;color:#fff}
`;
document.head.appendChild(p3Style);

/* ---------- فتح الملف: سؤال ---------- */
function p3AskOpen(name){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};
 modal({title:'📂 '+esc(name),body:'<div class="note">اختر ما تريد: فتح الملف في تطبيق متاح على الجهاز أو حفظه/تنزيله فقط.</div>',
  buttons:[{label:'📤 فتح/مشاركة في تطبيق',cls:'btn orange',fn:()=>fin('share')},{label:'💾 تنزيل فقط',cls:'btn gold',fn:()=>fin('download')},{label:'إلغاء',cls:'btn',fn:()=>fin('cancel')}]});
 const t=setInterval(()=>{if(!document.querySelector('#modal-root .mback')){clearInterval(t);fin('cancel')}},400)})}

/* ---------- جهات الاتصال ---------- */
function p3ParseVcf(txt){const out=[];txt.split(/END:VCARD/i).forEach(b=>{const fn=(b.match(/^FN[^:]*:(.+)$/mi)||[])[1];const tel=(b.match(/^TEL[^:]*:(.+)$/mi)||[])[1];if(tel)out.push({name:(fn||'').trim(),phone:tel.trim()})});return out}
async function p3PickContact(inputId,nameId){
 const el=$('#'+inputId);if(!el)return;const nm=nameId&&$('#'+nameId);
 const apply=(name,phone)=>{el.value=String(phone).replace(/[\s-]/g,'');if(nm&&!nm.value&&name)nm.value=name;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))};
 if(isNative){try{const r=await nat('QwairahNative','pickContact');if(r&&r.phone){apply(r.name,r.phone);return}return}catch(e){if(isCancel(e))return}}
 if('contacts' in navigator&&navigator.contacts&&navigator.contacts.select){
  try{const r=await navigator.contacts.select(['name','tel'],{multiple:false});if(r&&r.length&&r[0].tel&&r[0].tel.length){apply(r[0].name&&r[0].name[0],r[0].tel[0]);return}return}catch(e){}}
 /* بديل للآيفون وسطح المكتب: استيراد ملف جهات اتصال vCard (.vcf) */
 const inp_=document.createElement('input');inp_.type='file';inp_.accept='.vcf,text/vcard,text/x-vcard';
 inp_.onchange=async()=>{const f=inp_.files[0];if(!f)return;const list=p3ParseVcf(await f.text());
  if(!list.length){toast('لا أرقام في الملف','err');return}
  if(list.length===1){apply(list[0].name,list[0].phone);return}
  modal({title:'📇 اختر جهة اتصال',body:`<input id="p3vq" placeholder="بحث" style="width:100%;margin-bottom:6px"><div id="p3vl" style="max-height:50vh;overflow:auto">${list.map((c,i)=>`<div class="p3acc" data-s="${esc(c.name+' '+c.phone)}" onclick="p3VcfUse(${i})"><div><b>${esc(c.name||'—')}</b><small dir="ltr">${esc(c.phone)}</small></div></div>`).join('')}</div>`,buttons:[{label:'إغلاق',cls:'btn'}]});
  window.__p3vl=list;window.__p3vTarget=[inputId,nameId];
  $('#p3vq').oninput=function(){const q=this.value.trim();document.querySelectorAll('#p3vl .p3acc').forEach(d=>d.style.display=d.dataset.s.includes(q)?'':'none')};
 };
 const m=await new Promise(r=>{modal({title:'📇 جهات الاتصال',body:'<div class="note">متصفحك لا يدعم قراءة جهات الاتصال مباشرة. صدّر جهات الاتصال كملف vCard (.vcf) من تطبيق الأسماء ثم اخترها هنا، أو اكتب الرقم يدوياً.</div>',buttons:[{label:'📂 اختيار ملف .vcf',cls:'btn orange',fn:()=>{r('f');inp_.click()},keep:false},{label:'⌨️ كتابة الرقم',cls:'btn gold',fn:()=>r('m')},{label:'إلغاء',cls:'btn',fn:()=>r('')}]});
 });
 if(m==='m'){const v=await promptBox('أدخل رقم الجوال','','+9677XXXXXXXX');if(v)apply('',v)}
}
function p3VcfUse(i){const c=window.__p3vl[i],[a,b]=window.__p3vTarget;const el=$('#'+a);el.value=String(c.phone).replace(/[\s-]/g,'');const nm=b&&$('#'+b);if(nm&&!nm.value)nm.value=c.name;el.dispatchEvent(new Event('change',{bubbles:true}));closeTopModal()}
/* يستبدل الدالة القديمة: كل حقول الهاتف تستخدم نفس المنتقي */
async function pickContact(inputId){return p3PickContact(inputId,inputId==='na_phone'?'na_name':null)}

/* ---------- الحاسبة ---------- */
function p3Eval(src){
 const s=fixNum(src).replace(/×/g,'*').replace(/÷/g,'/').replace(/٫/g,'.').replace(/\s/g,'');let i=0;
 const peek=()=>s[i];
 function num_(){let st=i;if(s[i]==='('){i++;const v=expr();if(s[i]!==')')throw 0;i++;return pct(v)}
  while(i<s.length&&/[\d.]/.test(s[i]))i++;if(st===i)throw 0;return pct(parseFloat(s.slice(st,i)))}
 function pct(v){while(s[i]==='%'){i++;v=v/100}return v}
 function unary(){if(s[i]==='-'){i++;return -unary()}if(s[i]==='+'){i++;return unary()}return num_()}
 function term(){let v=unary();while(s[i]==='*'||s[i]==='/'){const o=s[i++];const r=unary();v=o==='*'?v*r:v/r}return v}
 function expr(){let v=term();while(s[i]==='+'||s[i]==='-'){const o=s[i++];const r=term();v=o==='+'?v+r:v-r}return v}
 const v=expr();if(i!==s.length||!isFinite(v))throw 0;return Math.round(v*1e8)/1e8}
function p3Calc(targetId){
 let ex='';const t=targetId&&$('#'+targetId);if(t&&t.value)ex=String(t.value);
 const keys=['C','(',')','÷','7','8','9','×','4','5','6','-','1','2','3','+','0','.','⌫','='];
 modal({title:'🧮 الحاسبة',body:`<div class="p3disp" id="p3d">${esc(ex)||'0'}</div><div class="p3calc">${keys.map(k=>`<button type="button" class="${/[÷×\-+]/.test(k)?'op':k==='='?'eq':''}" data-k="${k}">${k}</button>`).join('')}</div>`,
  buttons:[{label:t?'✔ استخدام الناتج في الحقل':'إغلاق',cls:'btn orange',fn:()=>{if(!t)return;try{const v=p3Eval(ex||'0');t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){toast('عملية غير صحيحة','err');return false}}},{label:'إلغاء',cls:'btn'}]});
 const d=$('#p3d');const show=()=>d.textContent=ex||'0';
 document.querySelectorAll('.p3calc button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;
  if(k==='C')ex='';else if(k==='⌫')ex=ex.slice(0,-1);else if(k==='='){try{ex=String(p3Eval(ex))}catch(e){toast('عملية غير صحيحة','err')}}else ex+=k;show()});
}
/* يضيف زر الحاسبة بجانب كل حقل مبلغ، وزر جهات الاتصال بجانب حقول الهاتف */
function p3Decorate(root){
 const c=p3c();
 root.querySelectorAll('input[type=number]:not([data-p3]),input[inputmode=decimal]:not([data-p3])').forEach(el=>{
  el.dataset.p3='1';if(!c.calc||el.readOnly||el.closest('.p3calc')||el.type==='range')return;if(!el.id)return;
  if(el.closest('.p3wrap'))return;
  const w=document.createElement('span');w.className='p3wrap';el.parentNode.insertBefore(w,el);w.appendChild(el);
  const b=document.createElement('button');b.type='button';b.className='p3calcb';b.title='حاسبة';b.textContent='🧮';b.onclick=()=>p3Calc(el.id);w.appendChild(b)});
 root.querySelectorAll('input[type=tel]:not([data-p3t])').forEach(el=>{
  el.dataset.p3t='1';if(!el.id)return;
  if(el.id!=='na_phone'&&!el.closest('.p3wrap')){const w=document.createElement('span');w.className='p3wrap';el.parentNode.insertBefore(w,el);w.appendChild(el);
   const b=document.createElement('button');b.type='button';b.className='p3calcb';b.title='جهات الاتصال';b.textContent='📇';b.onclick=()=>pickContact(el.id);w.appendChild(b)}
  el.addEventListener('focus',()=>{if(p3c().contactsTap&&!el.value)pickContact(el.id)})});
}
(function(){let q=0;const run=()=>{q=0;try{p3Decorate(document.body)}catch(e){}};
 const mo=new MutationObserver(()=>{if(!q)q=setTimeout(run,60)});
 const start=()=>{mo.observe(document.body,{childList:true,subtree:true});run()};
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start)})();

/* ---------- الكاميرا ---------- */
async function p3Camera({facing='environment',video=false,secs=3,title='📷 الكاميرا',auto=false}={}){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return p3FileCapture(video,facing);
 let stream;
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:video?480:1280}},audio:!!video})}
 catch(e){try{if(video)stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing}});else throw e}catch(e2){toast('تعذّر فتح الكاميرا — تحقق من الإذن','err');return p3FileCapture(video,facing)}}
 return new Promise(resolve=>{
  let done=false;const stop=()=>stream.getTracks().forEach(t=>t.stop());
  const fin=v=>{if(done)return;done=true;stop();resolve(v)};
  const snap=()=>{const v=$('#p3cv');if(!v||!v.videoWidth){toast('الكاميرا لم تجهز بعد','info');return null}
   const W=Math.min(1024,v.videoWidth),H=Math.round(v.videoHeight*W/v.videoWidth);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(v,0,0,W,H);return c.toDataURL('image/jpeg',0.8)};
  const rec=()=>{try{const mt=['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
    if(!mt){toast('تسجيل الفيديو غير مدعوم هنا — تم أخذ صورة','info');const s=snap();if(s)fin({image:s});return}
    const mr=new MediaRecorder(stream,{mimeType:mt,videoBitsPerSecond:250000}),ch=[];mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
    mr.onstop=()=>{const fr=new FileReader();fr.onload=()=>fin({image:p3Last,video:fr.result});fr.readAsDataURL(new Blob(ch,{type:mt.split(';')[0]}))};
    p3Last=snap();mr.start();toast('يتم التسجيل '+secs+' ثوانٍ…','info');setTimeout(()=>{try{mr.stop()}catch(e){}},secs*1000)}catch(e){toast('تعذّر التسجيل','err');fin(null)}};
  let p3Last=null;
  modal({title,body:`<div class="p3cam"><video id="p3cv" autoplay playsinline muted></video></div>`,
   buttons:[{label:video?'🎥 تسجيل':'📸 التقاط',cls:'btn orange',keep:true,fn:()=>{if(video)rec();else{const s=snap();if(s){closeTopModal();fin(s)}}}},{label:'إلغاء',cls:'btn',fn:()=>fin(null)}]});
  const v=$('#p3cv');v.srcObject=stream;v.play().catch(()=>{});
  const w=setInterval(()=>{if(done){clearInterval(w);return}if(!document.getElementById('p3cv')){clearInterval(w);fin(null)}},500);
  if(auto){setTimeout(()=>{if(!done){if(video)rec();else{const s=snap();if(s){closeTopModal();fin(s)}}}},1200)}
 });
}
function p3FileCapture(video,facing){return new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept=video?'video/*,image/*':'image/*';i.setAttribute('capture',facing==='user'?'user':'environment');
 i.onchange=()=>{const f=i.files[0];if(!f){res(null);return}const r=new FileReader();r.onload=()=>res(video?(f.type.startsWith('video')?{image:null,video:r.result}:{image:r.result}):r.result);r.readAsDataURL(f)};i.click()})}
function p3Compress(dataUri,max=1280){return new Promise(res=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.8))};im.onerror=()=>res(dataUri);im.src=dataUri})}
/* حقل المرفق: كاميرا داخل التطبيق + المعرض (يستبدل الدالة القديمة، ويحافظ على window.img_<id>) */
function imgField(id,label='📷 مرفق / تصوير مستند'){
 const c=p3c();
 return fld(label,`<div style="display:flex;gap:6px;flex-wrap:wrap">${c.camDocs?`<button type="button" class="btn gold sm" onclick="p3AttCam('${id}')">📷 الكاميرا</button>`:''}<button type="button" class="btn sm" onclick="document.getElementById('${id}').click()">🖼️ من المعرض</button>${c.camDocs?`<button type="button" class="btn sm" onclick="p3AttCam('${id}',true)">🤳 أمامية</button>`:''}</div><input type="file" id="${id}" accept="image/*" style="display:none" onchange="prevImg('${id}')"><div id="${id}_pv" class="imgpv"></div>`)}
async function p3AttCam(id,front){const d=await p3Camera({facing:front?'user':(p3c().camFacing||'environment'),title:'📷 تصوير مستند'});if(!d)return;const s=await p3Compress(d);window['img_'+id]=s;const pv=$('#'+id+'_pv');if(pv)pv.innerHTML=`<img src="${s}">`}

/* ---------- الإرسال التلقائي ---------- */
function p3Channels(a){const n=DB.settings.notif,c=p3c();if(c.autoCh==='wa'&&a.phone)return['wa'];const order=[c.autoCh,...['wa','tg','sms'].filter(k=>k!==c.autoCh)];
 const ok=order.filter(k=>n[k]&&a[k]);return ok.length?ok:(a.wa||a.sms||a.tg?order.filter(k=>a[k]).slice(0,1):[c.autoCh])}
async function p3SmsDirect(phone,text){try{await nat('QwairahNative','sendSms',{phone:normPhone(phone),text});return true}catch(e){return false}}
async function p3SendAuto(accId,title,detail,doc,opt={}){
 const a=getAcc(accId);if(!a||!a.phone){if(!opt.quiet)toast('لا يوجد رقم جوال لهذا الحساب','err');return false}
 const c=p3c(),text=noticeText(accId,title,detail||''),ch=(opt.ch||p3Channels(a))[0],mode=opt.mode||p9Mode(doc)||c.autoMode;const doc0=doc;if(doc0)doc=()=>p9Doc(typeof doc0==='function'?doc0():doc0,accId);
 try{
  if(ch==='sms'&&c.smsDirect&&isNative&&await p3SmsDirect(a.phone,text)){toast('أُرسلت الرسالة النصية إلى '+a.name,'ok');return true}
  if(!doc||mode==='text_only'||ch==='sms'){openChannel(ch,a.phone,text);return true}
  if(ch==='wa'){return await waDirect(a.phone,text,doc,mode)}
  if(ch==='tg'){return await tgDirect(a.phone,text,doc,mode)}
  const r=await shareNoticeAttachment(mode,accId,text,doc);
  if(r==='saved'&&ch==='wa'&&(mode==='img_text'||mode==='pdf_text'))openChannel('wa',a.phone,text);
  return true;
 }catch(e){if(!isCancel(e))toast(e.message,'err');return false}
}
function p3Explain(accId,title,detail){const b=accId?balanceLine(accId):'';return `تم حفظ ${title}. ${(detail||'').replace(/\n/g,'. ')}. ${b?'رصيد الحساب الآن '+b:''}`.replace(/[*_]/g,'')}
function offerNotice(accId,title,detail,doc){
 const c=p3c();
 if(c.speakOps){try{speakText(p3Explain(accId,title,detail),true)}catch(e){}}
 const a=getAcc(accId),n=DB.settings.notif;if(!a||!a.phone)return;
 if(c.auto){p3SendAuto(accId,title,detail,doc,{quiet:true});return}
 if(!(n.wa||n.sms||n.tg))return;if(!(a.wa||a.sms||a.tg))return;
 sendNotice(accId,noticeText(accId,title,detail),doc)}
/* عند إضافة رقم هاتف لحساب (جديد أو تعديل) */
function p3AccSaved(a,oldPhone){const c=p3c();if(!a||!a.phone||a.phone===oldPhone)return;
 if(c.welcome)setTimeout(()=>p3SendAuto(a.id,'تم تسجيل رقمك في حسابك لدينا','',null,{quiet:true}),400)}

/* ---------- تبويب الإعدادات «ميزات متقدمة» ---------- */
const P3_LANGS='ar en fr es de it pt ru tr fa ur he hi bn id ms zh ja ko vi th nl pl uk cs ro hu el sv da fi no sk bg hr sr sl lt lv et ca eu gl is ga cy mt sq mk bs hy ka az kk uz tg ky mn ne si ta te kn ml mr gu pa or as sd ps ku sw am ha yo ig zu xh af so rw mg ny sn st tn wo ti om my km lo fil jv su ceb haw mi sm to fj eo la yi'.split(' ');
function p3LangName(code,inLang){try{return new Intl.DisplayNames([inLang],{type:'language'}).of(code)}catch(e){return code}}
function p3Regions(){const out=[];const dn=new Intl.DisplayNames(['ar'],{type:'region'});const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 for(const x of A)for(const y of A){const c=x+y;try{const n=dn.of(c);if(n&&n!==c&&!/^(منطقة|Unknown)/.test(n))out.push([c,n])}catch(e){}}return out.sort((a,b)=>a[1].localeCompare(b[1],'ar'))}
const p3Chk=(k,l)=>`<label><input type="checkbox" id="p3_${k}" ${p3c()[k]?'checked':''}> ${l}</label>`;
function p3TabHtml(){
 const c=p3c(),secT=(typeof secTabHtml==='function')?secTabHtml():'';
 const langOpts=P3_LANGS.map(l=>[l,`${p3LangName(l,'ar')} — ${p3LangName(l,l)}`]);
 const ord=p3GroupOrder();
 return `
 <div class="card"><h4 class="sech">📨 الإرسال التلقائي للعملاء (حسب رقم الجوال)</h4>
  <div class="note">عند تفعيله: كل فاتورة/سند/قيد/مصارفة/كشف حساب يُحضَّر مباشرة للقناة المختارة بدون نافذة اختيار. <b>تنبيه صادق:</b> واتساب وتيليجرام لا يسمحان لأي تطبيق بالإرسال الصامت بالكامل؛ يُفتح المحادثة مع العميل والنص جاهزاً وتضغط «إرسال» مرة واحدة. الرسائل النصية على أندرويد تُرسل فعلياً دون لمس إذا فعّلت الإرسال المباشر (يطلب إذن SMS).</div>
  <div class="chk3">${p3Chk('auto','تفعيل الإرسال التلقائي بعد كل حفظ')}${p3Chk('welcome','إرسال رسالة ترحيب/رصيد عند إضافة رقم هاتف لحساب')}${p3Chk('smsDirect','رسالة نصية مباشرة على أندرويد (SEND_SMS)')}${p3Chk('speakOps','🔊 شرح صوتي لكل عملية محاسبية بعد حفظها (للأميين)')}</div>
  <div class="grid3">${fld('القناة الأساسية',sel('p3_autoCh',[['wa','واتساب'],['tg','تيليجرام'],['sms','رسالة نصية']],c.autoCh))}${fld('نوع المرسَل',sel('p3_autoMode',[['text_only','كتابة فقط'],['img_text','صورة مع الكتابة'],['img_only','صورة فقط'],['pdf_text','PDF مع الكتابة'],['pdf_only','PDF فقط']],c.autoMode))}${fld('فتح الملفات (PDF/JPG/PNG/Excel)',sel('p3_openFile',[['share','فتح في تطبيق متاح'],['ask','اسألني كل مرة'],['download','تنزيل/حفظ فقط']],c.openFile))}</div></div>
 <div class="card"><h4 class="sech">📇 جهات الاتصال والحاسبة والكاميرا</h4>
  <div class="chk3">${p3Chk('contactsTap','فتح جهات الاتصال عند الضغط على حقل هاتف فارغ')}${p3Chk('calc','🧮 أيقونة الحاسبة بجانب حقول المبالغ')}${p3Chk('camDocs','📷 تصوير المستندات بالكاميرا في الفواتير والسندات والقيود والمصارفة')}${p3Chk('camBarcode','📷 ماسح الباركود (الكاميرا الخلفية) في الأصناف')}</div>
  <div class="grid3">${fld('كاميرا المستندات الافتراضية',sel('p3_camFacing',[['environment','الخلفية'],['user','الأمامية']],c.camFacing))}</div></div>
 <div class="card"><h4 class="sech">🏦 صفحة الحساب وصفحة الحسابات</h4>
  <div class="chk3">${p3Chk('hpager','أقسام الحسابات كصفحات يُسحب بينها أفقياً')}${p3Chk('hideEmpty','إخفاء الأقسام الفارغة')}${p3Chk('vpager','التمرير الرأسي بين حسابات العملات داخل الحساب')}${p3Chk('accDocs','قسم مستندات الحساب (فواتير/سندات/قيود/مصارفات) بالفلتر والإجماليات')}
  ${p3Chk('hidePhoneStrip','إخفاء شريط الاتصال المباشر ورقم الهاتف')}${p3Chk('chIcons','إظهار أيقونات واتساب/تيليجرام/رسالة فقط')}
  ${p3Chk('ai_pdf','PDF')}${p3Chk('ai_jpg','JPG')}${p3Chk('ai_png','PNG')}${p3Chk('ai_xls','Excel')}${p3Chk('ai_print','طباعة')}${p3Chk('ai_share','مشاركة')}${p3Chk('ai_auth','مصادقة')}${p3Chk('ai_notice','إشعار الرصيد')}${p3Chk('ai_send','📤 إرسال الكشف للعميل')}</div>
  <h4 class="sech">ترتيب أقسام الحسابات</h4><div id="p3ord">${ord.map((g,i)=>`<div class="p3acc"><b>${i+1}. ${esc(g.name)}</b><span><button class="btn sm" onclick="p3Move(${i},-1)">▲</button> <button class="btn sm" onclick="p3Move(${i},1)">▼</button></span></div>`).join('')}</div></div>
 <div class="card"><h4 class="sech">🌍 اللغات والبلدان</h4>
  <div class="note">الواجهة الكاملة متوفرة بالعربية (الرسمية) والإنجليزية. باقي اللغات (حتى 100) متاحة للاختيار كلغة ثانية لأسماء الحسابات وللتقارير، وتُعرض الواجهة فيها بالإنجليزية حتى تُضاف ترجمتها.</div>
  <div class="grid3">${fld('لغة الواجهة',sel('p3_ui',langOpts,c.ui))}${fld('اللغة الثانية لأسماء الحسابات',sel('p3_lang2',langOpts,c.lang2))}${fld('البلد',sel('p3_country',p3Regions(),c.country))}</div>
  <div class="chk3">${p3Chk('bilingual','عرض اسم الحساب باللغتين (العربية + الثانية) في الحسابات والكشوفات')}</div></div>
 <div class="card"><h4 class="sech">📧 المزامنة عبر البريد</h4>
  <div class="note">أدخل بريداً واحداً أو أكثر (سطر لكل بريد). نفس البريد على كل الأجهزة = نفس مجموعة المزامنة تلقائياً (مع رابط خادم المزامنة من تبويب «المزامنة»). لا يتم الدخول إلى Gmail نفسه؛ البريد يُستخدم كمعرّف للمجموعة فقط.</div>
  <div class="grid2">${fld('البريد/البريدات',`<textarea id="p3_emails" rows="3" dir="ltr">${esc(c.emails)}</textarea>`)}${fld('البريد المفعّل الآن',sel('p3_emailActive',[['','—'],...c.emails.split(/\s+/).filter(Boolean).map(e=>[e,e])],c.emailActive))}</div></div>
 ${secT}
 <div class="actions"><button class="btn orange big" onclick="p3Save()">💾 حفظ الإعدادات</button></div>`;
}
function p3GroupOrder(){const c=p3c();const by=Object.fromEntries(GROUPS.map(g=>[g.id,g]));const ids=[...(c.grpOrder||[]).filter(i=>by[i]),...GROUPS.map(g=>g.id).filter(i=>!(c.grpOrder||[]).includes(i))];return ids.map(i=>by[i])}
function p3Move(i,d){const c=p3c(),o=p3GroupOrder().map(g=>g.id),j=i+d;if(j<0||j>=o.length)return;[o[i],o[j]]=[o[j],o[i]];c.grpOrder=o;commit();render()}
function p3Save(){
 const c=p3c();Object.keys(P3_DEF).forEach(k=>{const e=$('#p3_'+k);if(!e)return;if(e.type==='checkbox')c[k]=e.checked;else c[k]=e.value});
 const em=c.emails.split(/\s+/).map(x=>x.trim().toLowerCase()).filter(Boolean);c.emails=em.join('\n');
 if(c.emailActive&&!em.includes(c.emailActive.toLowerCase()))c.emailActive='';
 const act=c.emailActive||em[0];
 if(act){const sc=syncCfg();sc.room='em_'+fnv(act).toString(36)+'_'+act.replace(/[^a-z0-9]/g,'').slice(0,12)}
 if(typeof secSaveCfg==='function')secSaveCfg();
 commit();p3ApplyLang();toast('تم الحفظ ✔','ok');render()}
function fnv(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
