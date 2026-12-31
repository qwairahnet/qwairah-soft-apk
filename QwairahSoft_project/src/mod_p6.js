/* ===== mod_p6.js — الفيديو التعليمي (صور + شرح صوتي + تعليق مكتوب) وقراءة الدليل صوتياً ===== */
const TOUR2=[
{t:"الشاشة الرئيسية",nav:"go('home')",s:"أهلاً بك في قويره سوفت، نظام محاسبي كامل يعمل بدون إنترنت. في الأعلى الأيقونات الكبيرة للعمليات اليومية: المشتريات والمبيعات، سند القبض والصرف والقيد اليومي، مصارفة العملات وأمر الإنتاج، ثم الحسابات والتصنيع، وتحتها دفتر العملاء البسيط. وتحتها الأيقونات الأصغر للأصناف والعملات والمخزون والتقارير والنسخ الاحتياطي والتعليم."},
{t:"المساعد الصوتي",nav:"go('home')",s:"زر الميكروفون في الرئيسية يعمل بصوتك. قل افتح المبيعات، أو أنشئ سند قبض، أو سجل قبض خمسين ألف من أبو رهيب. يعرض لك النظام مسودة وينطق ملخصها ويسألك هل أعتمد، فتقول اعتمد أو إلغاء. وبعد الحفظ ينطق ما تم فعلاً."},
{t:"الحسابات بأقسام قابلة للسحب",nav:"go('accounts')",s:"في الحسابات كل قسم في صفحة مستقلة: الصناديق والبنوك والعملاء والموردون وغيرها. اسحب يميناً أو يساراً للتنقل بين الأقسام، أو اضغط اسم القسم في الشريط العلوي. ويمكن البحث بجزء من الاسم، وترتيب الأقسام من الإعدادات."},
{t:"صفحة الحساب",nav:"go('account',{id:DB.accounts.find(a=>a.group==='cust').id})",s:"صفحة الحساب تعرض كل عملة منفصلة برصيدها دون تحويل للعملة الرسمية. أيقونات الطباعة وPDF وصورة وإكسل والمشاركة والمصادقة وإشعار الرصيد، وزر إرسال الكشف للعميل. وأسفلها مستندات الحساب بفلتر النوع مع إجماليات كل عملة وإجمالي الكميات ومتوسط السعر. وأيقونات واتساب وتيليجرام ورسالة تذهب مباشرة إلى رقم العميل."},
{t:"فاتورة مبيعات",nav:"go('invoice_form',{kind:'sale'})",s:"في فاتورة المبيعات اكتب جزءاً من اسم العميل أو الصنف فتظهر الاقتراحات، ويمكنك إنشاء حساب أو صنف جديد من نفس الشاشة. الكمية والسعر يبدآن فارغين. بجانب كل مبلغ آلة حاسبة، ويمكنك تصوير مستند بالكاميرا وإرفاقه. وعند الحفظ يرسل النظام الفاتورة للعميل حسب إعدادات الإرسال."},
{t:"فاتورة مشتريات",nav:"go('invoice_form',{kind:'purchase'})",s:"فاتورة المشتريات بنفس الطريقة، وتحدّث متوسط تكلفة الصنف تلقائياً. اختر المورد والمخزن ونوع الدفع نقداً أو آجلاً. ويظهر الباركود على الفاتورة لتتبع البضاعة."},
{t:"سند قبض وصرف",nav:"go('voucher_form',{type:'receipt'})",s:"سند القبض عند استلام مبلغ، وسند الصرف عند الدفع. اختر الصندوق والحساب والعملة والمبلغ ثم احفظ. ويمكن إرفاق صورة الإيصال، وتصل رسالة للعميل تلقائياً إن فعّلت ذلك."},
{t:"القيد اليومي",nav:"go('journal_form')",s:"القيد اليومي ينقل مبلغاً من حساب إلى حساب آخر، مدين ودائن، بأي عملة. والنظام يضمن أن المدين يساوي الدائن دائماً."},
{t:"مصارفة العملات",nav:"go('exchange')",s:"مصارفة العملات: بيع عملة وشراء أخرى بسعر الصرف الذي تحدده، من صندوق أو بنك أو حساب عميل، ويظهر فرق الصرف تلقائياً في الحسابات."},
{t:"الأصناف والباركود",nav:"go('items')",s:"في الأصناف عرّف الاسم والوحدات والأسعار والحد الأدنى لتنبيه نقص المخزون. لكل صنف باركود يظهر على الفواتير، وبجانبه كاميرا صغيرة خلفية لمسح الباركود وتحديد الصنف مباشرة."},
{t:"العملات",nav:"go('currencies')",s:"في العملات أضف أي عملة وحدد سعر صرفها مقابل العملة الرسمية. وكل حساب يحتفظ برصيد مستقل لكل عملة."},
{t:"عمليات المخزن",nav:"go('stock')",s:"العمليات المخزنية: توريد وصرف وتحويل بين المخازن وتسوية وجرد، وتصلك تنبيهات صوتية ورسائل عند نقص الكميات."},
{t:"أمر إنتاج",nav:"go('prod_order')",s:"أمر الإنتاج بسيط: اختر الصنف واكتب الكمية فقط. لا يلزم مواد خام ولا أي مبلغ، مثل كروت الشبكات حيث تسجّل الحبر والأوراق مع المصروفات. وإن أردت اختر وصفة لتُخصم مواد الخام تلقائياً."},
{t:"التصنيع والوصفات",nav:"go('factory')",s:"للمصانع: عرّف وصفة المنتج بمواده الخام وأجوره، ثم نفّذ أمر إنتاج. تخرج المواد من المخزون ويدخل المنتج التام بتكلفته مع قيد متوازن، وتبيعه بفاتورة مبيعات عادية وتُحسب تكلفة المبيعات تلقائياً."},
{t:"دفتر العملاء البسيط",nav:"go('simple',{t:'c'})",s:"دفتر العملاء البسيط خدمة مجانية مستقلة تماماً عن النظام المحاسبي، ولا تُحتسب ضمن العمليات التجريبية. أنشئ حساب العميل وسجّل عليه أو له بأي عملة، وتصل رسالة واتساب بصورة وكتابة بعد كل عملية. ويعمل بالصوت والصور والآلة الحاسبة."},
{t:"النسخ والاسترجاع",nav:"go('hub',{g:'grp_backup'})",s:"أيقونة النسخ والاسترجاع تضم ثلاثاً: حفظ نسخة احتياطية، وحفظ في جوجل، واسترجاع نسخة من ملف النظام أو قاعدة بيانات قديمة. احفظ نسخة كل يوم."},
{t:"عرض السعر وطلب الشراء",nav:"go('hub',{g:'grp_quote'})",s:"أيقونة عرض سعر وطلب شراء تضم مستندين للطباعة والإرسال لا يؤثران على القيود ولا المخزون."},
{t:"الرقابة والذكاء",nav:"go('hub',{g:'grp_tools'})",s:"هنا سجل التدقيق لمعرفة من نفّذ كل عملية ومتى وبأي مخاطرة، والقوالب السريعة للعمليات المتكررة، والتحليلات الذكية لتصنيف العملاء وتوقع نفاد المخزون، والمساعد الصوتي."},
{t:"التقارير",nav:"go('reports')",s:"التقارير: ميزان المراجعة وقائمة الدخل والمركز المالي وحركة المخزون وكشوف الحسابات، ويمكن تصديرها وإرسالها بأي صيغة."},
{t:"المركز المالي السريع",nav:"go('summary')",s:"المركز المالي السريع يجمع النقدية والبنوك وديون العملاء ومستحقات الموردين وقيمة المخزون ومبيعات اليوم وصافي ربح الشهر، وفيه عدّ الصندوق بالفئات."},
{t:"الإعدادات: البيانات الشخصية",nav:"go('settings');STAB='personal';render()",s:"في الإعدادات تبدأ بالبيانات الشخصية: اسم المنشأة بالعربية والإنجليزية والعنوان، وأكثر من رقم جوال وأكثر من إيميل. الأرقام تظهر في الترويسة العربية والإيميلات في الإنجليزية، ومنها التوقيع والختم."},
{t:"الإعدادات: الأيقونات والأزرار",nav:"go('settings');STAB='icons';render()",s:"تبويب الأيقونات والأزرار لإظهار أو إخفاء أي أيقونة، وتغيير الشكل واللون والحجم والترتيب."},
{t:"الإعدادات: المستندات والطباعة",nav:"go('settings');STAB='docs';render()",s:"تبويب المستندات لتحديد ما يظهر في الفواتير والسندات والقيود والمصارفة وكشوف الحسابات، وحجم الخط والتصميم والباركود."},
{t:"الإعدادات: الإشعارات والإرسال",nav:"go('settings');STAB='notif';render()",s:"تبويب الإشعارات لضبط واتساب وتيليجرام والرسائل النصية، ونوع المرسل: كتابة أو صورة أو صورة مع كتابة أو PDF. ويمكن تفعيل الإرسال التلقائي عند كل حفظ."},
{t:"الإعدادات: الصوت",nav:"go('settings');STAB='voice';render()",s:"تبويب الصوت لضبط لغة النطق وسرعته، والرد الصوتي بعد كل عملية للمستخدم الذي لا يقرأ، وتنبيهات المخزون بالصوت."},
{t:"الإعدادات: المستخدمون والأمان",nav:"go('settings');STAB='users';render()",s:"المستخدمون والصلاحيات: مالك ومدير ومحاسب وأمين صندوق وأمين مخازن وغيرهم، ولكل مستخدم رمز دخول وسمة أمنية بالصورة أو الفيديو أو بصمة الجهاز."},
{t:"الإعدادات: المزامنة والنسخ",nav:"go('settings');STAB='sync';render()",s:"المزامنة تدمج عمليات الأجهزة عند توفر الإنترنت، وتُحدد المجموعة بالإيميل نفسه على كل الأجهزة. والنسخ الاحتياطي اليومي يحفظ عندك وعند المالك."},
{t:"الإعدادات: التصميم والصوت",nav:"go('settings');STAB='p5';render()",s:"تبويب التصميم والصوت لتغيير ألوان وخطوط الحسابات والآلة الحاسبة، وموضع زر الميكروفون، وإرسال الصورة مع الكتابة تلقائياً، وإظهار اسم المبرمج أو إخفائه."},
{t:"التوقيع والختم",nav:"go('sign')",s:"وقّع بإصبعك مباشرة على الشاشة، وولّد ختماً دائرياً أو مستطيلاً أو ارفع صورة ختم، فيظهران في المستندات المطبوعة."},
{t:"التعليم المكتوب",nav:"go('tutorial')",s:"وفي أيقونة تعليم الاستخدام تجد هذا الفيديو والشرح الصوتي الكامل والدليل المكتوب لكل أيقونة وزر وإعداد. بالتوفيق مع قويره سوفت."}
];
let P6={i:0,playing:true,mute:false,rate:1,timer:null};
function p6Stop(){clearTimeout(P6.timer);try{speechSynthesis.cancel()}catch(e){}const o=document.getElementById('p6v');if(o)o.remove();P6.playing=false}
function p6Video(i){
 if(!document.getElementById('p6v')){
  const o=document.createElement('div');o.id='p6v';
  o.style.cssText='position:fixed;inset:0;z-index:10001;background:#06130c;color:#fff;display:flex;flex-direction:column;direction:rtl;font-family:inherit';
  o.innerHTML=`<style>@keyframes p6kb{from{transform:scale(1)}to{transform:scale(1.07)}}#p6img{animation:p6kb 14s ease-out forwards}</style>
  <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px"><b id="p6t"></b><button class="btn sm" onclick="p6Stop()">✖ إغلاق</button></div>
  <div style="flex:1;min-height:0;display:flex;justify-content:center;align-items:center;overflow:hidden"><img id="p6img" style="max-height:100%;max-width:100%;border-radius:10px;box-shadow:0 0 30px #000"></div>
  <div id="p6c" style="padding:10px 14px;background:rgba(0,0,0,.65);font-size:15px;line-height:1.8;min-height:84px;max-height:30vh;overflow:auto"></div>
  <div style="height:5px;background:#234"><div id="p6p" style="height:100%;width:0;background:#f2b705"></div></div>
  <div style="display:flex;gap:8px;justify-content:center;padding:10px;flex-wrap:wrap">
   <button class="btn sm" onclick="p6Go(P6.i-1)">⏮</button><button class="btn orange sm" id="p6pp" onclick="p6Toggle()">⏸</button><button class="btn sm" onclick="p6Go(P6.i+1)">⏭</button>
   <button class="btn sm" id="p6m" onclick="P6.mute=!P6.mute;this.textContent=P6.mute?'🔇':'🔊';p6Go(P6.i)">🔊</button><button class="btn sm" onclick="P6.rate=P6.rate>=1.5?0.8:P6.rate+0.35;this.textContent='×'+P6.rate.toFixed(1);p6Go(P6.i)">×1.0</button></div>`;
  document.body.appendChild(o);P6.playing=true}
 p6Go(i||0)}
