/* ===== mod_p5.js — تصميم الحسابات والحاسبة، زر الصوت الرئيسي، توقيع وختم، التصنيع، أوامر صوتية للبيع/الشراء/الدفتر البسيط ===== */
const P5_DEF={accBg:'#ffffff',accBorder:'#e1e8e4',accRadius:12,accFontSize:15,accNameColor:'#0d3b27',accSubColor:'#6b7a72',accDrColor:'#c0392b',accCrColor:'#0d6e3f',accFont:'',
 calcBg:'#ffffff',calcBtn:'#f4f7f5',calcOp:'#e8f1ec',calcEq:'#0d6e3f',calcFg:'#1b2b24',calcRadius:10,calcBtnSize:20,calcDispSize:26,calcGap:6,calcFont:'',
 font:'',scale:100,bold:false,micWhere:'home',autoImg:false,simpleMode:'img_text'};
function p5c(){const s=DB.settings;s.p5=Object.assign({},P5_DEF,s.p5||{});return s.p5}
const p5Style=document.createElement('style');p5Style.id='p5css';document.head.appendChild(p5Style);
function p5Css(c){
 const ff=f=>f?`font-family:${f},system-ui,sans-serif;`:'';
 return `.p3acc{background:${c.accBg};border-color:${c.accBorder};border-radius:${c.accRadius}px;font-size:${c.accFontSize}px;${ff(c.accFont)}}
.p3acc b{color:${c.accNameColor}}.p3acc small{color:${c.accSubColor}}
.bcard.dr b,.bcard.dr .num{color:${c.accDrColor}}.bcard.cr b,.bcard.cr .num{color:${c.accCrColor}}
.p3calc{gap:${c.calcGap}px}.p3calc button{background:${c.calcBtn};color:${c.calcFg};border-radius:${c.calcRadius}px;font-size:${c.calcBtnSize}px;${ff(c.calcFont)}}
.p3calc button.op{background:${c.calcOp}}.p3calc button.eq{background:${c.calcEq};color:#fff}
.p3disp{background:${c.calcBg};color:${c.calcFg};font-size:${c.calcDispSize}px;border-radius:${c.calcRadius}px;${ff(c.calcFont)}}
${c.font?`body,button,input,select,textarea{font-family:${c.font},system-ui,sans-serif}`:''}
${c.scale!==100?`#view{zoom:${c.scale/100}}`:''}${c.bold?'body{font-weight:600}':''}`}
function p5Apply(){try{p5Style.textContent=p5Css(p5c())}catch(e){}}

/* ---------- تبويب الإعدادات: التصميم والصوت ---------- */
const P5_FONTS=[['','الافتراضي'],['Tahoma','Tahoma'],['Arial','Arial'],['Segoe UI','Segoe UI'],['Noto Naskh Arabic','Naskh'],['Georgia','Georgia (مزخرف)'],['monospace','أحادي المسافة']];
const P5_THEMES={light:{accBg:'#ffffff',accBorder:'#e1e8e4',accNameColor:'#0d3b27',accSubColor:'#6b7a72',calcBg:'#ffffff',calcBtn:'#f4f7f5',calcOp:'#e8f1ec',calcEq:'#0d6e3f',calcFg:'#1b2b24'},
 dark:{accBg:'#10281d',accBorder:'#2c5a43',accNameColor:'#f2d27a',accSubColor:'#a8c4b5',calcBg:'#0c1f16',calcBtn:'#1c3a2b',calcOp:'#2c5a43',calcEq:'#c9962b',calcFg:'#ffffff'},
 blue:{accBg:'#eef5ff',accBorder:'#b9d3f5',accNameColor:'#0b3a73',accSubColor:'#55708f',calcBg:'#eef5ff',calcBtn:'#ffffff',calcOp:'#d6e6fb',calcEq:'#1c6dd0',calcFg:'#0b2a50'},
 contrast:{accBg:'#000000',accBorder:'#ffffff',accNameColor:'#ffff00',accSubColor:'#ffffff',calcBg:'#000000',calcBtn:'#222222',calcOp:'#444444',calcEq:'#ffff00',calcFg:'#ffffff',bold:true}};
const p5N=(k,l,min,max,step)=>fld(l,`<input type="number" id="p5_${k}" value="${p5c()[k]}" min="${min}" max="${max}" step="${step||1}" oninput="p5Live()">`);
const p5K=(k,l)=>fld(l,`<input type="color" id="p5_${k}" value="${p5c()[k]}" oninput="p5Live()" style="width:100%;height:42px">`);
const p5F=(k,l)=>fld(l,sel('p5_'+k,P5_FONTS,p5c()[k],'onchange="p5Live()"'));
function p5Collect(){const c=Object.assign({},p5c());Object.keys(P5_DEF).forEach(k=>{const e=document.getElementById('p5_'+k);if(!e)return;c[k]=e.type==='checkbox'?e.checked:(typeof P5_DEF[k]==='number'?(parseFloat(e.value)||P5_DEF[k]):e.value)});return c}
function p5Live(){p5Style.textContent=p5Css(p5Collect())}
function p5Theme(n){Object.assign(p5c(),P5_THEMES[n]);commit();p5Apply();render()}
function p5Reset(){DB.settings.p5=Object.assign({},P5_DEF);commit();p5Apply();render()}
function p5Save(){const c=p5Collect(),old=p5c();DB.settings.p5=c;
 const p3=p3c();if(c.autoImg){p3.auto=true;p3.autoCh='wa';p3.autoMode='img_text'}
 const ui=DB.settings.ui;if($('#p5_devshow'))ui.showProgrammerFooter=$('#p5_devshow').checked;
 commit();p5Apply();p5MicVis();applyAppearance();toast('تم الحفظ ✔','ok');render()}
function p5TabHtml(){
 const c=p5c(),ui=DB.settings.ui||{};
 return `<div class="card"><h4 class="sech">🎨 تصميم الحسابات والحاسبة والخطوط</h4>
 <div class="note">التغييرات تظهر فوراً على المعاينة وفي كل النظام؛ اضغط «حفظ» لتثبيتها.</div>
 <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="btn sm" onclick="p5Theme('light')">☀️ فاتح</button><button class="btn sm" onclick="p5Theme('dark')">🌙 داكن</button><button class="btn sm" onclick="p5Theme('blue')">🔷 أزرق</button><button class="btn sm" onclick="p5Theme('contrast')">⚫ تباين عالٍ</button><button class="btn sm" onclick="p5Reset()">↩️ الافتراضي</button></div>
 <h4 class="sech">بطاقات الحسابات</h4><div class="grid3">${p5K('accBg','لون الخلفية')}${p5K('accBorder','لون الإطار')}${p5K('accNameColor','لون الاسم')}${p5K('accSubColor','لون النص الفرعي')}${p5K('accDrColor','لون المدين')}${p5K('accCrColor','لون الدائن')}${p5N('accRadius','استدارة الزوايا',0,30)}${p5N('accFontSize','حجم الخط',11,26)}${p5F('accFont','نوع الخط')}</div>
 <div class="p3acc" style="margin-top:8px"><div><b>عميل تجريبي</b><small>Sample Customer</small><small>1203-001 • 12,500 ريال يمني عليه</small></div><div class="acts"><button class="btn sm">📄</button><button class="btn sm">✏️</button></div></div>
 <h4 class="sech">الآلة الحاسبة</h4><div class="grid3">${p5K('calcBg','لون الشاشة')}${p5K('calcBtn','لون الأزرار')}${p5K('calcOp','لون العمليات')}${p5K('calcEq','لون زر =')}${p5K('calcFg','لون الأرقام')}${p5N('calcRadius','استدارة الأزرار',0,30)}${p5N('calcBtnSize','حجم أرقام الأزرار',12,34)}${p5N('calcDispSize','حجم الشاشة',16,48)}${p5N('calcGap','المسافة بين الأزرار',0,16)}${p5F('calcFont','نوع الخط')}</div>
 <div class="p3calc" style="max-width:260px;margin-top:8px"><button class="eq" type="button">=</button><button class="op" type="button">+</button><button type="button">7</button><button type="button">8</button></div>
 <h4 class="sech">عام</h4><div class="grid3">${p5F('font','خط النظام')}${p5N('scale','تكبير المحتوى %',80,150,5)}</div>
 <div class="chk3"><label><input type="checkbox" id="p5_bold" ${c.bold?'checked':''} onchange="p5Live()"> خط عريض</label></div></div>
 <div class="card"><h4 class="sech">🎙️ الصوت والصورة والرد الصوتي</h4>
 <div class="note">زر الميكروفون العائم يفتح المساعد الصوتي مباشرة؛ الأوامر تُنفَّذ كعمليات محاسبية (قبض/صرف/بيع/شراء) بعد تأكيدك صوتياً أو باللمس، ويرد النظام بالصوت قبل الحفظ وبعده.</div>
 <div class="grid3">${fld('إشعار العميل في الدفتر البسيط',sel('p5_simpleMode',[['img_text','صورة + كتابة'],['img_only','صورة فقط'],['pdf_text','PDF + كتابة'],['text_only','كتابة فقط']],c.simpleMode))}${fld('زر الميكروفون',sel('p5_micWhere',[['home','الرئيسية فقط'],['all','كل الشاشات'],['off','مخفي']],c.micWhere))}</div>
 <div class="chk3"><label><input type="checkbox" id="p5_autoImg" ${c.autoImg?'checked':''}> عند حفظ أي عملية: إرسال <b>صورة + كتابة</b> إلى واتساب العميل تلقائياً (يفعّل الإرسال التلقائي)</label>
 <label><input type="checkbox" id="p5_devshow" ${ui.showProgrammerFooter!==false?'checked':''}> إظهار اسم المبرمج بين أيقونتي اليوتيوب والتيليجرام (يمكن إخفاؤه)</label></div>
 <div class="actions"><button class="btn gold" onclick="STAB='voice';render()">🔊 إعدادات الصوت التفصيلية</button><button class="btn gold" onclick="STAB='p3';render()">📨 الإرسال التلقائي</button><button class="btn gold" onclick="go('sign')">✍️ التوقيع والختم</button></div></div>
 <div class="actions"><button class="btn orange big" onclick="p5Save()">💾 حفظ</button></div>`}

/* ---------- زر الميكروفون العائم ---------- */
function p5MicInit(){if(document.getElementById('p5mic'))return;const b=document.createElement('button');b.id='p5mic';b.type='button';b.textContent='🎙️';b.title='تحدّث';
 b.style.cssText='position:fixed;z-index:900;bottom:68px;left:50%;transform:translateX(-50%);width:62px;height:62px;border-radius:50%;border:3px solid #f2d27a;background:linear-gradient(#e07b00,#b35a00);color:#fff;font-size:28px;box-shadow:0 4px 14px #0009;display:none';
 b.onclick=()=>{voiceAssistant();setTimeout(()=>{try{voiceListen()}catch(e){}},250)};document.body.appendChild(b);setInterval(p5MicVis,700)}
function p5MicVis(){const b=document.getElementById('p5mic');if(!b)return;const w=(DB&&DB.settings&&DB.settings.p5&&DB.settings.p5.micWhere)||'home';
 const pg=(typeof NAV!=='undefined'&&NAV.length)?NAV[NAV.length-1].page:'home';const locked=!document.getElementById('lock').hidden;
 b.style.display=(!locked&&(w==='all'||(w==='home'&&pg==='home'))&&!document.querySelector('#modal-root .mback'))?'block':'none'}

/* ---------- بطاقة تأكيد عامة (قبل الترحيل) ---------- */
function p5Card(title,html,say,commitFn){
 closeTopModal();
 modal({title:'🎙️ '+title,body:`<div class="p4card">${html}</div><div class="note" id="p5_vs">قل «اعتمد» أو «إلغاء» أو «أعد».</div>`,
  buttons:[{label:'✔ اعتمد وأحفظ',cls:'btn orange',fn:()=>{commitFn()}},{label:'🎙️ رد صوتي',cls:'btn gold',keep:true,fn:async()=>{try{const r=fixNum(await listenOnce());if(/(نعم|اعتمد|موافق|احفظ|تمام)/.test(r)){closeTopModal();commitFn()}else if(/(لا|الغ|إلغ|ألغ)/.test(r)){closeTopModal();speakText('تم الإلغاء',true)}else if(/اعد|أعد/.test(r))speakText(say,true);else{$('#p5_vs').textContent='سمعت: '+r;speakText('لم أفهم، قل اعتمد أو إلغاء أو أعد',true)}}catch(e){toast('تعذّر الاستماع','err')}}},{label:'🔁 أعد القراءة',cls:'btn',keep:true,fn:()=>speakText(say,true)},{label:'✖ إلغاء',cls:'btn',fn:()=>speakText('تم الإلغاء',true)}]});
 speakText(say,true)}
function p5Split(s){
 const toks=fixNum(s).split(/\s+/).filter(Boolean);
 const isNum=w=>{if(/^[\d.,]+$/.test(w))return true;const k=normName(w.replace(/^و/,''));return P4_N[k]!==undefined||(k.startsWith('ال')&&P4_N[k.slice(2)]!==undefined)};
 let best=null,i=0;while(i<toks.length){if(isNum(toks[i])){let j=i;while(j<toks.length&&(isNum(toks[j])||toks[j]==='و'))j++;if(!best||j-i>best[1]-best[0])best=[i,j];i=j}else i++}
 const stop=/^(من|على|عند|لـ|الى|إلى|مبلغ|بمبلغ|وقدره|حساب|عميل|العميل|ريال|يمني|سعودي|دولار|نقدا|نقداً|دين|عليه|عليها|له|لها|سداد|سدد|دفع|قبض|الف|ألف|الاف|آلاف|مليون|للعميل|بسعر)$/;
 if(!best)return{amt:NaN,name:toks.filter(w=>!stop.test(w)).join(' ')};
 return{amt:p4Words(toks.slice(best[0],best[1]).join(' ')),name:[...toks.slice(0,best[0]),...toks.slice(best[1])].filter(w=>!stop.test(w)).join(' ').trim()}}

/* ---------- أوامر صوتية: دفتر العملاء البسيط ---------- */
function p5FindParty(n){const q=normName(n);if(!q)return null;const L=p3sDB().parties.filter(p=>p.t==='c');return L.find(p=>normName(p.name)===q)||L.find(p=>normName(p.name).includes(q)||q.includes(normName(p.name)))||null}
async function p5SimpleVoice(raw){
 const t=fixNum(raw||'').trim();let m,kind=null,rest='';
 if(m=t.match(/^(?:سجل\s+|اضف\s+|أضف\s+)?(?:دين|سلفه|سلفة)\s+(.+)/)){kind='debt';rest=m[1]}
 else if(m=t.match(/^(?:سجل\s+)?(?:سداد|سدد|دفع|قبض|استلمت|استلم)\s+(.+)/)){kind='pay';rest=m[1]}
 else if(m=t.match(/^(.+?)\s+(?:عليه|عليها|علي)\s+(.+)/)){kind='debt';rest=m[1]+' '+m[2]}
 else if(m=t.match(/^(.+?)\s+(?:سدد|دفع|سددت|دفعت)\s+(.+)/)){kind='pay';rest=m[1]+' '+m[2]}
 else if(m=t.match(/^(?:اضف|أضف|سجل)\s+عميل\s+(.+)/)){const n=m[1].trim();p5Card('عميل جديد في الدفتر البسيط',`إضافة عميل: <b>${esc(n)}</b>`,'إضافة عميل جديد باسم '+n+'. هل أعتمد؟',()=>{p3sDB().parties.push({id:uid(),t:'c',name:n,phone:''});commit();render();speakText('تمت إضافة العميل '+n,true)});return true}
 else if(m=t.match(/^(?:رصيد|كم\s+(?:باقي\s+)?(?:على|عند)?)\s*(.+)/)){const p=p5FindParty(m[1]);speakText(p?`رصيد ${p.name}: ${p3sBalTxt(p.id,'c')}`:'لم أجد هذا العميل في الدفتر البسيط',true);return true}
 if(!kind)return false;
 const {amt,name}=p5Split(rest);if(!(amt>0)){speakText('لم يتضح المبلغ جيداً، لو سمحت اذكر المبلغ مرة أخرى.',true);return true}
 const cur=p4Cur(rest)||baseCur();let p=p5FindParty(name),isNew=false;
 if(!p&&P3S&&PAGE_P()==='simpled'&&P5_LASTP)p=p3sDB().parties.find(x=>x.id===P5_LASTP);
 if(!p){if(!name){speakText('لم أفهم اسم العميل',true);return true}isNew=true}
 const nm=p?p.name:name,lbl=kind==='debt'?'دين عليه':'سداد منه';
 const after=p?p3sBalTxt(p.id,'c'):'';
 p5Card('الدفتر البسيط',`<b>${lbl}</b><br>${num(amt)} ${esc(curName(cur))}<br>العميل: <b>${esc(nm)}</b>${isNew?' <small>(جديد)</small>':''}`,
  `${lbl} بمبلغ ${num(amt)} ${curName(cur)} للعميل ${nm}${isNew?'، وهو عميل جديد':''}. هل أعتمد وأحفظ؟`,()=>{
  if(!p){p={id:uid(),t:'c',name:nm,phone:''};p3sDB().parties.push(p)}
  p3sDB().tx.push({id:uid(),pid:p.id,type:kind,cur,amt,date:today(),note:'بالأمر الصوتي'});commit();render();
  speakText(`تم حفظ ${lbl} بمبلغ ${num(amt)} ${curName(cur)} للعميل ${p.name}. الرصيد الآن ${p3sBalTxt(p.id,'c')}`,true);setTimeout(()=>p3sAuto(p.id,'تسجيل عملية'),300)});
 return true}
let P5_LASTP=null;const PAGE_P=()=>(typeof NAV!=='undefined'&&NAV.length)?NAV[NAV.length-1].page:'home';

/* ---------- أوامر صوتية: فاتورة بيع / شراء ---------- */
async function p5TradeVoice(raw){
 const t=fixNum(raw||'').trim();const m=t.match(/^(?:سجل\s+|اعمل\s+)?(?:فاتورة\s+)?(بيع|بعنا|بع|اشتري|اشترينا|شراء)\s+(.+)/);if(!m)return false;
 const sale=/^(بيع|بعنا|بع)$/.test(m[1]);let body=m[2],priceTxt='';
 const pm=body.match(/^(.+?)\s+بسعر\s+(.+)$/);if(pm){body=pm[1];priceTxt=pm[2]}
 const cash=/نقد/.test(body);body=body.replace(/نقدا|نقداً|نقد/g,' ').trim();
 let left=body,accTxt='';const sp=body.match(/^(.+?)\s+(?:الى|إلى|لـ|من)\s*(.+)$/)||body.match(/^(.+?)\s+ل(\S.*)$/);if(sp){left=sp[1];accTxt=sp[2]}
 const {amt:q,name:itName}=p5Split(left);const qn=q>0?q:1;
 const nq=normName(itName);const it=DB.items.find(x=>normName(x.name)===nq)||DB.items.find(x=>nq&&(normName(x.name).includes(nq)||nq.includes(normName(x.name))));
 if(!it){speakText('لم أجد الصنف '+(itName||''),true);return true}
 let acc=null;if(accTxt){const L=p4FindAcc(p4Clean(accTxt));if(L.length>1){p4Pick(L,A=>p5TradeDraft(sale,it,qn,priceTxt,A,cash));return true}acc=L[0]||null;if(!acc){speakText('لم أفهم اسم الحساب',true);return true}}
 p5TradeDraft(sale,it,qn,priceTxt,acc,cash);return true}
function p5TradeDraft(sale,it,q,priceTxt,acc,cash){
 const price=priceTxt?p4Words(priceTxt):(sale?it.sell:it.buy);if(!(price>0)){speakText('لم يتضح السعر',true);return}
 const total=r2(q*price),cur=baseCur(),title=sale?'فاتورة مبيعات':'فاتورة مشتريات';
 if(!acc&&!cash&&!(sale&&true)){speakText('اذكر اسم الحساب أو قل نقداً',true);return}
 const mode=(cash||!acc)?'cash':'credit';
 p5Card(title,`<b>${title}</b> ${mode==='cash'?'(نقداً)':'(آجل)'}<br>${num(q)} × ${esc(it.name)}<br>بسعر ${num(price)} = <b>${num(total)} ${esc(curName(cur))}</b>${acc?`<br>${sale?'للعميل':'من المورد'}: <b>${esc(acc.name)}</b>`:''}`,
  `${title} ${mode==='cash'?'نقدية':'آجلة'}: ${num(q)} ${it.name} بسعر ${num(price)}، الإجمالي ${num(total)} ${curName(cur)}${acc?(sale?' للعميل ':' من المورد ')+acc.name:''}. هل أعتمد وأحفظ؟`,()=>{
  try{if(!canOp())return;
   const inv={type:sale?'sale':'purchase',date:today(),acc:acc?acc.id:'',mode,cur,rate:rateOf(cur),wh:(DB.warehouses[0]||{}).id||'wh1',lines:[{item:it.id,name:it.name,unit:it.unit,qty:q,price,factor:1}],discount:0,fees:0,paid:mode==='cash'?total:0};
   const s=saveInvoice(inv);toast('تم حفظ الفاتورة ✔','ok');render();
   speakText(`تم حفظ ${title} رقم ${s.number} بإجمالي ${num(s.net)} ${curName(cur)}${acc?'، '+(sale?'للعميل ':'من المورد ')+acc.name+'. الرصيد الآن '+balanceLine(acc.id):''}`,true);
   if(acc)setTimeout(()=>offerNotice(acc.id,`${invTitle(s)} رقم ${s.number}`,s.lines.map(l=>`${l.name} × ${qty(l.qty)} = ${num(l.qty*l.price)}`).join('\n')+`\nالصافي: ${num(s.net)} ${s.cur}`,invoiceDoc(s)),400)
  }catch(e){toast(e.message,'err');speakText('تعذّر الحفظ. '+e.message,true)}})}
async function p5Voice(t){
 if(p5Nav(t))return true;
 const simpleCtx=['simple','simpled'].includes(PAGE_P())||/بسيط|الدفتر/.test(t);
 const tt=t.replace(/(في\s+)?الدفتر(\s+البسيط)?|بسيط/g,' ').replace(/\s+/g,' ').trim();
 if(simpleCtx&&await p5SimpleVoice(tt))return true;
 if(await p5TradeVoice(t))return true;
 return p4Voice(t)}


const P5_NAV=[[/(مبيعات|بيع)/,()=>{go('invoices',{kind:'sale'})}],[/(مشتريات|شراء)/,()=>{go('invoices',{kind:'purchase'})}],[/(سند|قبض|صرف)/,()=>{go('vouchers')}],[/قيد يومي|القيود اليوميه|قيد/,()=>{go('journals')}],[/مصارف/,()=>{go('exchange')}],[/امر انتاج|أمر إنتاج|امر الانتاج/,()=>{go('prod_order')}],[/تصنيع/,()=>{go('factory')}],[/العملاء بسيط|عملاء بسيط|الدفتر البسيط|دفتر الديون/,()=>{go('simple',{t:'c'})}],[/حسابات|الحسابات/,()=>{go('accounts')}],[/تقارير/,()=>{go('reports')}],[/مركز مالي|المركز المالي/,()=>{go('summary')}],[/اصناف|الاصناف/,()=>{go('items')}],[/عملات/,()=>{go('currencies')}],[/قيود وحسابات|ارصده افتتاحيه/,()=>{go('entries')}],[/مخزن/,()=>{go('stock')}],[/استرجاع|استعادة/,()=>{go('restore')}],[/جوجل|قوقل/,()=>{go('gdrive')}],[/نسخه|نسخة|احتياط/,()=>{backupDb()}],[/عرض سعر/,()=>{ITAB='quote';go('items')}],[/طلب شراء/,()=>{ITAB='request';go('items')}],[/تدقيق/,()=>{go('audit')}],[/قوالب/,()=>{go('presets')}],[/تحليل/,()=>{go('analytics')}],[/تعليم|شرح/,()=>{go('tutorial')}],[/اعدادات|الاعدادات/,()=>{go('settings')}],[/رئيسيه|الرئيسية|البيت/,()=>{go('home')}]];
function p5Nav(raw){
 const t=fixNum(raw||'').trim();if(/[\d]/.test(t)||!isNaN(p4Words(t)))return false;
 const m=t.match(/^(?:افتح|افتحلي|اذهب\s+(?:الى|إلى)|روح\s+(?:الى|إلى)?|انتقل\s+(?:الى|إلى)|اعرض|ورني|(?:انشئ|أنشئ|انشاء|إنشاء|اعمل|عمل|سجل|اضف|أضف)(?:\s+لي)?)\s*(.*)$/);
 const create=/^(?:انشئ|أنشئ|انشاء|إنشاء|اعمل|عمل|سجل|اضف|أضف)/.test(t);
 const body=normName((m?m[1]:t));if(!body)return false;
 if(create){
  if(/فاتوره بيع|فاتوره مبيعات|بيع/.test(body)){go('invoice_form',{kind:'sale'});speakText('فتحت فاتورة مبيعات جديدة',true);return true}
  if(/فاتوره شراء|فاتوره مشتريات|شراء/.test(body)){go('invoice_form',{kind:'purchase'});speakText('فتحت فاتورة مشتريات جديدة',true);return true}
  if(/فاتوره/.test(body)){go('invoice_form',{kind:'sale'});speakText('فتحت فاتورة جديدة',true);return true}
  if(/سند صرف/.test(body)){go('voucher_form',{type:'payment'});speakText('فتحت سند صرف',true);return true}
  if(/سند/.test(body)){go('voucher_form',{type:'receipt'});speakText('فتحت سند قبض',true);return true}
  if(/قيد/.test(body)){go('journal_form');speakText('فتحت قيداً يومياً',true);return true}
  if(/مصارف/.test(body)){go('exchange');speakText('فتحت مصارفة العملات',true);return true}
  if(/امر انتاج|انتاج/.test(body)){go('prod_order');speakText('فتحت أمر إنتاج',true);return true}
 }
 if(!m&&body.split(' ').length>3)return false;
 for(const [re,act] of P5_NAV){if(re.test(body)||re.test(t)){try{act()}catch(e){return false}speakText('تم، فتحت '+(m&&m[1]||t),true);return true}}
 return false}

/* ---------- التوقيع والختم ---------- */
function p5Pad(id){const c=document.getElementById(id);if(!c)return;const g=c.getContext('2d');g.lineWidth=3;g.lineCap='round';g.lineJoin='round';g.strokeStyle='#0a2a6b';let d=false,last=null;
 const pt=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}};
 c.style.touchAction='none';
 c.onpointerdown=e=>{d=true;last=pt(e);c.setPointerCapture(e.pointerId);g.beginPath();g.moveTo(last.x,last.y);g.lineTo(last.x+.1,last.y+.1);g.stroke()};
 c.onpointermove=e=>{if(!d)return;const p=pt(e);g.beginPath();g.moveTo(last.x,last.y);g.lineTo(p.x,p.y);g.stroke();last=p};
 c.onpointerup=c.onpointercancel=()=>{d=false}}
