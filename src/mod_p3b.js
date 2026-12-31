/* ===== mod_p3b.js — صفحة الحسابات بأقسام قابلة للسحب، صفحة الحساب المطوّرة، الوضع البسيط ===== */
const P3_ACC0=PAGES.account;
let P3_DT='all',P3_GIDX=-1;
const P3_TYPES=[['all','كل المستندات'],['sale','فواتير المبيعات'],['purchase','فواتير المشتريات'],['sret','مردودات المبيعات'],['pret','مردودات المشتريات'],['vr','سندات القبض'],['vp','سندات الصرف'],['jr','القيود اليومية'],['ex','المصارفات']];
function p3AccRows(id,t){
 const inR=d=>(!ACC_F.from||d.date>=ACC_F.from)&&(!ACC_F.to||d.date<=ACC_F.to);const out=[];
 const want=k=>t==='all'||t===k;
 DB.invoices.filter(i=>i.acc===id&&inR(i)).forEach(i=>{const k=invKey(i);if(want(k))out.push({t:k,n:i.number,d:i.date,cur:i.cur,amt:i.net,qty:i.lines.reduce((s,l)=>s+l.qty,0),inv:1})});
 DB.vouchers.filter(v=>v.acc===id&&inR(v)).forEach(v=>{const k=v.type==='receipt'?'vr':'vp';if(want(k))out.push({t:k,n:v.number,d:v.date,cur:v.cur,amt:v.amount,qty:0})});
 DB.journals.filter(j=>(j.from===id||j.to===id)&&inR(j)).forEach(j=>{if(want('jr'))out.push({t:'jr',n:j.number,d:j.date,cur:j.cur,amt:j.amount,qty:0})});
 DB.exchanges.filter(x=>(x.acc===id||x.accTo===id)&&inR(x)).forEach(x=>{if(want('ex'))out.push({t:'ex',n:x.number,d:x.date,cur:x.fromCur+'→'+x.toCur,amt:x.amtFrom,qty:0})});
 return out.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0)}
function p3AccTotals(rows){const m={};rows.forEach(r=>{const o=m[r.cur]=m[r.cur]||{amt:0,qty:0,n:0};o.amt+=r.amt;o.qty+=r.qty;o.n++});return m}
const p3TName=t=>(P3_TYPES.find(x=>x[0]===t)||[0,t])[1];
function p3AccDocsDoc(id){const rows=p3AccRows(id,P3_DT),tot=p3AccTotals(rows);
 return{kind:'list',title:`${p3TName(P3_DT)} — ${accName(id)}`,meta:[['من',ACC_F.from||'البداية'],['إلى',ACC_F.to||today()],['عدد المستندات',rows.length]],
  sections:[{cols:['النوع','الرقم','التاريخ','العملة','الكمية','المبلغ'],rows:rows.map(r=>[p3TName(r.t),r.n,r.d,r.cur,r.qty?qty(r.qty):'',num(r.amt)]),txt:[0]}],
  totals:Object.entries(tot).flatMap(([c,o])=>[[`إجمالي ${c}`,num(o.amt)],...(o.qty?[[`كمية ${c}`,qty(o.qty)],[`متوسط السعر ${c}`,num(o.amt/o.qty)]]:[])]),sig:false}}
