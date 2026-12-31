/* ===== mod_p3c.js — السمة الأمنية (وجه/فيديو/بصمة الجهاز)، ترجمة الواجهة، الجولة الصوتية ===== */
let SEC_PEND={};
function secPendReset(){SEC_PEND={}}
function secApplyPending(u){if(!u)return;DB.meta.sec=DB.meta.sec||{};const o=DB.meta.sec[u.id]=DB.meta.sec[u.id]||{};Object.assign(o,SEC_PEND);SEC_PEND={}}
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
function secState(uid){const t=Object.assign({},(DB.meta.sec||{})[uid]||{},SEC_PEND);return t}
function secUserHtml(u){const t=secState(u?u.id:'');
 const st=(ok,l)=>`<span style="color:${ok?'#0d6e3f':'#999'}">${ok?'✔':'○'} ${l}</span>`;
 return `<h4 class="sech">🔐 السمة الأمنية للمستخدم</h4><div class="note">تُسجَّل صورة الوجه (وفيديو بالصوت اختيارياً) وبصمة الجهاز؛ وعند الدخول بعد الرمز يُطلب التحقق وفق إعدادات «ميزات متقدمة ← السمة الأمنية».</div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn gold sm" onclick="secEnroll('photo')">📸 تسجيل صورة الوجه</button><button type="button" class="btn gold sm" onclick="secEnroll('video')">🎥 تسجيل فيديو + صوت (3 ثوانٍ)</button><button type="button" class="btn gold sm" onclick="secEnroll('cred')">🔑 تسجيل بصمة/قفل الجهاز</button><button type="button" class="btn sm" onclick="secEnroll('clear')">🗑️ مسح</button></div>
 <div id="sec_st" style="margin-top:6px;display:flex;gap:12px;flex-wrap:wrap">${st(t.photo,'صورة')} ${st(t.video,'فيديو/صوت')} ${st(t.cred,'بصمة الجهاز')} ${t.photo?`<img class="p3thumb" src="${t.photo}">`:''}</div>`}
function secRefresh(){const e=$('#sec_st');if(!e)return;const t=secState('');e.innerHTML=`${t.photo?'✔':'○'} صورة &nbsp; ${t.video?'✔':'○'} فيديو/صوت &nbsp; ${t.cred?'✔':'○'} بصمة الجهاز ${t.photo?`<img class="p3thumb" src="${t.photo}">`:''}`}
async function secEnroll(kind){
 if(kind==='clear'){SEC_PEND={photo:'',video:'',cred:''};secRefresh();return}
 if(kind==='photo'){const d=await p3Camera({facing:'user',title:'📸 صورة الوجه — انظر إلى الكاميرا'});if(d){SEC_PEND.photo=await p3Compress(typeof d==='string'?d:d.image,480);secRefresh();toast('تم تسجيل الصورة — اضغط حفظ المستخدم','ok')}return}
 if(kind==='video'){const d=await p3Camera({facing:'user',video:true,secs:3,title:'🎥 فيديو قصير — انظر وقل اسمك'});if(d&&d.video){SEC_PEND.video=d.video;if(d.image)SEC_PEND.photo=SEC_PEND.photo||await p3Compress(d.image,480);secRefresh();toast('تم تسجيل الفيديو — اضغط حفظ المستخدم','ok')}return}
 if(kind==='cred'){
  if(!window.PublicKeyCredential||!navigator.credentials){toast('هذا الجهاز/المتصفح لا يدعم بصمة الجهاز عبر الويب','err');return}
  try{const name=(V('um_name')||'user').trim();const cr=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Qwairah Soft'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name,displayName:name},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},timeout:60000}});
   SEC_PEND.cred=b64u(cr.rawId);secRefresh();toast('تم تسجيل بصمة الجهاز — اضغط حفظ المستخدم','ok')}catch(e){toast('لم يكتمل تسجيل البصمة: '+(e.name||e.message),'err')}}
}
async function secFace(dataUri){
 if(!('FaceDetector' in window))return null;
 try{const bl=await (await fetch(dataUri)).blob();const bm=await createImageBitmap(bl);const f=await new FaceDetector({fastMode:true,maxDetectedFaces:2}).detect(bm);return f.length}catch(e){return null}}
