/* ===== mod_ui.js — الشاشة الرئيسية بالصفوف الثلاثة، الترويسة، الشريط، الشريط السفلي، الملخص المالي، التعليم، الصندوق ===== */

/* [المفتاح، الأيقونة، الاسم، الوصف، الطبقة، الجهة] — الجهة: R=عمود اليمين، L=عمود اليسار */
const HOME_TILE_DEFS=[
 ['inv_pur','📦','المشتريات','فواتير شراء ومردودات',1,'R'],
 ['inv_sale','🛒','المبيعات','فواتير بيع ومردودات',1,'L'],
 ['vouchers','💵','سند قبض / صرف','سندات القبض والصرف',1,'R'],
 ['journals','📒','قيد يومي','من حساب إلى حساب',1,'L'],
 ['exchange','💱','مصارفة العملات','بين الصناديق والبنوك والعملاء',1,'R'],
 ['prod_order','⚙️','أمر إنتاج','بالصنف والكمية فقط',1,'L'],
 ['accounts','🏦','الحسابات','دليل الحسابات وكشوفاتها',1,'R'],
 ['factory','🏭','التصنيع','وصفات وأوامر إنتاج',1,'L'],
 ['simple_c','👥','العملاء (بسيط)','دفتر ديون مجاني ومستقل — يعمل بالصوت',1,'W'],
 ['items','🏷️','الأصناف','إدارة الأصناف والأسعار',2,'R'],
 ['currencies','🪙','العملات','عملات وأسعار الصرف',2,'L'],
 ['stock','📦','عمليات مخزنية','توريد، صرف، تحويل، جرد',2,'R'],
 ['entries','📑','قيود وحسابات','أرصدة افتتاحية وإقفال',2,'L'],
 ['reports','📊','التقارير','تقارير مالية ومخزنية',2,'R'],
 ['summary','🧮','المركز المالي السريع','نقدية • ديون • مخزون • ربح',2,'L'],
 ['grp_backup','🗄️','النسخ والاسترجاع','حفظ • جوجل • استرجاع',2,'R'],
 ['grp_quote','📋','عرض سعر وطلب شراء','مستندات غير محاسبية',2,'L'],
 ['grp_tools','🧠','الرقابة والذكاء','تدقيق • قوالب • تحليلات • صوت',2,'R'],
 ['tutorial','🎓','تعليم الاستخدام','فيديو • صوت • كتابة',2,'L']
];
const HOME_ROWS=[['inv_pur','inv_sale'],['vouchers','journals'],['exchange','prod_order'],['accounts','factory'],['simple_c'],['items','currencies'],['stock','entries'],['reports','summary'],['grp_backup','grp_quote'],['grp_tools','tutorial']];
const TILE_META=Object.fromEntries(HOME_TILE_DEFS.map(d=>[d[0],{tier:d[4],side:d[5]}]));

function tileActionFn(key){
 return {
  inv_sale:"go('invoices',{kind:'sale'})",inv_pur:"go('invoices',{kind:'purchase'})",exchange:"go('exchange')",
  vouchers:"go('vouchers')",journals:"go('journals')",accounts:"go('accounts')",stock:"go('stock')",entries:"go('entries')",
  items:"go('items')",currencies:"go('currencies')",reports:"go('reports')",summary:"go('summary')",settings:"go('settings')",
  prod_order:"go('prod_order')",grp_backup:"go('hub',{g:'grp_backup'})",grp_tools:"go('hub',{g:'grp_tools'})",grp_quote:"go('hub',{g:'grp_quote'})",tutorial:"go('tutorial')",simple_c:"go('simple',{t:'c'})",factory:"go('factory')",
 }[key]||"render()";
}
const isActive=()=>{const m=DB.meta;
 if(remoteOk())return true;
 if(!m.activated)return false;if(m.renewal&&m.renewal<today())return false;return m.actCode===makeActCode(m.device,m.renewal.replace(/-/g,''))};
function canOp(){const rb=remoteBlock();if(rb){showRemoteBlock(rb);return false}
 if(isActive())return true;if(DB.meta.ops<FREE_OPS)return true;showActivation(true);return false}

/* ---------- الشاشة الرئيسية ---------- */
function homeOrder(){
 const ui=DB.settings.ui||{};
 return [...(ui.tileOrder||[]),...HOME_TILE_DEFS.map(x=>x[0])].filter((v,i,a)=>a.indexOf(v)===i&&TILE_META[v]);
}
PAGES.home=()=>{
 const ui=DB.settings.ui||{};const hidden=new Set(ui.hiddenTiles||[]);
 const defs=Object.fromEntries(HOME_TILE_DEFS.map(d=>[d[0],d]));
 const nRem=DB.reminders.filter(r=>!r.done&&r.when<=today()+'T23:59').length;
 const tile=k=>{const d=defs[k];return `<button class="tile t${d[4]}${d[5]==='W'?' wide':''}" onclick="${tileActionFn(k)}" data-k="${k}"><span class="tic">${d[1]}</span><span class="tt">${d[2]}</span>${d[3]?`<small>${d[3]}</small>`:''}</button>`};
 const rows=HOME_ROWS.map(r=>r.filter(k=>!hidden.has(k)&&defs[k]));
 const sec=t=>{const rs=rows.filter(r=>r.length&&defs[r[0]][4]===t);return rs.length?`<section class="tier tier${t}">${rs.map(r=>r.map(tile).join('')).join('')}</section>`:''};
 return{html:`${nRem?`<button class="btn orange sm" style="margin:6px 0" onclick="go('alerts')">🔔 ${nRem} تنبيه مستحق</button>`:''}${sec(1)}${sec(2)}`};
};

