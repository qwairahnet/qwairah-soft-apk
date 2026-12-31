'use strict';
/* ============ قـويــره سوفت — النواة: أدوات، تخزين، قاعدة البيانات ============ */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const r2=n=>Math.round((+n||0)*100+(n<0?-1e-9:1e-9))/100;
const num=(n,d=2)=>Number(n||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const qty=(n)=>Number(n||0).toLocaleString('en-US',{maximumFractionDigits:3});
const p2=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const nowTime=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())};
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const monthStart=()=>today().slice(0,8)+'01';
const yearStart=()=>today().slice(0,4)+'-01-01';
const V=id=>{const e=document.getElementById(id);return e?e.value:''};
const N=id=>{const e=document.getElementById(id);if(!e||String(e.value).trim()==='')return 0;return parseFloat(fixNum(e.value))||0};
const normName=s=>String(s||'').replace(/[ً-ٰٟـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim().toLowerCase();
const fixNum=s=>String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

/* ---------- SHA-256 ---------- */
const sha256=(()=>{const K=[],H0=[];let n=2,c=0;const isP=x=>{for(let i=2;i*i<=x;i++)if(x%i===0)return false;return true};
 while(c<64){if(isP(n)){if(c<8)H0[c]=(Math.pow(n,.5)%1)*4294967296|0;K[c]=(Math.pow(n,1/3)%1)*4294967296|0;c++}n++}
 const rr=(x,k)=>(x>>>k)|(x<<(32-k));
 return s=>{const b=new TextEncoder().encode(s),l=b.length,bl=l*8,pl=((l+9+63)>>6)<<6,m=new Uint8Array(pl);m.set(b);m[l]=0x80;
  const dv=new DataView(m.buffer);dv.setUint32(pl-4,bl>>>0);dv.setUint32(pl-8,Math.floor(bl/4294967296));
  const h=H0.slice(),w=new Int32Array(64);
  for(let o=0;o<pl;o+=64){for(let i=0;i<16;i++)w[i]=dv.getInt32(o+i*4);
   for(let i=16;i<64;i++){const a=w[i-15],z=w[i-2];w[i]=(w[i-16]+(rr(a,7)^rr(a,18)^(a>>>3))+w[i-7]+(rr(z,17)^rr(z,19)^(z>>>10)))|0}
   let [a,b2,c2,d,e,f,g,hh]=h;
   for(let i=0;i<64;i++){const t1=(hh+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+K[i]+w[i])|0,t2=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b2)^(a&c2)^(b2&c2)))|0;
    hh=g;g=f;f=e;e=(d+t1)|0;d=c2;c2=b2;b2=a;a=(t1+t2)|0}
   h[0]=(h[0]+a)|0;h[1]=(h[1]+b2)|0;h[2]=(h[2]+c2)|0;h[3]=(h[3]+d)|0;h[4]=(h[4]+e)|0;h[5]=(h[5]+f)|0;h[6]=(h[6]+g)|0;h[7]=(h[7]+hh)|0}
  return h.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('')}})();

const SECRET='QWAIRAH-SOFT-2026-CHANGE-THIS-SECRET';
const ACT_NUMBERS=['+967771096572','+967781055501','+967715107412','+967735162242'];
const FREE_OPS=100;
const makeActCode=(dev,exp)=>{const h=sha256(SECRET+'|'+dev+'|'+exp).slice(0,12).toUpperCase();return h.match(/.{4}/g).join('-')+'-'+exp};

/* ---------- التخزين: IndexedDB + BroadcastChannel للمزامنة بين الجوالات/التبويبات ---------- */
const Store={idb:null,
 open(){return new Promise(res=>{try{const rq=indexedDB.open('qwairah_soft',1);rq.onupgradeneeded=()=>rq.result.createObjectStore('kv');rq.onsuccess=()=>{this.idb=rq.result;res()};rq.onerror=()=>res()}catch(e){res()}})},
 get(k){return new Promise(res=>{if(!this.idb){try{res(JSON.parse(localStorage.getItem('qs_'+k)))}catch(e){res(null)}return}
   try{const r=this.idb.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result??null);r.onerror=()=>res(null)}catch(e){res(null)}})},
 set(k,v){return new Promise(res=>{if(!this.idb){try{localStorage.setItem('qs_'+k,JSON.stringify(v))}catch(e){}res();return}
   try{const tx=this.idb.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>res()}catch(e){res()}})}};

const syncChan=('BroadcastChannel' in window)?new BroadcastChannel('qwairah_soft_sync'):null;
if(syncChan){
 syncChan.onmessage=async ev=>{
  if(ev.data?.type==='db_update'&&ev.data.origin!==TAB_ID){
   const fresh=await Store.get('db');
   if(fresh){DB=fresh;migrate();ensureSystem();LEDGER_CACHE=null;applyAppearance();if(typeof render==='function')render();toast('تمت مزامنة الأرصدة تلقائياً ✔','ok')}
  }
 };
}
const TAB_ID=uid();

/* ---------- الإعدادات الافتراضية الكاملة ---------- */
const HOME_TILE_DEFS=[
 ['inv_sale','🛒','المبيعات','فواتير بيع ومردودات'],
 ['inv_pur','📦','المشتريات','فواتير شراء ومردودات'],
 ['exchange','💱','مصارفة العملات','بين الصناديق والبنوك والعملاء'],
 ['vouchers','💵','صرف / قبض','سندات القبض والصرف'],
 ['journals','📒','قيد يومي','من حساب إلى حساب'],
 ['accounts','🏦','الحسابات','دليل الحسابات وكشوفاتها'],
 ['stock','🏭','عمليات مخزنية','توريد، صرف، تحويل، جرد'],
 ['entries','📑','قيود وحسابات','أرصدة افتتاحية وإقفال سنوي'],
 ['items','🏷️','الأصناف','إدارة الأصناف والأسعار'],
 ['currencies','🪙','العملات','عملات متعددة وأسعار الصرف'],
 ['reports','📊','التقارير','تقارير مالية ومخزنية'],
 ['settings','⚙️','الإعدادات','تخصيص النظام بالكامل'],
 ['backup','💾','حفظ نسخة احتياطية','تصدير ملف .db'],
 ['gdrive','☁️','حفظ في جوجل','تصدير نسخة للبريد / جوجل درايف'],
 ['restore','♻️','استرجاع نسخة','استعادة من ملف أو إيميل'],
 ['tutorial','🎓','تعليم الاستخدام','دليل وبيانات تجريبية']
];

const defSettings=()=>({
 personal:{
  name:'قـويــره سوفت',
  programmer:'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره',
  address:'عدن - اليمن',
  phone:'+967735162242',
  logo:'QWAIRAH_SOFT.png',
  signature:'',
  enName:'QWAIRAH SOFT',
  enAddress:'Aden - Yemen',
  authModel:'أُقرّ بصحة الرصيد أعلاه وأصادق على كشف الحساب.'
 },
 print:{
  showData:true,eInvoice:true,topLines:0,asc:true,showDate:true,
  allCur:true,separateCurInStatement:true,
  debitLabel:'مدين / عليه',creditLabel:'دائن / له',
  stmtNote:'',invNote:'',vchNote:'',jrnNote:'',excNote:'',
  balUnderVoucher:true,tafqeet:true,hideDocCol:false,totalOps:true,onePerPage:false,showSig:true,
  stmtFont:15,invFont:16,vchFont:16,excFont:15,accFont:15,
  docShape:'rounded',showHeaderBox:true
 },
 security:{enabled:false,pwHash:sha256('qs|735162242')},
 backup:{
  daily:true,folder:'QwairahSoft/Backups',images:true,time:'22:00',
  gmail:'',gmailRestore:'',driveFolder:'QwairahSoft_Backup',
  notifyAdd:true,autoSyncOnline:true,lastSyncAt:''
 },
 notif:{
  intro:'مرحباً بكم من قـويــره سوفت',
  outro:'شكراً لتعاملكم معنا',
  owe:'عليك',have:'لك',
  showIO:true,attach:true,details:true,date:true,
  sendMode:'both', // text_only | img_only | img_text | pdf_text | pdf_only | both
  imgType:'PNG',wa:true,sms:false,tg:false
 },
 ui:{
  showTopHome:true,showTopAlerts:true,showTopTutorial:true,showTopShare:true,
  showBottomSocials:true,showProgrammerFooter:true,
  iconStyle:'orb', // orb | circle | square | flat
  btnStyle:'gold', // gold | orange | green | pill | sharp
  btnSize:'normal', // compact | normal | large
  uiFont:15,
  tileOrder:HOME_TILE_DEFS.map(x=>x[0]),
  hiddenTiles:[]
 },
 lang:{
  official:'ar',
  locale:'ar-YE',
  country:'اليمن (YE)',
  autoTranslateHint:true
 },
 voice:{
  enabled:true,
  autoSpeak:true,
  lang:'ar-YE',
  stockAlertEnabled:true,
  stockThreshold:5,
  speakOnStockCheck:true
 },
 other:{
  editDate:true,defaultCash:'',prevYears:true,waBusiness:false,
  invCreateFont:15,vchCreateFont:15,autoPrice:false,updatePrice:true,
  invPrintFont:16,vchPrintFont:16,showTime:true,
  emptyInputsOnNew:true,showAccountBottomBar:true,
  autoShowPriceInInv:false,autoShowCountInInv:false,autoShowAmountInInv:false
 }
});

let DB=null,LEDGER_CACHE=null,saveTimer=null;
function newDB(){
 const devRaw=(crypto.getRandomValues?[...crypto.getRandomValues(new Uint8Array(6))].map(x=>x.toString(16).padStart(2,'0')).join(''):uid()+uid()).toUpperCase().slice(0,12);
 return {
  v:2,
  meta:{device:devRaw.match(/.{4}/g).join('-'),created:today(),ops:0,activated:false,actCode:'',renewal:'',lastBackup:'',closedYear:0,seq:{},lastSnap:'',updatedAt:Date.now()},
  settings:defSettings(),
  currencies:[
   {code:'YER',name:'ريال يمني',symbol:'ر.ي',rate:1,base:true,hist:[]},
   {code:'SAR',name:'ريال سعودي',symbol:'ر.س',rate:425,base:false,hist:[]},
   {code:'USD',name:'دولار أمريكي',symbol:'$',rate:1600,base:false,hist:[]}
  ],
  accounts:[],items:[],warehouses:[{id:'wh1',name:'المخزن الرئيسي'}],
  categories:['عام'],itemGroups:['عام'],units:['لتر','قطعة','كيلو','كيس','كرتون'],
  invoices:[],vouchers:[],journals:[],exchanges:[],stockOps:[],moves:[],entries:[],quotes:[],reminders:[],openings:[]
 };
}

function commit(skipBroadcast=false){
 LEDGER_CACHE=null;
 if(DB&&DB.meta)DB.meta.updatedAt=Date.now();
 clearTimeout(saveTimer);
 saveTimer=setTimeout(()=>flush(skipBroadcast),200);
 if(typeof updateStrip==='function')updateStrip();
}
async function flush(skipBroadcast=false){
 clearTimeout(saveTimer);
 await Store.set('db',DB);
 if(!skipBroadcast&&syncChan)try{syncChan.postMessage({type:'db_update',origin:TAB_ID,ts:Date.now()})}catch(e){}
 if(navigator.onLine&&DB?.settings?.backup?.autoSyncOnline){
  try{localStorage.setItem('qs_cloud_sync_snapshot',dbPayload(false));DB.settings.backup.lastSyncAt=today()+' '+nowTime();await Store.set('db',DB)}catch(e){}
 }
}
window.addEventListener('pagehide',()=>{try{flush(true)}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush(true)});
window.addEventListener('online',()=>{
 if(DB?.settings?.backup?.autoSyncOnline){
  flush();
  toast('تم استعادة الاتصال — تمت مزامنة الأرصدة تلقائياً ✔','ok');
 }
});

/* ---------- العمليات التجريبية والتفعيل ---------- */
const isActive=()=>{const m=DB.meta;if(!m.activated)return false;if(m.renewal&&m.renewal<today())return false;return m.actCode===makeActCode(m.device,m.renewal.replace(/-/g,''))};
function canOp(){if(isActive())return true;if(DB.meta.ops<FREE_OPS)return true;showActivation(true);return false}
function countOp(){if(!isActive()){DB.meta.ops++}}
function showActivation(locked){
 const m=DB.meta;
 const body=`<p style="line-height:1.9">${locked?'انتهت النسخة التجريبية (<b>100 عملية محاسبية</b>). ':''}لتفعيل النظام أرسل <b>رقم الجهاز</b> إلى أحد الأرقام ثم أدخل كود التفعيل الذي يصلك.</p>
 <div class="devbox">${esc(m.device)}</div>
 <div class="actnums">${ACT_NUMBERS.map(n=>`<a class="btn gold sm" target="_blank" href="https://wa.me/${n.replace(/\D/g,'')}?text=${encodeURIComponent('أرغب بتفعيل قـويــره سوفت — رقم الجهاز: '+m.device)}">💬 ${n}</a>`).join('')}</div>
 <div class="fld"><label>كود التفعيل</label><input id="actcode" dir="ltr" placeholder="XXXX-XXXX-XXXX-YYYYMMDD" autocomplete="off"></div>`;
 modal({title:'🔑 تفعيل قـويــره سوفت',body,buttons:[{label:'تفعيل',cls:'btn orange',fn:()=>{const c=V('actcode').trim().toUpperCase();const mm=c.match(/^([0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4})-(\d{8})$/);
   if(!mm||c!==makeActCode(m.device,mm[2])){toast('كود التفعيل غير صحيح','err');return false}
   const exp=mm[2].replace(/(\d{4})(\d{2})(\d{2})/,'$1-$2-$3');if(exp<today()){toast('كود التفعيل منتهي','err');return false}
   m.activated=true;m.actCode=c;m.renewal=exp;commit();toast('تم تفعيل النظام بنجاح ✔','ok');if(typeof render==='function')render()}},{label:'لاحقاً',cls:'btn'}]});
}

/* ---------- نوافذ وإشعارات + صوت ---------- */
function toast(msg,type='info'){const t=document.createElement('div');t.className='toast '+type;t.textContent=msg;$('#toast-root').append(t);setTimeout(()=>t.classList.add('out'),2600);setTimeout(()=>t.remove(),3100)}
function speakText(txt){
 if(!DB?.settings?.voice?.enabled||!DB?.settings?.voice?.autoSpeak)return;
 if(!('speechSynthesis' in window))return;
 try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.lang=DB.settings.voice.lang||'ar-YE';u.rate=0.98;window.speechSynthesis.speak(u)}catch(e){}
}
function startVoiceInput(targetId,afterCb){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){toast('الإدخال الصوتي غير مدعوم في هذا المتصفح','err');return}
 const rec=new SR();
 rec.lang=DB?.settings?.voice?.lang||'ar-YE';
 rec.interimResults=false;rec.maxAlternatives=1;
 toast('🎙️ تحدث الآن... جارٍ الاستماع','info');
 rec.onresult=ev=>{
  const spoken=fixNum(ev.results[0][0].transcript||'').trim();
  const el=document.getElementById(targetId);
  if(el){
   if(el.type==='number'){
    const m=spoken.match(/-?\d+(\.\d+)?/);
    if(m)el.value=m[0];
    else el.value=spoken.replace(/[^\d.-]/g,'');
   }else{
    el.value=spoken;
   }
   el.dispatchEvent(new Event('input',{bubbles:true}));
   el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  toast('تم الإدخال الصوتي: '+spoken,'ok');
  speakText('تم تسجيل '+spoken);
  if(typeof afterCb==='function')afterCb(spoken);
 };
 rec.onerror=()=>toast('تعذّر التقاط الصوت، حاول مرة أخرى','err');
 rec.start();
}
const voiceBtn=(targetId,afterCb)=>`<button type="button" class="btn gold sq" title="إدخال بالصوت" onclick="startVoiceInput('${targetId}',${afterCb?afterCb:'null'})">🎙️</button>`;

function modal({title,body,buttons=[],wide=false,onclose}){
 const el=document.createElement('div');el.className='mback';
 el.innerHTML=`<div class="modal${wide?' wide':''}"><div class="mhead"><h3>${title}</h3><button class="x" aria-label="إغلاق">✖</button></div><div class="mbody"></div><div class="mfoot"></div></div>`;
 const mb=$('.mbody',el);typeof body==='string'?mb.innerHTML=body:mb.append(body);
 let closed=false;const close=()=>{if(closed)return;closed=true;el.remove();onclose&&onclose()};
 buttons.forEach(b=>{const bt=document.createElement('button');bt.className=b.cls||'btn';bt.textContent=b.label;
  bt.onclick=async()=>{const r=b.fn?await b.fn(close):undefined;if(r!==false&&!b.keep)close()};$('.mfoot',el).append(bt)});
 $('.x',el).onclick=close;el.addEventListener('mousedown',e=>{if(e.target===el&&!buttons.length)close()});
 $('#modal-root').append(el);fixLang(el);const f=$('input:not([type=hidden]),select',mb);if(f&&!/Android|iPhone/i.test(navigator.userAgent))f.focus();return close}
const confirmBox=(msg,ok='نعم',cancel='لا')=>new Promise(res=>{let done=false;modal({title:'تأكيد',body:`<p style="line-height:1.9;font-size:16px">${msg}</p>`,buttons:[{label:ok,cls:'btn orange',fn:()=>{done=true;res(true)}},{label:cancel,cls:'btn',fn:()=>{done=true;res(false)}}],onclose:()=>{if(!done)res(false)}})});
const promptBox=(label,val='',ph='')=>new Promise(res=>{let done=false;modal({title:label,body:`<div class="fld"><input id="pb_in" value="${esc(val)}" placeholder="${esc(ph)}"></div>`,buttons:[{label:'موافق',cls:'btn orange',fn:()=>{done=true;res(V('pb_in').trim())}},{label:'إلغاء',cls:'btn',fn:()=>{done=true;res(null)}}],onclose:()=>{if(!done)res(null)}})});
function fixLang(root=document){$$('input[type=number],input[type=date],input[type=time],input[type=tel],input[type=datetime-local]',root).forEach(i=>i.setAttribute('lang','en-US'))}

/* ---------- ملفات وصور ---------- */
function downloadBlob(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function readFile(file,as='text'){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;as==='text'?r.readAsText(file):as==='buf'?r.readAsArrayBuffer(file):r.readAsDataURL(file)})}
function shrinkImage(file,max=900,q=.62){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{let{width:w,height:h}=img;const k=Math.min(1,max/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',q))};img.onerror=rej;img.src=u})}
async function pickImage(inputId,max,q){const f=document.getElementById(inputId)?.files?.[0];return f?await shrinkImage(f,max,q):''}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{document.execCommand('copy')}catch(_){}a.remove();return true}}

/* ============ دليل الحسابات + محرك القيد المزدوج ============ */
const MAINS={1:'الأصول',2:'الالتزامات وحقوق الملكية',3:'المصروفات',4:'الإيرادات'};
const SUBS={11:['1','أصول ثابتة'],12:['1','أصول متداولة'],21:['2','حقوق الملكية'],22:['2','التزامات متداولة'],23:['2','التزامات ثابتة'],31:['3','تكاليف النشاط'],32:['3','مصاريف تشغيلية وإدارية'],41:['4','إيرادات النشاط'],42:['4','إيرادات أخرى']};
const GROUPS=[
 {id:'fixed',code:'1101',sub:11,name:'أصول ثابتة'},
 {id:'cash',code:'1201',sub:12,name:'الصناديق'},{id:'bank',code:'1202',sub:12,name:'البنوك'},{id:'cust',code:'1203',sub:12,name:'العملاء'},{id:'othcur',code:'1204',sub:12,name:'أصول متداولة أخرى'},{id:'inv',code:'1205',sub:12,name:'المخزون'},
 {id:'capital',code:'2101',sub:21,name:'رأس المال'},{id:'pl',code:'2102',sub:21,name:'الأرباح والخسائر'},{id:'draw',code:'2103',sub:21,name:'المسحوبات'},{id:'share',code:'2104',sub:21,name:'المساهمون'},
 {id:'supp',code:'2201',sub:22,name:'الموردون'},{id:'othpay',code:'2202',sub:22,name:'دائنة أخرى'},{id:'fixliab',code:'2301',sub:23,name:'التزامات ثابتة'},
 {id:'prod',code:'3101',sub:31,name:'تكاليف إنتاج'},{id:'sret',code:'3102',sub:31,name:'مردودات مبيعات'},{id:'dall',code:'3103',sub:31,name:'الخصم المسموح به'},{id:'sadj',code:'3104',sub:31,name:'تسوية المخزون'},{id:'dmg',code:'3105',sub:31,name:'الأصناف التالفة'},{id:'cogs',code:'3106',sub:31,name:'تكلفة المبيعات'},
 {id:'opx',code:'3201',sub:32,name:'مصاريف النشاط'},{id:'gax',code:'3202',sub:32,name:'مصاريف عمومية وإدارية'},{id:'oex',code:'3203',sub:32,name:'مصاريف أخرى'},
 {id:'sales',code:'4101',sub:41,name:'المبيعات'},{id:'pret',code:'4102',sub:41,name:'مردودات مشتريات'},{id:'dearn',code:'4103',sub:41,name:'الخصم المكتسب'},
 {id:'fxg',code:'4201',sub:42,name:'فوارق بيع وشراء العملات'},{id:'orev',code:'4202',sub:42,name:'إيرادات أخرى'}
];
const GRP=Object.fromEntries(GROUPS.map(g=>[g.id,g]));
const grpMain=g=>+SUBS[GRP[g].sub][0];
const SYS=[
 ['cash','الصندوق الرئيسي','cash'],['inventory','المخزون','inv'],['capital','رأس المال','capital'],['pl','الأرباح والخسائر','pl'],['drawings','المسحوبات','draw'],
 ['opening','الأرصدة الافتتاحية','capital'],['sales','المبيعات','sales'],['salesRet','مردودات المبيعات','sret'],['discAll','الخصم المسموح به','dall'],['stockAdj','تسوية المخزون','sadj'],
 ['damaged','الأصناف التالفة','dmg'],['cogs','تكلفة المبيعات','cogs'],['purRet','مردودات المشتريات','pret'],['discEarn','الخصم المكتسب','dearn'],['fx','فوارق أسعار العملات','fxg'],['otherRev','رسوم وإيرادات أخرى','orev']
];
const baseCur=()=>DB.currencies.find(c=>c.base).code;
const curObj=c=>DB.currencies.find(x=>x.code===c);
const rateOf=c=>c===baseCur()?1:(curObj(c)?.rate||1);
const getAcc=id=>DB.accounts.find(a=>a.id===id);
const accName=id=>getAcc(id)?.name||'—';
const sys=k=>DB.accounts.find(a=>a.sys===k)?.id;
const nextSeq=k=>(DB.meta.seq[k]=(DB.meta.seq[k]||0)+1);
const peekSeq=k=>(DB.meta.seq[k]||0)+1;

function nextCode(group){const g=GRP[group];let mx=0;DB.accounts.filter(a=>a.group===group).forEach(a=>{const n=parseInt(a.code.slice(4))||0;if(n>mx)mx=n});return g.code+String(mx+1).padStart(3,'0')}
function nameTaken(name,exceptId){const n=normName(name);return DB.accounts.some(a=>a.id!==exceptId&&normName(a.name)===n)}
function addAccount(d){
 const name=String(d.name||'').trim();if(!name)throw new Error('يرجى إدخال اسم الحساب');
 if(nameTaken(name,d.id))throw new Error('يوجد حساب بنفس هذا الاسم مسبقاً — لا يُسمح بتكرار الأسماء');
 if(!GRP[d.group])throw new Error('اختر القسم (نوع الحساب)');
 const a={id:uid(),code:nextCode(d.group),name,group:d.group,phone:(d.phone||'').trim(),address:(d.address||'').trim(),relatives:(d.relatives||'').trim(),enName:(d.enName||'').trim(),identity:(d.identity||'').trim(),attachment:d.attachment||'',attachmentName:d.attachmentName||'',notes:d.notes||'',wa:d.wa!==false,sms:!!d.sms,tg:!!d.tg,limit:+d.limit||0,notes:d.notes||'',sys:d.sys||null,created:today()};
 DB.accounts.push(a);commit();return a}
function ensureSystem(){let ch=false;SYS.forEach(([k,n,g])=>{if(!DB.accounts.some(a=>a.sys===k)){const ex=DB.accounts.find(a=>normName(a.name)===normName(n));if(ex){ex.sys=k}else{DB.accounts.push({id:uid(),code:nextCode(g),name:n,group:g,phone:'',address:'',relatives:'',wa:false,sms:false,tg:false,limit:0,notes:'حساب نظام',sys:k,created:today()});}ch=true}});
 if(!DB.settings.other.defaultCash)DB.settings.other.defaultCash=sys('cash');return ch}

/* ---------- القيود ---------- */
function addEntry({date,docType,docId,desc,lines}){
 const e={id:uid(),no:nextSeq('entry'),date,time:nowTime(),docType,docId,desc:desc||'',lines:[]};let bd=0,bc=0;
 for(const l of lines){const dr=r2(l.dr||0),cr=r2(l.cr||0);if(!dr&&!cr&&l.bdr===undefined)continue;
  const rate=l.rate??rateOf(l.cur);const bdr=l.bdr!==undefined?r2(l.bdr):r2(dr*rate),bcr=l.bcr!==undefined?r2(l.bcr):r2(cr*rate);
  e.lines.push({acc:l.acc,cur:l.cur,dr,cr,bdr,bcr});bd+=bdr;bc+=bcr}
 const diff=r2(bd-bc);
 if(diff!==0){const b=baseCur();e.lines.push({acc:sys('fx'),cur:b,dr:diff<0?-diff:0,cr:diff>0?diff:0,bdr:diff<0?-diff:0,bcr:diff>0?diff:0})}
 DB.entries.push(e);return e}
function delDocEntries(docType,docId){DB.entries=DB.entries.filter(e=>!(e.docType===docType&&e.docId===docId));DB.moves=DB.moves.filter(m=>!(m.docType===docType&&m.docId===docId))}

function LEDGER(){
 if(LEDGER_CACHE)return LEDGER_CACHE;const out=[];
 for(const e of DB.entries)for(const l of e.lines)out.push({acc:l.acc,cur:l.cur,dr:l.dr,cr:l.cr,bdr:l.bdr,bcr:l.bcr,date:e.date,time:e.time,eid:e.id,no:e.no,docType:e.docType,docId:e.docId,desc:e.desc});
 out.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.no-b.no);return(LEDGER_CACHE=out)}
function balance(accId,{from,to,cur,noClose}={}){
 const r={},base={dr:0,cr:0};
 for(const l of LEDGER()){if(l.acc!==accId)continue;if(from&&l.date<from)continue;if(to&&l.date>to)continue;if(cur&&l.cur!==cur)continue;if(noClose&&l.docType==='close')continue;
  const o=r[l.cur]||(r[l.cur]={dr:0,cr:0});o.dr+=l.dr;o.cr+=l.cr;base.dr+=l.bdr;base.cr+=l.bcr}
 return{cur:r,base}}
const netBase=(accId,o)=>{const b=balance(accId,o).base;return r2(b.dr-b.cr)};
const dLbl=()=>DB.settings.print.debitLabel,cLbl=()=>DB.settings.print.creditLabel;
function balText(n,c){n=r2(n);if(n===0)return `0.00 ${c||''}`;return `${num(Math.abs(n))} ${c||''} ${n>0?dLbl():cLbl()}`}
function accBalanceHtml(accId){const b=balance(accId);const ks=Object.keys(b.cur);if(!ks.length)return '<span class="muted">0.00</span>';
 return ks.map(k=>{const n=r2(b.cur[k].dr-b.cur[k].cr);return `<span class="bal ${n>0?'dr':n<0?'cr':''}">${num(Math.abs(n))} ${k} <small>${n>0?dLbl():n<0?cLbl():''}</small></span>`}).join(' ')}

/* ---------- المخزون: حركات + متوسط مرجّح + تنبيهات صوتية ---------- */
const getItem=id=>DB.items.find(i=>i.id===id);
const itemByName=n=>DB.items.find(i=>normName(i.name)===normName(n));
const whName=id=>DB.warehouses.find(w=>w.id===id)?.name||'—';
function movesOf(itemId){return DB.moves.map((m,i)=>({...m,_i:i})).filter(m=>m.item===itemId).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a._i-b._i)}
function costState(itemId,upto){let q=0,v=0,last=getItem(itemId)?.buy||0;
 for(const m of movesOf(itemId)){if(upto&&m.date>upto)break;
  if(m.qty>0){q+=m.qty;v+=m.qty*m.cost;last=m.cost}else{const c=q>0?v/q:(m.cost||last);v+=m.qty*c;q+=m.qty}}
 return{q,v,avg:q>0.0000001?v/q:last}}