function p5Trim(c){const g=c.getContext('2d'),w=c.width,h=c.height,d=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=0,y1=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>10){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 if(x1<x0)return null;const o=document.createElement('canvas');o.width=x1-x0+8;o.height=y1-y0+8;o.getContext('2d').drawImage(c,x0-4,y0-4,o.width,o.height,0,0,o.width,o.height);return o.toDataURL('image/png')}
function p5SaveSig(){const u=p5Trim($('#sg_pad'));if(!u){toast('وقّع أولاً','err');return}DB.settings.personal.signature=u;commit();toast('تم حفظ التوقيع ✔','ok');render()}
function p5ClearSig(){const c=$('#sg_pad');c.getContext('2d').clearRect(0,0,c.width,c.height)}
function p5StampDraw(){
 const c=$('#st_cv');if(!c)return;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);const col=V('st_col')||'#b3261e',shape=V('st_shape')||'circle';
 g.strokeStyle=col;g.fillStyle=col;g.lineWidth=6;const W=c.width,H=c.height;
 if(shape==='circle'){g.beginPath();g.arc(W/2,H/2,W/2-10,0,7);g.stroke();g.lineWidth=2;g.beginPath();g.arc(W/2,H/2,W/2-24,0,7);g.stroke()}
 else{const r=(x,y,w,h,rad)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,rad):g.rect(x,y,w,h);g.stroke()};r(10,H/2-70,W-20,140,18);g.lineWidth=2;r(20,H/2-60,W-40,120,12)}
 g.textAlign='center';g.direction='rtl';
 const L=[V('st_l1'),V('st_l2'),V('st_l3')].filter(Boolean),sz=[34,24,20];const y0=H/2-(L.length-1)*20;
 L.forEach((t,i)=>{g.font=`bold ${sz[i]}px Tahoma,Arial,sans-serif`;g.fillText(t,W/2,y0+i*38+10,W-70)});}