/* ---------- صفحات المجموعات (أيقونة كبيرة تضم أيقونات) ---------- */
const HUBS={
 grp_backup:{title:'🗄️ النسخ والاسترجاع',items:[['💾','حفظ نسخة احتياطية','ملف كامل يُحفظ ويُشارك',"backupDb()"],['☁️','حفظ في جوجل','إرسال النسخة إلى بريدك/درايف',"go('gdrive')"],['♻️','استرجاع نسخة','من ملف .qsdb أو .json أو .db',"go('restore')"]]},
 grp_quote:{title:'📋 عروض الأسعار والطلبات',items:[['🧾','عرض سعر','مستند غير محاسبي للعميل',"ITAB='quote';go('items')"],['📝','طلب شراء','طلب للمورد دون قيد',"ITAB='request';go('items')"]]},
 grp_tools:{title:'🧠 الرقابة والذكاء',items:[['🕵️','سجل التدقيق','من نفّذ ومتى + سلة الاسترجاع',"go('audit')"],['⚡','قوالب سريعة','عمليات متكررة بلمسة',"go('presets')"],['📈','تحليلات ذكية','ABC • نفاد المخزون • التدفق',"go('analytics')"],['🎙️','المساعد الصوتي','نفّذ العمليات بصوتك',"voiceAssistant();setTimeout(voiceListen,250)"]]}
};
PAGES.hub=({g})=>{const H=HUBS[g];if(!H)return{title:'—',html:''};
 const t=(d)=>`<button class="tile t3 hubt" onclick="${d[3]}"><span class="tic">${d[0]}</span><span class="tt">${d[1]}</span><small>${d[2]}</small></button>`;
 const R=H.items.filter((_,i)=>i%2===0),L=H.items.filter((_,i)=>i%2===1);
 return{title:H.title,html:`<section class="tier tier3 hub"><div class="tcol">${R.map(t).join('')}</div><div class="tcol">${L.map(t).join('')}</div></section>`}};

/* ---------- المركز المالي السريع (أيقونة واحدة) ---------- */
PAGES.summary=()=>({title:'🧮 المركز المالي السريع',html:`${dash()}
 <div class="card"><div class="actions">
  <button class="btn orange" onclick="go('cashcount')">💰 عدّ الصندوق بالفئات</button>
  <button class="btn gold" onclick="lowStockModal()">⚠️ نواقص المخزون</button>
  <button class="btn" onclick="announceStockSummary(true)">🔊 نطق ملخص المخزون</button>
  <button class="btn" onclick="monthlyQueueModal(true)">📅 كشوف الحسابات الشهرية</button>
 </div></div>`,after:()=>{$$('.kv[data-count]').forEach(el=>{el.textContent=num(+el.dataset.count)})}});

/* ---------- عدّ الصندوق بالفئات ---------- */
const DENOMS={YER:[1000,500,200,100,50,20,10],SAR:[500,200,100,50,20,10,5,1],USD:[100,50,20,10,5,2,1],EUR:[500,200,100,50,20,10,5],AED:[1000,500,200,100,50,20,10,5],_:[1000,500,200,100,50,20,10,5,1]};
let CC={acc:'',cur:''};
PAGES.cashcount=()=>{
 const cash=DB.accounts.filter(a=>a.group==='cash');
 if(!CC.acc||!cash.some(a=>a.id===CC.acc))CC.acc=(cash[0]||{}).id||'';
 if(!CC.cur)CC.cur=baseCur();
 const dn=(DENOMS[CC.cur]||DENOMS._);
 const hist=(DB.cashCounts||[]).slice(-8).reverse();
 return{title:'💰 عدّ الصندوق بالفئات',html:`<div class="card"><div class="grid3">
  ${fld('الصندوق',sel('cc_acc',cash.map(a=>[a.id,a.name]),CC.acc,'onchange="CC.acc=this.value;render()"'))}
  ${fld('العملة',sel('cc_cur',curOpts(),CC.cur,'onchange="CC.cur=this.value;render()"'))}</div>
  ${tbl(['الفئة','العدد','المجموع'],dn.map(d=>[num(d,0),`<input class="cc_n" data-d="${d}" inputmode="numeric" oninput="ccCalc()" style="width:90px;text-align:center">`,`<span id="cc_s${d}">0</span>`]),{foot:[['الإجمالي المعدود','',`<b id="cc_tot">0</b>`],['رصيد النظام','',`<b id="cc_sys">${num(CC.acc?r2((balance(CC.acc,{cur:CC.cur}).cur[CC.cur]||{dr:0,cr:0}).dr-(balance(CC.acc,{cur:CC.cur}).cur[CC.cur]||{dr:0,cr:0}).cr):0)}</b>`],['الفرق','',`<b id="cc_diff">0</b>`]]})}
  <div class="actions"><button class="btn orange" onclick="ccSave()">💾 حفظ الجرد</button><button class="btn gold" onclick="speakText(document.getElementById('cc_diff').textContent==='0.00'?'الصندوق مطابق':'يوجد فرق في الصندوق '+document.getElementById('cc_diff').textContent,true)">🔊 نطق النتيجة</button></div></div>
  ${hist.length?`<div class="card"><h4 class="sech">آخر عمليات الجرد</h4>${tbl(['التاريخ','الصندوق','العملة','المعدود','النظام','الفرق'],hist.map(h=>[h.date,esc(accName(h.acc)),h.cur,num(h.counted),num(h.system),num(h.diff)]))}</div>`:''}`,after:ccCalc};
};
function ccCalc(){let t=0;$$('.cc_n').forEach(e=>{const n=parseFloat(fixNum(e.value))||0,d=+e.dataset.d;t+=n*d;const s=document.getElementById('cc_s'+d);if(s)s.textContent=num(n*d)});
 const sys=parseFloat(String(($('#cc_sys')||{}).textContent||'0').replace(/,/g,''))||0;
 $('#cc_tot').textContent=num(t);$('#cc_diff').textContent=num(r2(t-sys))}
function ccSave(){const t=parseFloat($('#cc_tot').textContent.replace(/,/g,''))||0,s=parseFloat($('#cc_sys').textContent.replace(/,/g,''))||0;
 DB.cashCounts=DB.cashCounts||[];
 const den={};$$('.cc_n').forEach(e=>{if(e.value)den[e.dataset.d]=parseFloat(fixNum(e.value))||0});
 DB.cashCounts.push({id:uid(),date:today(),time:nowTime(),acc:CC.acc,cur:CC.cur,den,counted:t,system:s,diff:r2(t-s),user:curUser().name});
 commit();toast('تم حفظ الجرد'+(r2(t-s)?' — يوجد فرق '+num(r2(t-s)):' — مطابق'),r2(t-s)?'err':'ok');render()}