function p3AccDocsHtml(id){
 const rows=p3AccRows(id,P3_DT),tot=p3AccTotals(rows);
 const tc=Object.entries(tot).map(([c,o])=>`<div class="bcard"><div>${esc(c)} — ${o.n} مستند</div><b>${num(o.amt)}</b><small>${o.qty?'كمية '+qty(o.qty)+' • متوسط '+num(o.amt/o.qty):'إجمالي المبلغ'}</small></div>`).join('')||'<div class="muted">لا مستندات</div>';
 return `<h4 class="sech">📚 مستندات الحساب</h4>
 <div class="filters">${fld('النوع',sel('p3_dt',P3_TYPES,P3_DT,'onchange="P3_DT=this.value;render()"'))}
  <div class="fld"><label>&nbsp;</label><span style="display:flex;gap:4px;flex-wrap:wrap"><button class="btn sm" onclick="outDoc(p3AccDocsDoc('${id}'),'pdf')">📄 PDF</button><button class="btn sm" onclick="outDoc(p3AccDocsDoc('${id}'),'png')">🖼️ PNG</button><button class="btn sm" onclick="outDoc(p3AccDocsDoc('${id}'),'jpg')">🖼️ JPG</button><button class="btn sm" onclick="outDoc(p3AccDocsDoc('${id}'),'xls')">📗 Excel</button><button class="btn gold sm" onclick="p3SendDocs('${id}')">📤 إرسال للعميل</button></span></div></div>
 <div class="bcards">${tc}</div>
 ${tbl(['النوع','الرقم','التاريخ','العملة','الكمية','المبلغ'],rows.map(r=>[p3TName(r.t),esc(r.n),r.d,esc(r.cur),r.qty?qty(r.qty):'',num(r.amt)]))}`}
function p3SendDocs(id){const c=p3c();p3SendAuto(id,'مستندات الحساب: '+p3TName(P3_DT),'',()=>p3AccDocsDoc(id),{mode:c.autoMode==='text_only'?'pdf_text':c.autoMode})}
function p3AccSend(id){const c=p3c();p3SendAuto(id,'كشف حساب ورصيد','',()=>accDoc(id),{mode:c.autoMode==='text_only'?'pdf_text':c.autoMode})}
function p3CurPick(code){ACC_F.cur=ACC_F.cur===code?'all':code;render()}
PAGES.account=function(p){
 const r=P3_ACC0(p);if(!r||!r.html)return r;const c=p3c(),a=getAcc(p.id);if(!a)return r;
 /* الأيقونات حسب الإعدادات */
 const keys=[[/PDF/,'ai_pdf'],[/JPG/,'ai_jpg'],[/PNG/,'ai_png'],[/Excel|xls/i,'ai_xls'],[/طباعة|🖨/,'ai_print'],[/مشاركة|📤/,'ai_share'],[/مصادقة/,'ai_auth'],[/إشعار/,'ai_notice']];
 let tools=(r.tools||'').match(/<button[\s\S]*?<\/button>/g)||[];
 tools=tools.filter(b=>{for(const [re,k] of keys)if(re.test(b))return c[k]!==false;return true});
 if(c.ai_send!==false)tools.push(`<button class="tb orange" onclick="p3AccSend('${p.id}')">📤 إرسال للعميل</button>`);
 r.tools=tools.join('');
 /* شريط الاتصال المباشر */
 if(c.hidePhoneStrip||c.chIcons){
  r.html=r.html.replace(/<div class="acc-bottom-bar">[\s\S]*<\/div>\s*$/,'');
  if(c.chIcons&&a.phone)r.html+=`<div class="p3chrow"><button style="background:#25a244" title="واتساب" onclick="directAccMsg('${p.id}','wa')">💬</button><button style="background:#2a8bd0" title="تيليجرام" onclick="directAccMsg('${p.id}','tg')">✈️</button><button style="background:#e07b00" title="رسالة نصية" onclick="directAccMsg('${p.id}','sms')">✉️</button></div>`;
 }
 if(c.vpager)r.html=r.html.replace('<div class="bcards">','<div class="bcards p3vp sel">');
 if(c.accDocs)r.html+=p3AccDocsHtml(p.id);
 if(c.bilingual&&a.enName)r.title=r.title.replace(esc(a.name),esc(a.name)+' <small dir="ltr">| '+esc(a.enName)+'</small>');
 const af=r.after;r.after=()=>{try{af&&af()}catch(e){}
  document.querySelectorAll('.p3vp .bcard').forEach(el=>{const code=(el.firstElementChild?.textContent||'').trim().split(' ')[0];el.onclick=()=>p3CurPick(code);if(code===ACC_F.cur)el.classList.add('cursel')})};
 return r};