function p5SaveStamp(){const u=p5Trim($('#st_cv'));if(!u){toast('أدخل نص الختم','err');return}DB.settings.personal.stamp=u;commit();toast('تم حفظ الختم ✔','ok');render()}
async function p5StampFile(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{DB.settings.personal.stamp=r.result;commit();toast('تم رفع الختم ✔','ok');render()};r.readAsDataURL(f)}
PAGES.sign=function(){const P=DB.settings.personal;
 return{title:'✍️ التوقيع والختم',html:`<div class="card"><h4 class="sech">✍️ وقّع مباشرة على الشاشة</h4>
  <canvas id="sg_pad" width="640" height="260" style="width:100%;max-width:520px;height:auto;aspect-ratio:640/260;background:#fff;border:2px dashed #888;border-radius:12px"></canvas>
  <div class="actions"><button class="btn orange" onclick="p5SaveSig()">💾 حفظ التوقيع</button><button class="btn" onclick="p5ClearSig()">🧽 مسح</button>${P.signature?'<button class="btn" onclick="DB.settings.personal.signature=\'\';commit();render()">🗑️ حذف المحفوظ</button>':''}</div>
  ${P.signature?`<div>الحالي: <img src="${P.signature}" style="height:60px;background:#fff;border-radius:6px;padding:4px"></div>`:''}</div>
 <div class="card"><h4 class="sech">🔖 الختم</h4><div class="grid3">${fld('السطر 1',inp('st_l1',P.name||'','oninput="p5StampDraw()"'))}${fld('السطر 2',inp('st_l2',P.enName||'','oninput="p5StampDraw()"'))}${fld('السطر 3',inp('st_l3',P.phone||'','oninput="p5StampDraw()"'))}${fld('الشكل',sel('st_shape',[['circle','دائري'],['rect','مستطيل']],'circle','onchange="p5StampDraw()"'))}${fld('اللون',`<input type="color" id="st_col" value="#b3261e" oninput="p5StampDraw()" style="width:100%;height:42px">`)}</div>
  <canvas id="st_cv" width="320" height="320" style="width:200px;height:200px;background:#fff;border-radius:12px"></canvas>
  <div class="actions"><button class="btn orange" onclick="p5SaveStamp()">💾 اعتماد كختم</button><label class="btn gold">📤 رفع صورة ختم<input type="file" accept="image/*" hidden onchange="p5StampFile(this)"></label>${P.stamp?'<button class="btn" onclick="DB.settings.personal.stamp=\'\';commit();render()">🗑️ حذف الختم</button>':''}</div>
  ${P.stamp?`<div>الحالي: <img src="${P.stamp}" style="height:90px;background:#fff;border-radius:6px;padding:4px"></div>`:''}</div>`,
  after:()=>{p5Pad('sg_pad');p5StampDraw()}}};