/* ---------- كشوف الحسابات الشهرية التلقائية ---------- */
function monthlyDue(){
 const o=DB.settings.notif;if(!o.monthly)return false;
 const ym=today().slice(0,7),d=+today().slice(8,10);
 return (o.monthlyDay||1)<=d&&DB.meta.lastMonthly!==ym;
}
function monthlyTargets(){
 return DB.accounts.filter(a=>a.group==='cust'&&a.phone).map(a=>({a,b:balance(a.id)})).filter(x=>Object.keys(x.b.cur).some(k=>r2(x.b.cur[k].dr-x.b.cur[k].cr)!==0));
}
function monthlyQueueModal(manual){
 const t=monthlyTargets();
 if(!t.length){if(manual)toast('لا يوجد عملاء لديهم رصيد وجوال','info');return}
 window.__mq=t.map(x=>x.a.id);window.__mqi=0;
 modal({title:'📅 كشوف الحسابات الشهرية',wide:true,body:`<div class="note">سيتم تجهيز رسالة رصيد لكل عميل (${t.length}). اضغط «إرسال التالي» لفتح الرسالة في القناة المضبوطة (واتساب/رسالة/تيليجرام)، وكرّر حتى تنتهي القائمة.</div>
  ${tbl(['العميل','الجوال','الرصيد'],t.map(x=>[esc(x.a.name),esc(x.a.phone),accBalanceHtml(x.a.id)]))}`,
  buttons:[{label:'📨 إرسال التالي',cls:'btn orange',keep:true,fn:()=>{monthlyNext();return false}},{label:'تم — تسجيل الإرسال',cls:'btn gold',fn:()=>{DB.meta.lastMonthly=today().slice(0,7);commit()}},{label:'لاحقاً',cls:'btn'}]});
}
function monthlyNext(){
 const id=window.__mq&&window.__mq[window.__mqi];if(!id){toast('انتهت القائمة','ok');return}
 window.__mqi++;const a=getAcc(id),n=DB.settings.notif;
 const txt=noticeText(id,'كشف الحساب الشهري','رصيدكم كما في '+today());
 openChannel(n.tg?'tg':n.sms?'sms':'wa',a.phone,txt);
 toast(`(${window.__mqi}/${window.__mq.length}) ${a.name}`,'info');
}