/* ---------- صفحة الحسابات: كل قسم في صفحة بسحب أفقي ---------- */
const P3_ACCS0=PAGES.accounts;
PAGES.accounts=function(){
 const c=p3c();if(!c.hpager)return P3_ACCS0();
 let pages=p3GroupOrder().map(g=>({g,as:DB.accounts.filter(a=>a.group===g.id)}));{const mv=p8HasMove(),f=pages.filter(p=>p.as.some(a=>mv.has(a.id)));if(c.hideEmpty||p8c().hideEmptyGroups!==false)pages=f.length?f:pages.filter(p=>p.as.length)}
 if(P3_GIDX<0){P3_GIDX=Math.max(0,pages.findIndex(p=>p.as.length))}if(P3_GIDX>=pages.length)P3_GIDX=0;
 const row=a=>{const bal=balanceLine(a.id);return `<div class="p3acc" data-s="${esc((a.name+' '+(a.enName||'')+' '+(a.phone||'')+' '+a.code).toLowerCase())}">
  <div style="min-width:0"><b class="lnk" onclick="go('account',{id:'${a.id}'})">${esc(a.name)}</b>${c.bilingual&&a.enName?`<small dir="ltr">${esc(a.enName)}</small>`:''}<small>${esc(a.code)}${a.phone&&!c.hidePhoneStrip?' • <span dir="ltr">'+esc(a.phone)+'</span>':''}</small><small>${esc(bal||'—')}</small></div>
  <div class="acts">${iconBtn('📄','كشف الحساب',`go('account',{id:'${a.id}'})`)}${iconBtn('✏️','تعديل',`newAccModal(null,null,'${a.id}')`)}${a.sys?'':iconBtn('🗑️','حذف',`delAcc('${a.id}')`)}</div></div>`};
 return{title:'🏦 الحسابات ودليل الحسابات',tools:`<button class="tb orange" onclick="newAccModal(null,null)">➕ حساب جديد</button>`,
  html:`<input id="p3aq" placeholder="🔎 بحث في كل الحسابات" style="width:100%;margin-bottom:6px">
  <div class="p3chips" id="p3chips">${pages.map((p,i)=>`<span class="p3chip ${i===P3_GIDX?'on':''}" onclick="p3GoPage(${i})">${esc(p.g.name)} (${p.as.length})</span>`).join('')}</div>
  <div class="p3hp" id="p3hp">${pages.map(p=>`<div class="p3pg"><div style="display:flex;justify-content:space-between;align-items:center"><h4 class="sech" style="margin:4px 0">📁 ${esc(p.g.name)}</h4><button class="btn gold sm" onclick="newAccModal(null,['${p.g.id}'])">＋ حساب</button></div>${p.as.map(row).join('')||'<div class="muted" style="padding:14px">لا حسابات في هذا القسم</div>'}</div>`).join('')}</div>
  <div class="muted" style="text-align:center;font-size:12px">↔ اسحب يميناً/يساراً للتنقل بين الأقسام</div>`,
  after:()=>{const hp=$('#p3hp');if(!hp)return;p3GoPage(P3_GIDX,true);
   let t;hp.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const i=Math.round(Math.abs(hp.scrollLeft)/Math.max(1,hp.clientWidth));if(i!==P3_GIDX){P3_GIDX=i;document.querySelectorAll('#p3chips .p3chip').forEach((e,k)=>e.classList.toggle('on',k===i));const ch=document.querySelectorAll('#p3chips .p3chip')[i];ch&&ch.scrollIntoView({inline:'center',block:'nearest'})}},80)},{passive:true});
   $('#p3aq').oninput=function(){const q=this.value.trim().toLowerCase();document.querySelectorAll('#p3hp .p3acc').forEach(d=>d.style.display=!q||d.dataset.s.includes(q)?'':'none')}}}};
function p3GoPage(i,instant){const hp=$('#p3hp');if(!hp)return;P3_GIDX=i;const rtl=getComputedStyle(hp).direction==='rtl';
 hp.scrollTo({left:(rtl?-1:1)*i*hp.clientWidth,behavior:instant?'auto':'smooth'});
 document.querySelectorAll('#p3chips .p3chip').forEach((e,k)=>e.classList.toggle('on',k===i))}