/* ---------- التصنيع: وصفات وأوامر إنتاج مرتبطة بالمخزون والقيود ---------- */
const P5_BOM=()=>(DB.boms=DB.boms||[]),P5_PRD=()=>(DB.prodOrders=DB.prodOrders||[]);
const itOpts=()=>[['','—'],...DB.items.map(i=>[i.id,i.name])];
function p5BomCost(b){return r2(b.comps.reduce((s,c)=>s+c.qty*avgCost(c.item),0)+(+b.labor||0)+(+b.overhead||0))}
PAGES.factory=function(){const B=P5_BOM(),O=P5_PRD().slice().reverse();
 return{title:'🏭 التصنيع والإنتاج',tools:`<button class="tb orange" onclick="p5BomModal()">➕ وصفة منتج</button><button class="tb gold" onclick="p5PrdModal()">⚙️ أمر إنتاج</button>`,
  html:`<div class="note">للمصانع: عرّف وصفة المنتج (المواد الخام + أجور + تكاليف)، ثم نفّذ أمر إنتاج: تخرج المواد الخام من المخزون ويدخل المنتج التام بتكلفته، ويُسجَّل قيد محاسبي متوازن ثم تبيعه بفواتير المبيعات العادية (وتكلفة المبيعات تُحسب تلقائياً). المواد الخام تدخل عبر «عمليات مخزنية ← توريد» أو الفواتير.</div>
  <h4 class="sech">📋 الوصفات</h4>${tbl(['المنتج','الكمية/دفعة','المواد','تكلفة الدفعة','سعر البيع','هامش',''],B.map(b=>{const it=getItem(b.out),c=p5BomCost(b),u=c/b.qty;return[esc(it?it.name:'؟'),qty(b.qty),esc(b.comps.map(x=>(getItem(x.item)||{}).name+' ×'+qty(x.qty)).join('، ')),num(c),num(it?it.sell:0),it&&it.sell?((1-u/it.sell)*100).toFixed(0)+'%':'—',`<button class="btn sm" onclick="p5BomModal('${b.id}')">✏️</button> <button class="btn sm" onclick="p5BomDel('${b.id}')">🗑️</button>`]}))}
  <h4 class="sech">⚙️ أوامر الإنتاج</h4>${tbl(['الرقم','التاريخ','المنتج','الكمية المنتجة','تكلفة المواد','تكاليف أخرى','تكلفة الوحدة',''],O.map(o=>{const b=P5_BOM().find(x=>x.id===o.bom);return[o.number,o.date,esc((getItem(o.item||(b&&b.out))||{}).name||'؟'),qty(o.outQty),num(o.compVal),num(o.extra),num(o.unit),`<button class="btn sm" onclick="p5PrdDel('${o.id}')">🗑️</button>`]}))}`}};