const avgCost=id=>costState(id).avg;
function stockQty(itemId,wh,upto){let q=0;for(const m of DB.moves){if(m.item!==itemId)continue;if(wh&&m.wh!==wh)continue;if(upto&&m.date>upto)continue;q+=m.qty}return q}
function addMove(m){DB.moves.push({id:uid(),...m})}
function checkStockVoiceAlert(itemIds,whId){
 const vc=DB.settings.voice;
 if(!vc?.stockAlertEnabled||!vc?.autoSpeak)return;
 const thr=+vc.stockThreshold||0;
 const msgs=[];
 (itemIds||DB.items.map(x=>x.id)).forEach(id=>{
  const it=getItem(id);if(!it)return;
  const q=stockQty(id,whId);
  const minL=it.min||thr;
  if(q<=minL)msgs.push(`تنبيه مخزون: الصنف ${it.name} المتوفر حالياً ${qty(q)} ${it.unit}`);
  else if(vc.speakOnStockCheck)msgs.push(`الكمية المتوفرة للصنف ${it.name} هي ${qty(q)} ${it.unit}`);
 });
 if(msgs.length)speakText(msgs.slice(0,4).join(' . '));
}

function checkDate(date){const y=DB.meta.closedYear;if(y&&date<=y+'-12-31')throw new Error(`لا يمكن إضافة أو تعديل عمليات بتاريخ ضمن سنة مقفلة (${y})`)}

/* ============ المستندات: فواتير، سندات، قيود، مصارفة، أرصدة افتتاحية، مخزن ============ */
const invKey=i=>i.type==='sale'?(i.isReturn?'sret':'sale'):(i.isReturn?'pret':'purchase');
function invTitle(i){const s=i.type==='sale';const m=i.mode==='cash'?'نقدي':'آجل';return i.isReturn?(s?`مردود مبيعات ${m}`:`مردود مشتريات ${m}`):(s?`بيع ${m}`:`شراء ${m}`)}
function invTotals(lines,discount,fees,paid,mode){
 const total=r2(lines.reduce((s,l)=>s+l.qty*l.price,0));const disc=r2(discount||0),fee=r2(fees||0);
 const net=r2(Math.max(0,total-disc+fee));const pd=mode==='cash'?net:r2(Math.min(paid||0,net));
 return{total,disc,fees:fee,net,paid:pd,rem:r2(net-pd)}}

function removeDoc(kind,id){
 const col={inv:'invoices',vch:'vouchers',jrn:'journals',exc:'exchanges',stk:'stockOps',opn:'openings'}[kind];
 const d=DB[col].find(x=>x.id===id);if(!d)return;checkDate(d.date);
 delDocEntries(kind,id);DB[col]=DB[col].filter(x=>x.id!==id);commit()}

function saveInvoice(inv,editId){
 checkDate(inv.date);if(!inv.lines.length)throw new Error('أضف صنفاً واحداً على الأقل');
 const sale=inv.type==='sale',ret=!!inv.isReturn,base=baseCur();
 if(inv.mode==='credit'&&!inv.acc)throw new Error('الفاتورة الآجلة تتطلب اختيار حساب '+(sale?'العميل':'المورد'));
 const old=editId?DB.invoices.find(x=>x.id===editId):null;
 if(old){delDocEntries('inv',old.id);DB.invoices=DB.invoices.filter(x=>x.id!==old.id)}
 const T=invTotals(inv.lines,inv.discount,inv.fees,inv.paid,inv.mode);Object.assign(inv,T);
 inv.id=old?.id||uid();inv.created=old?.created||today()+' '+nowTime();
 inv.number=String(inv.number||'').trim()||String(nextSeq(invKey(inv)));
 const rate=inv.cur===base?1:(+inv.rate||rateOf(inv.cur));inv.rate=rate;
 const cashAcc=inv.box||sys('cash');inv.box=cashAcc;
 const L=[];const add=(acc,dr,cr,c=inv.cur)=>L.push({acc,cur:c,dr,cr,rate:c===base?1:rate});
 const S=(sale?1:-1)*(ret?-1:1);
 const party=inv.mode==='cash'&&!inv.acc?null:inv.acc;
 if(party){S>0?add(party,T.net,0):add(party,0,T.net);
  if(T.paid>0){if(S>0){add(cashAcc,T.paid,0);add(party,0,T.paid)}else{add(cashAcc,0,T.paid);add(party,T.paid,0)}}}
 else{S>0?add(cashAcc,T.net,0):add(cashAcc,0,T.net)}
 let costTotal=0;const qtyBase=l=>l.qty*(l.factor||1);
 inv.lines.forEach(l=>{
  const q=qtyBase(l);
  if(sale&&!ret){l.cost=avgCost(l.item);addMove({date:inv.date,item:l.item,wh:inv.wh,qty:-q,cost:l.cost,docType:'inv',docId:inv.id});costTotal+=q*l.cost}
  else if(sale&&ret){l.cost=avgCost(l.item);addMove({date:inv.date,item:l.item,wh:inv.wh,qty:q,cost:l.cost,docType:'inv',docId:inv.id});costTotal+=q*l.cost}
  else if(!sale&&!ret){const share=T.total?(l.qty*l.price)/T.total:0;const val=(l.qty*l.price+T.fees*share)*rate;l.cost=q?val/q:0;addMove({date:inv.date,item:l.item,wh:inv.wh,qty:q,cost:l.cost,docType:'inv',docId:inv.id});costTotal+=val}
  else{l.cost=avgCost(l.item);addMove({date:inv.date,item:l.item,wh:inv.wh,qty:-q,cost:l.cost,docType:'inv',docId:inv.id});costTotal+=q*l.cost}
 });
 costTotal=r2(costTotal);
 if(sale&&!ret){add(sys('sales'),0,T.total);if(T.fees)add(sys('otherRev'),0,T.fees);if(T.disc)add(sys('discAll'),T.disc,0);
  add(sys('cogs'),costTotal,0,base);add(sys('inventory'),0,costTotal,base)}
 else if(sale&&ret){add(sys('salesRet'),T.total,0);if(T.fees)add(sys('otherRev'),T.fees,0);if(T.disc)add(sys('discAll'),0,T.disc);
  add(sys('inventory'),costTotal,0,base);add(sys('cogs'),0,costTotal,base)}
 else if(!sale&&!ret){add(sys('inventory'),T.total+T.fees,0);if(T.disc)add(sys('discEarn'),0,T.disc)}
 else{add(sys('inventory'),0,costTotal,base);const netBaseV=r2(T.net*rate),diff=r2(netBaseV-costTotal);
  if(diff>0)add(sys('purRet'),0,diff,base);else if(diff<0)add(sys('purRet'),-diff,0,base)}
 const party2=accName(inv.acc||inv.box);
 addEntry({date:inv.date,docType:'inv',docId:inv.id,desc:`${invTitle(inv)} رقم ${inv.number} — ${party2}`,lines:L});
 DB.invoices.push(inv);
 if(DB.settings.other.updatePrice)inv.lines.forEach(l=>{const it=getItem(l.item);if(!it)return;const p=l.price/(l.factor||1);if(sale&&!ret&&inv.cur===base)it.sell=r2(p);if(!sale&&!ret&&inv.cur===base)it.buy=r2(p)});
 if(!old)countOp();commit();
 checkStockVoiceAlert(inv.lines.map(x=>x.item),inv.wh);
 return inv}

function saveVoucher(v,editId){
 checkDate(v.date);if(!(v.amount>0))throw new Error('أدخل مبلغاً صحيحاً');if(!v.box)throw new Error('اختر الصندوق أو البنك');if(!v.acc)throw new Error('اختر اسم الحساب');
 if(v.box===v.acc)throw new Error('لا يمكن أن يكون الحساب هو نفس الصندوق');
 const old=editId?DB.vouchers.find(x=>x.id===editId):null;if(old){delDocEntries('vch',old.id);DB.vouchers=DB.vouchers.filter(x=>x.id!==old.id)}
 v.id=old?.id||uid();v.created=old?.created||today()+' '+nowTime();v.number=String(v.number||'').trim()||String(nextSeq(v.type));
 const base=baseCur();v.rate=v.cur===base?1:(+v.rate||rateOf(v.cur));const rt=v.rate;
 const rc=v.type==='receipt';
 addEntry({date:v.date,docType:'vch',docId:v.id,desc:`${rc?'سند قبض':'سند صرف'} رقم ${v.number} — ${v.desc||accName(v.acc)}`,lines:[
  {acc:v.box,cur:v.cur,dr:rc?v.amount:0,cr:rc?0:v.amount,rate:rt},{acc:v.acc,cur:v.cur,dr:rc?0:v.amount,cr:rc?v.amount:0,rate:rt}]});
 DB.vouchers.push(v);if(!old)countOp();commit();return v}

function saveJournal(j,editId){
 checkDate(j.date);if(!(j.amount>0))throw new Error('أدخل مبلغاً صحيحاً');if(!j.from||!j.to)throw new Error('اختر الحسابين (من / إلى)');if(j.from===j.to)throw new Error('لا يمكن القيد من حساب إلى نفسه');
 const old=editId?DB.journals.find(x=>x.id===editId):null;if(old){delDocEntries('jrn',old.id);DB.journals=DB.journals.filter(x=>x.id!==old.id)}
 j.id=old?.id||uid();j.created=old?.created||today()+' '+nowTime();j.number=String(j.number||'').trim()||String(nextSeq('journal'));
 const base=baseCur();j.rate=j.cur===base?1:(+j.rate||rateOf(j.cur));
 addEntry({date:j.date,docType:'jrn',docId:j.id,desc:`قيد يومي رقم ${j.number} — ${j.desc||''}`,lines:[{acc:j.from,cur:j.cur,dr:j.amount,cr:0,rate:j.rate},{acc:j.to,cur:j.cur,dr:0,cr:j.amount,rate:j.rate}]});
 DB.journals.push(j);if(!old)countOp();commit();return j}

function saveExchange(x,editId){
 checkDate(x.date);if(x.fromCur===x.toCur)throw new Error('اختر عملتين مختلفتين');if(!(x.amtFrom>0)||!(x.amtTo>0))throw new Error('أدخل المبالغ');if(!x.acc)throw new Error('حدد الحساب الذي تتم فيه المصارفة');
 const old=editId?DB.exchanges.find(e=>e.id===editId):null;if(old){delDocEntries('exc',old.id);DB.exchanges=DB.exchanges.filter(e=>e.id!==old.id)}
 x.id=old?.id||uid();x.created=old?.created||today()+' '+nowTime();x.number=String(x.number||'').trim()||String(nextSeq('exchange'));
 x.accTo=x.accTo||x.acc;
 addEntry({date:x.date,docType:'exc',docId:x.id,desc:`مصارفة رقم ${x.number}: ${num(x.amtFrom)} ${x.fromCur} ← ${num(x.amtTo)} ${x.toCur}`,lines:[
  {acc:x.acc,cur:x.fromCur,dr:0,cr:x.amtFrom,rate:rateOf(x.fromCur)},{acc:x.accTo,cur:x.toCur,dr:x.amtTo,cr:0,rate:rateOf(x.toCur)}]});
 DB.exchanges.push(x);if(!old)countOp();commit();return x}

function saveOpening(o){
 checkDate(o.date);if(!o.acc)throw new Error('اختر الحساب');if(!(o.amount>0))throw new Error('أدخل المبلغ');
 o.id=uid();o.number=String(nextSeq('opening'));const rt=rateOf(o.cur);const dr=o.side==='dr';
 addEntry({date:o.date,docType:'opn',docId:o.id,desc:`رصيد افتتاحي — ${accName(o.acc)}`,lines:[{acc:o.acc,cur:o.cur,dr:dr?o.amount:0,cr:dr?0:o.amount,rate:rt},{acc:sys('opening'),cur:o.cur,dr:dr?0:o.amount,cr:dr?o.amount:0,rate:rt}]});
 DB.openings.push(o);countOp();commit();return o}

const STK_NAMES={supply:'توريد مخزني',issue:'صرف مخزني',transfer:'تحويل مخزني',adjust:'تسوية مخزنية',count:'جرد مخزني'};
function saveStockOp(s){
 checkDate(s.date);const base=baseCur();if(!s.lines.length)throw new Error('أضف صنفاً واحداً على الأقل');
 s.id=uid();s.number=String(nextSeq('stk_'+s.type));s.created=today()+' '+nowTime();const L=[];let val=0;
 const inv=sys('inventory'),adj=sys('stockAdj'),dmg=sys('damaged');
 s.lines.forEach(l=>{const q=l.qty*(l.factor||1);
  if(s.type==='supply'){const c=l.cost>0?l.cost/(l.factor||1):avgCost(l.item);l.costU=c;addMove({date:s.date,item:l.item,wh:s.wh,qty:q,cost:c,docType:'stk',docId:s.id});val+=q*c}
  else if(s.type==='issue'){const c=avgCost(l.item);l.costU=c;addMove({date:s.date,item:l.item,wh:s.wh,qty:-q,cost:c,docType:'stk',docId:s.id});val-=q*c}
  else if(s.type==='transfer'){const c=avgCost(l.item);addMove({date:s.date,item:l.item,wh:s.wh,qty:-q,cost:c,docType:'stk',docId:s.id});addMove({date:s.date,item:l.item,wh:s.wh2,qty:q,cost:c,docType:'stk',docId:s.id})}
  else{const c=avgCost(l.item);const diff=s.type==='count'?(l.counted-stockQty(l.item,s.wh,s.date)):q;l.diff=diff;l.costU=c;
   if(Math.abs(diff)>1e-9){addMove({date:s.date,item:l.item,wh:s.wh,qty:diff,cost:c,docType:'stk',docId:s.id});val+=diff*c}}});
 val=r2(val);
 if(val!==0){const reasonDmg=s.type==='issue'&&s.reason==='damaged';const other=reasonDmg?dmg:adj;
  L.push({acc:inv,cur:base,dr:val>0?val:0,cr:val<0?-val:0,rate:1},{acc:other,cur:base,dr:val<0?-val:0,cr:val>0?val:0,rate:1})}
 addEntry({date:s.date,docType:'stk',docId:s.id,desc:`${STK_NAMES[s.type]} رقم ${s.number}`,lines:L});
 DB.stockOps.push(s);countOp();commit();
 checkStockVoiceAlert(s.lines.map(x=>x.item),s.wh);
 return s}

function annualClose(year){
 if(DB.meta.closedYear>=year)throw new Error('هذه السنة مقفلة مسبقاً');
 if(DB.meta.closedYear&&year!==DB.meta.closedYear+1)throw new Error('أقفل السنوات بالترتيب');
 const end=year+'-12-31',pl=sys('pl'),cap=sys('capital'),base=baseCur(),per={};
 LEDGER().forEach(l=>{if(l.date>end)return;const a=getAcc(l.acc);const m=grpMain(a.group);if(m!==3&&m!==4)return;
  const k=l.acc+'|'+l.cur;const o=per[k]||(per[k]={acc:l.acc,cur:l.cur,dr:0,cr:0,bdr:0,bcr:0});o.dr+=l.dr;o.cr+=l.cr;o.bdr+=l.bdr;o.bcr+=l.bcr});
 const L=[];
 Object.values(per).forEach(o=>{const f=r2(o.dr-o.cr),bn=r2(o.bdr-o.bcr);if(!f&&!bn)return;
  if(f>=0)L.push({acc:o.acc,cur:o.cur,dr:0,cr:f,bdr:0,bcr:Math.abs(bn)});else L.push({acc:o.acc,cur:o.cur,dr:-f,cr:0,bdr:Math.abs(bn),bcr:0})});
 const D=r2(L.reduce((s,l)=>s+l.bdr-l.bcr,0)),id=uid();
 if(L.length){
  if(D>0)L.push({acc:pl,cur:base,dr:0,cr:D,bdr:0,bcr:D});else if(D<0)L.push({acc:pl,cur:base,dr:-D,cr:0,bdr:-D,bcr:0});
  addEntry({date:end,docType:'close',docId:id,desc:`إقفال حسابات النتيجة لسنة ${year}`,lines:L});
  if(D>0)addEntry({date:end,docType:'close',docId:id,desc:`ترحيل صافي ربح ${year} إلى رأس المال`,lines:[{acc:pl,cur:base,dr:D,cr:0,rate:1},{acc:cap,cur:base,dr:0,cr:D,rate:1}]});
  else if(D<0)addEntry({date:end,docType:'close',docId:id,desc:`ترحيل صافي خسارة ${year} إلى رأس المال`,lines:[{acc:pl,cur:base,dr:0,cr:-D,rate:1},{acc:cap,cur:base,dr:-D,cr:0,rate:1}]})}
 DB.meta.closedYear=year;commit();return{profit:D}}

function accUsed(id){return DB.entries.some(e=>e.lines.some(l=>l.acc===id))||DB.invoices.some(i=>i.acc===id)}
function deleteAccount(id){const a=getAcc(id);if(!a)return;if(a.sys)throw new Error('هذا حساب نظام إلزامي ولا يمكن حذفه');if(accUsed(id))throw new Error('لا يمكن حذف حساب عليه حركات');DB.accounts=DB.accounts.filter(x=>x.id!==id);commit()}
function addItem(d){const name=String(d.name||'').trim();if(!name)throw new Error('أدخل اسم الصنف');if(itemByName(name))throw new Error('يوجد صنف بنفس الاسم مسبقاً');
 const it={id:uid(),code:String(DB.items.length+1).padStart(4,'0'),name,unit:d.unit||DB.units[0],category:d.category||DB.categories[0],igroup:d.igroup||DB.itemGroups[0],buy:+d.buy||0,sell:+d.sell||0,prices:[],units:[],barcode:d.barcode||'',min:+d.min||0};DB.items.push(it);commit();return it}