/* ---------- الوضع البسيط: دفتر عملاء وموردين مستقل عن النظام المحاسبي ---------- */
const P3S={t:'c'};
function p3sDB(){if(!DB.simple)DB.simple={parties:[],tx:[]};return DB.simple}
function p3sBal(pid){const m={};p3sDB().tx.filter(x=>x.pid===pid).forEach(x=>{m[x.cur]=(m[x.cur]||0)+(x.type==='debt'?x.amt:-x.amt)});return m}
function p3sBalTxt(pid,t){const m=p3sBal(pid),k=Object.keys(m).filter(c=>Math.abs(m[c])>0.0001);if(!k.length)return 'متزن';
 return k.map(c=>`${num(Math.abs(m[c]))} ${c} ${m[c]>0?(t==='c'?'عليه':'علينا له'):(t==='c'?'له':'لنا عنده')}`).join(' • ')}
function p3sText(pid,head){const p=p3sDB().parties.find(x=>x.id===pid);if(!p)return '';const L=[`*${DB.settings.personal.name||''}*`,head||'كشف حساب','الاسم: '+p.name,'التاريخ: '+today()];
 const tx=p3sDB().tx.filter(x=>x.pid===pid).sort((a,b)=>a.date<b.date?1:-1).slice(0,8);
 tx.forEach(x=>L.push(`${x.date} — ${x.type==='debt'?(p.t==='c'?'عليه':'علينا'):'سداد'} ${num(x.amt)} ${x.cur}${x.note?' ('+x.note+')':''}`));
 L.push('الرصيد: '+p3sBalTxt(pid,p.t));return L.join('\n')}
function p3sSend(pid,head,quiet,txid){const p=p3sDB().parties.find(x=>x.id===pid);if(!p)return;if(!p.phone){if(!quiet)toast('لا رقم جوال لهذا الحساب','err');return}
 const S=p8c().simple,ch=S.ch||'wa',mode=S.mode||'img_text',op=!!txid&&S.opOnly!==false;
 const text=op?p8SimpleOpText(pid,txid,head):p3sText(pid,head),docFn=op?()=>p3sTxDoc(pid,txid):()=>p3sDoc(pid);
 if(ch==='sms'||mode==='text_only'){if(ch==='w4b'){window.__waOvr='w4b';openChannel('wa',p.phone,text);window.__waOvr='';return}openChannel(ch==='sms'&&p3c().smsDirect&&isNative?'sms':ch,p.phone,text);return}
 if(ch==='w4b')window.__waOvr='w4b';else if(ch==='wa')window.__waOvr='wa';const f=ch==='tg'?tgDirect:waDirect;f(p.phone,text,docFn,mode).catch(e=>{if(!isCancel(e))toast(e.message,'err')}).finally(()=>{window.__waOvr=''})}
function p3sAuto(pid,head,txid){const S=p8c().simple;if(S.auto)p3sSend(pid,head,true,txid);if(S.speak){const p=p3sDB().parties.find(x=>x.id===pid);try{speakText('تم '+head+' للحساب '+p.name+'. الرصيد '+p3sBalTxt(pid,p.t),true)}catch(e){}}}
PAGES.simple=function(prm){
 P3S.t='c';const t='c',S=p3sDB(),L=S.parties.filter(p=>p.t===t);
 return{title:'🧰 الوضع البسيط',tools:`<button class="tb orange" onclick="p3sPartyModal()">➕ حساب عميل جديد</button><button class="tb gold" onclick="voiceAssistant();setTimeout(voiceListen,250)">🎙️ بالصوت</button>`,
  html:`<div class="note">دفتر ديون العملاء المبسّط — <b>مجاني ومستقل تماماً</b> عن النظام المحاسبي (لا قيود ولا مخزون ولا يُحتسب ضمن عمليات الاشتراك). افتح أي حساب وسجّل الدين أو السداد بأي عملة وأرسل الكشف بواتساب.</div>
  
  <input id="p3sq" placeholder="🔎 بحث" style="width:100%;margin-bottom:6px" oninput="document.querySelectorAll('.p3sr').forEach(d=>d.style.display=d.dataset.s.includes(this.value.trim().toLowerCase())?'':'none')">
  ${L.map(p=>`<div class="p3acc p3sr" data-s="${esc((p.name+' '+(p.phone||'')).toLowerCase())}" onclick="go('simpled',{id:'${p.id}'})"><div><b>${esc(p.name)}</b><small>${esc(p3sBalTxt(p.id,t))}</small></div><span>›</span></div>`).join('')||'<div class="muted" style="padding:14px">لا يوجد بعد — اضغط ➕</div>'}`}};