const getItem=id=>DB.items.find(i=>i.id===id);
function p5BomModal(id){const b=id?P5_BOM().find(x=>x.id===id):null;const N=6;
 let rows='';for(let i=0;i<N;i++){const c=b&&b.comps[i];rows+=`<div class="grid2">${fld(i?'':'المادة الخام',sel('bm_i'+i,itOpts(),c?c.item:''))}${fld(i?'':'الكمية',numInp('bm_q'+i,c?c.qty:''))}</div>`}
 modal({title:b?'✏️ وصفة':'➕ وصفة منتج',wide:true,body:`<div class="grid2">${fld('المنتج النهائي (يُنشأ إن لم يوجد)',inp('bm_out',b?(getItem(b.out)||{}).name:''))}${fld('الكمية الناتجة من الدفعة',numInp('bm_qty',b?b.qty:1))}${fld('سعر بيع المنتج',numInp('bm_sell',b?(getItem(b.out)||{}).sell:''))}${fld('الوحدة',inp('bm_unit',b?(getItem(b.out)||{}).unit:'وحدة'))}${fld('أجور العمل للدفعة',numInp('bm_labor',b?b.labor:''))}${fld('تكاليف أخرى للدفعة',numInp('bm_ovh',b?b.overhead:''))}</div><h4 class="sech">المواد الخام للدفعة</h4>${rows}`,
  buttons:[{label:'💾 حفظ',cls:'btn orange',fn:()=>{
   const nm=V('bm_out').trim();if(!nm){toast('اسم المنتج','err');return false}
   const comps=[];for(let i=0;i<N;i++){const it=V('bm_i'+i),q=N_('bm_q'+i);if(it&&q>0)comps.push({item:it,qty:q})}
   let it=DB.items.find(x=>normName(x.name)===normName(nm));if(!it)it=addItem({name:nm,unit:V('bm_unit')||'وحدة',category:'منتجات مصنعة',igroup:'منتجات مصنعة',buy:0,sell:N_('bm_sell')||0,barcode:'',min:0});else if(N_('bm_sell'))it.sell=N_('bm_sell');
   const o={id:b?b.id:uid(),out:it.id,qty:N_('bm_qty')||1,comps,labor:N_('bm_labor')||0,overhead:N_('bm_ovh')||0};
   if(b)Object.assign(b,o);else P5_BOM().push(o);commit();render()}},{label:'إلغاء',cls:'btn'}]})}