async function secLive(){
 const code=String(Math.floor(1000+Math.random()*9000));
 modal({title:'🔐 تحدٍّ حي',body:`<div class="p4card">انطق الرقم التالي بصوت واضح:<br><b style="font-size:42px;letter-spacing:6px">${code}</b></div>`,buttons:[{label:'إلغاء',cls:'btn'}]});
 try{const t=fixNum(await Promise.race([listenOnce(DB.settings.voice.lang||'ar-YE'),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),10000))]));closeTopModal();return t.replace(/\D/g,'').includes(code)}
 catch(e){closeTopModal();return /unsupported|support|not/i.test(String(e.message))?null:false}}
function secLog(u,ok,note,photo){const L=DB.meta.secLog=DB.meta.secLog||[];L.unshift({t:Date.now(),u:u.name,id:u.id,ok,note,photo:photo||''});if(L.length>40)L.length=40;commit()}
async function secAfterPin(u){
 const c=p3c();if(!c.secOn)return true;const t=(DB.meta.sec||{})[u.id];if(!t||(!t.photo&&!t.video&&!t.cred))return true;
 let ok=true,notes=[],photo='';
 if(c.secLive){const lv=await secLive();if(lv===false){ok=false;notes.push('فشل تحدي الحياة')}else if(lv===true)notes.push('تحدي الحياة ✔');else notes.push('تحدي الحياة غير مدعوم')}
 if(c.secWebAuthn&&t.cred){
  try{await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:unb64u(t.cred)}],userVerification:'required',timeout:60000}});notes.push('بصمة الجهاز ✔')}
  catch(e){ok=false;notes.push('فشلت بصمة الجهاز')}}
 if(ok&&c.secCam&&(t.photo||t.video)){
  const r=await p3Camera({facing:'user',video:!!c.secVideo,secs:2,title:'🔐 التحقق من الهوية — انظر إلى الكاميرا',auto:true});
  const img=r&&(typeof r==='string'?r:r.image);
  if(!img){notes.push('لم تُلتقط صورة');if(c.secStrict)ok=false}
  else{photo=await p3Compress(img,160);const n=await secFace(img);
   if(n===0){notes.push('لم يُكتشف وجه');if(c.secStrict)ok=false}else if(n>0)notes.push('وجه مكتشف ✔');else notes.push('صورة مسجّلة للمراجعة');
   if(ok&&c.secAiUrl&&navigator.onLine&&t.photo){try{const rs=await fetch(c.secAiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user:u.name,login:img,ref:t.photo})});const j=await rs.json();if(j&&j.match===false){ok=false;notes.push('خدمة التعرف: غير مطابق')}else if(j&&j.match===true)notes.push('خدمة التعرف: مطابق ✔')}catch(e){notes.push('تعذّر الاتصال بخدمة التعرف')}}}
 }
 secLog(u,ok,notes.join(' • '),photo);return ok}