function PAGES_simpleTab(t){P3S.t=t;render()}
function p3sPartyModal(id){const p=id?p3sDB().parties.find(x=>x.id===id):null;
 window.img_sp_img='';
 modal({title:p?'✏️ تعديل الحساب':'➕ حساب عميل جديد',body:`<div class="grid2">${fld('الاسم',inp('sp_name',p?p.name:''))}${fld('رقم الجوال (يُرسل له الإشعار)',inp('sp_phone',p?p.phone:'','type="tel" dir="ltr"'))}${fld('العنوان',inp('sp_addr',p?p.addr||'':''))}${fld('ملاحظات',inp('sp_notes',p?p.notes||'':''))}</div>${imgField('sp_img','📷 صورة العميل / مستند')}${p&&p.img?`<img src="${p.img}" class="p3thumb">`:''}`,
  buttons:[{label:'💾 حفظ',cls:'btn orange',fn:()=>{const n=V('sp_name').trim();if(!n){toast('أدخل الاسم','err');return false}
   const o={name:n,phone:V('sp_phone').trim(),addr:V('sp_addr').trim(),notes:V('sp_notes').trim()};if(window.img_sp_img)o.img=window.img_sp_img;
   if(p)Object.assign(p,o);else p3sDB().parties.push({id:uid(),t:'c',...o});commit();render()}},{label:'إلغاء',cls:'btn'}]})}
function p3sDetails(id){const p=p3sDB().parties.find(x=>x.id===id);if(!p)return;const tx=p3sDB().tx.filter(x=>x.pid===id);
 modal({title:'ℹ️ '+esc(p.name),body:`${p.img?`<img src="${p.img}" style="max-width:100%;border-radius:10px">`:''}<div class="kvs"><div>📱 <span dir="ltr">${esc(p.phone||'—')}</span></div><div>📍 ${esc(p.addr||'—')}</div><div>📝 ${esc(p.notes||'—')}</div><div>عدد العمليات: ${tx.length}</div><div><b>الرصيد:</b> ${esc(p3sBalTxt(id,'c'))}</div></div>`,buttons:[{label:'💬 إرسال الكشف',cls:'btn orange',fn:()=>p3sSend(id,'كشف حساب')},{label:'إغلاق',cls:'btn'}]})}
PAGES.simpled=function({id}){P5_LASTP=id;const p=p3sDB().parties.find(x=>x.id===id);if(!p)return{title:'—',html:'لا يوجد'};
 const bal=p3sBal(id),cards=Object.entries(bal).map(([c,v])=>`<div class="bcard ${v>0?'dr':v<0?'cr':''}"><div>${esc(c)}</div><b>${num(Math.abs(v))}</b><small>${v>0?(p.t==='c'?'عليه':'علينا له'):v<0?(p.t==='c'?'له':'لنا عنده'):'متزن'}</small></div>`).join('')||'<div class="muted">لا حركة</div>';
 const tx=p3sDB().tx.filter(x=>x.pid===id).sort((a,b)=>a.date<b.date?1:-1);
 return{title:`🧰 ${esc(p.name)}`,tools:`<button class="tb orange" onclick="p3sTxModal('${id}')">➕ عملية</button><button class="tb gold" onclick="voiceAssistant();setTimeout(voiceListen,250)">🎙️</button><button class="tb" onclick="p3sDetails('${id}')">ℹ️ تفاصيل</button><button class="tb" onclick="p3sSend('${id}','كشف حساب')">💬 إرسال الكشف</button><button class="tb" onclick="outDoc(p3sDoc('${id}'),'pdf')">📄 PDF</button><button class="tb" onclick="outDoc(p3sDoc('${id}'),'png')">🖼️ PNG</button><button class="tb" onclick="outDoc(p3sDoc('${id}'),'xls')">📗 Excel</button><button class="tb" onclick="p3sPartyModal('${id}')">✏️</button><button class="tb" onclick="p3sDelParty('${id}')">🗑️</button>`,
  html:`<div class="bcards">${cards}</div><div dir="ltr" style="text-align:right;color:#6b7a72">${esc(p.phone||'')}</div><button class="p8wa" title="إرسال كشف الحساب PDF إلى واتساب" onclick="p8SimpleStmtWa('${id}')">💬</button>
  ${tbl(['التاريخ','النوع','العملة','المبلغ','البيان',''],tx.map(x=>[x.date,x.type==='debt'?'عليه':'له (سداد)',esc(x.cur),num(x.amt),esc(x.note||'')+(x.img?` <img src="${x.img}" class="p3thumb" style="width:36px;height:36px">`:''),`${iconBtn('✏️','تعديل',`p3sTxModal('${id}','${x.id}')`)}${iconBtn('🗑️','حذف',`p3sDelTx('${id}','${x.id}')`)}`]))}`}};