const N_=id=>{const v=parseFloat(fixNum(V(id)).replace(/,/g,''));return isNaN(v)?0:v};
function p5BomDel(id){if(P5_PRD().some(o=>o.bom===id)){toast('الوصفة مستخدمة في أوامر إنتاج','err');return}DB.boms=P5_BOM().filter(b=>b.id!==id);commit();render()}
function p5PrdModal(){const B=P5_BOM();if(!B.length){toast('أضف وصفة أولاً','err');return}
 const boxes=DB.accounts.filter(a=>a.group==='cash'||a.group==='bank').map(a=>[a.id,a.name]);
 modal({title:'⚙️ أمر إنتاج',body:`<div class="grid2">${fld('الوصفة',sel('po_bom',B.map(b=>[b.id,(getItem(b.out)||{}).name||'؟']),B[0].id,'onchange="p5PrdCalc()"'))}${fld('عدد الدفعات',numInp('po_n',1,'oninput="p5PrdCalc()"'))}${fld('المخزن',sel('po_wh',DB.warehouses.map(w=>[w.id,w.name]),(DB.warehouses[0]||{}).id))}${fld('التاريخ',`<input type="date" id="po_date" value="${today()}">`)}${fld('تكاليف أخرى تُدفع (أجور/إيجار…) =',numInp('po_extra',''))}${fld('تُدفع من',sel('po_box',boxes,sys('cash')))}</div><div class="note" id="po_info"></div>`,
  buttons:[{label:'⚙️ تنفيذ الإنتاج',cls:'btn orange',fn:()=>{try{const s=p5SaveProd({bom:V('po_bom'),batches:N_('po_n')||1,wh:V('po_wh'),date:V('po_date')||today(),extra:N_('po_extra'),box:V('po_box')});toast('تم الإنتاج ✔ تكلفة الوحدة '+num(s.unit),'ok');render()}catch(e){toast(e.message,'err');return false}}},{label:'إلغاء',cls:'btn'}]});
 p5PrdCalc()}