function secTabHtml(){
 const c=p3c(),L=DB.meta.secLog||[];
 return `<div class="card"><h4 class="sech">🔐 السمة الأمنية (التعرف على من يستخدم النظام)</h4>
 <div class="note"><b>ماذا تفعل فعلياً:</b> بعد إدخال الرمز تُلتقط صورة الوجه من الكاميرا الأمامية (وفيديو بصوت اختيارياً) وتُحفظ في سجل يراجعه المالك مقارنةً بالصورة المسجَّلة؛ ويمكن اشتراط وجود وجه (إن دعم الجهاز FaceDetector) واشتراط بصمة/قفل الجهاز (WebAuthn: أندرويد/آيفون/ويندوز). <b>المطابقة الذكية للوجه</b> لا تُجرى داخل التطبيق؛ إن كان لديك خدمة تعرف على الوجوه ضع رابطها وسيُرسل لها التطبيق الصورتين عند توفر الإنترنت وتردّ بـ {"match":true|false}.</div>
 <div class="chk3">${p3Chk('secOn','تفعيل التحقق الأمني عند الدخول')}${p3Chk('secCam','التقاط صورة الوجه عند الدخول')}${p3Chk('secVideo','تسجيل فيديو + صوت قصير بدل الصورة')}${p3Chk('secWebAuthn','اشتراط بصمة/قفل الجهاز')}${p3Chk('secLive','تحدي حي: نطق رقم عشوائي عند الدخول')}${p3Chk('secStrict','منع الدخول عند الفشل (وإلا يُسجَّل فقط)')}</div>
 <div class="grid2">${fld('رابط خدمة التعرف على الوجه (اختياري)',inp('p3_secAiUrl',c.secAiUrl,'dir="ltr" placeholder="https://..."'))}</div>
 <h4 class="sech">سجل محاولات الدخول</h4>${L.length?`<div style="max-height:260px;overflow:auto">${L.map(x=>{const ref=((DB.meta.sec||{})[x.id]||{}).photo;return `<div class="p3acc"><div><b>${esc(x.u)}</b> ${x.ok?'✅':'⛔'}<small>${new Date(x.t).toLocaleString('ar')}</small><small>${esc(x.note||'')}</small></div><div style="display:flex;gap:4px">${ref?`<img class="p3thumb" src="${ref}" title="المسجّلة">`:''}${x.photo?`<img class="p3thumb" src="${x.photo}" title="عند الدخول">`:''}</div></div>`}).join('')}</div>`:'<div class="muted">لا محاولات مسجّلة</div>'}</div>`}