/* ============ التفقيط، الطباعة (PDF/صورة/Excel/مشاركة)، الإشعارات ============ */
const ONES=['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
const TENS=['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
const HUND=['','مائة','مئتان','ثلاثمائة','أربعمائة','خمسمائة','ستمائة','سبعمائة','ثمانمائة','تسعمائة'];
function tri(n){const h=Math.floor(n/100),r=n%100,p=[];if(h)p.push(HUND[h]);if(r){if(r<20)p.push(ONES[r]);else{const o=r%10,t=Math.floor(r/10);p.push(o?ONES[o]+' و'+TENS[t]:TENS[t])}}return p.join(' و')}
function numWords(n){n=Math.floor(Math.abs(n));if(n===0)return 'صفر';
 const sc=[null,['ألف','ألفان','آلاف'],['مليون','مليونان','ملايين'],['مليار','ملياران','مليارات'],['تريليون','تريليونان','تريليونات']];const gs=[];let x=n;while(x>0){gs.push(x%1000);x=Math.floor(x/1000)}
 const out=[];for(let i=gs.length-1;i>=0;i--){const v=gs[i];if(!v)continue;if(i===0)out.push(tri(v));else{const s=sc[i];out.push(v===1?s[0]:v===2?s[1]:v<=10?tri(v)+' '+s[2]:tri(v)+' '+s[0])}}
 return out.join(' و')}
function tafqeet(amount,curName){const a=Math.abs(+amount||0),i=Math.floor(a+1e-9),c=Math.round((a-i)*100);let t=numWords(i)+' '+(curName||'');if(c)t+=' و'+numWords(c)+' من مائة';return t+' فقط لا غير'}

const PRINT_CSS=`*{box-sizing:border-box;font-family:Tahoma,Arial,sans-serif}body{margin:0;background:#fff;color:#111}
.pdoc{width:100%;max-width:820px;margin:0 auto;padding:18px 22px;direction:rtl;background:#fff;color:#111;line-height:1.7}
.pdoc.sharp .ptitle,.pdoc.sharp .pmeta div,.pdoc.sharp .ptot,.pdoc.sharp .pwords,.pdoc.sharp .pnote{border-radius:0!important}
.ph{display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:3px double #0d6e3f;padding-bottom:10px;margin-bottom:10px}
.ph .co{flex:1}.ph .co b{font-size:1.45em;color:#0d6e3f}.ph .co div{font-size:.85em;color:#333}.ph img{height:76px;max-width:140px;object-fit:contain}
.ph .en{text-align:left;direction:ltr;font-size:.8em;color:#555}
.ptitle{text-align:center;font-size:1.85em;font-weight:800;color:#fff;background:#0d6e3f;border-radius:10px;padding:6px 10px;margin:8px 0 12px;letter-spacing:.5px}
.pmeta{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px 12px;margin-bottom:10px;font-size:1em}
.pmeta div{border:1px solid #cfd8d2;border-radius:6px;padding:4px 8px;background:#f6faf7}.pmeta b{color:#0d6e3f}
table.pt{width:100%;border-collapse:collapse;margin:8px 0;font-size:1em}
table.pt th{background:#0d6e3f;color:#fff;padding:6px 5px;border:1px solid #0a5430;text-align:center}
table.pt td{padding:5px;border:1px solid #bfc9c3;text-align:center;direction:ltr;unicode-bidi:plaintext}
table.pt td.t{direction:rtl;text-align:right;unicode-bidi:normal}
table.pt tr:nth-child(even) td{background:#f4f8f5}
table.pt tfoot td{background:#e3f1e8;font-weight:800}
.psec{font-weight:800;color:#0d6e3f;margin:12px 0 2px;font-size:1.1em;border-right:5px solid #f5c43c;padding-right:8px}
.ptot{margin:10px 0 0 auto;width:60%;min-width:260px;border:2px solid #0d6e3f;border-radius:8px;overflow:hidden}
.ptot div{display:flex;justify-content:space-between;padding:4px 10px;border-bottom:1px solid #d8e2dc}
.ptot div:last-child{border:0;background:#0d6e3f;color:#fff;font-weight:800;font-size:1.1em}.ptot span:last-child{direction:ltr}
.pwords{margin:10px 0;padding:6px 10px;border:1px dashed #b88214;background:#fffaf0;border-radius:6px;font-weight:700}
.pnote{margin-top:8px;padding:6px 10px;background:#f4f4f4;border-radius:6px;font-size:.92em;white-space:pre-wrap}
.psig{display:flex;justify-content:space-between;margin-top:22px;align-items:flex-end}.psig div{text-align:center;min-width:140px;border-top:1px solid #333;padding-top:4px}.psig img{height:60px;display:block;margin:0 auto 4px}
.pfoot{margin-top:14px;text-align:center;font-size:.75em;color:#777;border-top:1px solid #ddd;padding-top:5px}
.pimg{margin-top:10px;text-align:center}.pimg img{max-width:50%;max-height:240px;border:1px solid #ccc;border-radius:6px}
.estamp{display:inline-block;border:2px solid #0d6e3f;color:#0d6e3f;border-radius:6px;padding:0 8px;font-size:.8em;font-weight:700}
.pbreak{page-break-after:always;break-after:page}
@page{size:A4;margin:10mm}`;

function docBody(d){
 const S=DB.settings,P=S.personal,PR=S.print,fs=d.font||PR.invFont||16;
 const head=(PR.showData&&PR.showHeaderBox)?`<div class="ph"><div class="co"><b>${esc(P.name)}</b><div>${esc(P.address)}</div><div dir="ltr" style="text-align:right">${esc(P.phone)}</div></div>${P.logo?`<img src="${esc(P.logo)}" alt="Logo">`:''}<div class="en"><b>${esc(P.enName)}</b><div>${esc(P.enAddress)}</div></div></div>`:'';
 const meta=(d.meta||[]).filter(m=>m[1]!==undefined&&m[1]!=='').map(([k,v])=>`<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join('');
 const secs=(d.sections||[]).map(s=>{
  const hc=PR.hideDocCol&&d.kind==='stmt'?(s.cols||[]).findIndex(c=>c==='المستند'):-1;
  const keep=(r)=>hc<0?r:r.filter((_,i)=>i!==hc);
  const cols=keep(s.cols||[]);
  return `${s.title?`<div class="psec">${esc(s.title)}</div>`:''}<table class="pt"><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${(s.rows||[]).map(r=>`<tr>${keep(r).map((c,i)=>`<td class="${(s.txt||[]).includes(hc>=0&&i>=hc?i+1:i)?'t':''}">${c??''}</td>`).join('')}</tr>`).join('')}</tbody>${s.foot?`<tfoot>${s.foot.map(r=>`<tr>${keep(r).map(c=>`<td>${c??''}</td>`).join('')}</tr>`).join('')}</tfoot>`:''}</table>`}).join('');
 const tot=d.totals?`<div class="ptot">${d.totals.map(([k,v])=>`<div><span>${esc(k)}</span><span>${v}</span></div>`).join('')}</div>`:'';
 const sig=(d.sig!==false&&PR.showSig)?`<div class="psig"><div>${esc(P.name)}${P.signature?`<img src="${P.signature}">`:''}التوقيع / الختم</div><div>المستلم / العميل</div></div>`:'';
 const shapeCls=PR.docShape==='sharp'?'sharp':'';
 return `<div class="pdoc ${shapeCls}" style="font-size:${fs}px">${PR.topLines?`<div style="height:${PR.topLines*7}mm"></div>`:''}${head}<div class="ptitle">${esc(d.title)}</div>${d.stamp&&PR.eInvoice?`<div style="text-align:center"><span class="estamp">فاتورة إلكترونية • ${esc(d.stamp)}</span></div>`:''}<div class="pmeta">${meta}</div>${secs}${tot}${d.words?`<div class="pwords">${esc(d.words)}</div>`:''}${d.notes?`<div class="pnote">${esc(d.notes)}</div>`:''}${d.image?`<div class="pimg"><img src="${d.image}"></div>`:''}${sig}<div class="pfoot">${esc(P.name)} — ${esc(P.programmer||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره')} • طُبع بتاريخ ${today()} ${nowTime()}</div></div>`}
const docPage=(bodies)=>`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>قـويــره سوفت</title><style>${PRINT_CSS}</style></head><body>${[].concat(bodies).map((b,i,a)=>b+(i<a.length-1?'<div class="pbreak"></div>':'')).join('')}</body></html>`;

function printHtml(html){
 const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.append(f);
 const d=f.contentWindow.document;d.open();d.write(html);d.close();
 setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){const w=window.open('','_blank');if(w){w.document.write(html);w.document.close();setTimeout(()=>w.print(),400)}else toast('تعذّر فتح نافذة الطباعة','err')}setTimeout(()=>f.remove(),90000)},450)}

async function bodyToCanvas(bodyHtml,width=840){
 const host=document.createElement('div');host.style.cssText=`position:fixed;left:-99999px;top:0;width:${width}px;background:#fff`;host.innerHTML=`<style>${PRINT_CSS}</style>${bodyHtml}`;document.body.append(host);
 await new Promise(r=>setTimeout(r,60));const h=Math.ceil(host.scrollHeight)+10;
 const xml=new XMLSerializer().serializeToString(host.querySelector('.pdoc'));
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;background:#fff"><style>${PRINT_CSS.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</style>${xml}</div></foreignObject></svg>`;
 host.remove();
 const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=()=>rej(new Error('تعذّر إنشاء الصورة'));img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
 const sc=2,c=document.createElement('canvas');c.width=width*sc;c.height=h*sc;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.scale(sc,sc);x.drawImage(img,0,0);return c}
const canvasBlob=(c,type)=>new Promise(r=>c.toBlob(r,type==='jpg'?'image/jpeg':'image/png',.92));
const safeName=s=>String(s||'doc').replace(/[^\p{L}\p{N} ._-]/gu,'').trim().replace(/\s+/g,'_').slice(0,60)||'doc';

function toExcel(d){
 const rows=(d.sections||[]).map(s=>`${s.title?`<tr><td colspan="${(s.cols||[]).length}"><b>${esc(s.title)}</b></td></tr>`:''}<tr>${(s.cols||[]).map(c=>`<th style="background:#0d6e3f;color:#fff">${esc(c)}</th>`).join('')}</tr>${(s.rows||[]).map(r=>`<tr>${r.map(c=>`<td>${String(c??'').replace(/<[^>]+>/g,'')}</td>`).join('')}</tr>`).join('')}${(s.foot||[]).map(r=>`<tr>${r.map(c=>`<td><b>${String(c??'').replace(/<[^>]+>/g,'')}</b></td>`).join('')}</tr>`).join('')}<tr></tr>`).join('');
 const meta=(d.meta||[]).map(([k,v])=>`<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('');
 const html=`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body dir="rtl"><table><tr><td colspan="4"><b>${esc(DB.settings.personal.name)} — ${esc(d.title)}</b></td></tr>${meta}</table><br><table border="1">${rows}</table></body></html>`;
 return new Blob(['﻿'+html],{type:'application/vnd.ms-excel;charset=utf-8'})}

const docText=d=>[d.title,...(d.meta||[]).filter(m=>m[1]).map(m=>m[0]+': '+m[1]),...(d.totals||[]).map(t=>t[0]+': '+String(t[1]).replace(/<[^>]+>/g,''))].join('\n');

async function outDoc(d,how){
 try{
  if(typeof d==='function')d=d();
  const name=safeName(d.title+'_'+today());
  if(how==='pdf'){printHtml(docPage(docBody(d)));return}
  if(how==='xls'){downloadBlob(toExcel(d),name+'.xls');toast('تم تصدير ملف Excel','ok');return}
  const type=how==='jpg'?'jpg':'png';
  if(how==='jpg'||how==='png'){const c=await bodyToCanvas(docBody(d));const b=await canvasBlob(c,type);downloadBlob(b,name+'.'+type);toast('تم حفظ الصورة','ok');return}
  if(how==='share'){
   const text=docText(d);let files=[];
   try{const c=await bodyToCanvas(docBody(d));const b=await canvasBlob(c,'png');files=[new File([b],name+'.png',{type:'image/png'})]}catch(e){}
   if(navigator.share){try{if(files.length&&navigator.canShare&&navigator.canShare({files}))await navigator.share({title:d.title,text,files});else await navigator.share({title:d.title,text});return}catch(e){if(e.name==='AbortError')return}}
   await copyText(text);toast('تم نسخ بيانات المستند — الصقها في أي تطبيق','ok')}
 }catch(e){toast('تعذّر التنفيذ: '+e.message,'err')}}
const outTools=(getDoc)=>`<button class="tb" onclick="outDoc(${getDoc},'pdf')">🖨️ PDF</button><button class="tb" onclick="outDoc(${getDoc},'jpg')">🖼️ JPG</button><button class="tb" onclick="outDoc(${getDoc},'png')">🖼️ PNG</button><button class="tb" onclick="outDoc(${getDoc},'xls')">📗 Excel</button><button class="tb" onclick="outDoc(${getDoc},'share')">📤 مشاركة</button>`;

/* ---------- الإشعارات (نص، صورة، صورة+نص، PDF، PDF+نص) ---------- */
function normPhone(p){let s=fixNum(p).replace(/[^\d+]/g,'');if(s.startsWith('00'))s='+'+s.slice(2);if(!s.startsWith('+')){if(/^7\d{8}$/.test(s))s='+967'+s;else if(s.startsWith('0'))s='+967'+s.slice(1)}return s}
function openChannel(ch,phone,text){const p=normPhone(phone),dg=p.replace(/\D/g,'');
 if(ch==='wa')window.open(`https://wa.me/${dg}?text=${encodeURIComponent(text)}`,'_blank');
 else if(ch==='sms')location.href=`sms:${p}?body=${encodeURIComponent(text)}`;
 else{copyText(text);toast('تم نسخ الرسالة — الصقها في المحادثة','ok');window.open(`https://t.me/+${dg}`,'_blank')}}
function balanceLine(accId){const b=balance(accId),n=DB.settings.notif;const ks=Object.keys(b.cur);if(!ks.length)return '';
 return ks.map(k=>{const v=r2(b.cur[k].dr-b.cur[k].cr);return v===0?`0 ${k}`:`${v>0?n.owe:n.have} ${num(Math.abs(v))} ${k}`}).join(' | ')}
function noticeText(accId,title,detail){const n=DB.settings.notif,P=DB.settings.personal;const L=[];
 if(n.showIO&&n.intro)L.push(n.intro);L.push(`*${P.name}*`,title);if(n.date)L.push('التاريخ: '+today()+(DB.settings.other.showTime?' '+nowTime():''));if(n.details&&detail)L.push(detail);
 L.push('الرصيد: '+balanceLine(accId));if(n.showIO&&n.outro)L.push(n.outro);return L.join('\n')}

async function shareNoticeAttachment(mode,accId,text,doc){
 const d=typeof doc==='function'?doc():doc;
 const includeText=(mode==='img_text'||mode==='pdf_text'||mode==='both');
 const msg=includeText?text:'';
 if(mode==='text_only'){await copyText(text);toast('تم تجهيز النص فقط','ok');return msg}
 if(mode==='pdf_only'||mode==='pdf_text'){
  const html=docPage(docBody(d));
  const blob=new Blob([html],{type:'text/html;charset=utf-8'});
  const file=new File([blob],safeName(d.title)+'_PDF.html',{type:'text/html'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
   await navigator.share({title:d.title,text:msg,files:[file]});
  }else{
   printHtml(html);
   if(msg)await copyText(msg);
   toast('تم فتح مستند PDF للطباعة/الحفظ كـ PDF','ok');
  }
  return msg;
 }
 const c=await bodyToCanvas(docBody(d));
 const ext=(DB.settings.notif.imgType||'PNG').toLowerCase()==='jpg'?'jpg':'png';
 const mime=ext==='jpg'?'image/jpeg':'image/png';
 const b=await canvasBlob(c,ext);
 const f=new File([b],safeName(d.title)+'.'+ext,{type:mime});
 if(navigator.canShare&&navigator.canShare({files:[f]})){
  await navigator.share({title:d.title,text:msg,files:[f]});
 }else{
  downloadBlob(b,safeName(d.title)+'.'+ext);
  if(msg)await copyText(msg);
  toast('تم حفظ الصورة — أرفقها في المحادثة','ok');
 }
 return msg;
}

function sendNotice(accId,text,doc){
 const a=getAcc(accId);if(!a)return;const n=DB.settings.notif;
 if(!a.phone){toast('لا يوجد رقم جوال مسجّل لهذا الحساب','err');return}
 const chans=[['wa','💬 واتساب',a.wa],['sms','✉️ رسالة نصية',a.sms],['tg','✈️ تيليجرام',a.tg]];
 const pref={wa:n.wa,sms:n.sms,tg:n.tg};
 modal({
  title:'📨 إرسال إشعار إلى '+esc(a.name),
  body:`<pre class="msgprev">${esc(text)}</pre>
   <div class="fld" style="margin-top:8px"><label>نوع الإرسال المحدد</label>
   ${sel('nd_mode',[['text_only','كتابة فقط'],['img_only','صورة فقط'],['img_text','صورة مع الكتابة'],['pdf_only','ملف PDF فقط'],['pdf_text','ملف PDF مع الكتابة']],n.sendMode==='both'?'img_text':n.sendMode)}</div>
   <div class="muted" style="font-size:12px;margin-top:6px">الرقم: <span dir="ltr">${esc(normPhone(a.phone))}</span></div>`,
  buttons:[
   ...chans.map(([k,l,on])=>({
    label:l,cls:'btn '+(pref[k]&&on?'orange':'gold'),keep:true,
    fn:async()=>{
     const m=V('nd_mode');
     if(doc&&m!=='text_only'){
      try{await shareNoticeAttachment(m,accId,text,doc)}catch(e){if(e.name!=='AbortError')toast(e.message,'err')}
     }
     if(m==='text_only'||m==='img_text'||m==='pdf_text')openChannel(k,a.phone,text);
    }
   })),
   {label:'إغلاق',cls:'btn'}
  ]
 });
}
function offerNotice(accId,title,detail,doc){const a=getAcc(accId),n=DB.settings.notif;if(!a||!a.phone)return;if(!(n.wa||n.sms||n.tg))return;if(!(a.wa||a.sms||a.tg))return;sendNotice(accId,noticeText(accId,title,detail),doc)}

/* ============ الواجهة: التنقل، البحث الجزئي الفوري، الحسابات والأصناف ============ */
const PAGES={};const NAV=[{page:'home',params:{}}];
function go(page,params={}){NAV.push({page,params});history.pushState({n:NAV.length},'');render()}
function back(){
 if(NAV.length>1){history.back()}
 else{toast('أنت في الشاشة الرئيسية للنظام','info')}
}
function replacePage(page,params={}){NAV[NAV.length-1]={page,params};render()}

window.addEventListener('popstate',()=>{
 if(window.__jump){window.__jump=false;NAV.length=1;render();return}
 if(NAV.length>1){NAV.pop();render()}
 else{
  NAV[0]={page:'home',params:{}};
  history.pushState({n:1},'');
  render();
  toast('تمت العودة للرئيسية دون إغلاق التطبيق','info');
 }
});

function applyAppearance(){
 const ui=DB?.settings?.ui||{};
 document.documentElement.style.setProperty('--base-fs',(ui.uiFont||15)+'px');
 document.body.classList.toggle('shape-sharp',ui.btnStyle==='sharp'||DB?.settings?.print?.docShape==='sharp');
 document.body.classList.toggle('shape-pill',ui.btnStyle==='pill');
 const top=$('#top_actions');
 if(top){
  const map={home:ui.showTopHome!==false,alerts:ui.showTopAlerts!==false,tutorial:ui.showTopTutorial!==false,share:ui.showTopShare!==false};
  $$('button[data-act]',top).forEach(b=>b.hidden=!map[b.dataset.act]);
 }
 const soc=$('.float-socials');
 if(soc)soc.hidden=ui.showBottomSocials===false;
 const ft=$('.dev-footer');
 if(ft){
  ft.hidden=ui.showProgrammerFooter===false;
  ft.textContent=DB?.settings?.personal?.programmer||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره';
 }
}

function render(){
 applyAppearance();
 const{page,params}=NAV[NAV.length-1];const P=PAGES[page];if(!P){NAV.length=1;return render()}
 let r;try{r=P(params)||{}}catch(e){console.error(e);r={title:'خطأ',html:`<div class="card">حدث خطأ: ${esc(e.message)}</div>`}}
 const head=page==='home'?'':`<div class="phead"><div class="ptitle2">${r.title||''}</div><div class="ptools">${r.tools||''}${r.search?`<button class="tb" onclick="toggleSearch()">🔍 بحث</button>`:''}<button class="tb close" onclick="back()">✖ إغلاق</button></div></div><div id="sbar" class="sbar" hidden><input id="sq" placeholder="🔍 ابحث بالاسم أو الرقم أو البيان..." oninput="filterRows()"></div>`;
 const view=$('#view');view.innerHTML=head+`<div class="pbody">${r.html||''}</div>`;fixLang(view);window.scrollTo(0,0);if(r.after)setTimeout(r.after,0);updateStrip()}
function toggleSearch(){const b=$('#sbar');b.hidden=!b.hidden;if(!b.hidden)$('#sq').focus();else{$('#sq').value='';filterRows()}}
function filterRows(){const q=normName(V('sq'));$$('#view .dt tbody tr, #view .sc').forEach(el=>{el.style.display=!q||normName(el.textContent).includes(q)?'':'none'})}

const fld=(label,html,cls='')=>`<div class="fld ${cls}"><label>${label}</label>${html}</div>`;
const optsHtml=(opts,val)=>opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(val)?'selected':''}>${esc(t)}</option>`}).join('');
const sel=(id,opts,val,attr='')=>`<select id="${id}" ${attr}>${optsHtml(opts,val)}</select>`;
const inp=(id,val='',attr='')=>`<input id="${id}" value="${esc(val)}" ${attr}>`;
const numInp=(id,val='',attr='')=>{
 const emptyDefault=DB?.settings?.other?.emptyInputsOnNew!==false;
 const finalVal=(emptyDefault&&(val===''||val===0||val==='0'))?'':val;
 return `<input id="${id}" type="number" step="any" inputmode="decimal" value="${finalVal}" ${attr}>`;
};
const tbl=(cols,rows,{foot,id='',cls=''}={})=>`<div class="tw"><table class="dt ${cls}" ${id?`id="${id}"`:''}><thead><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c??''}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}" class="muted" style="padding:22px">لا توجد بيانات</td></tr>`}</tbody>${foot?`<tfoot>${foot.map(r=>`<tr>${r.map(c=>`<td>${c??''}</td>`).join('')}</tr>`).join('')}</tfoot>`:''}</table></div>`;
const curOpts=()=>DB.currencies.map(c=>[c.code,`${c.code} — ${c.name}${c.base?' (الرسمية)':''}`]);
const whOpts=()=>DB.warehouses.map(w=>[w.id,w.name]);
const iconBtn=(ic,tip,fn,cls='')=>`<button class="ib ${cls}" title="${tip}" onclick="${fn}">${ic}</button>`;

function curBox(id,cur,rate){const showR=cur!==baseCur();
 return `<div class="plus">${sel(id,curOpts(),cur,`onchange="curChanged('${id}')"`)}<button type="button" class="btn gold sq" id="${id}_rb" title="تعديل سعر الصرف" style="${showR?'':'display:none'}" onclick="$('#${id}_rw').hidden=!$('#${id}_rw').hidden">⚖️</button></div><div id="${id}_rw" class="ratew" hidden>سعر الصرف: ${numInp(id+'_rate',rate??rateOf(cur),'style="width:130px"')} <small class="muted">${baseCur()} لكل 1 <b id="${id}_rl">${cur}</b></small></div>`}
function curChanged(id){const c=V(id),b=c!==baseCur();$('#'+id+'_rb').style.display=b?'':'none';$('#'+id+'_rw').hidden=!b;$('#'+id+'_rl').textContent=c;if($('#'+id+'_rate'))$('#'+id+'_rate').value=rateOf(c);if(window.onCurChange)window.onCurChange(id)}
const rateVal=id=>V(id)===baseCur()?1:(N(id+'_rate')||rateOf(V(id)));

/* ---------- بحث فوري جزئي للحسابات (بمجرد كتابة جزء من الأحرف تظهر الحسابات المطابقة) ---------- */
function accCombo(id,groups,val,{plus=true,ph='اكتب جزءاً من اسم الحساب'}={}){
 const grpJson=esc(JSON.stringify(groups||null));
 return `<div class="plus"><div class="lookup-wrap"><input id="${id}" value="${esc(val?accName(val):'')}" placeholder="${ph}" autocomplete="off" oninput="openAccLookup('${id}',${grpJson})" onfocus="openAccLookup('${id}',${grpJson})"><div id="lk_${id}" class="lookup-list" hidden></div></div>${plus?`<button type="button" class="btn gold sq" title="حساب جديد" onclick="newAccModal('${id}',${grpJson})">＋</button>`:''}${voiceBtn(id,`function(sp){openAccLookup('${id}',${grpJson})}`)}</div>`
}
function openAccLookup(id,groups){
 const box=$('#lk_'+id),inpEl=$('#'+id);if(!box||!inpEl)return;
 const q=normName(inpEl.value);
 const list=DB.accounts.filter(a=>(!groups||groups.includes(a.group))&&(!q||normName(a.name).includes(q)||normName(a.code).includes(q))).slice(0,25);
 if(!list.length){
  box.innerHTML=`<div class="lookup-item" onclick="newAccModal('${id}',${esc(JSON.stringify(groups||null))})"><span>➕ لا يوجد مطابق — إنشاء حساب جديد</span></div>`;
  box.hidden=false;return;
 }
 box.innerHTML=list.map(a=>`<div class="lookup-item" onclick="selectAccLookup('${id}','${a.id}')"><span><b>${esc(a.name)}</b> <small class="muted">(${esc(GRP[a.group].name)})</small></span><span class="muted" dir="ltr">${a.code}</span></div>`).join('');
 box.hidden=false;
 document.addEventListener('click',function h(e){if(!e.target.closest('#'+id)&&!e.target.closest('#lk_'+id)){box.hidden=true;document.removeEventListener('click',h)}});
}
function selectAccLookup(id,accId){
 const a=getAcc(accId),el=$('#'+id),box=$('#lk_'+id);
 if(a&&el){el.value=a.name;el.dispatchEvent(new Event('change'))}
 if(box)box.hidden=true;
}
function accVal(id){const n=V(id).trim();if(!n)return '';const a=DB.accounts.find(x=>normName(x.name)===normName(n));return a?a.id:''}

async function pickContact(inputId){
 if('contacts' in navigator&&navigator.contacts.select){try{const r=await navigator.contacts.select(['name','tel'],{multiple:false});if(r&&r.length&&r[0].tel&&r[0].tel.length){$('#'+inputId).value=r[0].tel[0].replace(/\s/g,'');const nm=$('#na_name');if(nm&&!nm.value&&r[0].name&&r[0].name[0])nm.value=r[0].name[0];return}}catch(e){}}
 const m=await promptBox('أدخل رقم الجوال (جهات الاتصال غير مدعومة في هذا المتصفح)','', '+9677XXXXXXXX');if(m)$('#'+inputId).value=m}

function newAccModal(targetId,groups,editId){
 const ed=editId?getAcc(editId):null;const dg=ed?.group||(groups&&groups[0])||'cust';
 const mainSel=grpMain(dg);
 const secOpts=m=>GROUPS.filter(g=>grpMain(g.id)===+m).map(g=>[g.id,`${SUBS[g.sub][1]} ← ${g.name}`]);
 const body=`<div class="grid2">
 ${fld('1- اسم الحساب',`<div class="plus">${inp('na_name',ed?.name||'','placeholder="مثال: عميل أبو رهيب"')}${voiceBtn('na_name')}</div>`)}
 ${fld('2- نوع الحساب الرئيسي',sel('na_main',Object.entries(MAINS),mainSel))}
 ${fld('القسم (الحساب الفرعي)',sel('na_grp',secOpts(mainSel),dg,'onchange="$(\'#na_code\').value=nextCode(this.value)"'))}
 ${fld('3- رقم الحساب (تلقائي)',inp('na_code',ed?.code||nextCode(dg),'readonly'))}
 ${fld('4- رقم الجوال <small class="muted">(＋ لاختيار من جهات الاتصال)</small>',`<div class="plus">${inp('na_phone',ed?.phone||'','type="tel" dir="ltr" placeholder="+9677XXXXXXXX"')}<button type="button" class="btn gold sq" onclick="pickContact('na_phone')">＋</button></div>`)}
 ${fld('5- عنوان صاحب الحساب',inp('na_addr',ed?.address||''))}
 ${fld('6- أقارب صاحب الحساب',inp('na_rel',ed?.relatives||'','placeholder="أسماء وأرقام الأقارب"'))}
 ${fld('الاسم باللغة الإنجليزية',inp('na_en',ed?.enName||'','dir="ltr" placeholder="Account name in English"'))}
 ${fld('رقم البطاقة الشخصية / الجواز',inp('na_identity',ed?.identity||'','dir="ltr"'))}
 ${fld('ملاحظات / تفاصيل الاتفاقية',`<textarea id="na_notes" rows="2">${esc(ed?.notes||'')}</textarea>`)}
 ${fld('صورة أو PDF للهوية / الاتفاقية',`<input type="file" id="na_attach" accept="image/jpeg,image/png,application/pdf"><small class="muted">${ed?.attachmentName?'المرفق الحالي: '+esc(ed.attachmentName):'اختياري — JPG أو PNG أو PDF'}</small>`)}
 ${fld('سقف الحساب (بالعملة الرسمية)',numInp('na_limit',ed?.limit||''))}
 </div><div class="chk3">${['wa','sms','tg'].map((k,i)=>`<label><input type="checkbox" id="na_${k}" ${ed?(ed[k]?'checked':''):(k==='wa'?'checked':'')}> ${['7- إشعار واتساب','8- إشعار رسالة نصية','9- إشعار تيليجرام'][i]}</label>`).join('')}</div>`;
 modal({title:ed?'✏️ تعديل حساب':'➕ إنشاء حساب جديد',body,wide:true,buttons:[{label:'💾 '+(ed?'حفظ التعديل':'إضافة الحساب'),cls:'btn orange',fn:async()=>{
  try{const af=$('#na_attach')?.files?.[0];if(af&&af.size>5*1024*1024)throw new Error('حجم المرفق يجب ألا يتجاوز 5 ميجابايت');
   const attachment=af?await readFile(af,'data'):((ed&&ed.attachment)||'');
   const d={name:V('na_name'),group:V('na_grp'),phone:V('na_phone'),address:V('na_addr'),relatives:V('na_rel'),enName:V('na_en'),identity:V('na_identity'),notes:V('na_notes'),attachment,attachmentName:af?af.name:((ed&&ed.attachmentName)||''),wa:$('#na_wa').checked,sms:$('#na_sms').checked,tg:$('#na_tg').checked,limit:N('na_limit')};
   let a;if(ed){if(nameTaken(d.name,ed.id))throw new Error('يوجد حساب بنفس هذا الاسم مسبقاً');Object.assign(ed,{name:d.name.trim(),phone:d.phone.trim(),address:d.address.trim(),relatives:d.relatives.trim(),enName:d.enName,identity:d.identity,notes:d.notes,attachment:d.attachment,attachmentName:d.attachmentName,wa:d.wa,sms:d.sms,tg:d.tg,limit:d.limit});if(!ed.sys&&ed.group!==d.group&&!accUsed(ed.id)){ed.group=d.group;ed.code=nextCode(d.group)}a=ed;commit()}else a=addAccount(d);
   toast(ed?'تم حفظ الحساب':'تم إنشاء الحساب ✔','ok');
   if(targetId){const el=$('#'+targetId);if(el){el.value=a.name;el.dispatchEvent(new Event('change'))}}
   else render()}catch(e){toast(e.message,'err');return false}}},{label:'✖ إغلاق',cls:'btn'}]});
 $('#na_main').onchange=function(){$('#na_grp').innerHTML=optsHtml(secOpts(this.value));$('#na_code').value=nextCode(V('na_grp'))};
 if(groups&&groups.length&&!ed)$('#na_main').value=grpMain(groups[0]);
}

/* ---------- محرر الأصناف مع بحث فوري جزئي + إنشاء صنف مباشر ---------- */
const LE={lines:[],cfg:{},onChange:()=>{}};
function leInit(cfg,lines=[]){LE.cfg=cfg;LE.lines=lines.map(l=>({...l}));LE.onChange=cfg.onChange||(()=>{})}
function leHtml(){const c=LE.cfg;
 const emptyQ=DB?.settings?.other?.emptyInputsOnNew!==false?'':'1';
 return `<div class="leadd"><div class="leitem">${fld('اسم الصنف',`<div class="plus"><div class="lookup-wrap"><input id="le_item" placeholder="اكتب جزءاً من اسم الصنف" autocomplete="off" oninput="openItemLookup('le_item')" onfocus="openItemLookup('le_item')"><div id="lk_le_item" class="lookup-list" hidden></div></div>${voiceBtn('le_item','function(){openItemLookup(\'le_item\')}')}</div>`)}</div>
 ${fld('الوحدة','<select id="le_unit" onchange="leUnitChange()"></select>')}
 ${fld(c.qtyLabel||'الكمية',`<div class="plus">${numInp('le_qty',emptyQ,'oninput="leTot()"')}${voiceBtn('le_qty','leTot')}</div>`)}
 ${c.price?fld(c.priceLabel||'السعر',`<div class="plus">${numInp('le_price','','oninput="leTot()"')}${voiceBtn('le_price','leTot')}</div>`):''}
 <div class="fld"><label>&nbsp;</label><button type="button" class="btn orange" onclick="leAdd()">＋ إضافة الصنف</button></div></div>
 <div id="le_tbl"></div>`}

function openItemLookup(id){
 const box=$('#lk_'+id),inpEl=$('#'+id);if(!box||!inpEl)return;
 const q=normName(inpEl.value);
 const list=DB.items.filter(it=>!q||normName(it.name).includes(q)||normName(it.code).includes(q)).slice(0,25);
 box.innerHTML=(list.map(it=>`<div class="lookup-item" onclick="selectItemLookup('${id}','${it.id}')"><span><b>${esc(it.name)}</b> <small class="muted">(${esc(it.unit)} • متوفر: ${qty(stockQty(it.id))})</small></span><span class="muted">بيع ${num(it.sell)}</span></div>`).join(''))+
  (q?`<div class="lookup-item" onclick="createItemFromLookup('${id}')"><span>➕ إنشاء صنف جديد باسم «${esc(inpEl.value.trim())}»</span></div>`:'');
 box.hidden=false;
 document.addEventListener('click',function h(e){if(!e.target.closest('#'+id)&&!e.target.closest('#lk_'+id)){box.hidden=true;document.removeEventListener('click',h)}});
}
function selectItemLookup(id,itemId){
 const it=getItem(itemId),el=$('#'+id),box=$('#lk_'+id);
 if(it&&el){el.value=it.name;leItemChange()}
 if(box)box.hidden=true;
}
function createItemFromLookup(id){
 const nm=V(id).trim();if(!nm)return;
 try{const it=addItem({name:nm});toast('تم إنشاء الصنف الجديد: '+it.name,'ok');leItemChange();const box=$('#lk_'+id);if(box)box.hidden=true;}catch(e){toast(e.message,'err')}
}

function leItemChange(){const it=itemByName(V('le_item'));const us=$('#le_unit');
 if(!it){us.innerHTML=optsHtml(DB.units);return}
 us.innerHTML=optsHtml([[it.unit,it.unit],...(it.units||[]).map(u=>[u.name,`${u.name} (×${u.factor})`])]);
 if($('#le_price')&&DB.settings.other.autoPrice&&LE.cfg.key){$('#le_price').value=it[LE.cfg.key]||''}
 if($('#le_price')){let dl=$('#dl_price');if(!dl){dl=document.createElement('datalist');dl.id='dl_price';document.body.append(dl);$('#le_price').setAttribute('list','dl_price')}dl.innerHTML=(it.prices||[]).map(p=>`<option value="${p.price}">${esc(p.label)}</option>`).join('')}
 const q=$('#le_qty');if(q){q.focus();q.select&&q.select()}}
function leUnitChange(){const it=itemByName(V('le_item'));if(!it||!$('#le_price')||!LE.cfg.key)return;const u=V('le_unit');const uo=(it.units||[]).find(x=>x.name===u);
 $('#le_price').value=uo?(LE.cfg.key==='sell'&&uo.price?uo.price:r2((it[LE.cfg.key]||0)*uo.factor)):(it[LE.cfg.key]||'')}
function leTot(){}
function leAdd(){
 try{const nm=V('le_item').trim();if(!nm)throw new Error('اختر أو اكتب اسم الصنف');let it=itemByName(nm);
  const q=N('le_qty');if(LE.cfg.allowNeg?!q:!(q>0))throw new Error('أدخل كمية صحيحة');const price=LE.cfg.price?N('le_price'):0;
  if(!it){it=addItem({name:nm,unit:V('le_unit')||DB.units[0],buy:LE.cfg.key==='buy'?price:0,sell:LE.cfg.key==='sell'?price:0});toast('تم إنشاء صنف جديد: '+nm,'ok')}
  const u=V('le_unit')||it.unit;const uo=(it.units||[]).find(x=>x.name===u);const factor=u===it.unit?1:(uo?.factor||1);
  LE.lines.push({item:it.id,name:it.name,unit:u,factor,qty:q,price});
  $('#le_item').value='';$('#le_qty').value='';if($('#le_price'))$('#le_price').value='';$('#le_unit').innerHTML='';$('#le_item').focus();leRender()}catch(e){toast(e.message,'err')}}
function leDel(i){LE.lines.splice(i,1);leRender()}
function leRender(){const c=LE.cfg;const rows=LE.lines.map((l,i)=>[i+1,esc(l.name),esc(l.unit),qty(l.qty),...(c.price?[num(l.price),num(l.qty*l.price)]:[]),iconBtn('🗑️','حذف',`leDel(${i})`)]);
 const tq=LE.lines.reduce((s,l)=>s+l.qty,0),tv=LE.lines.reduce((s,l)=>s+l.qty*l.price,0);
 $('#le_tbl').innerHTML=tbl(['#','الصنف','الوحدة','الكمية',...(c.price?['السعر','الإجمالي']:[]),''],rows,{foot:LE.lines.length?[['','الإجمالي','',qty(tq),...(c.price?['',num(tv)]:[]),'']]:null});LE.onChange()}
function imgField(id,label='📷 تصوير مستند (الكاميرا)'){return fld(label,`<input type="file" id="${id}" accept="image/*" capture="environment" onchange="prevImg('${id}')"><div id="${id}_pv" class="imgpv"></div>`)}
async function prevImg(id){const d=await pickImage(id);window['img_'+id]=d;$('#'+id+'_pv').innerHTML=d?`<img src="${d}">`:''}

function updateStrip(){const m=DB?.meta;if(!m)return;const left=Math.max(0,FREE_OPS-m.ops);
 const el=$('#strip');if(!el)return;
 el.innerHTML=`<span class="pill ${navigator.onLine?'ok':''}">${navigator.onLine?'🟢 متصل (مزامنة تلقائية فعّالة)':'⚫ وضع أوفلاين — يعمل بدون إنترنت'}</span>
 <span class="pill">💱 العملة الرسمية: <b>${baseCur()}</b></span>
 <span class="pill">🌐 اللغة: <b>${DB.settings.lang?.official||'ar'}</b></span>
 ${isActive()?`<span class="pill ok">✔ مفعّل حتى ${m.renewal}</span>`:`<span class="pill ${left<=15?'warn':''}">🧪 تجريبي — العمليات: <b>${m.ops}</b> / ${FREE_OPS}</span>`}
 ${isActive()?'':`<button class="btn orange sm" onclick="showActivation(false)">🔑 تفعيل</button>`}`}
window.addEventListener('online',updateStrip);window.addEventListener('offline',updateStrip);

/* ============ الرئيسية + الحسابات + كشف الحساب + بناة المستندات ============ */
const docNo=(t,id)=>{const m={inv:'invoices',vch:'vouchers',jrn:'journals',exc:'exchanges',stk:'stockOps',opn:'openings'}[t];const d=m&&DB[m].find(x=>x.id===id);return d?d.number:(t==='close'?'إقفال':'')};
const docKindName=t=>({inv:'فاتورة',vch:'سند',jrn:'قيد',exc:'مصارفة',stk:'مخزني',opn:'افتتاحي',close:'إقفال'}[t]||'');
const curName=c=>curObj(c)?.name||c;

function invoiceDoc(i){const s=i.type==='sale',PR=DB.settings.print,a=getAcc(i.acc),b=baseCur();
 const rows=i.lines.map((l,k)=>[k+1,`<span style="direction:rtl">${esc(l.name)}</span>`,esc(l.unit),qty(l.qty),num(l.price),num(l.qty*l.price)]);
 const tq=i.lines.reduce((x,l)=>x+l.qty,0);
 const tot=[['الإجمالي',num(i.total)+' '+i.cur]];if(i.disc)tot.push(['الخصم',num(i.disc)]);if(i.fees)tot.push(['رسوم أخرى',num(i.fees)]);
 tot.push(['الصافي',num(i.net)+' '+i.cur],['المدفوع',num(i.paid)],['المتبقي',num(i.rem)]);
 return{kind:'inv',title:invTitle(i),font:DB.settings.other.invPrintFont||PR.invFont,stamp:'#'+i.number,
  meta:[['رقم الفاتورة',i.number],['التاريخ',i.date],['المخزن',whName(i.wh)],['العملة',i.cur+(i.cur!==b?` (الصرف ${i.rate})`:'')],[s?'العميل':'المورد',a?.name||'نقدي'],['الدفع',i.mode==='cash'?'نقد':'آجل'],['الهاتف',a?.phone||'']],
  sections:[{cols:['#','الصنف','الوحدة','الكمية','السعر','الإجمالي'],rows,txt:[1],foot:[['','الإجمالي','',qty(tq),'',num(i.total)]]}],totals:tot,
  words:PR.tafqeet?tafqeet(i.net,curName(i.cur)):'',notes:[PR.invNote,i.notes].filter(Boolean).join('\n'),image:i.image}}
function voucherDoc(v){const PR=DB.settings.print,rc=v.type==='receipt';
 const tot=[['المبلغ',num(v.amount)+' '+v.cur]];
 if(PR.balUnderVoucher)tot.push(['رصيد الحساب بعد السند',balText(netBase(v.acc),baseCur()).replace(/\s+/g,' ')]);
 return{kind:'vch',title:rc?'سند قبض':'سند صرف',font:DB.settings.other.vchPrintFont||PR.vchFont,
  meta:[['رقم السند',v.number],['التاريخ',v.date],['العملة',v.cur+(v.cur!==baseCur()?` (الصرف ${v.rate})`:'')],[rc?'استلمنا من':'صرفنا إلى',accName(v.acc)],[rc?'إلى (الصندوق/البنك)':'من (الصندوق/البنك)',accName(v.box)],['البيان',v.desc]],
  sections:[],totals:tot,words:PR.tafqeet?tafqeet(v.amount,curName(v.cur)):'',notes:[PR.vchNote,v.notes].filter(Boolean).join('\n'),image:v.image}}
function journalDoc(j){const PR=DB.settings.print;
 return{kind:'jrn',title:'قيد يومي',font:DB.settings.other.vchPrintFont||PR.vchFont,meta:[['رقم القيد',j.number],['التاريخ',j.date],['العملة',j.cur],['البيان',j.desc]],
  sections:[{cols:['الحساب',dLbl(),cLbl()],txt:[0],rows:[[esc(accName(j.from)),num(j.amount),''],[esc(accName(j.to)),'',num(j.amount)]],foot:[['الإجمالي',num(j.amount),num(j.amount)]]}],
  words:PR.tafqeet?tafqeet(j.amount,curName(j.cur)):'',notes:[PR.jrnNote,j.notes].filter(Boolean).join('\n'),image:j.image}}
function exchangeDoc(x){const PR=DB.settings.print;return{kind:'exc',title:'مصارفة عملات',font:PR.excFont||15,meta:[['الرقم',x.number],['التاريخ',x.date],['من حساب',accName(x.acc)],['إلى حساب',accName(x.accTo||x.acc)]],
 sections:[{cols:['العملة المباعة','المبلغ','العملة المشتراة','المبلغ','سعر الصرف'],rows:[[x.fromCur,num(x.amtFrom),x.toCur,num(x.amtTo),qty(x.amtTo/x.amtFrom)]]}],notes:[PR.excNote,x.notes].filter(Boolean).join('\n')}}

/* كشف الحساب بجميع العملات منفصلة دون تحويل إجباري للعملة الرسمية */
function statementDoc(accId,{from='',to='',cur='all'}={}){
 const a=getAcc(accId),PR=DB.settings.print,showT=DB.settings.other.showTime;
 const L=LEDGER().filter(l=>l.acc===accId&&l.date<=(to||'9999')&&(cur==='all'||l.cur===cur));
 let curs=[...new Set(L.map(l=>l.cur))];
 if(!curs.length)curs=[cur==='all'?baseCur():cur];
 if(cur==='all'&&!PR.allCur)curs=curs.filter(c=>c===baseCur());
 const sections=[];let ops=0;const sepTotals=[];
 curs.forEach(c=>{
  const ls=L.filter(l=>l.cur===c);let run=0;
  const pre=ls.filter(l=>from&&l.date<from);pre.forEach(l=>run+=l.dr-l.cr);run=r2(run);
  const rows=[];let td=0,tc=0;
  if(from)rows.push([from,'','<b>رصيد سابق</b>','','',run?balText(run,c):'0.00 '+c]);
  ls.filter(l=>!from||l.date>=from).forEach(l=>{
   run=r2(run+l.dr-l.cr);td+=l.dr;tc+=l.cr;ops++;
   rows.push([l.date+(showT?' '+l.time:''),`${docKindName(l.docType)} ${docNo(l.docType,l.docId)}`,`<span style="direction:rtl;display:inline-block">${esc(l.desc)}</span>`,l.dr?num(l.dr):'',l.cr?num(l.cr):'',balText(run,c)])
  });
  const sorted=PR.asc?rows:[...rows].reverse();
  sections.push({title:`العملة: ${c} — ${curName(c)}`,cols:['التاريخ','المستند','البيان',dLbl(),cLbl(),'الرصيد'],rows:sorted,txt:[2],foot:[['','','الإجمالي',num(td),num(tc),balText(run,c)]]});
  sepTotals.push([`رصيد ${c} (${curName(c)})`,balText(run,c)]);
 });
 return{
  kind:'stmt',title:`كشف حساب — ${a.name}`,font:PR.stmtFont,sig:false,
  meta:[['الحساب',a.name],['الرقم',a.code],['القسم',GRP[a.group].name],['الجوال',a.phone],['من',from||'البداية'],['إلى',to||today()],...(PR.totalOps?[['عدد العمليات',ops]]:[])],
  sections,totals:sepTotals,notes:PR.stmtNote
 };
}
const authText=(accId,to)=>{const a=getAcc(accId);return `${DB.settings.notif.intro}\n*${DB.settings.personal.name}*\nمصادقة على رصيد الحساب: ${a.name}\nحتى تاريخ: ${to||today()}\nالرصيد: ${balanceLine(accId)}\n${DB.settings.personal.authModel}\nيرجى الرد بـ (مصادق) أو إبداء الملاحظات.\n${DB.settings.notif.outro}`};

/* ---------- الصفحة الرئيسية مع ترتيب وإخفاء البلاطات ---------- */
function dash(){
 const b=baseCur(),sumG=gs=>r2(DB.accounts.filter(a=>gs.includes(a.group)).reduce((s,a)=>s+netBase(a.id),0));
 const cash=sumG(['cash','bank']),recv=sumG(['cust']),pay=-sumG(['supp']),stock=r2(netBase(sys('inventory')));
 const t=today(),ms=monthStart();let rev=0,exp=0,todaySales=0;
 LEDGER().forEach(l=>{if(l.date<ms||l.docType==='close')return;const m=grpMain(getAcc(l.acc).group);if(m===4)rev+=l.bcr-l.bdr;if(m===3)exp+=l.bdr-l.bcr});
 DB.invoices.filter(i=>i.date===t&&i.type==='sale').forEach(i=>todaySales+=(i.isReturn?-1:1)*i.net*i.rate);
 const months=[];for(let k=5;k>=0;k--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-k);months.push(d.getFullYear()+'-'+p2(d.getMonth()+1))}
 const ser=months.map(m=>{let s=0,p=0;DB.invoices.forEach(i=>{if(i.date.slice(0,7)!==m)return;const v=(i.isReturn?-1:1)*i.net*i.rate;if(i.type==='sale')s+=v;else p+=v});return{m,s,p}});
 const mx=Math.max(1,...ser.map(x=>Math.max(x.s,x.p)));
 const bars=ser.map((x,i)=>{const w=26,gap=58,xx=20+i*gap,hs=Math.round(x.s/mx*90),hp=Math.round(x.p/mx*90);
  return `<rect x="${xx}" y="${105-hs}" width="${w}" height="${hs}" rx="4" fill="url(#gS)"><title>مبيعات ${x.m}: ${num(x.s)}</title></rect><rect x="${xx+w+2}" y="${105-hp}" width="${w}" height="${hp}" rx="4" fill="url(#gP)"><title>مشتريات ${x.m}: ${num(x.p)}</title></rect><text x="${xx+w}" y="122" fill="#d7f5e6" font-size="9" text-anchor="middle">${x.m.slice(5)}</text>`}).join('');
 const kp=(ic,l,v,c='')=>`<div class="kpi ${c}"><div class="kic">${ic}</div><div class="kv" data-count="${v}">${num(v)}</div><div class="kl">${l} <small>${b}</small></div></div>`;
 return `<div class="kpis">${kp('💰','النقدية والبنوك',cash)}${kp('📥','مديونية العملاء',recv,'g')}${kp('📤','مستحقات الموردين',pay,'o')}${kp('📦','قيمة المخزون',stock)}${kp('🛒','مبيعات اليوم',todaySales,'g')}${kp('📈','صافي ربح الشهر',rev-exp,(rev-exp)>=0?'g':'o')}</div>
 <div class="chartbox"><div class="chtl">📊 المبيعات والمشتريات — آخر 6 أشهر</div><svg viewBox="0 0 370 130" class="chsvg"><defs><linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe082"/><stop offset="1" stop-color="#f5a31a"/></linearGradient><linearGradient id="gP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ddc97"/><stop offset="1" stop-color="#0d6e3f"/></linearGradient></defs><line x1="10" y1="105" x2="360" y2="105" stroke="#ffffff33"/>${bars}</svg><div class="legend"><span><i style="background:#f5c43c"></i>مبيعات</span><span><i style="background:#16a35c"></i>مشتريات</span></div></div>`}

function tileActionFn(key){
 return {
  inv_sale:"go('invoices',{kind:'sale'})",
  inv_pur:"go('invoices',{kind:'purchase'})",
  exchange:"go('exchange')",
  vouchers:"go('vouchers')",
  journals:"go('journals')",
  accounts:"go('accounts')",
  stock:"go('stock')",
  entries:"go('entries')",
  items:"go('items')",
  currencies:"go('currencies')",
  reports:"go('reports')",
  settings:"go('settings')",
  backup:"backupDb()",
  gdrive:"go('gdrive')",
  restore:"go('restore')",
  tutorial:"go('tutorial')"
 }[key]||'goHome()';
}

PAGES.home=()=>{
 const ui=DB.settings.ui||{};
 const hidden=new Set(ui.hiddenTiles||[]);
 const order=[...(ui.tileOrder||HOME_TILE_DEFS.map(x=>x[0])),...HOME_TILE_DEFS.map(x=>x[0])].filter((v,i,a)=>a.indexOf(v)===i);
 const defsMap=Object.fromEntries(HOME_TILE_DEFS.map(d=>[d[0],d]));
 const tiles=order.filter(k=>!hidden.has(k)&&defsMap[k]).map(k=>({key:k,ic:defsMap[k][1],t:defsMap[k][2],sub:defsMap[k][3],fn:tileActionFn(k)}));
 const T=(x,cls='')=>`<button class="tile ${cls}" onclick="${x.fn}"><span class="tic">${x.ic}</span><span class="tt">${x.t}</span>${x.sub?`<small>${x.sub}</small>`:''}</button>`;
 const nRem=DB.reminders.filter(r=>!r.done&&r.when<=today()+'T23:59').length;
 const rightT=tiles.slice(0,3),leftT=tiles.slice(3,6),midT=tiles.slice(6,11),botT=tiles.slice(11);
 return{html:`<div class="hero"><div class="heroin">
  <div class="hlogo"><img src="${esc(DB.settings.personal.logo||'QWAIRAH_SOFT.png')}" alt="QWAIRAH SOFT" onerror="this.style.display='none';this.parentNode.innerHTML='<span style=\"font-size:32px;font-weight:900;color:#f5c43c\">قـ</span>'"></div>
  <div>
   <h1 class="goldt">${esc(DB.settings.personal.name)}</h1>
   <div class="hsub">${esc(DB.settings.personal.enName)} • نظام الحسابات المالية المتكامل</div>
   <div class="dev-badge">${esc(DB.settings.personal.programmer||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره')}</div>
  </div>
  ${nRem?`<button class="btn orange sm" onclick="go('alerts')">🔔 ${nRem} تنبيه مستحق</button>`:''}
 </div></div>
 ${dash()}
 <section class="split">
  <div class="side"><div class="slabel">يمين الشاشة — المبيعات والمشتريات والمصارفة</div>${rightT.map(x=>T(x)).join('')}</div>
  <div class="side"><div class="slabel">يسار الشاشة — السندات والقيود والحسابات</div>${leftT.map(x=>T(x)).join('')}</div>
 </section>
 ${midT.length?`<section class="row5">${midT.map(x=>T(x)).join('')}</section>`:''}
 ${botT.length?`<section class="row5 tools">${botT.map(x=>T(x)).join('')}</section>`:''}`,
  after:()=>{$$('.kv[data-count]').forEach(el=>{const to=+el.dataset.count,t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/700),e=1-Math.pow(1-k,3);el.textContent=num(to*e);if(k<1)requestAnimationFrame(f)};if(!matchMedia('(prefers-reduced-motion:reduce)').matches)requestAnimationFrame(f)})}}};