function p5PrdCalc(){const b=P5_BOM().find(x=>x.id===V('po_bom')),n=N_('po_n')||1;if(!b)return;const wh=V('po_wh');
 const ex=document.getElementById('po_extra');if(ex&&!ex.dataset.m){ex.value=((+b.labor||0)+(+b.overhead||0))*n}
 const comp=b.comps.map(c=>{const need=c.qty*n,have=stockQty(c.item,wh||undefined);return `${esc((getItem(c.item)||{}).name)}: يلزم ${qty(need)} • متوفر ${qty(have)} ${have<need?'⚠️ ناقص':'✔'}`}).join('<br>');
 const cv=b.comps.reduce((s,c)=>s+c.qty*n*avgCost(c.item),0),tot=cv+(N_('po_extra')),out=b.qty*n;
 document.getElementById('po_info').innerHTML=`${comp}<hr>الناتج: <b>${qty(out)}</b> • تكلفة تقديرية للوحدة: <b>${num(out?tot/out:0)}</b>`}
function p5SaveProd(o){
 if(!canOp())throw new Error('انتهت النسخة التجريبية أو الاشتراك');
 checkDate(o.date);
 let b;if(o.bom){b=P5_BOM().find(x=>x.id===o.bom);if(!b)throw new Error('وصفة غير موجودة')}
 else{if(!o.item)throw new Error('اختر الصنف');if(!(o.qty>0))throw new Error('أدخل الكمية');b={id:'',out:o.item,qty:o.qty,comps:[],labor:0,overhead:0}}
 const n=o.bom?o.batches:1,base=baseCur(),inv=sys('inventory'),id=uid();
 for(const c of b.comps){const need=c.qty*n,have=stockQty(c.item,o.wh);if(have<need-1e-9)throw new Error(`المادة «${(getItem(c.item)||{}).name}» غير كافية: يلزم ${qty(need)} والمتوفر ${qty(have)}`)}
 let cv=0;b.comps.forEach(c=>{const q=c.qty*n,cost=avgCost(c.item);addMove({date:o.date,item:c.item,wh:o.wh,qty:-q,cost,docType:'prd',docId:id});cv+=q*cost});
 cv=r2(cv);const extra=r2(o.extra||0),total=r2(cv+extra),outQty=b.qty*n,unit=outQty?total/outQty:0;
 addMove({date:o.date,item:b.out,wh:o.wh,qty:outQty,cost:unit,docType:'prd',docId:id});
 const L=[];if(total>0){L.push({acc:inv,cur:base,dr:total,cr:0,rate:1});if(cv>0)L.push({acc:inv,cur:base,dr:0,cr:cv,rate:1});if(extra>0)L.push({acc:o.box||sys('cash'),cur:base,dr:0,cr:extra,rate:1})}
 const num_=String(nextSeq('prd'));
 if(L.length)addEntry({date:o.date,docType:'prd',docId:id,desc:`أمر إنتاج رقم ${num_} — ${(getItem(b.out)||{}).name}`,lines:L});
 const rec={id,number:num_,date:o.date,bom:o.bom||'',item:b.out,batches:n,wh:o.wh,box:o.box,compVal:cv,extra,total,outQty,unit,created:today()+' '+nowTime()};
 P5_PRD().push(rec);countOp();commit();try{if(typeof p4Log==='function')p4Log('add','prd',{number:num_,amount:total,cur:base},null,null)}catch(e){}return rec}