/* ---------- ترجمة الواجهة (عربي ⇄ إنجليزي) ---------- */
const P3_EN={'الرئيسية':'Home','الحسابات':'Accounts','المبيعات':'Sales','المشتريات':'Purchases','مصارفة العملات':'Currency Exchange','سند قبض / صرف':'Receipt / Payment Voucher','قيد يومي':'Journal Entry','عمليات مخزنية':'Stock Operations','قيود وحسابات':'Entries & Accounts','الأصناف':'Items','العملات':'Currencies','التقارير':'Reports','المركز المالي السريع':'Quick Financial Position','حفظ نسخة احتياطية':'Save Backup','حفظ في جوجل':'Save to Google','استرجاع نسخة':'Restore Backup','عرض سعر':'Quotation','طلب شراء':'Purchase Request','تعليم الاستخدام':'How to Use','العملاء (بسيط)':'Customers (Simple)','الموردون (بسيط)':'Suppliers (Simple)','الإعدادات':'Settings','حفظ':'Save','إلغاء':'Cancel','إغلاق':'Close','حذف':'Delete','تعديل':'Edit','إضافة':'Add','بحث':'Search','رجوع':'Back','نعم':'Yes','لا':'No','موافق':'OK',
'سند قبض':'Receipt Voucher','سند صرف':'Payment Voucher','فاتورة':'Invoice','كشف الحساب':'Account Statement','كشف حساب':'Account Statement','إشعار الرصيد':'Balance Notice','مصادقة':'Authenticate','الرصيد':'Balance','الإجمالي':'Total','المبلغ':'Amount','العملة':'Currency','التاريخ':'Date','الرقم':'No.','الاسم':'Name','الكمية':'Quantity','السعر':'Price','الخصم':'Discount','المدفوع':'Paid','المتبقي':'Remaining','الصافي':'Net','البيان':'Description','ملاحظات':'Notes','اسم الحساب':'Account Name','رقم الجوال':'Mobile Number','العميل':'Customer','المورد':'Supplier','العملاء':'Customers','الموردون':'Suppliers','الصناديق':'Cash Boxes','البنوك':'Banks','المخزن':'Warehouse','الصنف':'Item','الوحدة':'Unit','الباركود':'Barcode',
'حساب جديد':'New Account','إنشاء حساب جديد':'Create New Account','تعديل حساب':'Edit Account','إضافة وحفظ':'Add & Save','نقد':'Cash','آجل':'Credit','من تاريخ':'From date','إلى تاريخ':'To date','كل العملات':'All currencies','متزن':'Balanced','مدين':'Debit','دائن':'Credit','عليه':'Owes','له':'Credit','واتساب':'WhatsApp','تيليجرام':'Telegram','رسالة نصية':'SMS','المستخدمون والصلاحيات':'Users & Permissions','المزامنة':'Sync','ميزات متقدمة':'Advanced Features','ترويسة الطباعة':'Print Header','الأمان':'Security','النسخ الاحتياطي':'Backup','الإشعارات':'Notifications','اللغة':'Language','الصوت':'Voice','مستندات الحساب':'Account Documents','فواتير المبيعات':'Sales Invoices','فواتير المشتريات':'Purchase Invoices','مردودات المبيعات':'Sales Returns','مردودات المشتريات':'Purchase Returns','سندات القبض':'Receipt Vouchers','سندات الصرف':'Payment Vouchers','القيود اليومية':'Journal Entries','المصارفات':'Exchanges','كل المستندات':'All documents','تسجيل الدخول':'Sign in','رمز الدخول':'PIN','دخول':'Enter','الوضع البسيط':'Simple Mode','عملية جديدة':'New Transaction','سداد':'Payment','إرسال الكشف':'Send statement','حفظ الإعدادات':'Save settings','تم الحفظ ✔':'Saved ✔','لا توجد حركة بعد':'No activity yet','لا يوجد':'None','الحسابات ودليل الحسابات':'Accounts & Chart of Accounts','التقاط':'Capture','الكاميرا':'Camera','من المعرض':'From gallery','أمامية':'Front','حاسبة':'Calculator','الحاسبة':'Calculator','اسحب يميناً/يساراً للتنقل بين الأقسام':'Swipe left/right to move between sections'};
const P3_KEYS=Object.keys(P3_EN).sort((a,b)=>b.length-a.length);
const P3_ORIG=new Map();let P3_MO=null;
const P3_RTL=['ar','fa','he','ur','ps','sd','ku','yi'];
function p3Tr(t){const k=t.trim();if(!k)return t;if(P3_EN[k])return t.replace(k,P3_EN[k]);let o=t,ch=false;for(const a of P3_KEYS){if(a.length<4)continue;if(o.includes(a)){o=o.split(a).join(P3_EN[a]);ch=true}}return ch?o:t}
function p3TrNode(root){
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>/[؀-ۿ]/.test(n.nodeValue)&&!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)?1:3});
 const L=[];while(w.nextNode())L.push(w.currentNode);
 L.forEach(n=>{const v=n.nodeValue,r=p3Tr(v);if(r!==v){P3_ORIG.set(n,v);n.nodeValue=r}});
 (root.querySelectorAll?root.querySelectorAll('[placeholder],[title]'):[]).forEach(e=>{['placeholder','title'].forEach(a=>{const v=e.getAttribute(a);if(v&&/[؀-ۿ]/.test(v)){const r=p3Tr(v);if(r!==v){e.setAttribute(a,r)}}})})}
function p3ApplyLang(){
 const c=p3c(),ar=c.ui==='ar';document.documentElement.lang=c.ui;
 if(P3_MO){P3_MO.disconnect();P3_MO=null}
 if(ar){document.documentElement.dir='rtl';P3_ORIG.forEach((v,n)=>{if(n.isConnected)n.nodeValue=v});P3_ORIG.clear();return}
 document.documentElement.dir=P3_RTL.includes(c.ui)?'rtl':'ltr';
 p3TrNode(document.body);let q=0;
 P3_MO=new MutationObserver(ms=>{if(q)return;q=setTimeout(()=>{q=0;P3_MO&&P3_MO.disconnect();try{p3TrNode(document.body)}finally{P3_MO&&P3_MO.observe(document.body,{childList:true,subtree:true,characterData:true})}},80)});
 P3_MO.observe(document.body,{childList:true,subtree:true,characterData:true})}
function p3LangInit(){try{p3c();if(p3c().ui!=='ar')p3ApplyLang()}catch(e){}}