function p3sDoc(id){const p=p3sDB().parties.find(x=>x.id===id),tx=p3sDB().tx.filter(x=>x.pid===id).sort((a,b)=>a.date>b.date?1:-1),bal=p3sBal(id);
 return{kind:'list',title:'كشف حساب — '+p.name,meta:[['التاريخ',today()],['الهاتف',p.phone||'']],sections:[{cols:['التاريخ','النوع','العملة','المبلغ','البيان'],rows:tx.map(x=>[x.date,x.type==='debt'?(p.t==='c'?'عليه':'علينا'):'سداد',x.cur,num(x.amt),esc(x.note||'')]),txt:[1,4]}],totals:Object.entries(bal).map(([c,v])=>['الرصيد '+c,num(Math.abs(v))+' '+(v>0?(p.t==='c'?'عليه':'علينا له'):v<0?(p.t==='c'?'له':'لنا عنده'):'')]),sig:false}}
function p3sTxModal(pid,txid){window.img_st_img='';const p=p3sDB().parties.find(x=>x.id===pid),old=txid?p3sDB().tx.find(x=>x.id===txid):null;
 modal({title:old?'✏️ تعديل عملية':'➕ عملية جديدة',body:`<div class="grid2">${fld('النوع',sel('st_type',[['debt','🔴 عليه — يدين لك'],['pay','🟢 له — سداد/دفعة منه']],old?old.type:'debt'))}${fld('العملة',sel('st_cur',curOpts(),old?old.cur:baseCur()))}${fld('المبلغ',numInp('st_amt',old?old.amt:''))}${fld('التاريخ',`<input type="date" id="st_date" value="${old?old.date:today()}">`)}</div>${fld('البيان',inp('st_note',old?old.note:''))}${imgField('st_img','📷 صورة إيصال/مستند')}`,
  buttons:[{label:'💾 حفظ',cls:'btn orange',fn:()=>{const a=N('st_amt');if(!(a>0)){toast('أدخل المبلغ','err');return false}
   const o={pid,type:V('st_type'),cur:V('st_cur'),amt:a,date:V('st_date')||today(),note:V('st_note')};if(window.img_st_img)o.img=window.img_st_img;window.img_st_img='';
   const nid=old?old.id:uid();if(old)Object.assign(old,o);else p3sDB().tx.push({id:nid,...o});commit();render();setTimeout(()=>p3sAuto(pid,old?'تعديل عملية':'تسجيل عملية',nid),300)}},{label:'إلغاء',cls:'btn'}]})}
async function p3sDelTx(pid,id){if(!await confirmBox('حذف هذه العملية؟'))return;const S=p3sDB();S.tx=S.tx.filter(x=>x.id!==id);commit();render()}
async function p3sDelParty(id){if(!await confirmBox('حذف الحساب وكل عملياته؟'))return;const S=p3sDB();S.parties=S.parties.filter(x=>x.id!==id);S.tx=S.tx.filter(x=>x.pid!==id);commit();back()}