function p6Toggle(){P6.playing=!P6.playing;document.getElementById('p6pp').textContent=P6.playing?'⏸':'▶️';if(P6.playing)p6Go(P6.i);else{clearTimeout(P6.timer);try{speechSynthesis.cancel()}catch(e){}}}
function p6Go(i){
 clearTimeout(P6.timer);try{speechSynthesis.cancel()}catch(e){}
 if(i<0)i=0;if(i>=TOUR2.length){p6Stop();toast('انتهى الفيديو التعليمي 🎓','ok');return}
 P6.i=i;const s=TOUR2[i],img=document.getElementById('p6img');if(!img)return;
 img.style.animation='none';void img.offsetWidth;img.style.animation='';img.src=TOUR_IMG[i]||'';
 $('#p6t').textContent=`${i+1}/${TOUR2.length} — ${s.t}`;$('#p6c').textContent=s.s;$('#p6p').style.width=((i+1)/TOUR2.length*100)+'%';
 if(!P6.playing)return;
 const next=()=>{if(P6.playing&&P6.i===i)P6.timer=setTimeout(()=>p6Go(i+1),700)};
 const est=Math.max(4000,s.s.length*75/P6.rate);
 if(!P6.mute&&'speechSynthesis' in window){
  try{const v=voiceCfg(),ss=speechSynthesis,u=new SpeechSynthesisUtterance(s.s);u.lang=v.lang||'ar-YE';u.rate=(+v.rate||1)*P6.rate;
   const f=ss.getVoices().find(x=>x.lang&&x.lang.toLowerCase().startsWith('ar'));if(f)u.voice=f;
   let done=false;u.onend=()=>{if(!done){done=true;next()}};u.onerror=()=>{if(!done){done=true;P6.timer=setTimeout(next,est)}};
   P6.timer=setTimeout(()=>{if(!done){done=true;next()}},est*3);ss.speak(u);return}catch(e){}}
 if(!P6.mute&&isNative){try{nat('QwairahNative','speak',{text:s.s,lang:voiceCfg().lang})}catch(e){}}
 P6.timer=setTimeout(next,est)}