/* ---------- جولة تعليمية مصوّرة بالتعليق الصوتي ---------- */
const P3_TOUR=[
 ['home',{},'مرحباً بك في قويره سوفت. هذه الشاشة الرئيسية، فيها كل الأقسام: المبيعات والمشتريات والسندات والحسابات والتقارير. اضغط على أي أيقونة لفتحها.'],
 ['accounts',{},'من الحسابات تُنشئ العملاء والموردين والصناديق. اسحب يميناً أو يساراً للتنقل بين الأقسام. عند إضافة حساب اضغط على أيقونة جهات الاتصال لاختيار رقم الهاتف.'],
 ['invoices',{kind:'sale'},'في المبيعات تنشئ فاتورة بيع: اختر العميل والصنف والكمية والسعر، ثم احفظ. تُرسل الفاتورة تلقائياً للعميل حسب الإعدادات.'],
 ['invoices',{kind:'purchase'},'في المشتريات تسجل فواتير الشراء من الموردين وتزيد المخزون. يمكنك تصوير الفاتورة الورقية بالكاميرا وإرفاقها.'],
 ['vouchers',{},'سند القبض لما تستلم مالاً، وسند الصرف لما تدفع. اختر الصندوق والحساب والمبلغ. بجانب المبلغ أيقونة حاسبة.'],
 ['journals',{},'القيد اليومي ينقل مبلغاً من حساب إلى حساب آخر، مدين ودائن.'],
 ['exchange',{},'مصارفة العملات: بيع عملة وشراء أخرى بسعر الصرف، والنظام يحسب الفرق.'],
 ['items',{},'الأصناف: أضف صنفاً بالاسم والسعر والباركود، ويمكن مسح الباركود بالكاميرا الخلفية.'],
 ['simple',{t:'c'},'الوضع البسيط: دفتر ديون سريع للعملاء والموردين بأي عملة، منفصل عن المحاسبة، ويرسل الكشف بواتساب عند كل عملية.'],
 ['reports',{},'التقارير: ميزان المراجعة وكشوف الحسابات وأرباح المبيعات وحركة المخزون.'],
 ['settings',{},'من الإعدادات تضبط الإرسال التلقائي واللغة والسمة الأمنية والمزامنة والنسخ الاحتياطي. وإذا احتجت مساعدة اضغط تعليم الاستخدام.']];
let P3_TI=0,P3_TSPEAK=true;
function p3Tour(i){
 if(i===undefined)i=0;P3_TI=Math.max(0,Math.min(P3_TOUR.length-1,i));const s=P3_TOUR[P3_TI];
 try{go(s[0],s[1])}catch(e){}
 let b=document.getElementById('p3tour');if(!b){b=document.createElement('div');b.id='p3tour';b.style.cssText='position:fixed;inset:auto 0 0 0;z-index:9999;background:#0d3b27;color:#fff;padding:12px 14px;box-shadow:0 -4px 16px #0006;font-size:15px;line-height:1.7';document.body.appendChild(b)}
 b.innerHTML=`<div style="display:flex;justify-content:space-between;gap:8px"><b>🎓 جولة ${P3_TI+1}/${P3_TOUR.length}</b><button class="btn sm" onclick="p3TourStop()">✖ إنهاء</button></div><div id="p3tt">${esc(s[2])}</div><div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" onclick="p3Tour(${P3_TI-1})">◀ السابق</button><button class="btn orange sm" onclick="p3Tour(${P3_TI+1})">${P3_TI===P3_TOUR.length-1?'🏁':'التالي ▶'}</button><button class="btn gold sm" onclick="p3TourSay()">🔊 إعادة النطق</button></div>`;
 if(P3_TI===P3_TOUR.length-1&&i>P3_TOUR.length-1)p3TourStop();
 setTimeout(p3TourSay,500)}
function p3TourSay(){try{speechSynthesis&&speechSynthesis.cancel();speakText(P3_TOUR[P3_TI][2],true)}catch(e){}}
function p3TourStop(){try{speechSynthesis.cancel()}catch(e){}const b=document.getElementById('p3tour');if(b)b.remove()}