/* ---------- الحسابات ---------- */
PAGES.accounts=()=>{
 const acts=a=>iconBtn('📄','كشف الحساب',`go('account',{id:'${a.id}'})`)+iconBtn('✏️','تعديل',`newAccModal(null,null,'${a.id}')`)+(a.sys?'':iconBtn('🗑️','حذف',`delAcc('${a.id}')`));
 const tree=Object.entries(MAINS).map(([m,mn])=>{
  const subs=Object.entries(SUBS).filter(([,v])=>v[0]===m);
  return `<details class="tree" ${m==='1'?'open':''}><summary><span>${['','🟢','🟣','🟠','🔵'][m]} ${m}- ${mn}</span></summary>${subs.map(([sc,sv])=>{
   const gs=GROUPS.filter(g=>g.sub==+sc);return `<div class="subhd">${sv[1]}</div>${gs.map(g=>{const as=DB.accounts.filter(a=>a.group===g.id);
    return `<details class="sect sc"><summary><span>📁 ${g.name} <small class="muted">(${as.length})</small></span><button class="btn gold sm" onclick="event.preventDefault();newAccModal(null,['${g.id}'])">＋ حساب</button></summary>${tbl(['الرقم','اسم الحساب','الجوال','الرصيد (بكل عملة)',''],as.map(a=>[a.code,`<a class="lnk" onclick="go('account',{id:'${a.id}'})">${esc(a.name)}</a>${a.sys?' <small class="tag">نظام</small>':''}`,esc(a.phone||'—'),accBalanceHtml(a.id),acts(a)]))}</details>`}).join('')}`}).join('')}</details>`}).join('');
 return{title:'🏦 الحسابات ودليل الحسابات',search:true,tools:`<button class="tb orange" onclick="newAccModal(null,null)">➕ حساب جديد</button>`,
  html:`<div class="note">الأقسام (الصناديق، البنوك، العملاء…) حسابات فرعية للتنظيم فقط؛ تُنشئ أنت الحسابات الفعلية داخلها. لا يُسمح بتكرار اسم أي حساب.</div>${tree}`}};
async function delAcc(id){if(await confirmBox('حذف الحساب «'+esc(accName(id))+'»؟'))try{deleteAccount(id);toast('تم الحذف','ok');render()}catch(e){toast(e.message,'err')}}

/* ---------- صفحة الحساب / الكشف مع أزرار واتساب وتيليجرام ونصية في الأسفل ---------- */
let ACC_F={from:'',to:'',cur:'all'};
PAGES.account=({id})=>{const a=getAcc(id);if(!a)return{title:'—',html:'لا يوجد'};
 const d=statementDoc(id,ACC_F);const bs=Object.entries(balance(id).cur);
 const cards=bs.map(([c,v])=>{const n=r2(v.dr-v.cr);return `<div class="bcard ${n>0?'dr':n<0?'cr':''}"><div>${c} (${curName(c)})</div><b>${num(Math.abs(n))}</b><small>${n>0?dLbl():n<0?cLbl():'متزن'}</small></div>`}).join('')||'<div class="muted">لا توجد حركة بعد</div>';
 const showBottom=DB.settings.other.showAccountBottomBar!==false;
 return{title:`🧾 ${esc(a.name)} <small class="muted">${a.code} • ${GRP[a.group].name}</small>`,search:true,
  tools:`${outTools(`accDoc('${id}')`)}<button class="tb orange" onclick="authAcc('${id}')">✅ مصادقة</button><button class="tb" onclick="noticeAcc('${id}')">📨 إشعار الرصيد</button><button class="tb" onclick="accInvPrint('${id}')">🧾 فواتير الحساب</button><button class="tb" onclick="remModal('${id}')">🔔 تنبيه</button><button class="tb" onclick="newAccModal(null,null,'${id}')">✏️ تعديل</button>${a.sys?'':`<button class="tb" onclick="delAcc('${id}').then(()=>back())">🗑️ حذف</button>`}`,
  html:`<div class="bcards">${cards}</div>${a.limit?`<div class="note">سقف الحساب: ${num(a.limit)} ${baseCur()}</div>`:''}
  <div class="filters">${fld('من تاريخ',`<input type="date" id="as_from" value="${ACC_F.from}">`)}${fld('إلى تاريخ',`<input type="date" id="as_to" value="${ACC_F.to}">`)}${fld('العملة',sel('as_cur',[['all','كل العملات'],...curOpts()],ACC_F.cur))}<div class="fld"><label>&nbsp;</label><button class="btn orange" onclick="ACC_F={from:V('as_from'),to:V('as_to'),cur:V('as_cur')};render()">عرض الكشف</button></div></div>
  ${d.sections.map(s=>`<h4 class="sech">${s.title}</h4>`+tbl(s.cols,s.rows,{foot:s.foot})).join('')}
  ${showBottom?`<div class="acc-bottom-bar">
    <span class="muted" style="font-size:13px">تواصل مباشر مع العميل (${esc(a.phone||'بدون رقم')}):</span>
    <button type="button" class="btn green sm" onclick="directAccMsg('${id}','wa')">💬 واتساب</button>
    <button type="button" class="btn gold sm" onclick="directAccMsg('${id}','tg')">✈️ تيليجرام</button>
    <button type="button" class="btn orange sm" onclick="directAccMsg('${id}','sms')">✉️ رسالة نصية</button>
  </div>`:''}`}};
function directAccMsg(id,ch){
 const a=getAcc(id);if(!a?.phone){toast('لا يوجد رقم جوال مسجّل لهذا الحساب','err');return}
 openChannel(ch,a.phone,noticeText(id,'كشف حساب ورصيد',''));
}
const accDoc=id=>statementDoc(id,{from:V('as_from'),to:V('as_to'),cur:V('as_cur')||'all'});
function authAcc(id){const t=authText(id,V('as_to'));sendNotice(id,t,()=>accDoc(id))}
function noticeAcc(id){sendNotice(id,noticeText(id,'كشف حساب مختصر',''),()=>accDoc(id))}
function accInvPrint(id){
 modal({title:'🧾 طباعة فواتير الحساب',body:`<div class="fld"><label>النوع</label>${sel('ap_t',[['sale','فواتير المبيعات'],['purchase','فواتير المشتريات'],['sret','مردودات المبيعات'],['pret','مردودات المشتريات'],['vr','سندات القبض'],['vp','سندات الصرف'],['jr','القيود']],'sale')}</div><div class="grid2">${fld('من','<input type="date" id="ap_f">')}${fld('إلى','<input type="date" id="ap_to">')}</div>`,
  buttons:[{label:'🖨️ PDF',cls:'btn orange',fn:()=>{outDoc(listDoc(id,V('ap_t'),V('ap_f'),V('ap_to')),'pdf')},keep:true},{label:'🖼️ PNG',cls:'btn gold',fn:()=>{outDoc(listDoc(id,V('ap_t'),V('ap_f'),V('ap_to')),'png')},keep:true},{label:'📗 Excel',cls:'btn gold',fn:()=>{outDoc(listDoc(id,V('ap_t'),V('ap_f'),V('ap_to')),'xls')},keep:true},{label:'إغلاق',cls:'btn'}]})}
function listDoc(accId,t,from,to){const inR=d=>(!from||d.date>=from)&&(!to||d.date<=to)&&(!accId||d.acc===accId||d.from===accId||d.to===accId||d.box===accId);
 const T={sale:'فواتير المبيعات',purchase:'فواتير المشتريات',sret:'مردودات المبيعات',pret:'مردودات المشتريات',vr:'سندات القبض',vp:'سندات الصرف',jr:'القيود اليومية'}[t];
 const title=`${T}${accId?' — '+accName(accId):''}`;
 if(['sale','purchase','sret','pret'].includes(t)){const L=DB.invoices.filter(i=>invKey(i)===t&&inR(i));let tq=0,tv=0;
  const rows=L.map(i=>{const q=i.lines.reduce((s,l)=>s+l.qty,0);tq+=q;tv+=i.net*i.rate;return[i.number,i.date,esc(accName(i.acc)||'نقدي'),i.cur,qty(q),num(i.net),num(i.paid),num(i.rem)]});
  return{kind:'list',title,meta:[['من',from||'البداية'],['إلى',to||today()],['عدد المستندات',L.length]],sections:[{cols:['الرقم','التاريخ','الحساب','العملة','الكمية','الصافي','المدفوع','المتبقي'],rows,txt:[2],foot:[['','','','الإجمالي',qty(tq),num(tv)+' '+baseCur(),'','']]}],totals:[['إجمالي الكمية',qty(tq)],['إجمالي المبلغ ('+baseCur()+')',num(tv)],['متوسط قيمة الوحدة',num(tq?tv/tq:0)]],sig:false}}
 if(t==='vr'||t==='vp'){const L=DB.vouchers.filter(v=>v.type===(t==='vr'?'receipt':'payment')&&inR(v));let tv=0;const rows=L.map(v=>{tv+=v.amount*v.rate;return[v.number,v.date,esc(accName(v.acc)),esc(accName(v.box)),v.cur,num(v.amount),esc(v.desc)]});
  return{kind:'list',title,meta:[['من',from||'البداية'],['إلى',to||today()]],sections:[{cols:['الرقم','التاريخ','الحساب','الصندوق/البنك','العملة','المبلغ','البيان'],rows,txt:[2,3,6],foot:[['','','','','الإجمالي',num(tv)+' '+baseCur(),'']]}],sig:false}}
 const L=DB.journals.filter(inR);let tv=0;const rows=L.map(j=>{tv+=j.amount*j.rate;return[j.number,j.date,esc(accName(j.from)),esc(accName(j.to)),j.cur,num(j.amount),esc(j.desc)]});
 return{kind:'list',title,meta:[['من',from||'البداية'],['إلى',to||today()]],sections:[{cols:['الرقم','التاريخ','من حساب','إلى حساب','العملة','المبلغ','البيان'],rows,txt:[2,3,6],foot:[['','','','','الإجمالي',num(tv)+' '+baseCur(),'']]}],sig:false}}

function remModal(accId){const a=getAcc(accId);
 modal({title:'🔔 تنبيه لـ '+esc(a.name),body:`<div class="grid2">${fld('موعد التنبيه',`<input type="datetime-local" id="rm_when" value="${today()}T09:00">`)}${fld('القناة',sel('rm_ch',[['wa','واتساب'],['sms','رسالة نصية'],['tg','تيليجرام']],'wa'))}</div>${fld('نص الرسالة','<textarea id="rm_txt" rows="3">تذكير: نرجو تسوية رصيد حسابكم لدى '+esc(DB.settings.personal.name)+'.</textarea>')}`,
  buttons:[{label:'💾 حفظ التنبيه',cls:'btn orange',fn:()=>{if(!V('rm_when')){toast('حدد الموعد','err');return false}DB.reminders.push({id:uid(),acc:accId,when:V('rm_when'),ch:V('rm_ch'),text:V('rm_txt'),done:false});commit();toast('تم حفظ التنبيه','ok')}},{label:'إلغاء',cls:'btn'}]})}
PAGES.alerts=()=>{const rows=[...DB.reminders].sort((a,b)=>a.when<b.when?-1:1).map(r=>[r.when.replace('T',' '),esc(accName(r.acc)),{wa:'واتساب',sms:'رسالة',tg:'تيليجرام'}[r.ch],esc(r.text),r.done?'✔ تم':'<span class="tag warn">قيد الانتظار</span>',(r.done?'':iconBtn('📨','إرسال الآن',`fireRem('${r.id}')`))+iconBtn('🗑️','حذف',`delRem('${r.id}')`)]);
 return{title:'🔔 التنبيهات المجدولة',search:true,html:tbl(['الموعد','الحساب','القناة','النص','الحالة',''],rows)}};
function fireRem(id){const r=DB.reminders.find(x=>x.id===id);if(!r)return;const a=getAcc(r.acc);if(!a?.phone){toast('لا يوجد رقم جوال','err');return}
 const txt=r.text+'\n'+balanceLine(r.acc);openChannel(r.ch,a.phone,txt);r.done=true;commit();setTimeout(render,300)}
function delRem(id){DB.reminders=DB.reminders.filter(x=>x.id!==id);commit();render()}
function checkReminders(){const due=DB.reminders.filter(r=>!r.done&&r.when<=today()+'T'+nowTime());if(!due.length||document.querySelector('.mback'))return;
 modal({title:'🔔 تنبيهات مستحقة ('+due.length+')',body:due.map(r=>`<div class="sc" style="padding:8px;border-bottom:1px solid #ffffff22"><b>${esc(accName(r.acc))}</b> — ${esc(r.text)}</div>`).join(''),buttons:[...due.slice(0,3).map(r=>({label:'📨 إرسال: '+accName(r.acc),cls:'btn orange',keep:true,fn:()=>fireRem(r.id)})),{label:'لاحقاً',cls:'btn'}]})}

/* ============ الفواتير، السندات، القيود، المصارفة ============ */
const tabsHtml=(list,cur,fn)=>`<div class="tabs">${list.map(([k,t])=>`<button class="tab ${k===cur?'on':''}" onclick="${fn}('${k}')">${t}</button>`).join('')}</div>`;
const invById=id=>DB.invoices.find(i=>i.id===id);
let INVF={ret:'all',from:'',to:''};
const CUSTSUPP=k=>k==='sale'?['cust','supp','cash','bank','share','othcur','othpay']:['supp','cust','cash','bank','share','othcur','othpay'];

PAGES.invoices=({kind})=>{const sale=kind==='sale';
 let L=DB.invoices.filter(i=>i.type===kind&&(INVF.ret==='all'||(INVF.ret==='ret')===!!i.isReturn)&&(!INVF.from||i.date>=INVF.from)&&(!INVF.to||i.date<=INVF.to)).sort((a,b)=>a.date<b.date?1:-1);
 const rows=L.map(i=>[i.number,i.date,`<b>${invTitle(i)}</b>`,esc(accName(i.acc)||'نقدي'),i.cur,num(i.net),num(i.paid),num(i.rem),
  iconBtn('🖨️','طباعة PDF',`outDoc(invoiceDoc(invById('${i.id}')),'pdf')`)+iconBtn('🖼️','صورة PNG',`outDoc(invoiceDoc(invById('${i.id}')),'png')`)+iconBtn('📤','مشاركة',`outDoc(invoiceDoc(invById('${i.id}')),'share')`)+iconBtn('📨','إشعار',`noticeInv('${i.id}')`)+iconBtn('✏️','تعديل',`go('invoice_form',{kind:'${kind}',edit:'${i.id}'})`)+iconBtn('🗑️','حذف',`delDoc('inv','${i.id}')`)]);
 const key=INVF.ret==='ret'?(sale?'sret':'pret'):(sale?'sale':'purchase');
 return{title:`${sale?'🛒 المبيعات':'📦 المشتريات'} — قائمة الفواتير`,search:true,
  tools:`<button class="tb orange" onclick="go('invoice_form',{kind:'${kind}'})">➕ فاتورة جديدة</button><button class="tb" onclick="outDoc(listDoc('','${key}',INVF.from,INVF.to),'pdf')">🖨️ طباعة القائمة</button><button class="tb" onclick="outDoc(listDoc('','${key}',INVF.from,INVF.to),'xls')">📗 Excel</button>`,
  html:`<div class="filters">${fld('النوع',sel('if_ret',[['all','الكل'],['no',sale?'فواتير المبيعات فقط':'فواتير المشتريات فقط'],['ret',sale?'مردودات المبيعات':'مردودات المشتريات']],INVF.ret==='all'?'all':INVF.ret))}${fld('من','<input type="date" id="if_f" value="'+INVF.from+'">')}${fld('إلى','<input type="date" id="if_t" value="'+INVF.to+'">')}<div class="fld"><label>&nbsp;</label><button class="btn gold" onclick="INVF={ret:V('if_ret'),from:V('if_f'),to:V('if_t')};render()">تطبيق</button></div></div>
  ${tbl(['الرقم','التاريخ','النوع','الحساب','العملة','الصافي','المدفوع','المتبقي',''],rows,{foot:[['','','','','',num(L.reduce((s,i)=>s+i.net,0)),num(L.reduce((s,i)=>s+i.paid,0)),num(L.reduce((s,i)=>s+i.rem,0)),'']]})}`}};