async function p5PrdDel(id){if(!await confirmBox('حذف أمر الإنتاج وعكس قيده وحركة المخزون؟'))return;
 const o=P5_PRD().find(x=>x.id===id);if(!o)return;
 const out=DB.moves.filter(m=>m.docId===id&&m.qty>0).reduce((s,m)=>s+m.qty,0);const it=DB.moves.find(m=>m.docId===id&&m.qty>0);
 if(it&&stockQty(it.item,o.wh)<out-1e-9){toast('لا يمكن الحذف: تم بيع/صرف جزء من المنتج','err');return}
 delDocEntries('prd',id);DB.prodOrders=P5_PRD().filter(x=>x.id!==id);commit();render()}

function p5Init(){try{p5c();p5Apply();p5MicInit()}catch(e){}}

PAGES.prod_order=function(){
 const B=P5_BOM(),whs=DB.warehouses.map(w=>[w.id,w.name]);
 return{title:'⚙️ أمر إنتاج',html:`<div class="note">اختر <b>الصنف والكمية</b> فقط. لا يلزم وجود مواد خام ولا أي مبلغ (مثل كروت الشبكات: الحبر والأوراق والسداد تُسجَّل مع المصروفات، وهنا إنتاج ثم مبيعات). إن اخترت وصفة تُخصم موادها الخام تلقائياً.</div>
 <div class="card"><div class="grid2">${fld('الصنف المنتَج',sel('pq_item',itOpts(),''))}${fld('أو صنف جديد (اكتب اسمه)',inp('pq_new',''))}${fld('الكمية',numInp('pq_qty',''))}${fld('وصفة (اختياري)',sel('pq_bom',[['','بدون وصفة / بدون مواد خام'],...B.map(b=>[b.id,(getItem(b.out)||{}).name||'؟'])],''))}${fld('المخزن',sel('pq_wh',whs,(DB.warehouses[0]||{}).id))}${fld('التاريخ',`<input type="date" id="pq_date" value="${today()}">`)}${fld('تكلفة إجمالية (اختياري)',numInp('pq_cost',''))}</div>
 <div class="actions"><button class="btn orange big" onclick="p5QuickProd()">⚙️ تنفيذ الإنتاج</button><button class="btn gold" onclick="go('factory')">🏭 الوصفات وأوامر سابقة</button></div></div>`}};
function p5QuickProd(){try{
 let item=V('pq_item');const nn=V('pq_new').trim();
 if(nn){let it=DB.items.find(x=>normName(x.name)===normName(nn));if(!it)it=addItem({name:nn,unit:'وحدة',category:'منتجات مصنعة',igroup:'منتجات مصنعة',buy:0,sell:0,barcode:'',min:0});item=it.id}
 const bom=V('pq_bom'),q=N_('pq_qty');let r;
 if(bom){const b=P5_BOM().find(x=>x.id===bom);r=p5SaveProd({bom,batches:q/(b.qty||1),wh:V('pq_wh'),date:V('pq_date')||today(),extra:N_('pq_cost'),box:sys('cash')})}
 else r=p5SaveProd({item,qty:q,wh:V('pq_wh'),date:V('pq_date')||today(),extra:N_('pq_cost'),box:sys('cash')});
 toast('تم الإنتاج ✔ رقم '+r.number,'ok');speakText('تم تسجيل أمر الإنتاج رقم '+r.number,false);go('factory')}catch(e){toast(e.message,'err')}}