/* قراءة الدليل المكتوب صوتياً */
let P6R={q:[],on:false};
function p6Speak(list){try{speechSynthesis.cancel()}catch(e){}P6R.q=list.slice();P6R.on=true;p6Next()}
function p6Next(){if(!P6R.on||!P6R.q.length){P6R.on=false;return}const t=P6R.q.shift();
 if(!('speechSynthesis' in window)){speakText(t,true);setTimeout(p6Next,Math.max(3000,t.length*75));return}
 const v=voiceCfg(),u=new SpeechSynthesisUtterance(t);u.lang=v.lang||'ar-YE';u.rate=+v.rate||1;const f=speechSynthesis.getVoices().find(x=>x.lang&&x.lang.toLowerCase().startsWith('ar'));if(f)u.voice=f;
 u.onend=()=>p6Next();u.onerror=()=>p6Next();speechSynthesis.speak(u)}
function p6Items(i){const [sec,items]=TUT[i];return [sec,...items.map(it=>it.join('. '))]}
function p6ReadSection(i){if(P6R.on){P6R.on=false;try{speechSynthesis.cancel()}catch(e){}return}toast('🔊 جارٍ القراءة — اضغط مرة أخرى للإيقاف','info');p6Speak(p6Items(i))}
function p6ReadAll(){if(P6R.on){P6R.on=false;try{speechSynthesis.cancel()}catch(e){}toast('تم الإيقاف','info');return}toast('🎧 جارٍ قراءة الشرح كاملاً — اضغط الزر مرة أخرى للإيقاف','info');p6Speak(TUT.flatMap((_,i)=>p6Items(i)))}