async function delDoc(kind,id){if(!await confirmBox('هل تريد حذف هذا المستند نهائياً؟ سيتم عكس قيده وحركة المخزون.'))return;try{removeDoc(kind,id);toast('تم الحذف','ok');render()}catch(e){toast(e.message,'err')}}
function noticeInv(id){const i=invById(id);if(!i.acc){toast('الفاتورة نقدية دون حساب','err');return}sendNotice(i.acc,noticeText(i.acc,`${invTitle(i)} رقم ${i.number}`,i.lines.map(l=>`${l.name} × ${qty(l.qty)} = ${num(l.qty*l.price)}`).join('\n')+`\nالصافي: ${num(i.net)} ${i.cur}\nالمدفوع: ${num(i.paid)} | المتبقي: ${num(i.rem)}`),invoiceDoc(i))}

let INV={};
PAGES.invoice_form=({kind,edit,prefill})=>{
 const sale=kind==='sale';const old=edit?invById(edit):null;
 const q=prefill?DB.quotes.find(x=>x.id===prefill):null;
 INV={kind,edit:old?.id||null,mode:old?.mode||'credit',image:old?.image||''};window.img_iv_cam='';
 leInit({price:true,key:sale?'sell':'buy',onChange:invCalc},old?old.lines:(q?q.lines:[]));
 const cur=old?.cur||(q?.cur)||baseCur(),defBox=old?.box||DB.settings.other.defaultCash||sys('cash');
 const dis=!DB.settings.other.editDate&&!old?'readonly':'';
 window.onCurChange=()=>{};
 return{title:`<span id="iv_title" class="bigt"></span>`,
  tools:`<button class="tb orange" onclick="invSave()">💾 حفظ</button>${old?`<button class="tb" onclick="outDoc(invoiceDoc(invById('${old.id}')),'pdf')">🖨️ PDF</button><button class="tb" onclick="outDoc(invoiceDoc(invById('${old.id}')),'png')">🖼️ صورة</button><button class="tb" onclick="outDoc(invoiceDoc(invById('${old.id}')),'share')">📤 مشاركة</button><button class="tb" onclick="delDoc('inv','${old.id}').then(()=>history.back())">🗑️ حذف</button>`:''}`,
  html:`<div class="card" style="font-size:${DB.settings.other.invCreateFont}px"><div class="grid3">
   ${fld('طريقة الدفع <small class="muted">(اضغط للتبديل)</small>',`<button type="button" class="btn big ${INV.mode==='cash'?'green':'orange'}" id="iv_mode" onclick="invMode()"></button>`)}
   ${fld('مرتجع؟',sel('iv_ret',[['0','لا'],['1','نعم — مردود']],old?.isReturn?'1':'0','onchange="invCalc()"'))}
   ${fld('نوع المخزن',`<div class="plus">${sel('iv_wh',whOpts(),old?.wh||DB.warehouses[0].id)}<button type="button" class="btn gold sq" onclick="whModal(()=>render())">＋</button></div>`)}
   ${fld('نوع العملة (الرسمية: '+baseCur()+')',curBox('iv_cur',cur,old?.rate??q?.rate))}
   ${fld('اسم الحساب ('+(sale?'العميل':'المورد')+')',accCombo('iv_acc',CUSTSUPP(kind),old?.acc||q?.acc))}
   ${fld('الصندوق / البنك للمدفوع',accCombo('iv_box',['cash','bank'],defBox,{plus:true}))}
   ${fld('رقم الفاتورة',inp('iv_no',old?.number||'','placeholder="تلقائي: '+peekSeq(invKey({type:kind,isReturn:false}))+'"'))}
   ${fld('التاريخ',`<input type="date" id="iv_date" value="${old?.date||today()}" ${dis}>`)}
   ${imgField('iv_cam')}
  </div></div>
  <div class="card"><h4 class="sech">الأصناف</h4>${leHtml()}</div>
  <div class="card"><div class="grid3">
   ${fld('الخصم',`<div class="plus">${numInp('iv_disc',old?.disc||'','oninput="invCalc()"')}${voiceBtn('iv_disc','invCalc')}</div>`)}
   ${fld('رسوم أخرى',`<div class="plus">${numInp('iv_fees',old?.fees||'','oninput="invCalc()"')}${voiceBtn('iv_fees','invCalc')}</div>`)}
   ${fld('المبلغ المدفوع <small class="muted">(يُخصم من الإجمالي)</small>',`<div class="plus">${numInp('iv_paid',old?.paid||'','oninput="invCalc()"')}${voiceBtn('iv_paid','invCalc')}</div>`)}
  </div>
   ${fld('ملاحظات',`<div class="plus">${inp('iv_notes',old?.notes||'')}${voiceBtn('iv_notes')}</div>`)}
   <div class="sumbar" id="iv_sum"></div></div>
  <div class="actions"><button class="btn orange big" onclick="invSave()">💾 إضافة وحفظ</button><button class="btn" onclick="invClear()">↺ تفريغ</button><button class="btn" onclick="back()">✖ إغلاق</button></div>`,
  after:()=>{invMode(true);leRender();invCalc()}}};
function invMode(init){if(!init)INV.mode=INV.mode==='cash'?'credit':'cash';const b=$('#iv_mode');b.textContent=INV.mode==='cash'?'💵 نقد':'📝 آجل';b.className='btn big '+(INV.mode==='cash'?'green':'orange');invCalc()}
function invCalc(){const ret=V('iv_ret')==='1',t=invTotals(LE.lines,N('iv_disc'),N('iv_fees'),N('iv_paid'),INV.mode);
 const p=$('#iv_paid');if(p){p.readOnly=INV.mode==='cash';if(INV.mode==='cash')p.value=t.net}
 const ti=$('#iv_title');if(ti)ti.textContent=invTitle({type:INV.kind,isReturn:ret,mode:INV.mode});
 const ot=DB.settings.other;
 const extra=[];
 if(ot.autoShowPriceInInv&&LE.lines.length)extra.push(`<span>متوسط السعر <b>${num(t.total/Math.max(1,LE.lines.reduce((s,l)=>s+l.qty,0)))}</b></span>`);
 if(ot.autoShowCountInInv)extra.push(`<span>العدد/الكمية <b>${qty(LE.lines.reduce((s,l)=>s+l.qty,0))}</b></span>`);
 if(ot.autoShowAmountInInv)extra.push(`<span>المبلغ <b>${num(t.total)}</b></span>`);
 const s=$('#iv_sum');if(s)s.innerHTML=`<span>الإجمالي <b>${num(t.total)}</b></span><span>الخصم <b>${num(t.disc)}</b></span><span>رسوم أخرى <b>${num(t.fees)}</b></span><span class="big2">الصافي <b>${num(t.net)}</b></span><span>المدفوع <b>${num(t.paid)}</b></span><span class="${t.rem?'warnc':''}">المتبقي <b>${num(t.rem)}</b></span>${extra.join('')}`}
function invClear(){leInit(LE.cfg,[]);leRender();['iv_disc','iv_fees','iv_paid'].forEach(i=>{if($('#'+i))$('#'+i).value=''});invCalc()}
async function invSave(){
 try{const edit=INV.edit;if(!edit&&!canOp())return;const sale=INV.kind==='sale',ret=V('iv_ret')==='1';
  if(V('iv_acc').trim()&&!accVal('iv_acc'))throw new Error('الحساب غير موجود — اكتب اسماً صحيحاً أو اضغط ＋ لإنشائه');
  const inv={type:INV.kind,isReturn:ret,mode:INV.mode,number:V('iv_no'),date:V('iv_date'),wh:V('iv_wh'),cur:V('iv_cur'),rate:rateVal('iv_cur'),acc:accVal('iv_acc'),box:accVal('iv_box')||sys('cash'),lines:LE.lines.map(l=>({...l})),discount:N('iv_disc'),fees:N('iv_fees'),paid:N('iv_paid'),notes:V('iv_notes'),image:window.img_iv_cam||INV.image||''};
  const T=invTotals(inv.lines,inv.discount,inv.fees,inv.paid,inv.mode);
  if(sale&&!ret&&inv.mode==='credit'&&inv.acc){const a=getAcc(inv.acc);if(a.limit){const cur=netBase(a.id)+T.rem*inv.rate;if(cur>a.limit&&!await confirmBox(`تجاوز سقف الحساب (${num(a.limit)} ${baseCur()}). الرصيد بعد الفاتورة: ${num(cur)}. هل تريد المتابعة؟`))return}}
  if((sale&&!ret)||(!sale&&ret)){const oldI=edit?invById(edit):null;const bad=[];inv.lines.forEach(l=>{let av=stockQty(l.item,inv.wh);if(oldI&&oldI.wh===inv.wh)oldI.lines.forEach(o=>{if(o.item===l.item)av+=o.qty*(o.factor||1)});if(av<l.qty*(l.factor||1)-1e-9)bad.push(`${l.name} (المتاح ${qty(av)})`)});
   if(bad.length&&!await confirmBox('الكمية غير كافية في المخزن للأصناف:<br>'+bad.map(esc).join('<br>')+'<br>هل تريد المتابعة (رصيد مخزون سالب)؟'))return}
  const saved=saveInvoice(inv,edit);toast(edit?'تم تعديل الفاتورة ✔':'تم حفظ الفاتورة ✔','ok');back();
  if(!edit&&saved.acc)setTimeout(()=>offerNotice(saved.acc,`${invTitle(saved)} رقم ${saved.number}`,saved.lines.map(l=>`${l.name} × ${qty(l.qty)} = ${num(l.qty*l.price)}`).join('\n')+`\nالصافي: ${num(saved.net)} ${saved.cur}\nالمدفوع: ${num(saved.paid)} | المتبقي: ${num(saved.rem)}`,invoiceDoc(saved)),350)
 }catch(e){toast(e.message,'err')}}

function whModal(cb){const draw=()=>`<div class="fld"><label>اسم المخزن الجديد</label><div class="plus"><input id="wh_new" placeholder="مثال: مخزن الفرع"><button class="btn orange sq" onclick="whAdd()">إضافة</button></div></div>${tbl(['المخزن',''],DB.warehouses.map(w=>[esc(w.name),iconBtn('✏️','تسمية',`whRename('${w.id}')`)+(DB.warehouses.length>1?iconBtn('🗑️','حذف',`whDel('${w.id}')`):'')]))}`;
 window._whDraw=draw;modal({title:'🏭 المخازن',body:`<div id="wh_box">${draw()}</div>`,buttons:[{label:'إغلاق',cls:'btn'}],onclose:cb})}
function whRefresh(){$('#wh_box').innerHTML=window._whDraw()}
function whAdd(){const n=V('wh_new').trim();if(!n)return;if(DB.warehouses.some(w=>normName(w.name)===normName(n))){toast('يوجد مخزن بنفس الاسم','err');return}DB.warehouses.push({id:uid(),name:n});commit();whRefresh();toast('تمت إضافة المخزن','ok')}
async function whRename(id){const w=DB.warehouses.find(x=>x.id===id);const n=await promptBox('اسم المخزن',w.name);if(n&&!DB.warehouses.some(x=>x.id!==id&&normName(x.name)===normName(n))){w.name=n;commit();whRefresh()}}
function whDel(id){if(DB.moves.some(m=>m.wh===id)||DB.invoices.some(i=>i.wh===id)){toast('المخزن عليه حركات ولا يمكن حذفه','err');return}DB.warehouses=DB.warehouses.filter(w=>w.id!==id);commit();whRefresh()}

/* ---------- السندات ---------- */
let VCF={type:'all',from:'',to:''};
PAGES.vouchers=()=>{const L=DB.vouchers.filter(v=>(VCF.type==='all'||v.type===VCF.type)&&(!VCF.from||v.date>=VCF.from)&&(!VCF.to||v.date<=VCF.to)).sort((a,b)=>a.date<b.date?1:-1);
 const rows=L.map(v=>[v.number,v.date,v.type==='receipt'?'<span class="tag ok">قبض</span>':'<span class="tag warn">صرف</span>',esc(accName(v.acc)),esc(accName(v.box)),v.cur,num(v.amount),esc(v.desc),
  iconBtn('🖨️','طباعة',`outDoc(voucherDoc(DB.vouchers.find(x=>x.id==='${v.id}')),'pdf')`)+iconBtn('🖼️','صورة',`outDoc(voucherDoc(DB.vouchers.find(x=>x.id==='${v.id}')),'png')`)+iconBtn('📤','مشاركة',`outDoc(voucherDoc(DB.vouchers.find(x=>x.id==='${v.id}')),'share')`)+iconBtn('📨','إشعار',`noticeVch('${v.id}')`)+iconBtn('✏️','تعديل',`go('voucher_form',{edit:'${v.id}'})`)+iconBtn('🗑️','حذف',`delDoc('vch','${v.id}')`)]);
 return{title:'💵 سندات القبض والصرف',search:true,tools:`<button class="tb orange" onclick="go('voucher_form',{type:'receipt'})">➕ سند قبض</button><button class="tb orange" onclick="go('voucher_form',{type:'payment'})">➕ سند صرف</button><button class="tb" onclick="outDoc(listDoc('','${VCF.type==='payment'?'vp':'vr'}',VCF.from,VCF.to),'pdf')">🖨️ طباعة القائمة</button>`,
  html:`<div class="filters">${fld('النوع',sel('vf_t',[['all','الكل'],['receipt','سندات القبض'],['payment','سندات الصرف']],VCF.type))}${fld('من','<input type="date" id="vf_f" value="'+VCF.from+'">')}${fld('إلى','<input type="date" id="vf_to" value="'+VCF.to+'">')}<div class="fld"><label>&nbsp;</label><button class="btn gold" onclick="VCF={type:V('vf_t'),from:V('vf_f'),to:V('vf_to')};render()">تطبيق</button></div></div>${tbl(['الرقم','التاريخ','النوع','الحساب','الصندوق/البنك','العملة','المبلغ','البيان',''],rows)}`}};
function noticeVch(id){const v=DB.vouchers.find(x=>x.id===id);sendNotice(v.acc,noticeText(v.acc,`${v.type==='receipt'?'سند قبض':'سند صرف'} رقم ${v.number}`,`المبلغ: ${num(v.amount)} ${v.cur}\nالبيان: ${v.desc||''}`),voucherDoc(v))}
let VC={};
PAGES.voucher_form=({edit,type})=>{const old=edit?DB.vouchers.find(x=>x.id===edit):null;VC={edit:old?.id||null,type:old?.type||type||'receipt'};window.img_vc_cam='';
 const dis=!DB.settings.other.editDate&&!old?'readonly':'';
 return{title:`<span id="vc_title" class="bigt"></span>`,tools:`<button class="tb orange" onclick="vcSave()">💾 حفظ</button>${old?`<button class="tb" onclick="outDoc(voucherDoc(DB.vouchers.find(x=>x.id==='${old.id}')),'pdf')">🖨️ PDF</button><button class="tb" onclick="outDoc(voucherDoc(DB.vouchers.find(x=>x.id==='${old.id}')),'png')">🖼️ صورة</button><button class="tb" onclick="delDoc('vch','${old.id}').then(()=>history.back())">🗑️ حذف</button>`:''}`,
 html:`<div class="card" style="font-size:${DB.settings.other.vchCreateFont}px"><div class="grid3">
  ${fld('نوع السند',sel('vc_type',[['receipt','سند قبض'],['payment','سند صرف']],VC.type,'onchange="vcTitle()"'))}
  ${fld('تحديد العملة وسعر الصرف',curBox('vc_cur',old?.cur||baseCur(),old?.rate))}
  ${fld('<span id="vc_boxl"></span>',accCombo('vc_box',['cash','bank'],old?.box||DB.settings.other.defaultCash||sys('cash')))}
  ${fld('اسم الحساب',accCombo('vc_acc',null,old?.acc))}
  ${fld('رقم السند',inp('vc_no',old?.number||'','placeholder="تلقائي"'))}
  ${fld('المبلغ',`<div class="plus">${numInp('vc_amt',old?.amount||'')}${voiceBtn('vc_amt')}</div>`)}
  ${fld('التاريخ',`<input type="date" id="vc_date" value="${old?.date||today()}" ${dis}>`)}
  ${fld('البيان',`<div class="plus">${inp('vc_desc',old?.desc||'')}${voiceBtn('vc_desc')}</div>`)}
  ${fld('ملاحظات',inp('vc_notes',old?.notes||''))}
  ${imgField('vc_cam')}</div></div>
  <div class="actions"><button class="btn orange big" onclick="vcSave()">💾 إضافة وحفظ</button><button class="btn" onclick="back()">✖ إغلاق</button></div>`,after:vcTitle}};
function vcTitle(){const t=V('vc_type');$('#vc_title').textContent=t==='receipt'?'سند قبض':'سند صرف';$('#vc_boxl').textContent=t==='receipt'?'الصندوق أو البنك (المستلِم)':'الصندوق أو البنك (الدافع)'}
function vcSave(){try{const edit=VC.edit;if(!edit&&!canOp())return;
 if(V('vc_acc').trim()&&!accVal('vc_acc'))throw new Error('الحساب غير موجود — اضغط ＋ لإنشائه');
 const v={type:V('vc_type'),cur:V('vc_cur'),rate:rateVal('vc_cur'),box:accVal('vc_box'),acc:accVal('vc_acc'),number:V('vc_no'),amount:N('vc_amt'),date:V('vc_date'),desc:V('vc_desc'),notes:V('vc_notes'),image:window.img_vc_cam||DB.vouchers.find(x=>x.id===edit)?.image||''};
 const s=saveVoucher(v,edit);toast('تم حفظ السند ✔','ok');back();if(!edit)setTimeout(()=>offerNotice(s.acc,`${s.type==='receipt'?'سند قبض':'سند صرف'} رقم ${s.number}`,`المبلغ: ${num(s.amount)} ${s.cur}\nالبيان: ${s.desc||''}`,voucherDoc(s)),350)}catch(e){toast(e.message,'err')}}

/* ---------- القيود اليومية ---------- */
PAGES.journals=()=>{const L=[...DB.journals].sort((a,b)=>a.date<b.date?1:-1);
 const rows=L.map(j=>[j.number,j.date,esc(accName(j.from)),esc(accName(j.to)),j.cur,num(j.amount),esc(j.desc),iconBtn('🖨️','طباعة',`outDoc(journalDoc(DB.journals.find(x=>x.id==='${j.id}')),'pdf')`)+iconBtn('🖼️','صورة',`outDoc(journalDoc(DB.journals.find(x=>x.id==='${j.id}')),'png')`)+iconBtn('📤','مشاركة',`outDoc(journalDoc(DB.journals.find(x=>x.id==='${j.id}')),'share')`)+iconBtn('✏️','تعديل',`go('journal_form',{edit:'${j.id}'})`)+iconBtn('🗑️','حذف',`delDoc('jrn','${j.id}')`)]);
 return{title:'📒 القيود اليومية',search:true,tools:`<button class="tb orange" onclick="go('journal_form',{})">➕ قيد جديد</button><button class="tb" onclick="outDoc(listDoc('','jr','',''),'pdf')">🖨️ طباعة القائمة</button>`,html:tbl(['الرقم','التاريخ','من حساب (مدين)','إلى حساب (دائن)','العملة','المبلغ','البيان',''],rows)}};
let JC={};
PAGES.journal_form=({edit})=>{const old=edit?DB.journals.find(x=>x.id===edit):null;JC={edit:old?.id||null};window.img_jc_cam='';const dis=!DB.settings.other.editDate&&!old?'readonly':'';
 return{title:'<span class="bigt">قيد يومي</span>',tools:`<button class="tb orange" onclick="jcSave()">💾 حفظ</button>${old?`<button class="tb" onclick="outDoc(journalDoc(DB.journals.find(x=>x.id==='${old.id}')),'pdf')">🖨️ PDF</button><button class="tb" onclick="delDoc('jrn','${old.id}').then(()=>history.back())">🗑️ حذف</button>`:''}`,
 html:`<div class="card" style="font-size:${DB.settings.other.vchCreateFont}px"><div class="note">القيد يكون دائماً من حساب إلى حساب (مدين ← دائن).</div><div class="grid3">
  ${fld('من حساب (مدين)',accCombo('jc_from',null,old?.from))}${fld('إلى حساب (دائن)',accCombo('jc_to',null,old?.to))}${fld('العملة وسعر الصرف',curBox('jc_cur',old?.cur||baseCur(),old?.rate))}
  ${fld('رقم القيد',inp('jc_no',old?.number||'','placeholder="تلقائي"'))}${fld('المبلغ',`<div class="plus">${numInp('jc_amt',old?.amount||'')}${voiceBtn('jc_amt')}</div>`)}${fld('التاريخ',`<input type="date" id="jc_date" value="${old?.date||today()}" ${dis}>`)}
  ${fld('البيان',`<div class="plus">${inp('jc_desc',old?.desc||'')}${voiceBtn('jc_desc')}</div>`)}${fld('ملاحظات',inp('jc_notes',old?.notes||''))}${imgField('jc_cam')}</div></div>
  <div class="actions"><button class="btn orange big" onclick="jcSave()">💾 إضافة وحفظ</button><button class="btn" onclick="back()">✖ إغلاق</button></div>`}};
function jcSave(){try{const edit=JC.edit;if(!edit&&!canOp())return;if((V('jc_from').trim()&&!accVal('jc_from'))||(V('jc_to').trim()&&!accVal('jc_to')))throw new Error('أحد الحسابين غير موجود — اضغط ＋ لإنشائه');
 const j={from:accVal('jc_from'),to:accVal('jc_to'),cur:V('jc_cur'),rate:rateVal('jc_cur'),number:V('jc_no'),amount:N('jc_amt'),date:V('jc_date'),desc:V('jc_desc'),notes:V('jc_notes'),image:window.img_jc_cam||DB.journals.find(x=>x.id===edit)?.image||''};
 const s=saveJournal(j,edit);toast('تم حفظ القيد ✔','ok');back();if(!edit){setTimeout(()=>{offerNotice(s.to,`قيد يومي رقم ${s.number}`,`المبلغ: ${num(s.amount)} ${s.cur}\nالبيان: ${s.desc||''}`,journalDoc(s))},350)}}catch(e){toast(e.message,'err')}}

/* ---------- مصارفة العملات ---------- */
PAGES.exchange=()=>{const c0=DB.currencies[0].code,c1=(DB.currencies[1]||DB.currencies[0]).code;
 const rows=[...DB.exchanges].sort((a,b)=>a.date<b.date?1:-1).map(x=>[x.number,x.date,esc(accName(x.acc)),`${num(x.amtFrom)} ${x.fromCur}`,`${num(x.amtTo)} ${x.toCur}`,qty(x.amtTo/x.amtFrom),iconBtn('🖨️','طباعة',`outDoc(exchangeDoc(DB.exchanges.find(e=>e.id==='${x.id}')),'pdf')`)+iconBtn('📤','مشاركة',`outDoc(exchangeDoc(DB.exchanges.find(e=>e.id==='${x.id}')),'share')`)+iconBtn('🗑️','حذف',`delDoc('exc','${x.id}')`)]);
 return{title:'<span class="bigt">💱 مصارفة العملات</span>',search:true,tools:`<button class="tb orange" onclick="exSave()">💾 تنفيذ المصارفة</button>`,
 html:`<div class="card"><div class="note">حدّد الحساب الذي تتم فيه المصارفة (صندوق، بنك، عميل، مورد، مساهم…). يُسجَّل بيع العملة الأولى وشراء الثانية، ويُرحَّل الفرق إلى «فوارق أسعار العملات».</div><div class="grid3">
  ${fld('الحساب (من)',accCombo('ex_acc',null,sys('cash')))}${fld('الحساب (إلى) — اختياري، الافتراضي نفسه',accCombo('ex_to',null,''))}${fld('التاريخ','<input type="date" id="ex_date" value="'+today()+'">')}
  ${fld('من عملة',sel('ex_fc',curOpts(),c1,'onchange="exRate(true)"'))}${fld('إلى عملة',sel('ex_tc',curOpts(),c0,'onchange="exRate(true)"'))}${fld('رقم',inp('ex_no','','placeholder="تلقائي"'))}
  ${fld('المبلغ المباع',`<div class="plus">${numInp('ex_af','','oninput="exRate()"')}${voiceBtn('ex_af','exRate')}</div>`)}
  ${fld('سعر المصارفة (كم وحدة من «إلى» مقابل 1 من «من»)',numInp('ex_rate','','oninput="exAmt()"'))}
  ${fld('المبلغ المستلَم',`<div class="plus">${numInp('ex_at','','oninput="exBack()"')}${voiceBtn('ex_at','exBack')}</div>`)}
  ${fld('ملاحظات',inp('ex_notes',''))}</div><div class="sumbar" id="ex_sum"></div></div>
  <div class="actions"><button class="btn orange big" onclick="exSave()">💱 تنفيذ المصارفة وإرسال الإشعار</button><button class="btn" onclick="back()">✖ إغلاق</button></div>
  <h4 class="sech">سجل المصارفات</h4>${tbl(['الرقم','التاريخ','الحساب','المباع','المستلَم','السعر',''],rows)}`,after:()=>exRate(true)}};
function exRate(reset){if(reset||!N('ex_rate')){const f=V('ex_fc'),t=V('ex_tc');$('#ex_rate').value=r2(rateOf(f)/rateOf(t)*10000)/10000}exAmt()}
function exAmt(){$('#ex_at').value=N('ex_af')?r2(N('ex_af')*N('ex_rate')):'';exSum()}
function exBack(){if(N('ex_af'))$('#ex_rate').value=r2(N('ex_at')/N('ex_af')*1e6)/1e6;exSum()}
function exSum(){const f=V('ex_fc'),t=V('ex_tc'),d=r2(N('ex_at')*rateOf(t)-N('ex_af')*rateOf(f));$('#ex_sum').innerHTML=`<span>قيمة المباع بالرسمية <b>${num(N('ex_af')*rateOf(f))}</b></span><span>قيمة المستلَم بالرسمية <b>${num(N('ex_at')*rateOf(t))}</b></span><span class="${d<0?'warnc':''}">${d>=0?'ربح':'خسارة'} المصارفة <b>${num(Math.abs(d))} ${baseCur()}</b></span>`}
function exSave(){try{if(!canOp())return;if((V('ex_acc').trim()&&!accVal('ex_acc'))||(V('ex_to').trim()&&!accVal('ex_to')))throw new Error('أحد الحسابين غير موجود');
 const x={acc:accVal('ex_acc'),accTo:accVal('ex_to')||accVal('ex_acc'),date:V('ex_date'),fromCur:V('ex_fc'),toCur:V('ex_tc'),amtFrom:N('ex_af'),amtTo:N('ex_at'),number:V('ex_no'),notes:V('ex_notes')};
 const s=saveExchange(x);toast('تمت المصارفة ✔','ok');render();setTimeout(()=>offerNotice(s.acc,`مصارفة رقم ${s.number}`,`بعنا ${num(s.amtFrom)} ${s.fromCur} واشترينا ${num(s.amtTo)} ${s.toCur}`,exchangeDoc(s)),350)}catch(e){toast(e.message,'err')}}

/* ============ المخزون، الأصناف، العملات، القيود والحسابات ============ */
const stkDoc=s=>({kind:'stk',title:STK_NAMES[s.type],meta:[['الرقم',s.number],['التاريخ',s.date],['المخزن',whName(s.wh)],...(s.type==='transfer'?[['إلى مخزن',whName(s.wh2)]]:[]),['السبب',s.reason==='damaged'?'تالف':''],['ملاحظات',s.notes]],
 sections:[{cols:s.type==='count'?['الصنف','الوحدة','الكمية بالنظام','الكمية بالجرد','الفرق']:['الصنف','الوحدة','الكمية',...(s.type==='supply'?['التكلفة']:[])],txt:[0],rows:s.lines.map(l=>s.type==='count'?[esc(l.name),esc(l.unit||''),qty(l.sys),qty(l.counted),qty(l.diff)]:[esc(l.name),esc(l.unit),qty(l.qty),...(s.type==='supply'?[num(l.cost||0)]:[])])}]});