/* ---------- الترويسة + الشريط + الشريط السفلي ---------- */
function applyAppearance(){
 const ui=DB?.settings?.ui||{};
 document.documentElement.style.setProperty('--base-fs',(ui.uiFont||15)+'px');
 const b=document.body;
 b.classList.toggle('shape-sharp',ui.btnStyle==='sharp'||DB?.settings?.print?.docShape==='sharp');
 b.classList.toggle('shape-pill',ui.btnStyle==='pill');
 ['orb','circle','square','flat'].forEach(s=>b.classList.toggle('ic-'+s,(ui.iconStyle||'orb')===s));
 ['compact','normal','large'].forEach(s=>b.classList.toggle('bs-'+s,(ui.btnSize||'normal')===s));
 b.classList.toggle('tshape-'+(ui.tileShape||'round'),true);
 ['round','square','circle'].filter(x=>x!==(ui.tileShape||'round')).forEach(x=>b.classList.remove('tshape-'+x));
 document.documentElement.style.setProperty('--tile-bg',ui.tileBg||'');
 const top=$('#top_actions');
 if(top){const map={settings:true,share:ui.showTopShare!==false,alerts:ui.showTopAlerts!==false};
  $$('button[data-act]',top).forEach(x=>x.hidden=map[x.dataset.act]===false);
  const ord=(ui.topOrder||['settings','share','alerts']);ord.forEach(k=>{const e=top.querySelector(`[data-act="${k}"]`);if(e)top.append(e)})}
 const bar=$('#bottombar');
 if(bar){bar.hidden=ui.showBottomSocials===false&&ui.showProgrammerFooter===false;
  const y=$('#bb_yt'),t=$('#bb_tg'),n=$('#bb_name');
  if(y)y.hidden=ui.showBottomSocials===false;if(t)t.hidden=ui.showBottomSocials===false;
  if(n){n.hidden=ui.showProgrammerFooter===false;n.textContent=DB?.settings?.personal?.programmer||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره'}}
 applyLogos();
 $$('[data-brand]').forEach(e=>{const n=brandName();if(e.textContent!==n)e.textContent=n});document.title=brandName();
}
function updateStrip(){const m=DB?.meta;if(!m)return;const el=$('#strip');if(!el)return;
 const on=navigator.onLine,u=curUser(),act=isActive();
 el.innerHTML=`<span class="pill ${on?'ok':''}" onclick="${on?"syncNow()":""}">${on?'🟢 متصل • مزامنة تلقائية':'⚫ بدون إنترنت'}</span>
 <span class="pill" onclick="switchUser()">👤 ${esc(u.name)}</span>
 <span class="pill">💱 ${baseCur()}</span>
 ${act?`<span class="pill ok">✔ مفعّل${m.renewal?' • '+m.renewal:''}</span>`:`<span class="pill warn">🧪 تجريبي ${m.ops}/${FREE_OPS}</span><button class="btn orange sm" onclick="showActivation(false)">🔑 تفعيل</button>`}`;
}

/* ---------- ترويسة الطباعة: عربي يمين • شعار وسط • إنجليزي يسار ---------- */
function printHeader(){
 const S=DB.settings,P=S.personal,PR=S.print;
 if(!(PR.showData&&PR.showHeaderBox))return '';
 const fs=(PR.hdrFont||0),st=fs?`font-size:${fs}px`:'';
 const lg=PR.hdrLogo===false?'':`<img src="${esc(logoSrc())}" alt="Logo" style="height:${PR.hdrLogoH||80}px">`;
 return `<div class="ph3" style="${st}"><div class="ar"><b>${esc(P.name)}</b><div>${esc(P.address||'')}</div><div class="ph" dir="ltr" style="all:unset;display:block;text-align:right">${esc((P.phones&&P.phones.length?P.phones:[P.phone,P.phone2].filter(Boolean)).join(' • '))}</div></div><div class="lg">${lg}</div><div class="en"><b>${esc(P.enName||'')}</b><div>${esc(P.enAddress||'')}</div>${(P.emails&&P.emails.length?P.emails:[P.email].filter(Boolean)).map(e=>`<div dir="ltr">${esc(e)}</div>`).join('')}</div></div>`;
}

/* ---------- أرقام الحسابات: عرض مرفقات الحساب ---------- */
function viewAccAttach(id,key){const a=getAcc(id);if(!a)return;openAttachment(a[key],a.name+'_'+key)}

/* ---------- صفحة التعليم المكتوب ---------- */
const TUT=[
 ['الشاشة الرئيسية',[
  ['🛒 المبيعات','تُنشئ فاتورة بيع (نقدية أو آجلة). اكتب جزءاً من اسم العميل أو الصنف فتظهر قائمة اقتراحات للاختيار. الكمية والسعر يبدآن فارغين. يُسجَّل القيد المحاسبي والمخزن تلقائياً ويمكن إرسال الفاتورة للعميل وطباعتها. أيقونة المردودات داخل نفس الصفحة.'],
  ['📦 المشتريات','فواتير شراء من الموردين ومردودات المشتريات، وتحدّث متوسط التكلفة تلقائياً.'],
  ['💱 مصارفة العملات','تحويل مبلغ من عملة إلى أخرى بين صندوق/بنك/عميل بسعر صرف تحدده أنت، ويظهر فرق الصرف تلقائياً.'],
  ['💵 سند قبض / صرف','سند قبض عند استلام مبلغ وسند صرف عند الدفع. يُحدد الحساب والعملة والمبلغ ويُنشأ القيد تلقائياً.'],
  ['📒 قيد يومي','قيد مزدوج حر من حساب إلى حساب (مدين = دائن) بأي عملة.'],
  ['🏦 الحسابات','دليل الحسابات: عملاء، موردون، صناديق، بنوك، مساهمون… بداخل كل حساب كشف الحساب بكل عملة على حدة دون تحويل لعملة أخرى.'],
  ['🏭 عمليات مخزنية','توريد، صرف، تحويل بين المخازن، تسوية، جرد.'],
  ['📑 قيود وحسابات','الأرصدة الافتتاحية والإقفال السنوي.'],
  ['🏷️ الأصناف','تعريف الأصناف والوحدات والأسعار والحد الأدنى للتنبيه والباركود.'],
  ['🪙 العملات','إضافة عملات وتحديد أسعار الصرف مقابل العملة الرسمية.'],
  ['📊 التقارير','ميزان المراجعة، قائمة الدخل، المركز المالي، حركة الصنف، أرصدة الحسابات وغيرها.'],
  ['🧮 المركز المالي السريع','الأيقونة الواحدة التي تجمع: النقدية والبنوك، مديونية العملاء، مستحقات الموردين، قيمة المخزون، مبيعات اليوم، صافي ربح الشهر.'],
  ['💾 حفظ نسخة احتياطية','يحفظ ملف .qsdb كاملاً ويشاركه (واتساب/درايف/ملفات).'],
  ['☁️ حفظ في جوجل','يجهّز رسالة بريد إلى الجيميل المسجل في الإعدادات مع النسخة، أو يرفعها عبر مشاركة الجهاز إلى Google Drive.'],
  ['♻️ استرجاع نسخة','يقبل ملف .qsdb أو .json، ويقبل أيضاً ملف قاعدة بيانات .db من تطبيقات محاسبية أخرى (حسب الصيغة المدعومة).'],
  ['🧾 عرض سعر / 📝 طلب شراء','مستندات غير محاسبية تُطبع وتُرسل ولا تؤثر على الأرصدة.']]],
 ['الشريط العلوي',[
  ['⚙️ الإعدادات','كل ضبط النظام. ','تبويبات: البيانات، الأيقونات، الأزرار، الفواتير، اللغات، الصوت، الإشعارات، النسخ، المستخدمين، المزامنة، الترويسة…'],
  ['📤 المشاركة','تشارك رابط التطبيق وقنواته.'],
  ['🔔 التنبيهات','التذكيرات المستحقة وتنبيهات المخزون.']]],
 ['الشريط الملوّن (الحالة)',[
  ['🟢 متصل','عند وجود إنترنت تُرفع التغييرات للمزامنة تلقائياً إن ضُبط خادم المزامنة. اضغط عليه للمزامنة الآن.'],
  ['👤 المستخدم','اضغط لتبديل المستخدم.'],
  ['💱 العملة','العملة الرسمية للنظام.'],
  ['🧪 تجريبي / ✔ مفعّل','النسخة التجريبية تعمل لـ 100 عملية ثم تتوقف حتى التفعيل. زر «تفعيل» يعرض رقم الجهاز لإرساله للمالك.']]],
 ['الحسابات',[
  ['إنشاء حساب','الاسم بالعربية والإنجليزية، اسم القريب، رقم الهوية/الجواز، صورة أو PDF للهوية، ملاحظات، اتفاقية مرفقة (اختيارية حسب الإعدادات). زر 📇 بجانب الجوال يفتح جهات الاتصال.'],
  ['كشف الحساب','يعرض كل عملة منفصلة بأرصدتها. أزرار واتساب/تيليجرام/رسالة نصية في أسفل الصفحة ترسل إلى رقم العميل مباشرة.'],
  ['الإشعارات','يُرسل نص فقط، أو صورة، أو صورة+نص، أو PDF، أو PDF+نص. النص يذهب مباشرة للرقم في واتساب؛ أما الصورة/PDF فتُفتح قائمة المشاركة لاختيار المحادثة (قيد من واتساب نفسه).']]],
 ['الأصناف والباركود',[
  ['الباركود','لكل صنف رمز باركود. يظهر على الفاتورة (Code128). زر 📷 المسح يستخدم الكاميرا إن كان الجهاز يدعمها، أو اكتب الرمز/استخدم قارئ باركود خارجي.'],
  ['حد التنبيه','يتم تنبيهك صوتياً وبرسالة عند وصول الكمية إلى الحد، ويمكن مراسلة الموردين والملّاك والمدراء.']]],
 ['الصوت',[
  ['الإدخال الصوتي','زر 🎙️ بجانب الحقول. في شاشة الدخول يمكنك نطق الرمز.'],
  ['المساعد الصوتي','قل «مبيعات»، «سند قبض»، «رصيد أحمد»، «كمية سكر»، «نواقص المخزون».'],
  ['إعدادات النطق','السرعة والنبرة والمستوى ولغة الصوت من الإعدادات ← الصوت.']]],
 ['المستخدمون والصلاحيات',[
  ['الأدوار','مالك، مساهم، مدير، مدير تنفيذي، محاسب، موظف، أمين مستودع، مشاهد — ولكل مستخدم رمز دخول وصلاحيات: إضافة، تعديل، حذف، طباعة، تقارير، إعدادات، مستخدمين، نسخ.']]],
 ['النسخ والاسترجاع',[
  ['النسخ التلقائي','نسخة محلية يومية في قاعدة الجهاز.'],
  ['الاسترجاع','من الرئيسية ← استرجاع نسخة، واختر «دمج» أو «استبدال».']]],
 ['التفعيل والترخيص',[
  ['تجريبي','100 عملية ثم يقفل.'],
  ['التفعيل','أرسل رقم الجهاز للمالك فيرسل كود تفعيل مرتبطاً بجهازك ومدته.'],
  ['ترخيص عن بُعد','إن ضُبط رابط status.json في الإعدادات ← المزامنة والترخيص، يتحقق التطبيق عند الاتصال.']]]
];
TUT.push(
 ['الأيقونات المجمّعة',[
  ['🗄️ النسخ والاسترجاع','أيقونة كبيرة تفتح صفحة فيها ثلاث أيقونات: حفظ نسخة احتياطية (ملف .qsdb كامل)، حفظ في جوجل (إرسالها لبريدك)، واسترجاع نسخة (من .qsdb أو .json أو قاعدة بيانات .db بخيار دمج أو استبدال). يُنصح بنسخة يومياً.'],
  ['📋 عروض الأسعار والطلبات','تضم «عرض سعر» للعميل و«طلب شراء» للمورد؛ مستندان للطباعة والإرسال فقط ولا يؤثران على القيود ولا المخزون.'],
  ['🧠 الرقابة والذكاء','تضم: سجل التدقيق (كل إضافة/تعديل/حذف مع المستخدم والوقت وتقييم المخاطرة وسلة استرجاع)، القوالب السريعة (أزرار عمليات متكررة تدخل فيها المبلغ فقط)، التحليلات الذكية (تصنيف العملاء ABC، توقع نفاد المخزون، توقع التدفق النقدي)، والمساعد الصوتي.']]],
 ['الصوت والأوامر الصوتية',[
  ['زر الميكروفون العائم','في الرئيسية. اضغطه وتحدث: «سجّل قبض خمسين ألف من أبو رهيب»، «بيع 3 سكر لأبو رهيب بسعر 150»، «كم باقي على صفوة»، «احسب لي 15 بسعر 3200 مع خصم 500». يعرض النظام مسودة وينطق ملخصها ويسألك «هل أعتمد؟»، فتقول «اعتمد» أو «إلغاء» أو «أعد»، وبعد الحفظ ينطق ما تم.'],
  ['الرد الصوتي','يُضبط من الإعدادات ← 🎨 التصميم والصوت وتبويب الصوت: اللغة والسرعة، ونطق الاسم والمبلغ عند الاختيار، وشرح كل عملية بعد حفظها لغير القارئين.']]],
 ['دفتر العملاء البسيط',[
  ['👥 العملاء (بسيط)','دفتر ديون مجاني ومستقل تماماً عن المحاسبة: أضف عميلاً ورقمه، وسجّل «عليه» أو «سداد» بأي عملة، وأرسل الكشف بواتساب. كل عملية أو تعديل يرسل رسالة للعميل. يعمل بالصوت: «سجل دين خمسمائة على أحمد».']]],
 ['التصنيع',[
  ['🏭 الوصفات','لكل منتج: المواد الخام وكمياتها + أجور وتكاليف للدفعة، ويحسب النظام التكلفة والهامش.'],
  ['⚙️ أمر الإنتاج','يخصم المواد الخام من المخزن ويُدخل المنتج التام بتكلفته ويسجّل قيداً متوازناً، ثم تبيعه بفاتورة مبيعات عادية.']]],
 ['التصميم والتوقيع',[
  ['🎨 التصميم والصوت','ألوان وزوايا وخطوط بطاقات الحسابات والآلة الحاسبة وخط النظام وتكبير المحتوى مع أنماط جاهزة.'],
  ['✍️ التوقيع والختم','وقّع بإصبعك مباشرة وولّد ختماً دائرياً أو مستطيلاً أو ارفع صورة ختم؛ يظهران في المستندات المطبوعة.'],
  ['📇 🧮 📷','أيقونة جهات الاتصال بجانب حقول الهاتف، والآلة الحاسبة بجانب حقول المبالغ، والكاميرا لتصوير المستندات وإرفاقها.']]]
);

PAGES.tutorial=()=>({title:'🎓 تعليم الاستخدام',html:`<div class="card"><h4 class="sech">🎬 شرح النظام بالفيديو والصوت والكتابة</h4>
 <div class="actions"><button class="btn orange big" onclick="p6Video(0)">🎬 الفيديو التعليمي (صور + شرح صوتي)</button><button class="btn gold big" onclick="p6ReadAll()">🎧 اسمع الشرح كاملاً</button><button class="btn big" onclick="p3Tour(0)">▶️ جولة داخل الشاشات الحقيقية</button></div>
 <div class="muted" style="font-size:12.5px">الشرح الصوتي بصوت جهازك (يحتاج صوتاً عربياً مثبتاً في الجهاز). الدليل المكتوب أدناه بكل أيقونة وزر وإعداد.</div></div>
 ${TUT.map(([sec,items],i)=>`<details class="sect" ${i===0?'open':''}><summary><b>${sec}</b> <button class="btn sm" onclick="event.preventDefault();event.stopPropagation();p6ReadSection(${i})">🔊</button></summary>${items.map(it=>`<div class="tutitem"><b>${it[0]}</b><div>${it.slice(1).join(' ')}</div></div>`).join('')}</details>`).join('')}
 <div class="card"><div class="actions"><button class="btn orange" onclick="loadDemoData()">🧪 تحميل بيانات تجريبية</button><button class="btn" onclick="resetDemoData()">🗑️ تصفير البيانات</button></div></div>`});

async function shareApp(){
 const txt=`قـويــره سوفت (QWAIRAH SOFT) — نظام الحسابات المالية المتكامل\nيوتيوب: https://www.youtube.com/@Qwairah\nتيليجرام: https://t.me/qwairah`;
 try{if(isNative){await nat('Share','share',{title:'قـويــره سوفت',text:txt,dialogTitle:'مشاركة'});return}
  if(navigator.share){await navigator.share({title:'قـويــره سوفت',text:txt});return}}catch(e){if(isCancel(e))return}
 await copyText(txt);toast('تم نسخ معلومات التطبيق','ok');
}

/* ---------- حفظ الإعدادات الموسّعة ---------- */
function savePersonal(){
 const P=DB.settings.personal;
 P.name=V('p_name').trim()||P.name;
  P.address=V('p_addr').trim();P.phones=V('p_phones').split(/\n/).map(x=>x.trim()).filter(Boolean);P.phone=P.phones[0]||'';P.phone2=P.phones[1]||'';P.emails=V('p_emails').split(/\n/).map(x=>x.trim()).filter(Boolean);P.email=P.emails[0]||'';
 P.enName=V('p_en').trim();P.enAddress=V('p_ena').trim();
 P.logo=V('p_logo_v').trim()||'QWAIRAH_SOFT.png';P.signature=V('p_sig_v').trim();P.authModel=V('p_auth');
 commit();applyAppearance();toast('تم حفظ البيانات ✔','ok');render();
}
function saveVoice(){
 const old=DB.settings.voice||{};
 DB.settings.voice=Object.assign({},old,{
  enabled:$('#vc_en').checked,autoSpeak:$('#vc_sp').checked,stockAlertEnabled:$('#vc_stk').checked,speakOnStockCheck:$('#vc_chk').checked,
  loginVoice:$('#vc_login').checked,replyOnSend:$('#vc_reply').checked,
  stockThreshold:Math.max(0,N('vc_thr')||0),lang:V('vc_lng')||'ar-YE',
  rate:Math.max(.5,Math.min(1.6,N('vc_rate')||.98)),pitch:Math.max(.5,Math.min(1.6,N('vc_pitch')||1)),volume:Math.max(0,Math.min(1,N('vc_vol')||1)),voiceName:V('vc_name')});
 commit();toast('تم حفظ إعدادات الصوت ✔','ok');render();
}
function saveHdr(){
 const P=DB.settings.personal,PR=DB.settings.print;
 P.email=V('h_email').trim();P.phone2=V('h_phone2').trim();
 PR.hdrFont=Math.max(0,Math.min(24,N('h_font')||0));PR.hdrLogo=V('h_logo')==='1';PR.hdrLogoH=Math.max(30,Math.min(160,N('h_logoh')||80));
 PR.showHeaderBox=V('h_show')==='1';
 commit();toast('تم حفظ إعدادات الترويسة ✔','ok');render();
}
function saveLook(){
 const u=DB.settings.ui;
 u.iconStyle=V('l_ic');u.btnStyle=V('l_btn');u.btnSize=V('l_bsz');u.tileShape=V('l_tsh');u.tileBg=V('l_tbg');
 u.uiFont=Math.max(12,Math.min(22,N('l_font')||15));
 u.showBottomSocials=V('l_soc')==='1';u.showProgrammerFooter=V('l_prog')==='1';u.showTopShare=V('l_sh')==='1';u.showTopAlerts=V('l_al')==='1';
 u.topOrder=[V('l_o1'),V('l_o2'),V('l_o3')].filter((v,i,a)=>v&&a.indexOf(v)===i);
 ['settings','share','alerts'].forEach(k=>{if(!u.topOrder.includes(k))u.topOrder.push(k)});
 commit();applyAppearance();toast('تم الحفظ ✔','ok');render();
}
function saveMonthly(){
 const n=DB.settings.notif;n.monthly=V('m_on')==='1';n.monthlyDay=Math.max(1,Math.min(28,N('m_day')||1));
 const o=DB.settings.other;o.statusUrl=V('m_url').trim();o.attachAcc=V('m_att')==='1';
 commit();toast('تم الحفظ ✔','ok');render();
}
function extraTabHtml(k){
 const S=DB.settings,P=S.personal,PR=S.print,U=S.ui,VC=voiceCfg(),N_=S.notif,OT=S.other;
 if(k==='users'||k==='security')return usersTabHtml();
 if(k==='voice')return `<div class="card"><h4 class="sech">إعدادات الصوت والمخازن</h4>
  <div class="chk3">
   <label><input type="checkbox" id="vc_en" ${VC.enabled!==false?'checked':''}> تفعيل الإدخال بالصوت</label>
   <label><input type="checkbox" id="vc_sp" ${VC.autoSpeak!==false?'checked':''}> النطق الصوتي للتأكيد والتنبيهات</label>
   <label><input type="checkbox" id="vc_reply" ${VC.replyOnSend!==false?'checked':''}> رد صوتي بعد كل إدخال صوتي</label>
   <label><input type="checkbox" id="vc_login" ${VC.loginVoice!==false?'checked':''}> الدخول بالصوت (زر الميكروفون في شاشة الدخول)</label>
   <label><input type="checkbox" id="vc_stk" ${VC.stockAlertEnabled!==false?'checked':''}> تنبيه صوتي بكميات المخازن</label>
   <label><input type="checkbox" id="vc_chk" ${VC.speakOnStockCheck!==false?'checked':''}> نطق ملخص المخزون عند فتح التطبيق</label>
  </div>
  <div class="grid3" style="margin-top:10px">
   ${fld('حد التنبيه العام للمخزون',numInp('vc_thr',VC.stockThreshold??5))}
   ${fld('لغة الصوت',sel('vc_lng',[['ar-YE','العربية (اليمن)'],['ar-SA','العربية (السعودية)'],['ar-EG','العربية (مصر)'],['ar-AE','العربية (الإمارات)'],['en-US','English'],['fr-FR','Français'],['tr-TR','Türkçe'],['ur-PK','اردو'],['fa-IR','فارسی']],VC.lang))}
   ${fld('اسم الصوت (اختياري)',inp('vc_name',VC.voiceName||''))}
   ${fld('السرعة (0.5–1.6)',numInp('vc_rate',VC.rate))}${fld('النبرة (0.5–1.6)',numInp('vc_pitch',VC.pitch))}${fld('مستوى الصوت (0–1)',numInp('vc_vol',VC.volume))}
  </div>
  <div class="actions" style="margin-top:12px"><button class="btn orange" onclick="saveVoice()">💾 حفظ</button><button class="btn gold" onclick="speakText('مرحباً بك في قويره سوفت',true)">🔊 تجربة الصوت</button><button class="btn" onclick="voiceAssistant()">🎙️ المساعد الصوتي</button><button class="btn" onclick="lowStockModal()">⚠️ نواقص المخزون</button></div></div>`;
 if(k==='hdr')return `<div class="card"><h4 class="sech">ترويسة الطباعة (يمين: عربي • وسط: الشعار • يسار: إنجليزي)</h4>
  <div class="grid3">
   ${fld('البريد الإلكتروني (يظهر يسار الترويسة)',inp('h_email',P.email||'','dir="ltr" type="email"'))}
   ${fld('جوال إضافي',inp('h_phone2',P.phone2||'','dir="ltr"'))}
   ${fld('إظهار الترويسة',sel('h_show',[['1','نعم'],['0','لا']],PR.showHeaderBox!==false?'1':'0'))}
   ${fld('حجم خط الترويسة (0 = تلقائي)',numInp('h_font',PR.hdrFont||''))}
   ${fld('إظهار الشعار',sel('h_logo',[['1','نعم'],['0','لا']],PR.hdrLogo!==false?'1':'0'))}
   ${fld('ارتفاع الشعار',numInp('h_logoh',PR.hdrLogoH||80))}
  </div><div class="note">الاسم والعنوان والجوال بالعربية والإنجليزية من تبويب «البيانات الشخصية». شكل الفواتير وخطوطها من تبويب «الفواتير والسندات».</div>
  <div class="actions"><button class="btn orange" onclick="saveHdr()">💾 حفظ</button></div></div>`;
 if(k==='look')return `<div class="card"><h4 class="sech">شكل الأيقونات والأزرار والشريط العلوي</h4>
  <div class="grid3">
   ${fld('شكل الأيقونات',sel('l_ic',[['orb','دائري متوهج'],['circle','دائري'],['square','مربع'],['flat','مسطح']],U.iconStyle||'orb'))}
   ${fld('شكل المربعات الرئيسية',sel('l_tsh',[['round','مستدير'],['square','حاد'],['circle','بيضاوي']],U.tileShape||'round'))}
   ${fld('خلفية المربعات',sel('l_tbg',[['','افتراضي (أخضر)'],['linear-gradient(145deg,#0a4a2b,#05301c)','أخضر غامق'],['linear-gradient(145deg,#12306b,#0a1c44)','أزرق'],['linear-gradient(145deg,#5a2a0a,#341603)','بني'],['linear-gradient(145deg,#2a2a2a,#111)','أسود']],U.tileBg||''))}
   ${fld('نمط الأزرار',sel('l_btn',[['gold','ذهبي'],['orange','برتقالي'],['green','أخضر'],['pill','كبسولة'],['sharp','حاد']],U.btnStyle||'gold'))}
   ${fld('حجم الأزرار',sel('l_bsz',[['compact','صغير'],['normal','عادي'],['large','كبير']],U.btnSize||'normal'))}
   ${fld('حجم خط الواجهة',numInp('l_font',U.uiFont||15))}
   ${fld('ترتيب الأزرار العلوية: الأول',sel('l_o1',[['settings','الإعدادات'],['share','المشاركة'],['alerts','التنبيهات']],(U.topOrder||[])[0]||'settings'))}
   ${fld('الثاني',sel('l_o2',[['settings','الإعدادات'],['share','المشاركة'],['alerts','التنبيهات']],(U.topOrder||[])[1]||'share'))}
   ${fld('الثالث',sel('l_o3',[['settings','الإعدادات'],['share','المشاركة'],['alerts','التنبيهات']],(U.topOrder||[])[2]||'alerts'))}
   ${fld('زر المشاركة',sel('l_sh',[['1','إظهار'],['0','إخفاء']],U.showTopShare!==false?'1':'0'))}
   ${fld('زر التنبيهات',sel('l_al',[['1','إظهار'],['0','إخفاء']],U.showTopAlerts!==false?'1':'0'))}
   ${fld('يوتيوب/تيليجرام بالأسفل',sel('l_soc',[['1','إظهار'],['0','إخفاء']],U.showBottomSocials!==false?'1':'0'))}
   ${fld('اسم المبرمج بالأسفل',sel('l_prog',[['1','إظهار'],['0','إخفاء']],U.showProgrammerFooter!==false?'1':'0'))}
  </div><div class="actions"><button class="btn orange" onclick="saveLook()">💾 حفظ</button></div>
  <div class="note">لإخفاء أيقونة من الشاشة الرئيسية أو تغيير ترتيبها استخدم تبويب «الأيقونات والترتيب».</div></div>`;
 if(k==='monthly')return `<div class="card"><h4 class="sech">كشوف شهرية وربط الترخيص</h4>
  <div class="grid3">
   ${fld('إرسال رصيد العملاء شهرياً',sel('m_on',[['0','معطّل'],['1','مفعّل (يُنبّه التطبيق عند فتحه)']],N_.monthly?'1':'0'))}
   ${fld('يوم الشهر (1–28)',numInp('m_day',N_.monthlyDay||1))}
   ${fld('مرفقات الحساب (هوية/اتفاقية)',sel('m_att',[['1','إظهار'],['0','إخفاء']],OT.attachAcc!==false?'1':'0'))}
   ${fld('رابط status.json للترخيص',inp('m_url',OT.statusUrl||'','dir="ltr"'),'')}
  </div><div class="note">المتصفح/التطبيق لا يرسل الرسائل بنفسه بدون تدخل: عند حلول اليوم المحدد تظهر لك قائمة العملاء ويفتح التطبيق رسالة كل عميل لتضغط «إرسال».</div>
  <div class="actions"><button class="btn orange" onclick="saveMonthly()">💾 حفظ</button><button class="btn gold" onclick="monthlyQueueModal(true)">📅 تجهيز الآن</button><button class="btn" onclick="checkRemoteLicense(true)">🔄 فحص الترخيص الآن</button></div></div>`;
 return null;
}

/* ---------- الترخيص عن بُعد (status.json) ---------- */
const DEFAULT_STATUS_URL='https://qwairahnet.github.io/qwairah-soft-license/status.json';
function remoteOk(){const r=DB&&DB.meta&&DB.meta.remote;if(!r||!r.ok)return false;if(r.expires&&Date.parse(r.expires)<Date.now())return false;
 if(r.serverTime&&Date.now()+300000<r.serverTime)return false;return true}
function remoteBlock(){const r=DB&&DB.meta&&DB.meta.remote;return(r&&r.block)?r.msg:''}
function showRemoteBlock(msg){modal({title:'🔒 الاشتراك',body:`<p style="line-height:1.9">${esc(msg)}</p><div class="devbox">${esc(DB.meta.device)}</div>`,buttons:[{label:'إعادة التحقق',cls:'btn orange',fn:()=>{checkRemoteLicense(true);return false}},{label:'إغلاق',cls:'btn'}]})}
async function checkRemoteLicense(manual){
 const url=(DB.settings.other&&DB.settings.other.statusUrl)||DEFAULT_STATUS_URL;if(!url||!navigator.onLine){if(manual)toast('لا يوجد اتصال','err');return}
 try{
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  const res=await fetch(url+(url.includes('?')?'&':'?')+'t='+Date.now(),{cache:'no-store',signal:c.signal});clearTimeout(t);
  if(!res.ok)throw new Error('http '+res.status);const p=await res.json();
  const sv=p.server_time?Date.parse(p.server_time):Date.now();
  const id=DB.meta.device.toUpperCase(),ids=[id,id.replace(/-/g,''),'QWR-'+id.replace(/-/g,'').slice(0,8)];
  const r={ok:false,block:false,msg:'',checked:Date.now(),serverTime:sv,backupUrl:(p.global&&p.global.backup_url)||''};
  if(p.global&&p.global.enabled===false){r.block=true;r.msg=p.global.message||'تم إيقاف النظام مؤقتاً من قِبل الإدارة.'}
  else{const ent=Object.entries(p.devices||{}).find(([k,v])=>ids.includes(String(k).toUpperCase())||(v.mac&&ids.includes(String(v.mac).toUpperCase())));
   if(ent){const v=ent[1],exp=Date.parse(v.expires_at);
    if(v.enabled===false){r.block=true;r.msg=v.disabled_message||'تم إيقاف اشتراك هذا الجهاز.'}
    else if(!(exp>sv)){r.block=true;r.msg=v.expired_message||'انتهى الاشتراك. تواصل مع الإدارة للتجديد.'}
    else{r.ok=true;r.expires=v.expires_at;r.msg=v.client_name||'';r.brand={app:v.app_name||'',logo:v.logo||''}}}}
  DB.meta.remote=r;commit();updateStrip();applyAppearance();
  if(manual)toast(r.ok?'الاشتراك فعّال ✔':r.block?r.msg:'الجهاز غير مسجل في ملف الترخيص — يعمل بالنسخة التجريبية/كود التفعيل','info');
  if(r.block)showRemoteBlock(r.msg);
 }catch(e){if(manual)toast('تعذّر الوصول لملف الترخيص','err')}
}

/* ---------- تهيئة معرّف الجهاز من ANDROID_ID ---------- */
async function bindDeviceId(){
 if(!isNative||DB.meta.devSrc==='native'||DB.meta.activated)return;
 try{const r=await nat('QwairahNative','deviceId');if(r&&r.id){const h=sha256('qwr|'+r.id).slice(0,12).toUpperCase();DB.meta.device=h.match(/.{4}/g).join('-');DB.meta.devSrc='native';await flush(true)}}catch(e){}
}

/* ---------- الإقلاع ---------- */
function startApp(){
 $('#splash').classList.add('out');setTimeout(()=>$('#splash').hidden=true,450);
 const go_=()=>{$('#lock').hidden=true;$('#app').hidden=false;$('#bottombar').hidden=false;render();
  setTimeout(()=>{try{checkReminders();checkLowStockOnStart();if(monthlyDue())monthlyQueueModal();checkRemoteLicense(false);cloudBackupRun(false)}catch(e){console.error(e)}},900)};
 if(needLogin()){showLogin(go_);
  const v=voiceCfg();if(v.loginVoice&&v.enabled&&navigator.onLine)setTimeout(()=>{try{speakText('مرحباً، أدخل رمز الدخول أو اضغط على الميكروفون')}catch(e){}},400)}
 else go_();
}
(async function boot(){
 await Store.open();
 DB=await Store.get('db')||newDB();
 migrate();migrateUsers();ensureSystem();await bindDeviceId();await flush(true);
 applyAppearance();applyLogos();
 history.replaceState({n:1},'');
 try{if(typeof syncInit==='function')syncInit();cloudBakInit();p3LangInit();p4Init();p5Init()}catch(e){console.error(e)}
 $('#sp_enter').onclick=startApp;
 const auto=setTimeout(()=>{if(!$('#splash').hidden)startApp()},1600);
 $('#sp_enter').addEventListener('click',()=>clearTimeout(auto));
})();