PAGES.stock=()=>{const T=(ic,t,fn)=>`<button class="tile sm" onclick="${fn}"><span class="tic">${ic}</span><span class="tt">${t}</span></button>`;
 return{title:'🏭 العمليات المخزنية',tools:`<button class="tb" onclick="checkStockVoiceAlert(null,null)">🔊 إشعار صوتي بالمخزون</button>`,html:`<section class="row3">${T('📥','توريد مخزني',"go('stock_form',{type:'supply'})")}${T('📤','صرف مخزني',"go('stock_form',{type:'issue'})")}${T('🔀','تحويل مخزني',"go('stock_form',{type:'transfer'})")}${T('⚖️','تسوية مخزنية',"go('stock_form',{type:'adjust'})")}${T('🏢','إضافة مخزن',"whModal(()=>render())")}${T('📋','جرد مخزني',"go('stock_form',{type:'count'})")}</section>
 <h4 class="sech">المخازن</h4>${tbl(['المخزن','عدد الأصناف بالرصيد','قيمة المخزون'],DB.warehouses.map(w=>{let n=0,v=0;DB.items.forEach(i=>{const q=stockQty(i.id,w.id);if(Math.abs(q)>1e-9){n++;v+=q*avgCost(i.id)}});return[esc(w.name),n,num(v)]}))}
 <h4 class="sech">آخر العمليات المخزنية</h4>${tbl(['الرقم','النوع','التاريخ','المخزن','الأصناف',''],[...DB.stockOps].reverse().slice(0,30).map(s=>[s.number,STK_NAMES[s.type],s.date,esc(whName(s.wh)),s.lines.length,iconBtn('🖨️','طباعة',`outDoc(stkDoc(DB.stockOps.find(x=>x.id==='${s.id}')),'pdf')`)+iconBtn('🗑️','حذف',`delDoc('stk','${s.id}')`)]))}`}};
let SK={};
PAGES.stock_form=({type})=>{SK={type};const cnt=type==='count';
 leInit({price:type==='supply',priceLabel:'تكلفة الوحدة',key:'buy',allowNeg:type==='adjust',qtyLabel:type==='adjust'?'الكمية (+ زيادة / − نقص)':'الكمية',onChange:()=>{}},[]);
 const countTbl=()=>{const wh=V('sk_wh')||DB.warehouses[0].id;return tbl(['الصنف','الوحدة','الكمية بالنظام','الكمية بالجرد'],DB.items.map(i=>[esc(i.name),esc(i.unit),qty(stockQty(i.id,wh,V('sk_date')||today())),`<input type="number" step="any" class="cnt" data-i="${i.id}" style="width:100px" placeholder="—">`]))};
 window.countTbl=countTbl;
 return{title:`<span class="bigt">${STK_NAMES[type]}</span>`,tools:`<button class="tb orange" onclick="skSave()">💾 حفظ</button>`,
 html:`<div class="card"><div class="grid3">${fld(type==='transfer'?'من مخزن':'المخزن',`<div class="plus">${sel('sk_wh',whOpts(),DB.warehouses[0].id,cnt?'onchange="$(\'#cnt_box\').innerHTML=countTbl()"':'')}<button class="btn gold sq" onclick="whModal(()=>render())">＋</button></div>`)}
  ${type==='transfer'?fld('إلى مخزن',sel('sk_wh2',whOpts(),(DB.warehouses[1]||DB.warehouses[0]).id)):''}
  ${type==='issue'?fld('سبب الصرف',sel('sk_reason',[['normal','صرف عادي'],['damaged','أصناف تالفة']],'normal')):''}
  ${fld('التاريخ','<input type="date" id="sk_date" value="'+today()+'">')}${fld('ملاحظات',`<div class="plus">${inp('sk_notes','')}${voiceBtn('sk_notes')}</div>`)}</div></div>
  <div class="card">${cnt?`<div class="note">أدخل الكمية الفعلية للأصناف التي جردتها فقط؛ سيُسجَّل الفرق كتسوية تلقائياً.</div><div id="cnt_box">${countTbl()}</div>`:leHtml()}</div>
  <div class="actions"><button class="btn orange big" onclick="skSave()">💾 إضافة وحفظ</button><button class="btn" onclick="back()">✖ إغلاق</button></div>`,after:()=>{if(!cnt)leRender()}}};
function skSave(){try{if(!canOp())return;const t=SK.type;const s={type:t,wh:V('sk_wh'),wh2:V('sk_wh2'),date:V('sk_date'),reason:V('sk_reason'),notes:V('sk_notes'),lines:[]};
 if(t==='transfer'&&s.wh===s.wh2)throw new Error('اختر مخزنين مختلفين');
 if(t==='count'){$$('.cnt').forEach(e=>{if(e.value==='')return;const it=getItem(e.dataset.i),sysq=stockQty(it.id,s.wh,s.date),c=parseFloat(fixNum(e.value))||0;s.lines.push({item:it.id,name:it.name,unit:it.unit,sys:sysq,counted:c,diff:c-sysq,qty:0,factor:1})});if(!s.lines.length)throw new Error('أدخل كمية الجرد لصنف واحد على الأقل')}
 else s.lines=LE.lines.map(l=>({...l,cost:l.price}));
 saveStockOp(s);toast('تم حفظ العملية المخزنية ✔','ok');back()}catch(e){toast(e.message,'err')}}

let ITAB='items';const setITab=k=>{ITAB=k;render()};
const quoteDoc=q=>({kind:'quote',title:q.kind==='quote'?'عرض سعر':'طلب شراء',meta:[['الرقم',q.number],['التاريخ',q.date],[q.kind==='quote'?'العميل':'المورد',accName(q.acc)||''],['العملة',q.cur],['ملاحظات',q.notes]],
 sections:[{cols:['#','الصنف','الوحدة','الكمية','السعر','الإجمالي'],txt:[1],rows:q.lines.map((l,i)=>[i+1,esc(l.name),esc(l.unit),qty(l.qty),num(l.price),num(l.qty*l.price)]),foot:[['','','','','الإجمالي',num(q.lines.reduce((s,l)=>s+l.qty*l.price,0))]]}]});
PAGES.items=()=>{
 const tabs=tabsHtml([['items','🏷️ الأصناف'],['prices','💲 أسعار البيع'],['units','📏 وحدات الصنف'],['quote','🧾 عروض الأسعار'],['request','📝 طلبات الشراء']],ITAB,'setITab');let body='';
 if(ITAB==='items'){body=`<div class="card"><h4 class="sech">إضافة صنف</h4><div class="grid4">${fld('اسم الصنف',`<div class="plus">${inp('it_name','')}${voiceBtn('it_name')}</div>`)}${fld('الوحدة',sel('it_unit',DB.units,DB.units[0]))}${fld('التصنيف',sel('it_cat',DB.categories,DB.categories[0]))}${fld('مجموعة الصنف',sel('it_grp',DB.itemGroups,DB.itemGroups[0]))}${fld('سعر الشراء',numInp('it_buy',''))}${fld('سعر البيع',numInp('it_sell',''))}${fld('الباركود',inp('it_bar',''))}${fld('حد الطلب',numInp('it_min',''))}</div><button class="btn orange" onclick="itAdd()">➕ إضافة الصنف</button></div>
  ${tbl(['الكود','الصنف','الوحدة','التصنيف','شراء','بيع','الرصيد',''],DB.items.map(i=>{const q=stockQty(i.id);return[i.code,esc(i.name),esc(i.unit),esc(i.category),num(i.buy),num(i.sell),`<b class="${q<=i.min?'warnc':''}">${qty(q)}</b>`,iconBtn('📈','حركة الصنف',`go('report',{id:'itemDetail',item:'${i.id}'})`)+iconBtn('✏️','تعديل',`itEdit('${i.id}')`)+iconBtn('🗑️','حذف',`itDel('${i.id}')`)]}))}`}
 if(ITAB==='prices'){body=`<div class="card"><div class="note">أضف مستويات أسعار بيع إضافية (جملة، نصف جملة، تجزئة…) لأي صنف؛ تظهر كاقتراحات عند إدخال السعر في الفاتورة.</div><div class="grid4">${fld('الصنف',`<input id="pr_item" list="dl_items2" placeholder="اختر أو اكتب جزءاً من الصنف"><datalist id="dl_items2">${DB.items.map(i=>`<option value="${esc(i.name)}">`).join('')}</datalist>`)}${fld('اسم المستوى',inp('pr_label','','placeholder="جملة"'))}${fld('السعر',numInp('pr_price',''))}<div class="fld"><label>&nbsp;</label><button class="btn orange" onclick="prAdd()">➕ إضافة</button></div></div></div>
  ${tbl(['الصنف','السعر الأساسي','المستوى','السعر',''],DB.items.flatMap(i=>[[esc(i.name),num(i.sell),'<b>الأساسي</b>',num(i.sell),''],...(i.prices||[]).map((p,k)=>['','',esc(p.label),num(p.price),iconBtn('🗑️','حذف',`prDel('${i.id}',${k})`)])]))}`}
 if(ITAB==='units'){body=`<div class="card"><div class="note">وحدات إضافية للصنف (مثلاً: كرتون = 12 قطعة). الكمية تُخصم من المخزون بالوحدة الأساسية تلقائياً.</div><div class="grid4">${fld('الصنف',`<input id="un_item" list="dl_items2" placeholder="اختر الصنف"><datalist id="dl_items2">${DB.items.map(i=>`<option value="${esc(i.name)}">`).join('')}</datalist>`)}${fld('اسم الوحدة',`<input id="un_name" list="dl_units" placeholder="كرتون"><datalist id="dl_units">${DB.units.map(u=>`<option value="${esc(u)}">`).join('')}</datalist>`)}${fld('المعامل (= كم من الأساسية)',numInp('un_f',''))}${fld('سعر البيع (اختياري)',numInp('un_p',''))}</div><button class="btn orange" onclick="unAdd()">➕ إضافة وحدة</button></div>
  ${tbl(['الصنف','الوحدة الأساسية','الوحدة الإضافية','المعامل','سعر البيع',''],DB.items.flatMap(i=>(i.units||[]).map((u,k)=>[esc(i.name),esc(i.unit),esc(u.name),u.factor,num(u.price||0),iconBtn('🗑️','حذف',`unDel('${i.id}',${k})`)])))}`}
 if(ITAB==='quote'||ITAB==='request'){const q=ITAB==='quote';const L=DB.quotes.filter(x=>x.kind===ITAB);
  body=`<div style="margin-bottom:10px"><button class="btn orange" onclick="go('quote_form',{kind:'${ITAB}'})">➕ ${q?'عرض سعر جديد':'طلب شراء جديد'}</button></div>${tbl(['الرقم','التاريخ',q?'العميل':'المورد','الإجمالي',''],L.map(x=>[x.number,x.date,esc(accName(x.acc)||'—'),num(x.lines.reduce((s,l)=>s+l.qty*l.price,0))+' '+x.cur,iconBtn('🖨️','طباعة',`outDoc(quoteDoc(DB.quotes.find(z=>z.id==='${x.id}')),'pdf')`)+iconBtn('📤','مشاركة',`outDoc(quoteDoc(DB.quotes.find(z=>z.id==='${x.id}')),'share')`)+iconBtn('🔄','تحويل إلى فاتورة',`go('invoice_form',{kind:'${q?'sale':'purchase'}',prefill:'${x.id}'})`)+iconBtn('🗑️','حذف',`qDel('${x.id}')`)]))}`}
 return{title:'🏷️ الأصناف',search:true,html:tabs+body}};
function itAdd(){try{addItem({name:V('it_name'),unit:V('it_unit'),category:V('it_cat'),igroup:V('it_grp'),buy:N('it_buy'),sell:N('it_sell'),barcode:V('it_bar'),min:N('it_min')});toast('تمت إضافة الصنف ✔','ok');render()}catch(e){toast(e.message,'err')}}
function itEdit(id){const i=getItem(id);modal({title:'✏️ تعديل صنف',wide:true,body:`<div class="grid3">${fld('الاسم',inp('ie_name',i.name))}${fld('الوحدة',sel('ie_unit',DB.units,i.unit))}${fld('التصنيف',sel('ie_cat',DB.categories,i.category))}${fld('المجموعة',sel('ie_grp',DB.itemGroups,i.igroup))}${fld('شراء',numInp('ie_buy',i.buy))}${fld('بيع',numInp('ie_sell',i.sell))}${fld('باركود',inp('ie_bar',i.barcode||''))}${fld('حد الطلب',numInp('ie_min',i.min||0))}</div>`,
 buttons:[{label:'💾 حفظ',cls:'btn orange',fn:()=>{const n=V('ie_name').trim();if(!n){toast('أدخل الاسم','err');return false}const ex=itemByName(n);if(ex&&ex.id!==id){toast('يوجد صنف بنفس الاسم','err');return false}
  Object.assign(i,{name:n,unit:V('ie_unit'),category:V('ie_cat'),igroup:V('ie_grp'),buy:N('ie_buy'),sell:N('ie_sell'),barcode:V('ie_bar'),min:N('ie_min')});commit();render();toast('تم الحفظ','ok')}},{label:'إلغاء',cls:'btn'}]})}
async function itDel(id){if(DB.moves.some(m=>m.item===id)||DB.invoices.some(i=>i.lines.some(l=>l.item===id))){toast('الصنف عليه حركات ولا يمكن حذفه','err');return}if(await confirmBox('حذف الصنف؟')){DB.items=DB.items.filter(i=>i.id!==id);commit();render()}}
function prAdd(){const it=itemByName(V('pr_item'));if(!it||!V('pr_label').trim()||!N('pr_price')){toast('أكمل البيانات','err');return}(it.prices=it.prices||[]).push({label:V('pr_label').trim(),price:N('pr_price')});commit();render()}
function prDel(id,k){getItem(id).prices.splice(k,1);commit();render()}
function unAdd(){const it=itemByName(V('un_item'));const n=V('un_name').trim();if(!it||!n||!(N('un_f')>0)){toast('أكمل البيانات','err');return}if(n===it.unit||(it.units||[]).some(u=>u.name===n)){toast('الوحدة مكررة لهذا الصنف','err');return}(it.units=it.units||[]).push({name:n,factor:N('un_f'),price:N('un_p')});if(!DB.units.includes(n)){DB.units.push(n)}commit();render()}
function unDel(id,k){getItem(id).units.splice(k,1);commit();render()}
function qDel(id){DB.quotes=DB.quotes.filter(q=>q.id!==id);commit();render()}
let QF={};
PAGES.quote_form=({kind})=>{QF={kind};const q=kind==='quote';leInit({price:true,key:q?'sell':'buy',onChange:()=>{}},[]);
 return{title:`<span class="bigt">${q?'فاتورة عرض سعر':'طلب شراء'}</span>`,tools:`<button class="tb orange" onclick="qSave()">💾 حفظ</button>`,html:`<div class="card"><div class="grid3">${fld(q?'العميل':'المورد',accCombo('qf_acc',q?['cust']:['supp'],''))}${fld('العملة',curBox('qf_cur',baseCur()))}${fld('التاريخ','<input type="date" id="qf_date" value="'+today()+'">')}${fld('ملاحظات',inp('qf_notes',''))}</div></div><div class="card">${leHtml()}</div><div class="actions"><button class="btn orange big" onclick="qSave()">💾 حفظ</button><button class="btn" onclick="back()">✖ إغلاق</button></div>`,after:leRender}};
function qSave(){try{if(!LE.lines.length)throw new Error('أضف صنفاً');const q={id:uid(),kind:QF.kind,number:String(nextSeq('q_'+QF.kind)),date:V('qf_date'),acc:accVal('qf_acc'),cur:V('qf_cur'),rate:rateVal('qf_cur'),notes:V('qf_notes'),lines:LE.lines.map(l=>({...l}))};DB.quotes.push(q);commit();toast('تم الحفظ ✔','ok');back()}catch(e){toast(e.message,'err')}}

/* ---------- العملات ---------- */
let CTAB='cur';const setCTab=k=>{CTAB=k;render()};
PAGES.currencies=()=>{const tabs=tabsHtml([['cur','🪙 إضافة عملة'],['rates','⚖️ أسعار العملات'],['limits','🛡️ سقف الحساب']],CTAB,'setCTab');let b='';
 if(CTAB==='cur'){b=`<div class="card"><div class="grid4">${fld('رمز العملة (3 أحرف)',inp('cu_code','','dir="ltr" maxlength="5" placeholder="EUR"'))}${fld('اسم العملة',inp('cu_name','','placeholder="يورو"'))}${fld('الرمز المختصر',inp('cu_sym','','placeholder="€"'))}${fld(`سعر الصرف (${baseCur()} لكل 1)`,numInp('cu_rate',''))}</div><button class="btn orange" onclick="cuAdd()">➕ إضافة عملة</button></div>${tbl(['الرمز','الاسم','الصرف','النوع',''],DB.currencies.map(c=>[c.code,esc(c.name),num(c.rate,4),c.base?'<span class="tag ok">رسمية</span>':'',c.base?'':iconBtn('🗑️','حذف',`cuDel('${c.code}')`)]))}`}
 if(CTAB==='rates'){b=`<div class="note">عدّل سعر أي عملة بسهولة. الأسعار الجديدة تُطبَّق على العمليات القادمة، والعمليات السابقة تحتفظ بسعرها وقت إدخالها.</div>${tbl(['العملة','السعر الحالي','سعر جديد','آخر تعديل'],DB.currencies.map(c=>[`<b>${c.code}</b> ${esc(c.name)}`,num(c.rate,4),c.base?'—':numInp('rt_'+c.code,c.rate,'style="width:140px"'),(c.hist||[]).slice(-1)[0]?.d||'—']))}<div class="actions"><button class="btn orange big" onclick="rtSave()">💾 حفظ الأسعار</button></div><h4 class="sech">سجل التعديلات</h4>${tbl(['التاريخ','العملة','من','إلى'],DB.currencies.flatMap(c=>(c.hist||[]).map(h=>[h.d,c.code,num(h.from,4),num(h.to,4)])).reverse().slice(0,40))}`}
 if(CTAB==='limits'){b=`<div class="note">حدّد سقفاً مالياً (بالعملة الرسمية) لحساب العميل؛ يُنبَّه المستخدم عند تجاوزه في الفواتير الآجلة. اتركه 0 لإلغاء السقف.</div>${tbl(['الحساب','القسم','الرصيد','السقف',''],DB.accounts.filter(a=>['cust','supp'].includes(a.group)).map(a=>[esc(a.name),GRP[a.group].name,accBalanceHtml(a.id),numInp('lm_'+a.id,a.limit||'','style="width:130px"'),iconBtn('💾','حفظ',`lmSave('${a.id}')`)]))}`}
 return{title:'🪙 العملات',search:true,html:tabs+b}};
function cuAdd(){const code=V('cu_code').trim().toUpperCase(),name=V('cu_name').trim();if(!code||!name||!(N('cu_rate')>0)){toast('أكمل البيانات','err');return}if(DB.currencies.some(c=>c.code===code||normName(c.name)===normName(name))){toast('العملة موجودة مسبقاً','err');return}DB.currencies.push({code,name,symbol:V('cu_sym'),rate:N('cu_rate'),base:false,hist:[]});commit();toast('تمت إضافة العملة ✔','ok');render()}
function cuDel(code){if(DB.entries.some(e=>e.lines.some(l=>l.cur===code))){toast('العملة مستخدمة في عمليات','err');return}DB.currencies=DB.currencies.filter(c=>c.code!==code);commit();render()}
function rtSave(){DB.currencies.forEach(c=>{if(c.base)return;const v=N('rt_'+c.code);if(v>0&&v!==c.rate){(c.hist=c.hist||[]).push({d:today()+' '+nowTime(),from:c.rate,to:v});c.rate=v}});commit();toast('تم تحديث أسعار العملات ✔','ok');render()}
function lmSave(id){getAcc(id).limit=N('lm_'+id);commit();toast('تم حفظ السقف','ok')}

/* ---------- قيود وحسابات ---------- */
PAGES.entries=()=>{const T=(ic,t,fn)=>`<button class="tile sm" onclick="${fn}"><span class="tic">${ic}</span><span class="tt">${t}</span></button>`;
 return{title:'📑 قيود وحسابات',html:`<section class="row3">${T('📒','قيد يومي',"go('journals')")}${T('🏁','رصيد افتتاحي',"go('opening')")}${T('➕','إضافة حساب',"newAccModal(null,null)")}${T('💰','حركة الصندوق',"go('report',{id:'cashbox'})")}${T('📚','دليل الحسابات',"go('accounts')")}${T('🔒','إقفال سنوي',"go('close')")}</section>
 <div class="note">السنة المقفلة حالياً: <b>${DB.meta.closedYear||'لا توجد'}</b></div>`}};
PAGES.opening=()=>{const rows=[...DB.openings].reverse().map(o=>[o.number,o.date,esc(accName(o.acc)),o.cur,num(o.amount),o.side==='dr'?dLbl():cLbl(),iconBtn('🗑️','حذف',`delDoc('opn','${o.id}')`)]);
 return{title:'🏁 الأرصدة الافتتاحية',search:true,tools:`<button class="tb orange" onclick="opnSave()">💾 حفظ</button>`,html:`<div class="card"><div class="note">يُقيَّد الرصيد مقابل حساب «الأرصدة الافتتاحية» (حقوق الملكية) ليبقى ميزان المراجعة متزناً.</div><div class="grid3">${fld('الحساب',accCombo('op_acc',null,''))}${fld('العملة',sel('op_cur',curOpts(),baseCur()))}${fld('المبلغ',`<div class="plus">${numInp('op_amt','')}${voiceBtn('op_amt')}</div>`)}${fld('طبيعة الرصيد',sel('op_side',[['dr',dLbl()+' (له مبلغ عندنا / أصل)'],['cr',cLbl()+' (علينا / التزام)']],'dr'))}${fld('التاريخ','<input type="date" id="op_date" value="'+(DB.meta.closedYear?DB.meta.closedYear+1+'-01-01':yearStart())+'">')}</div><button class="btn orange" onclick="opnSave()">💾 إضافة الرصيد</button></div>${tbl(['الرقم','التاريخ','الحساب','العملة','المبلغ','الطبيعة',''],rows)}`}};
function opnSave(){try{if(!canOp())return;if(!accVal('op_acc'))throw new Error('اختر حساباً موجوداً');saveOpening({acc:accVal('op_acc'),cur:V('op_cur'),amount:N('op_amt'),side:V('op_side'),date:V('op_date')});toast('تم تسجيل الرصيد الافتتاحي ✔','ok');render()}catch(e){toast(e.message,'err')}}
PAGES.close=()=>{const y=(DB.meta.closedYear||new Date().getFullYear()-1)+(DB.meta.closedYear?1:0);
 return{title:'🔒 الإقفال السنوي',html:`<div class="card"><div class="note">يقوم الإقفال بترحيل حسابات المصروفات والإيرادات إلى «الأرباح والخسائر» ثم إلى «رأس المال»، ثم يمنع تعديل أي عملية في السنة المقفلة. <b>يُنصح بأخذ نسخة احتياطية أولاً.</b></div><div class="grid3">${fld('السنة المراد إقفالها',numInp('cl_year',y,'step="1"'))}<div class="fld"><label>&nbsp;</label><button class="btn orange" onclick="clRun()">🔒 تنفيذ الإقفال</button></div></div><div class="muted">آخر سنة مقفلة: ${DB.meta.closedYear||'—'}</div></div>`}};
async function clRun(){const y=Math.round(N('cl_year'));if(!(y>2000))return;if(!await confirmBox(`سيتم إقفال سنة <b>${y}</b> ولا يمكن التراجع. هل أخذت نسخة احتياطية؟ متابعة؟`))return;try{const r=annualClose(y);toast(`تم الإقفال — ${r.profit>=0?'صافي الربح':'صافي الخسارة'}: ${num(Math.abs(r.profit))} ${baseCur()}`,'ok');render()}catch(e){toast(e.message,'err')}}

/* ============ التقارير ============ */
let RF={from:'',to:'',wh:'',item:'',acc:'',grp:'',cur:'all'};let LASTDOC=null;
const repDoc=()=>LASTDOC;
const inR=(d,f)=>(!f.from||d>=f.from)&&(!f.to||d<=f.to);
const B=baseCur;
function invLines(f,types){const out=[];DB.invoices.forEach(i=>{if(!inR(i.date,f))return;const k=invKey(i);if(types&&!types.includes(k))return;const sg=i.isReturn?-1:1,d=i.total?(1-(i.disc||0)/i.total):1;
 i.lines.forEach(l=>{const q=l.qty*(l.factor||1);out.push({i,l,sg,q:q*sg,val:l.qty*l.price*i.rate*d*sg,cost:q*(l.cost||0)*sg,key:k})})});return out}
const repHdr=(t,f,extra=[])=>({kind:'rep',title:t,sig:false,meta:[['من',f.from||'البداية'],['إلى',f.to||today()],['العملة الرسمية',B()],...extra],sections:[]});
const sumR=(rows,i)=>r2(rows.reduce((s,r)=>s+(+r[i]||0),0));
const wOpts=()=>[['','كل المخازن'],...whOpts()];

const REPORTS={
 itemMove:{t:'حركة الأصناف',ic:'📦',F:['dates','wh'],b:f=>{const d=repHdr('تقرير حركة الأصناف',f,f.wh?[['المخزن',whName(f.wh)]]:[]);
  const rows=DB.items.map(it=>{let op=0,inn=0,out=0;DB.moves.forEach(m=>{if(m.item!==it.id||(f.wh&&m.wh!==f.wh))return;if(f.from&&m.date<f.from)op+=m.qty;else if(!f.to||m.date<=f.to){m.qty>0?inn+=m.qty:out-=m.qty}});const cl=op+inn-out,av=avgCost(it.id);return[esc(it.name),esc(it.unit),qty(op),qty(inn),qty(out),qty(cl),num(av),num(cl*av)]});
  d.sections=[{cols:['الصنف','الوحدة','أول المدة','وارد','صادر','الرصيد','متوسط التكلفة','القيمة'],txt:[0],rows,foot:[['الإجمالي','','','','','','',num(rows.reduce((s,r)=>s+parseFloat(String(r[7]).replace(/,/g,'')),0))]]}];return d}},
 trial:{t:'ميزان المراجعة',ic:'⚖️',F:['dates'],b:f=>{const d=repHdr('ميزان المراجعة',f);let tmd=0,tmc=0,tbd=0,tbc=0;const rows=[];
  [...DB.accounts].sort((a,b)=>a.code<b.code?-1:1).forEach(a=>{const mv=balance(a.id,{from:f.from,to:f.to}).base,bl=balance(a.id,{to:f.to}).base;const n=r2(bl.dr-bl.cr);if(!mv.dr&&!mv.cr&&!n)return;
   tmd+=mv.dr;tmc+=mv.cr;tbd+=n>0?n:0;tbc+=n<0?-n:0;rows.push([a.code,esc(a.name),num(mv.dr),num(mv.cr),n>0?num(n):'',n<0?num(-n):''])});
  d.sections=[{cols:['الرقم','الحساب','حركة '+dLbl(),'حركة '+cLbl(),'رصيد '+dLbl(),'رصيد '+cLbl()],txt:[1],rows,foot:[['','الإجمالي',num(tmd),num(tmc),num(tbd),num(tbc)]]}];
  d.totals=[['حالة الميزان',Math.abs(tbd-tbc)<0.05?'✔ متزن':'✖ غير متزن — فرق '+num(tbd-tbc)]];return d}},
 income:{t:'قائمة الدخل',ic:'📈',F:['dates'],b:f=>{const d=repHdr('قائمة الدخل',f);const mk=(main)=>{let tot=0;const rows=[];GROUPS.filter(g=>grpMain(g.id)===main).forEach(g=>{const as=DB.accounts.filter(a=>a.group===g.id).map(a=>({a,v:r2((main===4?-1:1)*netBase(a.id,{from:f.from,to:f.to,noClose:true}))})).filter(x=>x.v);
   if(!as.length)return;rows.push([`<b>${g.name}</b>`,'']);as.forEach(x=>{rows.push(['&nbsp;&nbsp;'+esc(x.a.name),num(x.v)]);tot+=x.v})});return{rows,tot:r2(tot)}};
  const rv=mk(4),ex=mk(3);d.sections=[{title:'الإيرادات',cols:['البند','المبلغ'],txt:[0],rows:rv.rows,foot:[['إجمالي الإيرادات',num(rv.tot)]]},{title:'المصروفات والتكاليف',cols:['البند','المبلغ'],txt:[0],rows:ex.rows,foot:[['إجمالي المصروفات',num(ex.tot)]]}];
  const net=r2(rv.tot-ex.tot);d.totals=[['إجمالي الإيرادات',num(rv.tot)],['إجمالي المصروفات',num(ex.tot)],[net>=0?'صافي الربح':'صافي الخسارة',num(Math.abs(net))+' '+B()]];return d}},
 balance:{t:'المركز المالي',ic:'🏛️',F:['to'],b:f=>{const d=repHdr('المركز المالي (الميزانية)',{...f,from:''});let ta=0,tl=0,pr=0;
  DB.accounts.forEach(a=>{const m=grpMain(a.group);if(m===3||m===4)pr+=-netBase(a.id,{to:f.to})});pr=r2(pr);
  const side=(main,sg)=>{const rows=[];let tot=0;GROUPS.filter(g=>grpMain(g.id)===main).forEach(g=>{const as=DB.accounts.filter(a=>a.group===g.id).map(a=>({a,v:r2(sg*netBase(a.id,{to:f.to}))})).filter(x=>x.v);if(!as.length)return;rows.push([`<b>${g.name}</b>`,'']);as.forEach(x=>{rows.push(['&nbsp;&nbsp;'+esc(x.a.name),num(x.v)]);tot+=x.v})});return{rows,tot:r2(tot)}};
  const A=side(1,1),L=side(2,-1);if(pr)L.rows.push(['<b>صافي ربح/خسارة الفترة (غير مقفل)</b>',num(pr)]);L.tot=r2(L.tot+pr);ta=A.tot;tl=L.tot;
  d.sections=[{title:'الأصول',cols:['البند','المبلغ'],txt:[0],rows:A.rows,foot:[['إجمالي الأصول',num(ta)]]},{title:'الالتزامات وحقوق الملكية',cols:['البند','المبلغ'],txt:[0],rows:L.rows,foot:[['إجمالي الالتزامات وحقوق الملكية',num(tl)]]}];
  d.totals=[['إجمالي الأصول',num(ta)],['إجمالي الالتزامات والملكية',num(tl)],['الحالة',Math.abs(ta-tl)<0.05?'✔ متزن':'✖ فرق '+num(ta-tl)]];return d}},
 stockRemain:{t:'المخزون المتبقي',ic:'🗃️',F:['wh'],b:f=>{const d=repHdr('المخزون المتبقي',{from:'',to:today()},f.wh?[['المخزن',whName(f.wh)]]:[]);let tv=0;
  const rows=DB.items.map(it=>{const q=stockQty(it.id,f.wh),av=avgCost(it.id);tv+=q*av;return[esc(it.name),esc(it.unit),esc(it.category),qty(q),num(av),num(q*av)]}).filter(r=>r[3]!=='0');
  d.sections=[{cols:['الصنف','الوحدة','التصنيف','الكمية','متوسط التكلفة','القيمة'],txt:[0,2],rows,foot:[['الإجمالي','','','','',num(tv)]]}];return d}},
 accBalances:{t:'أرصدة الحسابات',ic:'🧮',F:['to','grp'],b:f=>{const d=repHdr('أرصدة الحسابات',{from:'',to:f.to});let td=0,tc=0;
  const rows=DB.accounts.filter(a=>!f.grp||a.group===f.grp).sort((a,b)=>a.code<b.code?-1:1).map(a=>{const b=balance(a.id,{to:f.to}),n=r2(b.base.dr-b.base.cr);if(!b.base.dr&&!b.base.cr)return null;if(n>0)td+=n;else tc-=n;
   return[a.code,esc(a.name),GRP[a.group].name,accBalanceHtml(a.id),n>0?num(n):'',n<0?num(-n):'']}).filter(Boolean);
  d.sections=[{cols:['الرقم','الحساب','القسم','الأرصدة بالعملات','بالرسمية '+dLbl(),'بالرسمية '+cLbl()],txt:[1,2],rows,foot:[['','الإجمالي','','',num(td),num(tc)]]}];return d}},
 itemProfit:{t:'أرباح الأصناف',ic:'💹',F:['dates'],b:f=>{const d=repHdr('أرباح الأصناف',f);const m={};invLines(f,['sale','sret']).forEach(x=>{const o=m[x.l.item]||(m[x.l.item]={q:0,v:0,c:0});o.q+=x.q;o.v+=x.val;o.c+=x.cost});
  const rows=Object.entries(m).map(([id,o])=>[esc(getItem(id)?.name||'—'),qty(o.q),num(o.v),num(o.c),num(o.v-o.c),o.v?qty((o.v-o.c)/o.v*100)+'%':'']);
  d.sections=[{cols:['الصنف','الكمية المباعة','المبيعات','التكلفة','الربح','هامش %'],txt:[0],rows,foot:[['الإجمالي',qty(Object.values(m).reduce((s,o)=>s+o.q,0)),num(sumR(Object.values(m).map(o=>[o.v]),0)),num(Object.values(m).reduce((s,o)=>s+o.c,0)),num(Object.values(m).reduce((s,o)=>s+o.v-o.c,0)),'']]}];return d}},
 dailyOps:{t:'العمليات اليومية',ic:'🗓️',F:['dates'],b:f=>{const d=repHdr('العمليات اليومية',f);const R=[];
  DB.invoices.forEach(i=>inR(i.date,f)&&R.push([i.date,invTitle(i),i.number,esc(accName(i.acc)||'نقدي'),i.cur,num(i.net)]));
  DB.vouchers.forEach(v=>inR(v.date,f)&&R.push([v.date,v.type==='receipt'?'سند قبض':'سند صرف',v.number,esc(accName(v.acc)),v.cur,num(v.amount)]));
  DB.journals.forEach(j=>inR(j.date,f)&&R.push([j.date,'قيد يومي',j.number,esc(accName(j.from)+' ← '+accName(j.to)),j.cur,num(j.amount)]));
  DB.exchanges.forEach(x=>inR(x.date,f)&&R.push([x.date,'مصارفة',x.number,esc(accName(x.acc)),x.fromCur+'→'+x.toCur,num(x.amtFrom)]));
  DB.stockOps.forEach(s=>inR(s.date,f)&&R.push([s.date,STK_NAMES[s.type],s.number,esc(whName(s.wh)),'—',s.lines.length+' صنف']));
  R.sort((a,b)=>a[0]<b[0]?-1:1);d.sections=[{cols:['التاريخ','العملية','الرقم','الحساب/التفاصيل','العملة','المبلغ'],txt:[3],rows:R}];d.totals=[['عدد العمليات',R.length]];return d}},
 dailyEntries:{t:'القيود اليومية (دفتر اليومية)',ic:'📔',F:['dates'],b:f=>{const d=repHdr('دفتر اليومية — القيود اليومية',f);const R=[];
  DB.entries.filter(e=>inR(e.date,f)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.no-b.no).forEach(e=>{e.lines.forEach((l,k)=>R.push([k?'':e.date,k?'':'#'+e.no,esc(accName(l.acc)),l.cur,l.dr?num(l.dr):'',l.cr?num(l.cr):'',k?'':esc(e.desc)]))});
  d.sections=[{cols:['التاريخ','القيد','الحساب','العملة',dLbl(),cLbl(),'البيان'],txt:[2,6],rows:R}];return d}},
 cashbox:{t:'حركة الصندوق',ic:'💰',F:['dates','acc'],b:f=>{const ids=f.acc?[f.acc]:DB.accounts.filter(a=>['cash','bank'].includes(a.group)).map(a=>a.id);
  const d=repHdr('حركة الصندوق',f,[['الحساب',f.acc?accName(f.acc):'كل الصناديق والبنوك']]);const per={};
  LEDGER().filter(l=>ids.includes(l.acc)&&l.date<=(f.to||'9999')).forEach(l=>{(per[l.cur]=per[l.cur]||[]).push(l)});
  Object.entries(per).forEach(([c,ls])=>{let run=0,td=0,tc=0;const rows=[];ls.forEach(l=>{const pre=f.from&&l.date<f.from;run=r2(run+l.dr-l.cr);if(pre)return;td+=l.dr;tc+=l.cr;rows.push([l.date,esc(accName(l.acc)),esc(l.desc),l.dr?num(l.dr):'',l.cr?num(l.cr):'',num(run)])});
   d.sections.push({title:'العملة: '+c,cols:['التاريخ','الصندوق/البنك','البيان','وارد (قبض)','منصرف (صرف)','الرصيد'],txt:[1,2],rows,foot:[['','','الإجمالي',num(td),num(tc),num(run)]]})});return d}},
 accMove:{t:'حركة الحسابات',ic:'🔁',F:['dates','acc','cur'],b:f=>f.acc?statementDoc(f.acc,{from:f.from,to:f.to,cur:f.cur||'all'}):Object.assign(repHdr('حركة الحسابات',f),{sections:[{cols:['تنبيه'],rows:[['اختر حساباً من الفلتر ثم اضغط عرض']]}]})},
 catTotals:{t:'إجمالي التصنيفات',ic:'🗂️',F:['dates'],b:f=>{const d=repHdr('إجمالي التصنيفات',f);const m={};DB.categories.forEach(c=>m[c]={n:0,q:0,v:0,s:0,p:0});
  DB.items.forEach(it=>{const o=m[it.category]||(m[it.category]={n:0,q:0,v:0,s:0,p:0});o.n++;const q=stockQty(it.id);o.q+=q;o.v+=q*avgCost(it.id)});
  invLines(f).forEach(x=>{const o=m[getItem(x.l.item)?.category];if(!o)return;if(x.key==='sale'||x.key==='sret')o.s+=x.val;else o.p+=x.val});
  d.sections=[{cols:['التصنيف','عدد الأصناف','الكمية بالمخزون','قيمة المخزون','المبيعات','المشتريات'],txt:[0],rows:Object.entries(m).map(([k,o])=>[esc(k),o.n,qty(o.q),num(o.v),num(o.s),num(o.p)])}];return d}},
 fxDiff:{t:'فوارق أسعار العملات',ic:'💱',F:['dates'],b:f=>{const d=repHdr('فوارق أسعار العملات',f);let t=0;const rows=LEDGER().filter(l=>l.acc===sys('fx')&&inR(l.date,f)).map(l=>{const v=r2(l.bcr-l.bdr);t+=v;return[l.date,esc(l.desc),v>0?num(v):'',v<0?num(-v):'']});
  d.sections=[{cols:['التاريخ','البيان','ربح فروقات','خسارة فروقات'],txt:[1],rows}];d.totals=[['صافي الفوارق',num(r2(t))+' '+B()]];return d}},
 workCap:{t:'رأس المال العامل',ic:'🏗️',F:['to'],b:f=>{const d=repHdr('رأس المال العامل',{from:'',to:f.to});const g=(ids,sg)=>ids.map(id=>[GRP[id].name,r2(sg*DB.accounts.filter(a=>a.group===id).reduce((s,a)=>s+netBase(a.id,{to:f.to}),0))]);
  const ca=g(['cash','bank','cust','othcur','inv'],1),cl=g(['supp','othpay'],-1),tca=r2(ca.reduce((s,x)=>s+x[1],0)),tcl=r2(cl.reduce((s,x)=>s+x[1],0));
  d.sections=[{title:'الأصول المتداولة',cols:['البند','المبلغ'],txt:[0],rows:ca.map(x=>[x[0],num(x[1])]),foot:[['الإجمالي',num(tca)]]},{title:'الالتزامات المتداولة',cols:['البند','المبلغ'],txt:[0],rows:cl.map(x=>[x[0],num(x[1])]),foot:[['الإجمالي',num(tcl)]]}];
  d.totals=[['رأس المال العامل',num(r2(tca-tcl))+' '+B()],['نسبة التداول',tcl?qty(tca/tcl):'—']];return d}},
 custProfit:{t:'الربح على مستوى العميل',ic:'👥',F:['dates'],b:f=>{const d=repHdr('الربح على مستوى العميل',f);const m={};invLines(f,['sale','sret']).forEach(x=>{const k=x.i.acc||'_';const o=m[k]||(m[k]={v:0,c:0});o.v+=x.val;o.c+=x.cost});
  const rows=Object.entries(m).map(([k,o])=>[esc(k==='_'?'مبيعات نقدية':accName(k)),num(o.v),num(o.c),num(o.v-o.c),o.v?qty((o.v-o.c)/o.v*100)+'%':'']);d.sections=[{cols:['العميل','المبيعات','التكلفة','الربح','الهامش'],txt:[0],rows}];return d}},
 salesItem:{t:'المبيعات حسب الصنف',ic:'🛍️',F:['dates'],b:f=>byItem('المبيعات حسب الصنف',f,['sale','sret'])},
 purItem:{t:'المشتريات حسب الصنف',ic:'🧺',F:['dates'],b:f=>byItem('المشتريات حسب الصنف',f,['purchase','pret'])},
 itemDetail:{t:'تفاصيل حركة الأصناف',ic:'🔎',F:['dates','item'],b:f=>{const it=f.item?getItem(f.item):null;const d=repHdr('تفاصيل حركة الأصناف',f,[['الصنف',it?.name||'اختر صنفاً']]);if(!it){d.sections=[{cols:['تنبيه'],rows:[['اختر صنفاً من الفلتر ثم اضغط عرض']]}];return d}
  let run=0;const rows=[];movesOf(it.id).forEach(m=>{run+=m.qty;if(f.from&&m.date<f.from)return;if(f.to&&m.date>f.to)return;const dn=docNo(m.docType,m.docId);rows.push([m.date,`${docKindName(m.docType)} ${dn}`,esc(whName(m.wh)),m.qty>0?qty(m.qty):'',m.qty<0?qty(-m.qty):'',qty(run),num(m.cost)])});
  d.sections=[{cols:['التاريخ','المستند','المخزن','وارد','صادر','الرصيد','التكلفة'],txt:[1,2],rows}];return d}}
};
function byItem(title,f,types){const d=repHdr(title,f);const m={};invLines(f,types).forEach(x=>{const o=m[x.l.item]||(m[x.l.item]={q:0,v:0});o.q+=x.q;o.v+=x.val});
 const rows=Object.entries(m).map(([id,o])=>[esc(getItem(id)?.name||'—'),qty(o.q),num(o.v),num(o.q?o.v/o.q:0)]);const tq=Object.values(m).reduce((s,o)=>s+o.q,0),tv=Object.values(m).reduce((s,o)=>s+o.v,0);
 d.sections=[{cols:['الصنف','الكمية','المبلغ','متوسط السعر'],txt:[0],rows,foot:[['الإجمالي',qty(tq),num(tv),num(tq?tv/tq:0)]]}];return d}

const MAIN_R=['itemMove','trial','income','balance'],MORE_R=['stockRemain','accBalances','itemProfit','dailyOps','dailyEntries','cashbox','accMove','catTotals','fxDiff','workCap','custProfit','salesItem','purItem','itemDetail'];
PAGES.reports=()=>{const T=(k,i)=>`<button class="tile sm" onclick="openReport('${k}')"><span class="tic">${REPORTS[k].ic}</span><span class="tt">${REPORTS[k].t}</span><small>${i||''}</small></button>`;
 return{title:'📊 التقارير',html:`<h4 class="sech">التقارير الرئيسية</h4><section class="row5">${MAIN_R.map(k=>T(k)).join('')}</section><h4 class="sech">تقارير إضافية</h4><section class="row5">${MORE_R.map(k=>T(k)).join('')}</section>`}};
function openReport(id,p={}){RF={from:'',to:'',wh:'',item:'',acc:'',grp:'',cur:'all',...p};go('report',{id})}
PAGES.report=({id})=>{const R=REPORTS[id];if(!R)return{title:'—',html:''};const F=R.F||[];LASTDOC=R.b(RF);
 const fh=[];if(F.includes('dates')){fh.push(fld('من','<input type="date" id="rf_from" value="'+RF.from+'">'),fld('إلى','<input type="date" id="rf_to" value="'+RF.to+'">'))}
 if(F.includes('to'))fh.push(fld('حتى تاريخ','<input type="date" id="rf_to" value="'+RF.to+'">'));
 if(F.includes('wh'))fh.push(fld('المخزن',sel('rf_wh',wOpts(),RF.wh)));
 if(F.includes('item'))fh.push(fld('الصنف',sel('rf_item',[['','— اختر —'],...DB.items.map(i=>[i.id,i.name])],RF.item)));
 if(F.includes('acc'))fh.push(fld('الحساب',sel('rf_acc',[['','الكل'],...DB.accounts.map(a=>[a.id,a.name])],RF.acc)));
 if(F.includes('grp'))fh.push(fld('القسم',sel('rf_grp',[['','الكل'],...GROUPS.map(g=>[g.id,g.name])],RF.grp)));
 if(F.includes('cur'))fh.push(fld('العملة',sel('rf_cur',[['all','كل العملات'],...curOpts()],RF.cur)));
 fh.push(`<div class="fld"><label>&nbsp;</label><button class="btn orange" onclick="applyRep('${id}')">عرض</button></div>`);
 const tot=LASTDOC.totals?`<div class="sumbar">${LASTDOC.totals.map(([k,v])=>`<span>${esc(k)} <b>${v}</b></span>`).join('')}</div>`:'';
 return{title:`${R.ic} ${R.t}`,search:true,tools:outTools('repDoc()'),html:`<div class="filters">${fh.join('')}</div>${LASTDOC.sections.map(s=>`${s.title?`<h4 class="sech">${s.title}</h4>`:''}`+tbl(s.cols,s.rows,{foot:s.foot})).join('')}${tot}`}};
function applyRep(id){RF={from:V('rf_from'),to:V('rf_to'),wh:V('rf_wh'),item:V('rf_item'),acc:V('rf_acc'),grp:V('rf_grp'),cur:V('rf_cur')||'all'};render()}

/* ============ الإعدادات الشاملة + النسخ الاحتياطي (إيميل/جوجل درايف) + الاسترجاع + التعليمي ============ */
let STAB='personal';const setSTab=k=>{STAB=k;render()};

function addLocalUser(){
 const name=V('usr_name').trim();
 if(!name){toast('أدخل اسم المستخدم','err');return}
 DB.settings.users=Array.isArray(DB.settings.users)?DB.settings.users:[];
 if(DB.settings.users.some(u=>normName(u.name)===normName(name))){toast('اسم المستخدم موجود مسبقاً','err');return}
 DB.settings.users.push({
  id:uid(),name,role:V('usr_role')||'accountant',code:V('usr_code').trim(),
  permissions:{
   accounts:$('#usr_acc').checked,docs:$('#usr_docs').checked,
   stock:$('#usr_stock').checked,reports:$('#usr_reports').checked,
   settings:$('#usr_settings').checked,backup:$('#usr_backup').checked
  },createdAt:Date.now()
 });
 commit();toast('تمت إضافة المستخدم إلى القائمة المحلية','ok');render();
}
function removeLocalUser(i){
 const a=DB.settings.users||[];
 if(i<0||i>=a.length)return;
 if(!confirm('هل تريد حذف هذا المستخدم من القائمة؟'))return;
 a.splice(i,1);commit();render();
}

PAGES.settings=()=>{
 const S=DB.settings,P=S.personal,PR=S.print,B=S.backup,N=S.notif,U=S.ui,L=S.lang,VC=S.voice,OT=S.other;
 const tabs=tabsHtml([
  ['personal','👤 الشخصية والبيانات'],
  ['icons','🎨 الأيقونات والترتيب'],
  ['buttons','🔘 الأزرار والتصميم'],
  ['docs','🧾 الفواتير والسندات والقيود'],
  ['lang','🌐 اللغات والبلدان'],
  ['voice','🎙️ الصوت والمخازن'],
  ['notif','📨 الإشعارات'],
  ['backup','☁️ النسخ والربط (إيميل/درايف)'],
  ['security','🔐 الأمان'],
  ['users','👥 إدارة المستخدمين والصلاحيات'],
  ['other','⚡ إعدادات إضافية']
 ],STAB,'setSTab');
 let b='';

 if(STAB==='personal'){
  b=`<div class="card"><div class="grid2">
   ${fld('اسم المنشأة / النظام',inp('p_name',P.name))}
   ${fld('المهندس والمبرمج المحاسبي',inp('p_prog',P.programmer||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره'))}
   ${fld('العنوان',inp('p_addr',P.address))}
   ${fld('رقم الجوال / الهاتف',inp('p_phone',P.phone,'type="tel" dir="ltr"'))}
   ${fld('الاسم بالإنجليزية',inp('p_en',P.enName,'dir="ltr"'))}
   ${fld('العنوان بالإنجليزية',inp('p_ena',P.enAddress,'dir="ltr"'))}
   ${fld('صورة الشعار (QWAIRAH_SOFT.png أو صورة مخصصة)',`<input type="file" id="p_logo_f" accept="image/*" onchange="prevSetImg('p_logo_f','p_logo_v')"><div class="plus" style="margin-top:6px"><input id="p_logo_v" value="${esc(P.logo)}" placeholder="QWAIRAH_SOFT.png"></div><div class="imgpv" style="margin-top:6px"><img id="p_logo_pv" src="${esc(P.logo||'QWAIRAH_SOFT.png')}" onerror="this.style.display='none'"></div>`)}
   ${fld('صورة التوقيع / الختم',`<input type="file" id="p_sig_f" accept="image/*" onchange="prevSetImg('p_sig_f','p_sig_v')"><div class="plus" style="margin-top:6px"><input id="p_sig_v" value="${esc(P.signature)}" placeholder="اختياري"></div><div class="imgpv" style="margin-top:6px"><img id="p_sig_pv" src="${esc(P.signature||'')}" style="${P.signature?'':'display:none'}"></div>`)}
  </div>
  ${fld('نموذج المصادقة على الرصيد',`<textarea id="p_auth" rows="2">${esc(P.authModel)}</textarea>`)}
  <button class="btn orange" style="margin-top:10px" onclick="savePersonal()">💾 حفظ البيانات</button></div>`;
 }

 if(STAB==='icons'){
  const order=[...(U.tileOrder||HOME_TILE_DEFS.map(x=>x[0])),...HOME_TILE_DEFS.map(x=>x[0])].filter((v,i,a)=>a.indexOf(v)===i);
  const defsMap=Object.fromEntries(HOME_TILE_DEFS.map(d=>[d[0],d]));
  const hiddenSet=new Set(U.hiddenTiles||[]);
  b=`<div class="card"><h4 class="sech">إعدادات الأيقونات وشريط التنقل</h4>
   <div class="grid3">
    ${fld('شكل الأيقونات',sel('u_ic_style',[['orb','دائري متوهج'],['circle','دائري'],['square','مربع'],['flat','مسطح']],U.iconStyle||'orb'))}
    ${fld('حجم خط الواجهة',numInp('u_font',U.uiFont||15))}
    ${fld('أيقونات يوتيوب وتيليجرام بالأسفل',sel('u_soc',[['1','إظهار'],['0','إخفاء']],U.showBottomSocials!==false?'1':'0'))}
   </div>
   <div class="chk3">
    <label><input type="checkbox" id="u_top_home" ${U.showTopHome!==false?'checked':''}> إظهار زر الرئيسية</label>
    <label><input type="checkbox" id="u_top_alerts" ${U.showTopAlerts!==false?'checked':''}> إظهار زر التنبيهات</label>
    <label><input type="checkbox" id="u_top_tut" ${U.showTopTutorial!==false?'checked':''}> إظهار زر التعليمي</label>
    <label><input type="checkbox" id="u_top_sh" ${U.showTopShare!==false?'checked':''}> إظهار زر المشاركة</label>
    <label><input type="checkbox" id="u_prog_ft" ${U.showProgrammerFooter!==false?'checked':''}> إظهار اسم المبرمج بالأسفل</label>
   </div>
   <h4 class="sech">إظهار / إخفاء وترتيب أيقونات الشاشة الرئيسية</h4>
   ${tbl(['الترتيب','الأيقونة','الاسم','ظهور','تحريك'],order.map((k,idx)=>{const d=defsMap[k];if(!d)return null;
    return[idx+1,d[1],`<b>${esc(d[2])}</b> <small class="muted">(${esc(d[3])})</small>`,
     `<input type="checkbox" class="tile-vis" data-k="${k}" ${!hiddenSet.has(k)?'checked':''}>`,
     iconBtn('⬆️','لأعلى',`moveTile('${k}',-1)`)+iconBtn('⬇️','لأسفل',`moveTile('${k}',1)`)
    ]}).filter(Boolean))}
   <div class="actions"><button class="btn orange" onclick="saveIcons()">💾 حفظ إعدادات الأيقونات</button><button class="btn" onclick="resetIcons()">↺ استعادة الافتراضي</button></div></div>`;
 }

 if(STAB==='buttons'){
  b=`<div class="card"><h4 class="sech">إعدادات الأزرار والشكل الهندسي</h4>
   <div class="grid3">
    ${fld('نمط الأزرار',sel('u_btn_style',[['gold','ذهبي زمردي'],['orange','برتقالي'],['green','أخضر'],['pill','دائري الحواف'],['sharp','حواف هندسية حادة']],U.btnStyle||'gold'))}
    ${fld('حجم الأزرار',sel('u_btn_size',[['compact','مضغوط'],['normal','عادي'],['large','كبير']],U.btnSize||'normal'))}
    ${fld('شكل حواف المستندات',sel('pr_shape',[['rounded','دائري ناعم'],['sharp','هندسي حاد']],PR.docShape||'rounded'))}
   </div>
   <div class="chk3">
    <label><input type="checkbox" id="ot_acc_bar" ${OT.showAccountBottomBar!==false?'checked':''}> إظهار أزرار واتساب وتيليجرام والنصية في أسفل صفحة الحساب</label>
    <label><input type="checkbox" id="ot_sh_time" ${OT.showTime!==false?'checked':''}> إظهار الوقت مع التاريخ</label>
   </div>
   <button class="btn orange" style="margin-top:10px" onclick="saveButtons()">💾 حفظ إعدادات الأزرار</button></div>`;
 }

 if(STAB==='docs'){
  b=`<div class="card"><h4 class="sech">ضبط الفواتير والسندات والقيود والمصارفة والحسابات</h4>
   <div class="grid3">
    ${fld('حجم خط الفواتير',numInp('pr_if',PR.invFont))}${fld('حجم خط السندات والقيود',numInp('pr_vf',PR.vchFont))}${fld('حجم خط كشف الحساب',numInp('pr_sf',PR.stmtFont))}
    ${fld('حجم خط المصارفة',numInp('pr_ef',PR.excFont||15))}${fld('حجم خط شاشة إنشاء الفاتورة',numInp('ot_icf',OT.invCreateFont))}${fld('حجم خط شاشة إنشاء السند/القيد',numInp('ot_vcf',OT.vchCreateFont))}
    ${fld('تسمية المدين',inp('pr_dl',PR.debitLabel))}${fld('تسمية الدائن',inp('pr_cl',PR.creditLabel))}${fld('أسطر فارغة أعلى المستند',numInp('pr_top',PR.topLines))}
   </div>
   <div class="grid2" style="margin-top:8px">
    ${fld('ملاحظة أسفل الفواتير',inp('pr_in',PR.invNote))}${fld('ملاحظة أسفل السندات',inp('pr_vn',PR.vchNote))}
    ${fld('ملاحظة أسفل القيود',inp('pr_jn',PR.jrnNote))}${fld('ملاحظة أسفل المصارفة',inp('pr_en',PR.excNote||''))}
    ${fld('ملاحظة أسفل كشف الحساب',inp('pr_sn',PR.stmtNote))}
   </div>
   <div class="chk3">
    <label><input type="checkbox" id="pr_sd" ${PR.showData?'checked':''}> ترويسة بيانات المنشأة والشعار</label>
    <label><input type="checkbox" id="pr_ei" ${PR.eInvoice?'checked':''}> ختم الفاتورة الإلكترونية</label>
    <label><input type="checkbox" id="pr_asc" ${PR.asc?'checked':''}> ترتيب الكشف تصاعدياً</label>
    <label><input type="checkbox" id="pr_ac" ${PR.allCur?'checked':''}> إظهار كل العملات في الكشف</label>
    <label><input type="checkbox" id="pr_sep" ${PR.separateCurInStatement!==false?'checked':''}> إظهار كل عملة منفصلة دون تحويل للرسمية في كشف العميل</label>
    <label><input type="checkbox" id="pr_bu" ${PR.balUnderVoucher?'checked':''}> إظهار الرصيد أسفل السند</label>
    <label><input type="checkbox" id="pr_tf" ${PR.tafqeet?'checked':''}> التفقيط بالحروف</label>
    <label><input type="checkbox" id="pr_hd" ${PR.hideDocCol?'checked':''}> إخفاء عمود المستند في الكشف</label>
    <label><input type="checkbox" id="pr_to" ${PR.totalOps?'checked':''}> إظهار عدد العمليات</label>
    <label><input type="checkbox" id="pr_sg" ${PR.showSig?'checked':''}> التواقيع والختم</label>
   </div>
   <div class="chk3" style="border-top:1px dashed var(--bd);padding-top:10px">
    <label><input type="checkbox" id="ot_empty" ${OT.emptyInputsOnNew!==false?'checked':''}> تفريغ السعر والكمية والمبلغ بدون (1 أو .)</label>
    <label><input type="checkbox" id="ot_auto_p" ${OT.autoPrice?'checked':''}> تعبئة السعر تلقائياً عند اختيار الصنف</label>
    <label><input type="checkbox" id="ot_show_pr" ${OT.autoShowPriceInInv?'checked':''}> إظهار السعر تلقائياً في الملخص</label>
    <label><input type="checkbox" id="ot_show_ct" ${OT.autoShowCountInInv?'checked':''}> إظهار العدد/الكمية تلقائياً في الملخص</label>
    <label><input type="checkbox" id="ot_show_am" ${OT.autoShowAmountInInv?'checked':''}> إظهار المبلغ تلقائياً في الملخص</label>
   </div>
   <button class="btn orange" style="margin-top:12px" onclick="saveDocsSettings()">💾 حفظ إعدادات المستندات والحسابات</button></div>`;
 }

 if(STAB==='lang'){
  b=`<div class="card"><h4 class="sech">اللغة الرسمية واللغات والبلدان</h4>
   <div class="grid3">
    ${fld('اللغة الرسمية',sel('lg_off',[['ar','العربية (اللغة الرسمية المعتمدة)'],['en','English']],L.official||'ar'))}
    ${fld('لهجة/منطقة الإدخال الصوتي واللغة',sel('lg_loc',[['ar-YE','العربية — اليمن'],['ar-SA','العربية — السعودية'],['ar-EG','العربية — مصر'],['ar-AE','العربية — الإمارات'],['en-US','English — United States'],['en-GB','English — United Kingdom']],L.locale||'ar-YE'))}
    ${fld('البلد',sel('lg_cnt',['اليمن (YE)','السعودية (SA)','الإمارات (AE)','مصر (EG)','عُمان (OM)','الكويت (KW)','قطر (QA)','الأردن (JO)','الولايات المتحدة (US)','المملكة المتحدة (GB)','أخرى'],L.country||'اليمن (YE)'))}
   </div>
   <button class="btn orange" style="margin-top:10px" onclick="saveLang()">💾 حفظ إعدادات اللغة والبلد</button></div>`;
 }

 if(STAB==='voice'){
  b=`<div class="card"><h4 class="sech">إعدادات الصوت وإشعارات كميات المخازن</h4>
   <div class="chk3">
    <label><input type="checkbox" id="vc_en" ${VC.enabled!==false?'checked':''}> تفعيل الإدخال بالصوت (ميكروفون)</label>
    <label><input type="checkbox" id="vc_sp" ${VC.autoSpeak!==false?'checked':''}> تفعيل النطق الصوتي للتأكيد والتنبيهات</label>
    <label><input type="checkbox" id="vc_stk" ${VC.stockAlertEnabled!==false?'checked':''}> إرسال إشعار صوتي بالكمية المتوفرة في المخازن</label>
    <label><input type="checkbox" id="vc_chk" ${VC.speakOnStockCheck!==false?'checked':''}> نطق الكميات المتوفرة بعد كل عملية مخزنية/فاتورة</label>
   </div>
   <div class="grid3" style="margin-top:10px">
    ${fld('حد التنبيه المنخفض للمخزون',numInp('vc_thr',VC.stockThreshold??5))}
    ${fld('لغة الصوت',sel('vc_lng',[['ar-YE','العربية (اليمن)'],['ar-SA','العربية (الخليج)'],['ar-EG','العربية (مصر)'],['en-US','English']],VC.lang||'ar-YE'))}
    <div class="fld"><label>&nbsp;</label><button type="button" class="btn gold" onclick="checkStockVoiceAlert(null,null)">🔊 تجربة إشعار صوتي للمخزون الآن</button></div>
   </div>
   <button class="btn orange" style="margin-top:12px" onclick="saveVoice()">💾 حفظ إعدادات الصوت والمخازن</button></div>`;
 }

 if(STAB==='notif'){
  b=`<div class="card"><div class="grid2">
   ${fld('مقدمة الرسالة',inp('n_in',N.intro))}${fld('خاتمة الرسالة',inp('n_out',N.outro))}
   ${fld('كلمة الرصيد المدين',inp('n_owe',N.owe))}${fld('كلمة الرصيد الدائن',inp('n_hav',N.have))}
   ${fld('وضع الإرسال الافتراضي',sel('n_mode',[['text_only','كتابة فقط'],['img_only','صورة فقط'],['img_text','صورة مع الكتابة'],['pdf_only','ملف PDF فقط'],['pdf_text','ملف PDF مع الكتابة']],N.sendMode==='both'?'img_text':N.sendMode))}
   ${fld('صيغة الصورة',sel('n_it',['PNG','JPG'],N.imgType))}
  </div><div class="chk3">
   <label><input type="checkbox" id="n_io" ${N.showIO?'checked':''}> مقدمة وخاتمة</label>
   <label><input type="checkbox" id="n_at" ${N.attach?'checked':''}> إرفاق مستند</label>
   <label><input type="checkbox" id="n_dt" ${N.details?'checked':''}> تفاصيل العملية</label>
   <label><input type="checkbox" id="n_da" ${N.date?'checked':''}> التاريخ</label>
   <label><input type="checkbox" id="n_wa" ${N.wa?'checked':''}> واتساب</label>
   <label><input type="checkbox" id="n_sm" ${N.sms?'checked':''}> رسائل نصية</label>
   <label><input type="checkbox" id="n_tg" ${N.tg?'checked':''}> تيليجرام</label>
  </div><button class="btn orange" style="margin-top:10px" onclick="saveNotif()">💾 حفظ الإشعارات</button></div>`;
 }

 if(STAB==='backup'){
  b=`<div class="card">
   <div class="note">يمكنك تحديد الإيميل / الجيميل للنسخ الاحتياطي والاسترجاع، وتصدير ملف النسخة الاحتياطية لإرساله أو حفظه في جوجل درايف / البريد الإلكتروني، كما يتم ترحيل الأرصدة تلقائياً عند توفر الإنترنت.</div>
   <div class="grid2">
    ${fld('إيميل / جيميل النسخ الاحتياطي والاسترجاع',inp('b_gm',B.gmail,'type="email" dir="ltr" placeholder="example@gmail.com"'))}
    ${fld('مجلد جوجل درايف / المسار',inp('b_df',B.driveFolder,'dir="ltr"'))}
    ${fld('مجلد الحفظ المحلي',inp('b_fd',B.folder,'dir="ltr"'))}
    ${fld('وقت الحفظ التلقائي',`<input type="time" id="b_tm" value="${B.time}">`)}
   </div>
   <div class="chk3">
    <label><input type="checkbox" id="b_dl" ${B.daily?'checked':''}> حفظ يومي</label>
    <label><input type="checkbox" id="b_na" ${B.notifyAdd?'checked':''}> إشعار عند الحفظ</label>
    <label><input type="checkbox" id="b_sync" ${B.autoSyncOnline!==false?'checked':''}> ترحيل الأرصدة ومزامنتها تلقائياً عند توفر الإنترنت</label>
   </div>
   <div class="actions">
    <button class="btn orange" onclick="saveBackup()">💾 حفظ الإعدادات</button>
    <button class="btn gold" onclick="backupDb()">⬇️ تحميل نسخة احتياطية الآن</button>
    <button class="btn gold" onclick="go('gdrive')">☁️ حفظ وإرسال عبر الإيميل / درايف</button>
    <button class="btn" onclick="go('restore')">♻️ استرجاع نسخة احتياطية</button>
   </div></div>`;
 }

 if(STAB==='security'){
  b=`<div class="card"><label class="chk"><input type="checkbox" id="s_en" ${S.security.enabled?'checked':''}> تفعيل قفل التطبيق بكلمة سر</label>
   <div class="grid2">${fld('كلمة السر الجديدة (اتركه فارغاً للإبقاء على الحالية)',`<input type="password" id="s_pw" placeholder="••••">`)}</div>
   <button class="btn orange" style="margin-top:10px" onclick="saveSec()">💾 حفظ الأمان</button></div>`;
 }


 if(STAB==='users'){
  const users=Array.isArray(S.users)?S.users:[];
  b=`<div class="card">
   <h4 class="sech">إدارة المستخدمين</h4>
   <div class="note">تُحفظ قائمة المستخدمين محلياً داخل قاعدة بيانات هذا الجهاز. هذه القائمة لا تُعد نظام دخول آمناً أو صلاحيات مُلزمة على الأجهزة المتعددة؛ يلزم خادم مركزي ومصادقة من جهة الخادم لتطبيق الصلاحيات فعلياً.</div>
   <div class="grid3">
    ${fld('اسم المستخدم',`<input id="usr_name" placeholder="مثال: المحاسب أحمد">`)}
    ${fld('الدور',sel('usr_role',[['manager','مدير عام'],['executive','مدير تنفيذي'],['accountant','محاسب'],['viewer','مشاهد']], 'accountant'))}
    ${fld('رقم/رمز تعريفي',`<input id="usr_code" placeholder="اختياري">`)}
   </div>
   <div class="chk3">
    <label><input type="checkbox" id="usr_acc" checked> الحسابات</label>
    <label><input type="checkbox" id="usr_docs" checked> الفواتير والسندات والقيود</label>
    <label><input type="checkbox" id="usr_stock" checked> المخزون والأصناف</label>
    <label><input type="checkbox" id="usr_reports" checked> التقارير</label>
    <label><input type="checkbox" id="usr_settings"> الإعدادات</label>
    <label><input type="checkbox" id="usr_backup"> النسخ والاسترجاع</label>
   </div>
   <button class="btn orange" style="margin-top:10px" onclick="addLocalUser()">＋ إضافة المستخدم</button>
   <h4 class="sech" style="margin-top:18px">المستخدمون المسجلون</h4>
   ${tbl(['المستخدم','الدور','الرمز','الصلاحيات',''],users.map((u,i)=>[
    esc(u.name),({manager:'مدير عام',executive:'مدير تنفيذي',accountant:'محاسب',viewer:'مشاهد'}[u.role]||u.role),
    esc(u.code||'—'),
    Object.entries(u.permissions||{}).filter(x=>x[1]).map(x=>({accounts:'الحسابات',docs:'المستندات',stock:'المخزون',reports:'التقارير',settings:'الإعدادات',backup:'النسخ'}[x[0]])).join('، ')||'لا توجد',
    `<button class="tb close" onclick="removeLocalUser(${i})">حذف</button>`
   ]))}
  </div>`;
 }

 if(STAB==='other'){
  b=`<div class="card"><div class="grid3">
   ${fld('الصندوق الافتراضي',sel('o_cs',DB.accounts.filter(a=>['cash','bank'].includes(a.group)).map(a=>[a.id,a.name]),OT.defaultCash))}
  </div><div class="chk3">
   <label><input type="checkbox" id="o_ed" ${OT.editDate?'checked':''}> السماح بتعديل التاريخ عند إنشاء مستند</label>
   <label><input type="checkbox" id="o_up" ${OT.updatePrice?'checked':''}> تحديث سعر الصنف تلقائياً من الفواتير</label>
  </div><button class="btn orange" style="margin-top:10px" onclick="saveOther()">💾 حفظ</button></div>`;
 }

 return{title:'⚙️ الإعدادات العامة',html:tabs+b};
}

function prevSetImg(fileId,valId){
 const f=$('#'+fileId)?.files?.[0];if(!f)return;
 shrinkImage(f,900,.7).then(d=>{
  $('#'+valId).value=d;
  const pv=$('#'+valId.replace('_v','_pv'));
  if(pv){pv.src=d;pv.style.display='block'}
 });
}
function savePersonal(){
 const P=DB.settings.personal;
 P.name=V('p_name').trim()||P.name;
 P.programmer=V('p_prog').trim()||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره';
 P.address=V('p_addr').trim();P.phone=V('p_phone').trim();
 P.enName=V('p_en').trim();P.enAddress=V('p_ena').trim();
 P.logo=V('p_logo_v').trim()||'QWAIRAH_SOFT.png';
 P.signature=V('p_sig_v').trim();
 P.authModel=V('p_auth');
 commit();applyAppearance();toast('تم حفظ البيانات ✔','ok');render();
}
function moveTile(key,dir){
 const u=DB.settings.ui;
 const arr=[...(u.tileOrder||HOME_TILE_DEFS.map(x=>x[0])),...HOME_TILE_DEFS.map(x=>x[0])].filter((v,i,a)=>a.indexOf(v)===i);
 const idx=arr.indexOf(key);if(idx<0)return;
 const nIdx=idx+dir;if(nIdx<0||nIdx>=arr.length)return;
 const tmp=arr[idx];arr[idx]=arr[nIdx];arr[nIdx]=tmp;
 u.tileOrder=arr;commit();render();
}
function saveIcons(){
 const u=DB.settings.ui;
 u.iconStyle=V('u_ic_style')||'orb';
 u.uiFont=Math.max(12,Math.min(22,N('u_font')||15));
 u.showBottomSocials=V('u_soc')==='1';
 u.showTopHome=$('#u_top_home').checked;
 u.showTopAlerts=$('#u_top_alerts').checked;
 u.showTopTutorial=$('#u_top_tut').checked;
 u.showTopShare=$('#u_top_sh').checked;
 u.showProgrammerFooter=$('#u_prog_ft').checked;
 const hidden=[];
 $$('.tile-vis').forEach(cb=>{if(!cb.checked)hidden.push(cb.dataset.k)});
 u.hiddenTiles=hidden;
 commit();applyAppearance();toast('تم حفظ إعدادات الأيقونات ✔','ok');render();
}
function resetIcons(){
 DB.settings.ui=defSettings().ui;
 commit();applyAppearance();toast('تمت استعادة الإعدادات الافتراضية للأيقونات','ok');render();
}
function saveButtons(){
 const u=DB.settings.ui;
 u.btnStyle=V('u_btn_style');
 u.btnSize=V('u_btn_size');
 DB.settings.print.docShape=V('pr_shape');
 DB.settings.other.showAccountBottomBar=$('#ot_acc_bar').checked;
 DB.settings.other.showTime=$('#ot_sh_time').checked;
 commit();applyAppearance();toast('تم حفظ إعدادات الأزرار ✔','ok');render();
}
function saveDocsSettings(){
 const PR=DB.settings.print,OT=DB.settings.other;
 PR.invFont=N('pr_if')||16;PR.vchFont=N('pr_vf')||16;PR.stmtFont=N('pr_sf')||15;PR.excFont=N('pr_ef')||15;
 OT.invCreateFont=N('ot_icf')||15;OT.vchCreateFont=N('ot_vcf')||15;
 PR.debitLabel=V('pr_dl').trim()||'مدين';PR.creditLabel=V('pr_cl').trim()||'دائن';
 PR.topLines=Math.max(0,Math.round(N('pr_top')));
 PR.invNote=V('pr_in');PR.vchNote=V('pr_vn');PR.jrnNote=V('pr_jn');PR.excNote=V('pr_en');PR.stmtNote=V('pr_sn');
 PR.showData=$('#pr_sd').checked;PR.eInvoice=$('#pr_ei').checked;PR.asc=$('#pr_asc').checked;PR.allCur=$('#pr_ac').checked;
 PR.separateCurInStatement=$('#pr_sep').checked;PR.balUnderVoucher=$('#pr_bu').checked;PR.tafqeet=$('#pr_tf').checked;
 PR.hideDocCol=$('#pr_hd').checked;PR.totalOps=$('#pr_to').checked;PR.showSig=$('#pr_sg').checked;
 OT.emptyInputsOnNew=$('#ot_empty').checked;OT.autoPrice=$('#ot_auto_p').checked;
 OT.autoShowPriceInInv=$('#ot_show_pr').checked;OT.autoShowCountInInv=$('#ot_show_ct').checked;OT.autoShowAmountInInv=$('#ot_show_am').checked;
 commit();toast('تم حفظ إعدادات الفواتير والسندات والقيود والحسابات ✔','ok');render();
}
function saveLang(){
 DB.settings.lang={
  official:V('lg_off')||'ar',
  locale:V('lg_loc')||'ar-YE',
  country:V('lg_cnt')||'اليمن (YE)'
 };
 DB.settings.voice.lang=DB.settings.lang.locale;
 commit();toast('تم حفظ اللغة والبلد (العربية هي اللغة الرسمية) ✔','ok');render();
}
function saveVoice(){
 DB.settings.voice={
  enabled:$('#vc_en').checked,
  autoSpeak:$('#vc_sp').checked,
  stockAlertEnabled:$('#vc_stk').checked,
  speakOnStockCheck:$('#vc_chk').checked,
  stockThreshold:Math.max(0,N('vc_thr')||0),
  lang:V('vc_lng')||'ar-YE'
 };
 commit();toast('تم حفظ إعدادات الصوت والمخازن ✔','ok');render();
}
function saveNotif(){
 Object.assign(DB.settings.notif,{
  intro:V('n_in'),outro:V('n_out'),owe:V('n_owe'),have:V('n_hav'),
  sendMode:V('n_mode'),imgType:V('n_it'),
  showIO:$('#n_io').checked,attach:$('#n_at').checked,details:$('#n_dt').checked,date:$('#n_da').checked,
  wa:$('#n_wa').checked,sms:$('#n_sm').checked,tg:$('#n_tg').checked
 });
 commit();toast('تم حفظ إعدادات الإشعارات ✔','ok');render();
}
function saveBackup(){
 Object.assign(DB.settings.backup,{
  gmail:V('b_gm').trim(),driveFolder:V('b_df').trim(),folder:V('b_fd').trim(),
  time:V('b_tm'),daily:$('#b_dl').checked,notifyAdd:$('#b_na').checked,
  autoSyncOnline:$('#b_sync').checked
 });
 commit();toast('تم حفظ إعدادات النسخ الاحتياطي والمزامنة ✔','ok');render();
}
function saveSec(){
 const pw=V('s_pw');
 DB.settings.security={enabled:$('#s_en').checked,pwHash:pw?sha256('qs|'+pw):DB.settings.security.pwHash};
 commit();toast('تم حفظ إعدادات الأمان ✔','ok');render();
}
function saveOther(){
 Object.assign(DB.settings.other,{
  defaultCash:V('o_cs'),editDate:$('#o_ed').checked,updatePrice:$('#o_up').checked
 });
 commit();toast('تم حفظ الإعدادات ✔','ok');render();
}

/* ---------- النسخ الاحتياطي، الإيميل / جوجل درايف، الاسترجاع، المشاركة، التعليمي ---------- */
const dbPayload=(includeSnap=true)=>{
 const copy=JSON.parse(JSON.stringify(DB));
 if(!includeSnap)copy.meta.lastSnap='';
 return JSON.stringify(copy,null,2);
};
function backupDb(){
 const blob=new Blob([dbPayload()],{type:'application/json;charset=utf-8'});
 const fn=`qwairah_soft_${today()}_${nowTime().replace(':','-')}.json`;
 downloadBlob(blob,fn);
 DB.meta.lastBackup=today()+' '+nowTime();commit();
 if(DB.settings.backup.notifyAdd)toast('تم تحميل النسخة الاحتياطية: '+fn+' — يمكنك إرسالها إلى الإيميل أو جوجل درايف','ok');
}

PAGES.gdrive=()=>{
 const b=DB.settings.backup;
 return{title:'☁️ حفظ في جوجل / الإيميل',html:`<div class="card">
  <div class="note">حدد بريدك، ثم حمّل النسخة وأرفقها يدوياً في Gmail أو Google Drive. لا يستطيع ملف HTML وحده الدخول إلى حساب Gmail أو قراءة المرفقات تلقائياً؛ ذلك يتطلب ربط OAuth وخادماً آمناً.</div>
  <div class="grid2">
   ${fld('إيميل / جيميل النسخ الاحتياطي والاسترجاع',`<div class="plus">${inp('gd_email',b.gmail||'','type="email" dir="ltr" placeholder="yourname@gmail.com"')}<button type="button" class="btn gold sq" onclick="quickSaveBackupEmail()">حفظ الإيميل</button></div>`)}
   ${fld('اسم مجلد النسخ في جوجل درايف',inp('gd_folder',b.driveFolder||'QwairahSoft_Backup','dir="ltr"'))}
  </div>
  <div class="actions">
   <button class="btn orange" onclick="backupDb()">⬇️ 1. تحميل ملف النسخة الاحتياطية</button>
   <button class="btn gold" onclick="openGmailBackup()">✉️ 2. فتح Gmail لإرفاق النسخة يدوياً</button>
   <a class="btn gold" target="_blank" rel="noopener" href="https://drive.google.com/drive/my-drive">☁️ 3. فتح Google Drive</a>
  </div>
  <div class="muted" style="font-size:12.5px">آخر حفظ محلي: ${DB.meta.lastBackup||'—'} | آخر حفظ محلي: ${b.lastSyncAt||'—'}</div>
 </div>`}};

function quickSaveBackupEmail(){
 DB.settings.backup.gmail=V('gd_email').trim();
 DB.settings.backup.driveFolder=V('gd_folder').trim()||'QwairahSoft_Backup';
 commit();toast('تم حفظ إيميل النسخ الاحتياطي والاسترجاع ✔','ok');
}
function openGmailBackup(){
 const em=V('gd_email').trim()||DB.settings.backup.gmail||'';
 const subj=encodeURIComponent(`نسخة احتياطية قـويــره سوفت (${today()})`);
 const body=encodeURIComponent(`مرحباً،\nهذه نسخة احتياطية من نظام قـويــره سوفت بتاريخ ${today()} ${nowTime()}.\nيرجى إرفاق ملف النسخة الاحتياطية (.json) المحمّل من النظام.\n\n${DB.settings.personal.programmer}`);
 window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(em)}&su=${subj}&body=${body}`,'_blank');
}

PAGES.restore=()=>{
 const b=DB.settings.backup;
 return{title:'♻️ استرجاع نسخة احتياطية',html:`<div class="card">
  <div class="note">الاسترجاع الحالي يدعم ملفات النسخ المصدّرة من قويره سوفت بصيغة JSON. فتح Gmail للبحث يتم يدوياً. استيراد قواعد SQLite من تطبيقات أخرى يحتاج تحديد مخطط قاعدة البيانات وبرنامج تحويل خاص بها.</div>
  <div class="grid2">
   ${fld('إيميل / جيميل الاسترجاع',`<div class="plus">${inp('rs_email',b.gmail||'','type="email" dir="ltr" placeholder="yourname@gmail.com"')}<button type="button" class="btn gold sq" onclick="openGmailSearchRestore()">🔍 فتح الجيميل</button></div>`)}
   ${fld('اختر ملف النسخة الاحتياطية (.json)',`<input type="file" id="rs_file" accept=".json,application/json">`)}
  </div>
  <div class="actions">
   <button class="btn orange big" onclick="restoreFromFile()">♻️ استرجاع النسخة الآن</button>
  </div>
 </div>`}};

function openGmailSearchRestore(){
 const em=V('rs_email').trim()||DB.settings.backup.gmail||'';
 if(em){DB.settings.backup.gmail=em;commit()}
 window.open(`https://mail.google.com/mail/u/0/#search/${encodeURIComponent('قـويــره سوفت نسخة احتياطية')}`,'_blank');
}

async function restoreFromFile(){
 const f=$('#rs_file')?.files?.[0];
 if(!f){toast('اختر ملف النسخة الاحتياطية أولاً','err');return}
 if(!await confirmBox('سيتم استبدال البيانات الحالية بمحتوى النسخة الاحتياطية. هل تريد المتابعة؟'))return;
 try{
  const txt=await readFile(f,'text');
  const parsed=JSON.parse(txt);
  if(!parsed||!Array.isArray(parsed.accounts)||!Array.isArray(parsed.entries))throw new Error('ملف نسخة احتياطية غير صالح');
  const oldDev=DB.meta.device;
  DB=parsed;
  if(!DB.meta.device)DB.meta.device=oldDev;
  migrate();ensureSystem();LEDGER_CACHE=null;
  await flush();
  applyAppearance();
  toast('تم استرجاع النسخة الاحتياطية بنجاح ✔','ok');
  goHome();
 }catch(e){toast('فشل الاسترجاع: '+e.message,'err')}
}

async function shareApp(){
 const txt=`قـويــره سوفت (QWAIRAH SOFT) — نظام الحسابات المالية المتكامل\n${DB.settings.personal.programmer}\nيوتيوب: https://www.youtube.com/@Qwairah\nتيليجرام: https://t.me/qwairah`;
 if(navigator.share){try{await navigator.share({title:'قـويــره سوفت',text:txt});return}catch(e){if(e.name==='AbortError')return}}
 await copyText(txt);toast('تم نسخ رابط ومعلومات التطبيق','ok');
}

PAGES.tutorial=()=>{
 return{title:'🎓 تعليم الاستخدام والبيانات التجريبية',html:`<div class="card">
  <h4 class="sech">المهندس والمبرمج المحاسبي</h4>
  <p style="line-height:1.9"><b>${esc(DB.settings.personal.programmer||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره')}</b></p>
  <p style="line-height:1.9">• اكتب جزءاً من اسم الحساب أو الصنف ليظهر لك فوراً للاختيار السريع أو الإضافة الفورية بزر (＋).<br>• استخدم زر الميكروفون (🎙️) للإدخال الصوتي في الحقول، وسيتم إشعارك صوتياً بكميات المخازن عند ضبط ذلك في الإعدادات.<br>• في كشف الحساب تظهر كل عملة برصيدها المنفصل دون تحويل إجباري للعملة الرسمية.</p>
  <div class="actions"><button class="btn orange" onclick="loadDemoData()">🧪 تحميل بيانات تجريبية</button><button class="btn" onclick="resetDemoData()">🗑️ تصفير البيانات</button></div>
 </div>`}};

function loadDemoData(){
 if(!DB.accounts.some(a=>a.name==='عميل أبو رهيب')){
  const c1=addAccount({name:'عميل أبو رهيب',group:'cust',phone:'+967735162242',address:'عدن',wa:true,tg:true});
  const s1=addAccount({name:'مورد الأفق التجاري',group:'supp',phone:'+967771096572',address:'عدن',wa:true});
  const it1=addItem({name:'ديزل ممتاز',unit:'لتر',buy:900,sell:1050,min:50});
  const it2=addItem({name:'زيت محرك 20W50',unit:'كرتون',buy:18000,sell:22000,min:5});
  saveOpening({acc:sys('cash'),cur:'YER',amount:500000,side:'dr',date:today()});
  saveInvoice({type:'purchase',isReturn:false,mode:'credit',date:today(),wh:'wh1',cur:'YER',rate:1,acc:s1.id,box:sys('cash'),lines:[{item:it1.id,name:it1.name,unit:it1.unit,factor:1,qty:200,price:900},{item:it2.id,name:it2.name,unit:it2.unit,factor:1,qty:10,price:18000}],discount:0,fees:0,paid:100000,notes:'شراء تجريبي'});
  saveInvoice({type:'sale',isReturn:false,mode:'credit',date:today(),wh:'wh1',cur:'YER',rate:1,acc:c1.id,box:sys('cash'),lines:[{item:it1.id,name:it1.name,unit:it1.unit,factor:1,qty:50,price:1050}],discount:0,fees:0,paid:20000,notes:'بيع تجريبي'});
  saveVoucher({type:'receipt',cur:'USD',rate:1600,box:sys('cash'),acc:c1.id,amount:100,date:today(),desc:'دفعة بالدولار'});
  toast('تم تحميل البيانات التجريبية بنجاح ✔','ok');render();
 }else toast('البيانات التجريبية محمّلة مسبقاً','info');
}
async function resetDemoData(){
 if(!await confirmBox('هل تريد تصفير جميع العمليات والحسابات غير الأساسية والبدء من جديد؟'))return;
 const dev=DB.meta.device,st=DB.settings;
 DB=newDB();DB.meta.device=dev;DB.settings=st;
 ensureSystem();LEDGER_CACHE=null;await flush();
 toast('تم تصفير البيانات بنجاح ✔','ok');render();
}

/* ============ التهيئة والتشغيل ============ */
function migrate(){
 const d=defSettings();
 DB.settings=DB.settings||{};
 DB.settings.personal={...d.personal,...(DB.settings.personal||{}),logo:DB.settings.personal?.logo||'QWAIRAH_SOFT.png'};
 DB.settings.print={...d.print,...(DB.settings.print||{})};
 DB.settings.security={...d.security,...(DB.settings.security||{})};
 DB.settings.backup={...d.backup,...(DB.settings.backup||{})};
 DB.settings.notif={...d.notif,...(DB.settings.notif||{})};
 DB.settings.ui={...d.ui,...(DB.settings.ui||{})};
 DB.settings.lang={...d.lang,...(DB.settings.lang||{})};
 DB.settings.voice={...d.voice,...(DB.settings.voice||{})};
 DB.settings.other={...d.other,...(DB.settings.other||{})};
 ['invoices','vouchers','journals','exchanges','stockOps','moves','entries','quotes','reminders','openings'].forEach(k=>{if(!Array.isArray(DB[k]))DB[k]=[]});
}
function goHome(){window.__jump=true;history.back()}

/* جسيمات خلفية هادئة */
(function initCanvas(){
 const c=$('#fx');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const x=c.getContext('2d');let w=0,h=0,ps=[];
 const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener('resize',rs);
 for(let i=0;i<26;i++)ps.push({x:Math.random()*w,y:Math.random()*h,r:1+Math.random()*2.2,vx:(Math.random()-.5)*.25,vy:-.15-Math.random()*.35,g:Math.random()<.5});
 const loop=()=>{x.clearRect(0,0,w,h);ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(p.y<0){p.y=h;p.x=Math.random()*w}if(p.x<0)p.x=w;if(p.x>w)p.x=0;
  x.beginPath();x.arc(p.x,p.y,p.r,0,Math.PI*2);x.fillStyle=p.g?'rgba(245,196,60,.45)':'rgba(61,220,151,.35)';x.fill()});requestAnimationFrame(loop)};
 loop();
})();

(async function boot(){
 await Store.open();
 DB=await Store.get('db')||newDB();
 migrate();ensureSystem();await flush(true);applyAppearance();
 history.replaceState({n:1},'');
 const enterApp=()=>{
  $('#splash').classList.add('out');
  setTimeout(()=>$('#splash').hidden=true,500);
  if(DB.settings.security.enabled){
   $('#lock').hidden=false;
   const tryUnlock=()=>{
    if(sha256('qs|'+V('lk_in'))===DB.settings.security.pwHash){$('#lock').hidden=true;$('#app').hidden=false;render();setTimeout(checkReminders,800)}
    else $('#lk_err').textContent='كلمة السر غير صحيحة';
   };
   $('#lk_btn').onclick=tryUnlock;
   $('#lk_in').onkeydown=e=>{if(e.key==='Enter')tryUnlock()};
  }else{
   $('#app').hidden=false;render();setTimeout(checkReminders,800);
  }
 };
 $('#sp_enter').onclick=enterApp;
 setTimeout(()=>{if(!$('#splash').hidden)enterApp()},1800);
})();
