/* ===== المرحلة 8: صفحة الحساب الجديدة، كشف مفصّل، إشعارات بالتفقيط والعملة العربية، واتساب أعمال، تيليجرام، عملاء بسيط، نسخ احتياطي لمجلد ===== */
const P8_DEF={itemsNotice:true,arCur:true,tfqBal:true,docAcc:true,waApp:'wa',tgMode:'img_text',authText:'نفيدكم بأن رصيدكم لدينا حسب سجلاتنا بتاريخ {التاريخ} هو الموضح أدناه. نرجو مراجعته وإفادتنا بالمصادقة أو الملاحظات.',authTfq:true,authSig:true,authCust:true,authMode:'img_text',balTitle:'إشعار رصيد',balImg:true,balMode:'img_text',
 simple:{auto:true,ch:'wa',mode:'img_text',opOnly:true,bal:true,tfq:true,speak:false}};
function p8c(){const s=DB.settings;const o=s.p8=Object.assign({},P8_DEF,s.p8||{});o.simple=Object.assign({},P8_DEF.simple,o.simple||{});return o}
const p8Ar=c=>(p8c().arCur!==false?curName(c):c);
/* ---------- نص الإشعار ---------- */
function p8CurRe(){const cs=(DB.currencies||[]).map(x=>x.code).filter(Boolean);return cs.length?new RegExp('(^|[^A-Za-z])('+cs.join('|')+')(?![A-Za-z])','g'):null}
function p8Detail(detail){
 const c=p8c(),t=p7c(),re=p8CurRe(),out=[];
 String(detail||'').split('\n').forEach(line=>{
  const tf=[];
  if(t.notice&&!/^الصنف/.test(line)){let m;const r2=/(المبلغ|الصافي|المدفوع|المتبقي|بعنا|واشترينا)[:\s]*([\d,]+(?:\.\d+)?)\s*([A-Za-z]{2,5})/g;
   while((m=r2.exec(line))){const v=parseFloat(m[2].replace(/,/g,''));if(v>0&&curObj(m[3].toUpperCase()))tf.push('✍️ '+(/^(المبلغ|الصافي)$/.test(m[1])?'':m[1]+' ')+'كتابةً: '+p8Words(v,m[3].toUpperCase()))}
   const r3=/(المدفوع|المتبقي)\s*:\s*([\d,]+(?:\.\d+)?)/g;
   if(!tf.length&&/(المدفوع|المتبقي)/.test(line)&&!/[A-Za-z]{3}/.test(line)){}}
  out.push(c.arCur!==false&&re?line.replace(re,(m,a,b)=>a+curName(b)):line);tf.forEach(x=>out.push(x))});
 return out.join('\n')}
function p8Words(v,code){return tafqeet(v,curName(code))}
function p8BalBlock(accId){
 const c=p8c(),b=balance(accId),ks=Object.keys(b.cur);if(!ks.length)return '';
 const L=[];ks.forEach(k=>{const v=r2(b.cur[k].dr-b.cur[k].cr);
  L.push(v===0?`0 ${p8Ar(k)} (متزن)`:`${num(Math.abs(v))} ${p8Ar(k)} ${v>0?DB.settings.notif.owe:DB.settings.notif.have}`);
  if(v!==0&&c.tfqBal!==false&&p7c().notice)L.push('✍️ كتابةً: '+p8Words(Math.abs(v),k))});
 return L.join('\n')}
function noticeText(accId,title,detail){
 const n=DB.settings.notif,P=DB.settings.personal,c=p8c(),a=getAcc(accId),L=[];
 if(n.showIO&&n.intro)L.push(n.intro);L.push(`*${P.name}*`,title);
 if(n.date)L.push('التاريخ: '+today()+(DB.settings.other.showTime?' '+nowTime():''));
 if(a&&c.docAcc!==false)L.push(`الحساب: ${a.name} — رقم الحساب: ${a.code}${a.phone?' — الجوال: '+a.phone:''}`);
 if(n.details&&detail)L.push(p8Detail(detail));
 const bb=p8BalBlock(accId);if(bb)L.push('الرصيد: '+bb);
 if(n.showIO&&n.outro)L.push(n.outro);return L.join('\n')}
/* ---------- رقم الحساب والجوال على صور المستندات ---------- */
function p8AccMeta(m,id,lbl){const a=getAcc(id);if(!a||p8c().docAcc===false)return m;
 const L=lbl?lbl+' ':'';m=m.filter(x=>!/^(رقم الحساب|جوال)/.test(String(x[0])));
 m.push([L+'رقم الحساب',a.code]);if(a.phone)m.push([L+'جوال الحساب',a.phone]);return m}
function invoiceDoc(i){const d=invoiceDoc_o(i);d._src={k:'inv',o:i};d.meta=p8AccMeta(d.meta.filter(x=>x[0]!=='الهاتف'),i.acc);return d}
function voucherDoc(v){const d=voucherDoc_o(v);d._src={k:'vch',o:v};d.meta=p8AccMeta(d.meta,v.acc);return d}
function journalDoc(j){const d=journalDoc_o(j);d._src={k:'jrn',o:j};d.meta=p8AccMeta(p8AccMeta(d.meta,j.from,'(مدين)'),j.to,'(دائن)');return d}
function exchangeDoc(x){const d=exchangeDoc_o(x);d._src={k:'exc',o:x};d.meta=p8AccMeta(d.meta,x.acc);return d}
/* ---------- كشف الحساب المفصّل ---------- */
function p8Notes(l){const m={inv:'invoices',vch:'vouchers',jrn:'journals',exc:'exchanges'}[l.docType];const d=m&&DB[m].find(x=>x.id===l.docId);return d&&d.notes?String(d.notes):''}
let P8_DF={};
function p8DocKey(l){if(l.docType==='inv'){const i=DB.invoices.find(x=>x.id===l.docId);return i?invKey(i):'inv'}if(l.docType==='vch'){const v=DB.vouchers.find(x=>x.id===l.docId);return v?(v.type==='receipt'?'vr':'vp'):'vch'}return({jrn:'jr',exc:'ex'})[l.docType]||l.docType}
function p8Stmt(id,{from='',to=''}={}){
 const dt=P8_DF[id]||'';const L=LEDGER().filter(l=>l.acc===id&&l.date<=(to||'9999')&&(!dt||p8DocKey(l)===dt));let curs=[...new Set(L.map(l=>l.cur))];if(!curs.length)curs=[baseCur()];
 const showT=DB.settings.other.showTime,map={};
 curs.forEach(c=>{const ls=L.filter(l=>l.cur===c);let run=0;ls.filter(l=>from&&l.date<from).forEach(l=>run+=l.dr-l.cr);run=r2(run);const open=run,rows=[];let td=0,tc=0;
  ls.filter(l=>!from||l.date>=from).forEach(l=>{run=r2(run+l.dr-l.cr);td+=l.dr;tc+=l.cr;
   rows.push({date:l.date+(showT?' '+(l.time||''):''),doc:`${docKindName(l.docType)} ${docNo(l.docType,l.docId)}`,desc:l.desc||'',notes:p8Notes(l),dr:l.dr,cr:l.cr,run})});
  map[c]={rows,td:r2(td),tc:r2(tc),run,open}});
 return{curs,map}}
function p8Cards(c,S,asc){const o=S.map[c];let L=o.rows.map(r=>`<div class="p8r"><div class="p8r1"><span class="p8d">📅 ${esc(r.date)}</span><span class="p8doc">${esc(r.doc)}</span></div><div class="p8ds">${esc(r.desc)}</div>${r.notes?`<div class="p8nt">📝 ${esc(r.notes)}</div>`:''}<div class="p8r3"><div class="dr"><small>${dLbl()}</small><b>${r.dr?num(r.dr):'—'}</b></div><div class="cr"><small>${cLbl()}</small><b>${r.cr?num(r.cr):'—'}</b></div><div class="bl"><small>الرصيد</small><b>${esc(balText(r.run,p8Ar(c)))}</b></div></div></div>`);
 if(!asc)L=L.reverse();if(!L.length)L=['<div class="muted" style="padding:18px;text-align:center">لا توجد حركات في هذه الفترة</div>'];
 return `<div class="p8rows">${L.join('')}</div>`}
const P8_COLS=()=>['التاريخ','المستند','البيان','ملاحظات',dLbl(),cLbl(),'الرصيد'];
function p8RowsHtml(c,S,asc){const o=S.map[c];const rows=o.rows.map(r=>[r.date,esc(r.doc),`<span style="direction:rtl;display:inline-block">${esc(r.desc)}</span>`,esc(r.notes),r.dr?num(r.dr):'',r.cr?num(r.cr):'',balText(r.run,p8Ar(c))]);
 return asc?rows:rows.reverse()}
function statementDoc(accId,{from='',to='',cur='all',all=false}={}){
 const a=getAcc(accId),PR=DB.settings.print,S=p8Stmt(accId,{from,to});let curs=S.curs;
 if(cur!=='all')curs=curs.filter(c=>c===cur);else if(!all&&!PR.allCur){const f=curs.filter(c=>c===baseCur());curs=f.length?f:curs}
 if(!curs.length)curs=[cur==='all'?baseCur():cur];
 const sections=[],tot=[];let ops=0;
 curs.forEach(c=>{const o=S.map[c]||{rows:[],td:0,tc:0,run:0,open:0};ops+=o.rows.length;
  const rows=o.rows.map(r=>[r.date,esc(r.doc),`<span style="direction:rtl;display:inline-block">${esc(r.desc)}</span>`,esc(r.notes),r.dr?num(r.dr):'',r.cr?num(r.cr):'',balText(r.run,p8Ar(c))]);
  if(from)rows.unshift([from,'','<b>رصيد سابق</b>','','','',o.open?balText(o.open,p8Ar(c)):'0.00 '+p8Ar(c)]);
  sections.push({title:`العملة: ${c} — ${curName(c)}`,cols:P8_COLS(),rows:PR.asc?rows:[...rows].reverse(),txt:[2,3],foot:[['','','الإجمالي','',num(o.td),num(o.tc),balText(o.run,p8Ar(c))]]});
  tot.push([`إجمالي ${dLbl()} (${curName(c)})`,num(o.td)],[`إجمالي ${cLbl()} (${curName(c)})`,num(o.tc)],[`الرصيد (${curName(c)})`,balText(o.run,p8Ar(c))])});
 return{kind:'stmt',title:`كشف حساب — ${a.name} — رقم ${a.code}${P8_DF[accId]?' — '+p3TName(P8_DF[accId]):''}`,font:PR.stmtFont,sig:false,
  meta:[['اسم صاحب الحساب',a.name],['رقم الحساب',a.code],['القسم',GRP[a.group].name],['الجوال',a.phone],['من',from||'البداية'],['إلى',to||today()],['عدد العمليات',ops]],sections,totals:tot,notes:PR.stmtNote}}
function accDoc(id){return statementDoc(id,{from:V('as_from')||ACC_F.from,to:V('as_to')||ACC_F.to,cur:'all',all:true})}
/* ---------- صفحة الحساب ---------- */
let P8_CUR={};
function p8Menu(title,items){modal({title,body:'<div class="p8mh"></div>',buttons:[...items.map(i=>({label:i[0],cls:i[2]||'btn',fn:()=>{setTimeout(i[1],30)}})),{label:'إغلاق',cls:'btn'}]})}
function p8SetDf(id,k){P8_DF[id]=k;render()}
function p8Dots(id){const cur=P8_DF[id]||'';
 const T=[['sale','🧾 فواتير المبيعات'],['purchase','🛒 فواتير المشتريات'],['vr','📥 سندات القبض'],['vp','📤 سندات الصرف'],['jr','📒 القيود اليومية'],['ex','💱 المصارفة'],['pret','↩️ مردودات المشتريات'],['sret','↩️ مردودات المبيعات']];
 p8Menu('⋯ مستندات الحساب (اضغط لعرضه في الكشف)',[...T.map(([k,l])=>[(cur===k?'✅ ':'')+l,()=>p8SetDf(id,cur===k?'':k),cur===k?'btn orange':'btn']),...(cur?[['🔄 عرض كل الحركات',()=>p8SetDf(id,''),'btn gold']]:[]),['✏️ تعديل الحساب',()=>newAccModal(null,null,id),'btn gold'],...(getAcc(id).sys?[]:[['🗑️ حذف الحساب',()=>delAcc(id).then(()=>back()),'btn']])])}
function p8Export(id){
 p8Menu('📤 تصدير',[['📄 PDF',async()=>{const d=accDoc(id);await deliverFile(await docPdfBlob(d),safeName(d.title)+'.pdf',{share:false})}],['🖼️ صورة',()=>outDoc(accDoc(id),'png')],['📗 Excel',()=>outDoc(accDoc(id),'xls')]])}
function p8Talk(id){p8Menu('💬 إرسال إلى العميل',[['💬 كشف الحساب (واتساب)',()=>p7AccWa(id),'btn green'],['✅ مصادقة على الرصيد',()=>p8AuthSend(id)],['📨 إشعار الرصيد',()=>p8BalSend(id)]])}
/* ---------- ورقة المصادقة وإشعار الرصيد ---------- */
function p8BalDoc(id,kind){const a=getAcc(id),c=p8c(),b=balance(id),ks=Object.keys(b.cur),N=DB.settings.notif,isA=kind==='auth';
 const rows=ks.map(k=>{const v=r2(b.cur[k].dr-b.cur[k].cr);return[curName(k)+' ('+k+')',v===0?'متزن':num(Math.abs(v)),v===0?'—':(v>0?N.owe:N.have),(c.tfqBal!==false&&v!==0&&p7c().notice)?p8Words(Math.abs(v),k):'']});
 const body=isA?String(c.authText||'').replace('{التاريخ}',today()).replace('{الاسم}',a.name):'';
 const cust=isA&&c.authCust!==false?'\nمصادقة صاحب الحساب:  ☐ مصادق   ☐ غير مصادق\nالملاحظات: ................................\nالاسم: ....................  التوقيع: ....................':'';
 return{kind:isA?'auth':'bal',title:`${isA?'مصادقة على رصيد':(c.balTitle||'إشعار رصيد')} — ${a.name} — رقم ${a.code}`,
  meta:[['اسم صاحب الحساب',a.name],['رقم الحساب',a.code],['الجوال',a.phone||''],['التاريخ',today()+(DB.settings.other.showTime?' '+nowTime():'')]],
  sections:[{title:'الأرصدة',cols:['العملة','الرصيد','الجانب','كتابةً'],rows:rows.length?rows:[['—','0','متزن','']],txt:[0,3]}],totals:[],notes:(body+cust)||undefined,sig:isA?c.authSig!==false:true}}
function p8AuthSend(id){const a=getAcc(id),c=p8c();if(!a)return;
 sendNotice(id,noticeText(id,'طلب مصادقة على الرصيد','')+'\n'+String(c.authText||'').replace('{التاريخ}',today()).replace('{الاسم}',a.name),()=>p8BalDoc(id,'auth'),c.authMode)}
function p8BalSend(id){const c=p8c();sendNotice(id,noticeText(id,c.balTitle||'إشعار رصيد',''),c.balImg!==false?()=>p8BalDoc(id,'bal'):null,c.balMode)}
function p8DocList(id,t){P3_DT=t;const rows=p3AccRows(id,t),tot=p3AccTotals(rows);
 const tc=Object.entries(tot).map(([c,o])=>`<div class="bcard"><div>${esc(p8Ar(c.split('→')[0]))} — ${o.n} مستند</div><b>${num(o.amt)}</b></div>`).join('')||'<div class="muted">لا توجد مستندات من هذا النوع</div>';
 modal({title:p3TName(t)+' — '+esc(accName(id)),wide:true,body:`<div class="bcards">${tc}</div>`+tbl(['النوع','الرقم','التاريخ','العملة','الكمية','المبلغ'],rows.map(r=>[p3TName(r.t),esc(r.n),r.d,esc(r.cur),r.qty?qty(r.qty):'',num(r.amt)])),
  buttons:[{label:'📄 PDF',cls:'btn orange',fn:()=>outDoc(p3AccDocsDoc(id),'pdf'),keep:true},{label:'🖼️ PNG',cls:'btn gold',fn:()=>outDoc(p3AccDocsDoc(id),'png'),keep:true},{label:'📗 Excel',cls:'btn gold',fn:()=>outDoc(p3AccDocsDoc(id),'xls'),keep:true},{label:'إغلاق',cls:'btn'}]})}
function p8Cur(id,c){P8_CUR[id]=c;ACC_F.cur='all';render()}
function p8Step(id,dir){const S=p8Stmt(id,ACC_F),i=S.curs.indexOf(P8_CUR[id]||S.curs[0]);if(S.curs.length<2){toast('لا توجد عملة أخرى في هذا الحساب','ok');return}P8_CUR[id]=S.curs[(i+dir+S.curs.length)%S.curs.length];render()}
PAGES.account=function({id}){const a=getAcc(id);if(!a)return{title:'—',html:'لا يوجد'};
 const S=p8Stmt(id,ACC_F),PR=DB.settings.print;let cur=P8_CUR[id];if(ACC_F.cur&&ACC_F.cur!=='all'&&S.map[ACC_F.cur])cur=ACC_F.cur;if(!S.map[cur])cur=S.curs[0];P8_CUR[id]=cur;
 const o=S.map[cur],chips=S.curs.map(c=>{const v=r2(S.map[c].run);return `<button class="p8chip ${c===cur?'on':''} ${v>0?'dr':v<0?'cr':''}" onclick="p8Cur('${id}','${c}')"><span>${esc(p8Ar(c))}</span><b>${num(Math.abs(v))}</b><small>${v>0?dLbl():v<0?cLbl():'متزن'}</small></button>`}).join('');
 const bal=r2(o.run);
 return{title:`🧾 ${esc(a.name)} <small class="muted">${esc(a.code)} • ${esc(GRP[a.group].name)}${a.phone?' • <span dir="ltr">'+esc(a.phone)+'</span>':''}</small>${a.enName?` <small dir="ltr">| ${esc(a.enName)}</small>`:''}`,search:true,
  tools:`<button class="tb p8ic" title="مستندات الحساب" onclick="p8Dots('${id}')">⋯</button><button class="tb p8ic" title="تصدير وطباعة" onclick="p8Export('${id}')">📤</button><button class="tb p8ic" title="تواصل وإرسال" onclick="p8Talk('${id}')">💬</button>`,
  html:`${a.limit?`<div class="note">سقف الحساب: ${num(a.limit)} ${baseCur()}</div>`:''}
  ${P8_DF[id]?`<div class="note">🔎 الكشف يعرض: <b>${esc(p3TName(P8_DF[id]))}</b> فقط — <button class="btn sm gold" onclick="p8SetDf('${id}','')">عرض كل الحركات</button></div>`:''}<div class="p8chips">${chips}${S.curs.length>1?`<button class="p8chip sw" title="العملة التالية" onclick="p8Step('${id}',1)">⇅<small>عملة أخرى</small></button>`:''}</div>
  <div class="filters p8f">${fld('من تاريخ',`<input type="date" id="as_from" value="${ACC_F.from}">`)}${fld('إلى تاريخ',`<input type="date" id="as_to" value="${ACC_F.to}">`)}<div class="fld"><label>&nbsp;</label><button class="btn orange" onclick="ACC_F={from:V('as_from'),to:V('as_to'),cur:'all'};render()">عرض الكشف</button></div></div>
  <div id="p8st" class="p8st"><h4 class="sech">📒 ${esc(curName(cur))} (${cur}) <small class="muted">${o.rows.length} حركة${S.curs.length>1?' — اسحب لأعلى/أسفل لعملة أخرى':''}</small></h4>
   ${p8Cards(cur,S,PR.asc)}</div>
  <div class="p8bar"><div class="p8tot"><div class="dr"><small>إجمالي ${dLbl()} (عليه)</small><b>${num(o.td)}</b></div><div class="cr"><small>إجمالي ${cLbl()} (له)</small><b>${num(o.tc)}</b></div><div class="bl ${bal>0?'dr':bal<0?'cr':''}"><small>الرصيد</small><b>${bal===0?'متزن':num(Math.abs(bal))}</b><small>${esc(p8Ar(cur))} ${bal>0?dLbl():bal<0?cLbl():''}</small></div></div></div>
  <button class="p8wa" title="إرسال كشف الحساب PDF إلى واتساب العميل" onclick="p7AccWa('${id}')"><svg viewBox="0 0 32 32" width="30" height="30"><path fill="#fff" d="M16 3C9 3 3.4 8.6 3.4 15.5c0 2.4.7 4.6 1.9 6.5L3.5 29l7.2-1.9c1.8 1 3.200 1.500 5.300 1.500 7 0 12.600-5.600 12.600-12.500S23 3 16 3zm6.300 17.600c-.3.800-1.600 1.500-2.200 1.600-.6.100-1.300.100-2.100-.100-.5-.2-1.200-.4-2-.8-3.500-1.500-5.700-5-5.900-5.300-.2-.2-1.400-1.900-1.400-3.600s.9-2.500 1.200-2.900c.3-.3.700-.4.900-.4h.7c.2 0 .5-.1.800.600.300.700 1 2.500 1.100 2.700.1.200.1.400 0 .600-.1.200-.2.400-.4.600l-.5.600c-.2.200-.4.400-.2.800.2.400 1 1.600 2.100 2.600 1.400 1.200 2.600 1.600 3 1.800.4.200.6.100.8-.1.200-.3 1-1.100 1.300-1.500.3-.4.500-.300.900-.2l2.400 1.100c.4.200.6.300.7.400.1.300.1.900-.200 1.700z"/></svg></button>`,
  after:()=>{const el=document.getElementById('p8st');if(!el)return;let y0=null,t0=0;
   el.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;t0=Date.now()},{passive:true});
   el.addEventListener('touchend',e=>{if(y0==null)return;const dy=e.changedTouches[0].clientY-y0;y0=null;if(Math.abs(dy)>90&&Date.now()-t0<600&&el.scrollTop<=0)p8Step(id,dy<0?1:-1)},{passive:true})}}};
/* إرسال كشف الحساب PDF لواتساب */
async function p7AccWa(id){const a=getAcc(id);if(!a)return;
 if(!a.phone){toast('لا يوجد رقم جوال لهذا الحساب','err');return}
 const text=noticeText(id,P8_DF[id]?'كشف '+p3TName(P8_DF[id]):'كشف حساب كامل (PDF)','')+'\nالفترة: '+(V('as_from')||ACC_F.from||'من البداية')+' → '+(V('as_to')||ACC_F.to||today());
 try{await p8Send(a.phone,text,()=>accDoc(id),'pdf_text',p8c().tgMode)}catch(e){if(!isCancel(e))toast(e.message,'err')}}
/* ---------- واتساب عادي/أعمال + تيليجرام ---------- */
function p8WaApp(){return window.__waOvr||p8c().waApp}
function p8WaUrl(dg,text){const w=p8WaApp();
 if(w==='w4b'&&/Android/i.test(navigator.userAgent)&&!isNative)return `intent://send?phone=${dg}&text=${encodeURIComponent(text)}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;end`;
 return `https://wa.me/${dg}?text=${encodeURIComponent(text)}`}
async function tgDirect(phone,text,docFn,mode){
 const dg=normPhone(phone).replace(/\D/g,'');let blob=null,fn='',mime='image/png';
 try{if(docFn&&mode!=='text_only'){const d=typeof docFn==='function'?docFn():docFn;
  if(mode==='pdf_only'||mode==='pdf_text'){blob=await docPdfBlob(d);fn=safeName(d.title)+'.pdf';mime='application/pdf'}else{blob=await canvasBlob(await bodyToCanvas(docBody(d)),'png');fn=safeName(d.title)+'.png'}}}catch(e){blob=null}
 if(isNative&&blob&&p8c().tgMode!=='text'){try{const b64=await blobB64(blob);await nat('QwairahNative','shareTelegram',{base64:b64,mime,name:fn,text,phone:dg});return true}catch(e){}}
 if(isNative&&!blob){try{await copyText(text);await nat('QwairahNative','openTelegramChat',{phone:dg,text});toast('نُسخ النص — الصقه في المحادثة','ok');return true}catch(e){}}
 if(blob&&p8c().tgMode!=='text'){toast('اختر تيليجرام ثم صاحب الحساب في قائمة المشاركة','ok');const r=await deliverFile(blob,fn,{title:'تيليجرام',text,share:true});if(r==='shared'||r==='saved'||r==='cancel')return true}
 await copyText(text);toast('نُسخ نص الرسالة — الصقه في المحادثة','ok');
 openExternal(isNative?`tg://resolve?phone=${dg}&text=${encodeURIComponent(text)}`:`https://t.me/+${dg}`);return true}
async function p8Send(phone,text,docFn,mode,tgm){const ch=(DB.settings.p3&&DB.settings.p3.autoCh)||'wa';
 if(ch==='tg')return tgDirect(phone,text,docFn,mode);return waDirect(phone,text,docFn,mode)}
/* ---------- عملاء بسيط ---------- */
function p8SBal(pid){const p=p3sDB().parties.find(x=>x.id===pid),m=p3sBal(pid),S=p8c().simple,L=[];
 Object.keys(m).forEach(c=>{const v=m[c];L.push(v===0?`0 ${p8Ar(c)} (متزن)`:`${num(Math.abs(v))} ${p8Ar(c)} ${v>0?'عليه':'له'}`);if(v!==0&&S.tfq)L.push('✍️ كتابةً: '+p8Words(Math.abs(v),c))});return L.join('\n')||'0'}
function p8SimpleOpText(pid,txid,head){const p=p3sDB().parties.find(x=>x.id===pid),x=p3sDB().tx.find(t=>t.id===txid),S=p8c().simple;if(!p||!x)return p3sText(pid,head);
 const L=[`*${DB.settings.personal.name||''}*`,head||'إشعار عملية',`الحساب: ${p.name}${p.phone?' — '+p.phone:''}`,'التاريخ: '+x.date,
  'النوع: '+(x.type==='debt'?'عليه — دين':'له — سداد'),`المبلغ: ${num(x.amt)} ${p8Ar(x.cur)}`];
 if(S.tfq)L.push('✍️ كتابةً: '+p8Words(x.amt,x.cur));if(x.note)L.push('البيان: '+x.note);
 if(S.bal)L.push('الرصيد الحالي: '+p8SBal(pid));return L.join('\n')}
function p3sTxDoc(pid,txid){const p=p3sDB().parties.find(x=>x.id===pid),x=p3sDB().tx.find(t=>t.id===txid),S=p8c().simple;
 const tot=[['المبلغ',num(x.amt)+' '+p8Ar(x.cur)]];if(S.bal)Object.entries(p3sBal(pid)).forEach(([c,v])=>tot.push(['الرصيد الحالي '+p8Ar(c),v===0?'متزن':num(Math.abs(v))+' '+(v>0?'عليه':'له')]));
 return{kind:'vch',title:'إشعار عملية — '+(x.type==='debt'?'عليه':'له (سداد)'),font:DB.settings.print.vchFont,
  meta:[['اسم الحساب',p.name],['جوال الحساب',p.phone||''],['التاريخ',x.date],['النوع',x.type==='debt'?'عليه — دين':'له — سداد'],['العملة',curName(x.cur)],['البيان',x.note||'']],
  sections:[],totals:tot,words:S.tfq?tafqeet(x.amt,curName(x.cur)):'',notes:'',image:x.img}}
function p8SimpleStmtWa(id){const p=p3sDB().parties.find(x=>x.id===id);if(!p)return;if(!p.phone){toast('لا رقم جوال لهذا الحساب','err');return}
 p8Send(p.phone,p3sText(id,'كشف حساب'),()=>p3sDoc(id),'pdf_text').catch(e=>{if(!isCancel(e))toast(e.message,'err')})}
/* ---------- نسخة احتياطية مباشرة في مجلد ---------- */
function p8Idb(){return new Promise((res,rej)=>{const r=indexedDB.open('qs_fs',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function p8HGet(){try{const d=await p8Idb();return await new Promise(res=>{const q=d.transaction('h').objectStore('h').get('bk');q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})}catch(e){return null}}
async function p8HSet(h){const d=await p8Idb();return new Promise(res=>{const t=d.transaction('h','readwrite');t.objectStore('h').put(h,'bk');t.oncomplete=()=>res()})}
async function p8PickFolder(){if(isNative){toast('في تطبيق الأندرويد تُحفظ النسخ في المستندات داخل المسار المكتوب أعلاه','ok');return}
 if(!window.showDirectoryPicker){toast('هذا المتصفح لا يدعم اختيار مجلد (استخدم كروم على الكمبيوتر) — ستُحفظ النسخ في التنزيلات','err');return}
 try{const h=await window.showDirectoryPicker({mode:'readwrite'});await p8HSet(h);DB.settings.backup.folderName=h.name;commit();toast('تم اختيار المجلد: '+h.name,'ok');render()}catch(e){if(!isCancel(e)&&e.name!=='AbortError')toast(e.message,'err')}}
async function p8SaveBackup(blob,name,o){const tg=(DB.settings.backup&&DB.settings.backup.target)||'phone';
 if(tg==='drive'){const r=await deliverFile(blob,name,Object.assign({share:true,title:'نسخة احتياطية قـويــره سوفت'},o||{},{share:true}));if(r!=='cancel'&&r!=='fail')toast('اختر Google Drive ثم المجلد من قائمة المشاركة','ok');return r}
 const r0=await p8SaveBackup1(blob,name);
 if(tg==='both'&&r0==='saved'){try{await deliverFile(blob,name,Object.assign({share:true,title:'نسخة احتياطية قـويــره سوفت'},o||{},{share:true}))}catch(e){}}
 return r0}
async function p8SaveBackup1(blob,name){
 if(isNative){const dir=(DB.settings.backup.folder||'QwairahSoft/Backups').replace(/^\/+|\/+$/g,'');
  try{const data=await blobB64(blob);try{const r=await nat('QwairahNative','saveFile',{dir,name,base64:data,mime:blob.type||'application/octet-stream'});if(r&&r.ok!==false){toast('حُفظت النسخة في المستندات/'+dir,'ok');return 'saved'}}catch(e0){}await nat('Filesystem','writeFile',{path:dir+'/'+name,data,directory:'DOCUMENTS',recursive:true});toast('حُفظت النسخة في المستندات/'+dir,'ok');return 'saved'}catch(e){toast('تعذّر الحفظ: '+(e.message||e),'err');return 'fail'}}
 const h=await p8HGet();
 if(h){try{let ok=(await h.queryPermission({mode:'readwrite'}))==='granted';if(!ok)ok=(await h.requestPermission({mode:'readwrite'}))==='granted';
  if(ok){const f=await h.getFileHandle(name,{create:true}),w=await f.createWritable();await w.write(blob);await w.close();toast('حُفظت النسخة مباشرة في المجلد: '+h.name,'ok');return 'saved'}}catch(e){}}
 browserDownload(blob,name);toast('حُفظت النسخة في مجلد التنزيلات. لحفظها في مجلد تختاره: الإعدادات ← النسخ الاحتياطي ← اختيار مجلد','ok');return 'saved'}
async function p8GrantAll(){if(!isNative){toast('هذه الأذونات تُمنح من نظام أندرويد داخل التطبيق (APK). في المتصفح يطلبها عند الاستخدام.','ok');return}
 try{const r=await nat('QwairahNative','requestAll',{});toast('تم طلب الأذونات (الكاميرا، الميكروفون، الموقع، جهات الاتصال، الرسائل، التخزين)','ok');try{localStorage.setItem('qs_perm_asked','1')}catch(e){}return r}catch(e){toast('تعذّر طلب الأذونات: '+(e.message||e),'err')}}
if(isNative)setTimeout(()=>{try{if(!localStorage.getItem('qs_perm_asked')&&!document.getElementById('lock').offsetParent)p8GrantAll()}catch(e){}},9000);
function p8FolderField(){const b=DB.settings.backup;return `<label class="chk3"><input type="checkbox" ${b.encrypt?'checked':''} onchange="DB.settings.backup.encrypt=this.checked;commit();toast(this.checked?'ستُشفَّر النسخ بكلمة مرور تُطلب عند كل نسخة':'إيقاف التشفير','ok')"> 🔐 تشفير النسخ الاحتياطية بكلمة مرور (AES-256)</label><div class="fld"><label>🎯 وجهة حفظ النسخة الاحتياطية</label>${sel('p8_btarget',[['phone','📱 ملفات الجوال (المجلد المحدد أدناه)'],['drive','☁️ Google Drive (تختاره من قائمة المشاركة)'],['both','📱+☁️ الاثنان معاً']],b.target||'phone')}</div><div class="fld"><label>✏️ مسار مجلد الجوال (داخل المستندات)</label><input id="p8_bfolder" value="${esc(b.folder||'QwairahSoft/Backups')}" dir="ltr" onchange="p8SaveFolder()"></div><div class="fld"><button type="button" class="btn sm" onclick="p8GrantAll()">🔐 منح كل أذونات الجهاز (كاميرا، ميكروفون، موقع، جهات، رسائل، تخزين)</button></div><div class="fld"><label>📁 المجلد المحدد للنسخ (متصفح/كمبيوتر)</label><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button type="button" class="btn gold sm" onclick="p8PickFolder()">📂 اختيار مجلد</button><span class="muted">${esc(b.folderName||(isNative?'المستندات/'+(b.folder||'QwairahSoft/Backups'):'لم يُحدد — التنزيلات'))}</span></div></div>`}
/* ---------- الإعدادات ---------- */
function p8TabHtml(){const c=p8c(),chk=(k,l)=>`<label class="chk3"><input type="checkbox" id="p8_${k}" ${c[k]!==false?'checked':''}> ${l}</label>`;
 return `<div class="card"><h4 class="sech">📨 الإشعارات والواتساب</h4>
 ${chk('itemsNotice','إظهار الصنف والكمية والسعر والمبلغ في إشعار الفاتورة')}
 ${chk('arCur','اسم العملة بالعربية (ريال يمني…) بدل الرمز (YER)')}
 ${chk('tfqBal','تفقيط الرصيد في الإشعار')}
 ${chk('docAcc','إظهار رقم الحساب والجوال على صور المستندات وفي الإشعار')}
 <div class="note">تفقيط المبالغ في نص الإشعار يُضبط من تبويب «✍️ التفقيط» (يعمل مع الصورة وبدونها).</div>
 <div class="grid2">${fld('تطبيق واتساب',sel('p8_waApp',[['wa','واتساب العادي'],['w4b','واتساب للأعمال (Business)']],c.waApp))}
 ${fld('تيليجرام: نوع الإرسال',sel('p8_tgMode',[['img_text','صورة + كتابة (تختار تيليجرام وصاحب الحساب في قائمة المشاركة)'],['text','كتابة فقط (يفتح محادثة الرقم مباشرة)']],c.tgMode))}</div>
 <div class="note">تيليجرام لا يسمح لأي تطبيق بإرسال صورة إلى رقم محدد تلقائياً: الكتابة تفتح محادثة الرقم، والصورة تمر عبر قائمة المشاركة.</div>
 <h4 class="sech">✅ ورقة المصادقة</h4>
 <div class="fld"><label>نص المصادقة ({التاريخ} و{الاسم} يُستبدلان تلقائياً)</label><textarea id="p8_authText" rows="3" style="width:100%">${esc(c.authText||'')}</textarea></div>
 ${chk('authTfq','تفقيط الرصيد في ورقة المصادقة والإشعار')}${chk('authSig','إظهار التوقيع والختم')}${chk('authCust','إظهار خانة مصادقة صاحب الحساب (مصادق / غير مصادق + توقيع)')}
 ${fld('نوع إرسال المصادقة',sel('p8_authMode',[['img_text','صورة + كتابة'],['img_only','صورة فقط'],['pdf_text','PDF + كتابة'],['pdf_only','PDF فقط'],['text_only','كتابة فقط']],c.authMode))}
 <h4 class="sech">📨 إشعار الرصيد</h4>
 ${fld('عنوان الإشعار',inp('p8_balTitle',c.balTitle||'إشعار رصيد'))}${chk('balImg','إرفاق ورقة (صورة/PDF) بأرصدة الحساب')}
 ${fld('نوع إرسال إشعار الرصيد',sel('p8_balMode',[['img_text','صورة + كتابة'],['img_only','صورة فقط'],['pdf_text','PDF + كتابة'],['pdf_only','PDF فقط'],['text_only','كتابة فقط']],c.balMode))}
 ${p8FolderField()}
 <button class="btn orange" onclick="p8Save()">💾 حفظ</button></div>`}
function p8Save(){const c=p8c();['itemsNotice','arCur','tfqBal','docAcc'].forEach(k=>c[k]=$('#p8_'+k).checked);['authTfq','authSig','authCust','balImg'].forEach(k=>{const e=$('#p8_'+k);if(e)c[k]=e.checked});c.authText=($('#p8_authText')||{}).value||c.authText;c.authMode=V('p8_authMode');c.balTitle=V('p8_balTitle');c.balMode=V('p8_balMode');if($('#p8_btarget')){DB.settings.backup.target=V('p8_btarget');DB.settings.backup.folder=(V('p8_bfolder')||'QwairahSoft/Backups').trim()}c.waApp=V('p8_waApp');c.tgMode=V('p8_tgMode');commit();toast('تم الحفظ ✔','ok');render()}
function p8sTabHtml(){const S=p8c().simple,chk=(k,l)=>`<label class="chk3"><input type="checkbox" id="p8s_${k}" ${S[k]?'checked':''}> ${l}</label>`;
 return `<div class="card"><h4 class="sech">🧰 إعدادات العملاء بسيط</h4>
 ${chk('auto','إرسال إشعار تلقائي عند تسجيل أي عملية')}${chk('opOnly','إرسال العملية فقط (بدون كشف حساب كامل)')}${chk('bal','إظهار الرصيد الحالي في الإشعار')}${chk('tfq','تفقيط المبالغ في الإشعار والصورة')}${chk('speak','نطق العملية بصوت التطبيق بعد الحفظ')}
 <div class="grid2">${fld('قناة الإرسال',sel('p8s_ch',[['wa','واتساب العادي'],['w4b','واتساب للأعمال (Business)'],['tg','تيليجرام'],['sms','رسالة نصية']],S.ch))}${fld('شكل الإشعار',sel('p8s_mode',[['img_text','صورة العملية + كتابة'],['text_only','كتابة فقط'],['pdf_text','PDF + كتابة']],S.mode))}</div>
 <div class="note">العملاء بسيط مجاني ومستقل عن المحاسبة ولا يُحتسب ضمن عمليات الفترة التجريبية.</div>
 <button class="btn orange" onclick="p8sSave()">💾 حفظ</button></div>`}
function p8sSave(){const S=p8c().simple;['auto','opOnly','bal','tfq','speak'].forEach(k=>S[k]=$('#p8s_'+k).checked);S.ch=V('p8s_ch');S.mode=V('p8s_mode');commit();toast('تم الحفظ ✔','ok');render()}

/* ===== المرحلة 8ب: بطاقات القيد والمصارفة + إرسال للطرفين بالترتيب (المدين ثم الدائن) ===== */
function docBody(d){if(d&&d.html)return `<div class="pdoc" style="padding:0;max-width:none;margin:0;font-size:16px;direction:rtl">${d.html}</div>`;return docBody_o(d)}
const p8Esc=esc;
function p8Party(id,role,color,hl){const a=getAcc(id);if(!a)return '';
 return `<div style="flex:1;border:2px solid ${color};border-radius:14px;padding:12px;background:${hl?color+'18':'#fff'}"><div style="font-size:15px;color:${color};font-weight:800">${role}${hl?' — (موجّه إليك)':''}</div><div style="font-size:24px;font-weight:800;margin:6px 0">${p8Esc(a.name)}</div><div style="font-size:15px;color:#444">🔢 رقم الحساب: <b>${p8Esc(a.code)}</b></div>${a.phone?`<div style="font-size:15px;color:#444;direction:ltr;text-align:right">📱 ${p8Esc(a.phone)}</div>`:''}</div>`}
function p8CardHead(title,no,date,badge){const P=DB.settings.personal;
 return `<div style="background:linear-gradient(135deg,#0b3d2e,#145a43);color:#f3e3b0;padding:16px 18px;border-radius:0 0 18px 18px;position:relative"><div style="font-size:16px;opacity:.9">${p8Esc(P.name||'')}</div><div style="font-size:32px;font-weight:900;margin-top:2px">${p8Esc(title)}</div><div style="font-size:15px;margin-top:4px">رقم: <b>${p8Esc(no)}</b> &nbsp;•&nbsp; التاريخ: <b>${p8Esc(date)}</b></div>${badge?`<div style="position:absolute;top:12px;left:14px;background:#d9b24a;color:#1a1a1a;border-radius:12px;padding:8px 12px;font-size:17px;font-weight:900;direction:ltr;text-align:center;box-shadow:0 2px 6px #0004"><div style="font-size:12px;font-weight:700">سعر المصارفة</div>${badge}</div>`:''}</div>`}
function p8JrnDoc(j,side){const c=curName(j.cur);
 return{kind:'p8card',title:'قيد يومي',html:p8CardHead('قيد يومي',j.number,j.date)+`<div style="padding:16px 18px"><div style="display:flex;gap:12px">${p8Party(j.from,'الطرف المدين','#1b7a43',side==='from')}${p8Party(j.to,'الطرف الدائن','#b3261e',side==='to')}</div>
 <div style="text-align:center;margin:16px 0;padding:14px;border:3px double #d9b24a;border-radius:16px"><div style="font-size:15px;color:#666">المبلغ</div><div style="font-size:52px;font-weight:900;color:#0b3d2e;line-height:1.2">${num(j.amount)}</div><div style="font-size:24px;font-weight:800">${p8Esc(c)}</div>${j.cur!==baseCur()&&j.rate?`<div style="font-size:14px;color:#666">سعر الصرف: ${p8Esc(j.rate)}</div>`:''}</div>
 <div style="font-size:19px;margin:8px 0"><b>البيان:</b> ${p8Esc(j.desc||'—')}</div>${j.notes?`<div style="font-size:16px;color:#555"><b>ملاحظات:</b> ${p8Esc(j.notes)}</div>`:''}
 <div style="margin-top:10px;padding:10px;background:#faf3dc;border-radius:10px;font-size:17px;font-weight:700">✍️ ${p8Esc(tafqeet(j.amount,c))}</div>${j.image?`<div style="text-align:center;margin-top:10px"><img src="${j.image}" style="max-width:100%;max-height:300px;border-radius:10px"></div>`:''}</div>`}}
function p8ExDoc(x,side){const f=curName(x.fromCur),t=curName(x.toCur),rate=x.amtFrom?x.amtTo/x.amtFrom:0;
 const box=(lbl,col,cur,amt)=>`<div style="flex:1;border:3px solid ${col};border-radius:16px;padding:12px;text-align:center;background:${col}12"><div style="font-size:16px;font-weight:800;color:${col}">${lbl}</div><div style="font-size:26px;font-weight:900;margin:4px 0">${p8Esc(cur)}</div><div style="font-size:46px;font-weight:900;line-height:1.15;direction:ltr">${num(amt)}</div></div>`;
 const same=(x.accTo||x.acc)===x.acc;
 return{kind:'p8card',title:'مصارفة عملات',html:p8CardHead('مصارفة عملات',x.number,x.date,`1 ${p8Esc(x.fromCur)} = ${qty(rate)} ${p8Esc(x.toCur)}`)+`<div style="padding:16px 18px"><div style="display:flex;align-items:center;gap:8px">${box('العملة المباعة','#b3261e',f,x.amtFrom)}<div style="font-size:34px;color:#d9b24a">⇄</div>${box('العملة المشتراة','#1b7a43',t,x.amtTo)}</div>
 <div style="display:flex;gap:12px;margin-top:14px">${p8Party(x.accTo||x.acc,'الحساب المدين (استلم '+t+')','#1b7a43',side==='to')}${same?'':p8Party(x.acc,'الحساب الدائن (سلّم '+f+')','#b3261e',side==='from')}</div>
 <div style="margin-top:12px;padding:10px;background:#faf3dc;border-radius:10px;font-size:16px;line-height:1.8">✍️ المباع: ${p8Esc(tafqeet(x.amtFrom,f))}<br>✍️ المشترى: ${p8Esc(tafqeet(x.amtTo,t))}</div>${x.notes?`<div style="font-size:16px;color:#555;margin-top:8px"><b>ملاحظات:</b> ${p8Esc(x.notes)}</div>`:''}${x.image?`<div style="text-align:center;margin-top:10px"><img src="${x.image}" style="max-width:100%;max-height:280px;border-radius:10px"></div>`:''}</div>`}}
/* إرسال متتابع: الأول ثم نافذة للثاني (واتساب لا يفتح محادثتين معاً) */
async function p8SendSeq(items){const sk=items.filter(i=>i.acc&&getAcc(i.acc)&&!getAcc(i.acc).phone).map(i=>accName(i.acc));if(sk.length)toast('لا رقم جوال لـ: '+sk.join('، ')+' — تم تجاهله','ok');items=items.filter(i=>i.acc&&getAcc(i.acc)&&getAcc(i.acc).phone);
 const seen=new Set();items=items.filter(i=>!seen.has(i.acc)&&seen.add(i.acc));if(!items.length)return;
 const run=async k=>{const i=items[k];let hid=document.visibilityState==='hidden';
  const onv=()=>{if(document.visibilityState==='hidden')hid=true};document.addEventListener('visibilitychange',onv);
  await p3SendAuto(i.acc,i.title,i.detail,i.doc,{quiet:true,mode:i.mode});
  if(k+1>=items.length){document.removeEventListener('visibilitychange',onv);return}
  const n=items[k+1];let done=false;
  const go2=()=>{if(done)return;done=true;document.removeEventListener('visibilitychange',onv);document.removeEventListener('visibilitychange',back);try{close&&close()}catch(e){}run(k+1)};
  const back=()=>{if(document.visibilityState==='visible'&&hid)setTimeout(go2,700)};
  document.addEventListener('visibilitychange',back);
  const close=modal({title:'📨 الإرسال التالي',body:`<div class="note">تم تجهيز رسالة <b>${esc(i.role)}</b> (${esc(accName(i.acc))}). أرسلها في واتساب — وبمجرد عودتك للتطبيق سيُجهَّز الإرسال إلى <b>${esc(n.role)}</b> (${esc(accName(n.acc))}) تلقائياً، أو اضغط الزر.</div>`,buttons:[{label:'📨 إرسال إلى '+n.role+' الآن',cls:'btn green',fn:()=>{go2();return false}},{label:'تخطّي',cls:'btn',fn:()=>{done=true;document.removeEventListener('visibilitychange',onv);document.removeEventListener('visibilitychange',back)}}],onclose:()=>{}})};
 await run(0)}
function p8JrnNotice(s){if(!p3c().auto){offerNotice(s.to,`قيد يومي رقم ${s.number}`,`المبلغ: ${num(s.amount)} ${s.cur}\nالبيان: ${s.desc||''}`,journalDoc(s));return}
 const d=`المدين: ${accName(s.from)} (رقم ${(getAcc(s.from)||{}).code||''})\nالدائن: ${accName(s.to)} (رقم ${(getAcc(s.to)||{}).code||''})\nالمبلغ: ${num(s.amount)} ${s.cur}\nالبيان: ${s.desc||''}`;
 p8SendSeq([{acc:s.from,role:'الطرف المدين',title:`قيد يومي رقم ${s.number} — أنتم الطرف المدين`,detail:d,doc:()=>journalDoc(s)},{acc:s.to,role:'الطرف الدائن',title:`قيد يومي رقم ${s.number} — أنتم الطرف الدائن`,detail:d,doc:()=>journalDoc(s)}])}
function p8ExNotice(s){const to=s.accTo||s.acc;if(!p3c().auto){offerNotice(s.acc,`مصارفة رقم ${s.number}`,`بعنا ${num(s.amtFrom)} ${s.fromCur} واشترينا ${num(s.amtTo)} ${s.toCur}`,exchangeDoc(s));return}
 const r=s.amtFrom?s.amtTo/s.amtFrom:0,d=`بعنا ${num(s.amtFrom)} ${s.fromCur} واشترينا ${num(s.amtTo)} ${s.toCur}\nسعر الصرف: 1 ${s.fromCur} = ${qty(r)} ${s.toCur}`;
 p8SendSeq([{acc:to,role:'الحساب المدين',title:`مصارفة رقم ${s.number}`,detail:d,doc:()=>exchangeDoc(s)},{acc:s.acc,role:'الحساب الدائن',title:`مصارفة رقم ${s.number}`,detail:d,doc:()=>exchangeDoc(s)}])}
/* الحسابات: إخفاء الأقسام الفارغة */
function p8HasMove(){const S=new Set();LEDGER().forEach(l=>S.add(l.acc));return S}

/* ===== المرحلة 8ج: مركز الإعدادات، قواعد المحاسبة، فحص وربط النظام ===== */
function p8Lock(d,old){const L=(p8c().lockDate||'');if(!L)return;if((d&&d<=L)||(old&&old<=L))throw new Error('الفترة مقفلة حتى '+L+' — لا يمكن إضافة أو تعديل أو حذف مستند بهذا التاريخ');}
const P8_HUB=[
 ['🏢 الشركة والطباعة',[['personal','👤 البيانات الشخصية والشعار'],['hdr','🖨️ ترويسة الطباعة'],['docs','🧾 الفواتير والسندات والقيود'],['p7','✍️ التفقيط']]],
 ['📚 المحاسبة',[['acc8','📚 قواعد المحاسبة (إقفال الفترة)'],['other','⚡ إعدادات إضافية'],['monthly','📅 شهري وترخيص'],['voice','🎙️ الصوت والمخازن']]],
 ['📨 التواصل والإشعارات',[['p11','📸 تصوير الفواتير والتنبيهات التلقائية'],['notif','📨 الإشعارات'],['p8','📨 واتساب وتيليجرام وأعمال'],['p3','🧩 الإرسال التلقائي والميزات'],['p8s','🧰 عملاء بسيط']]],
 ['🎨 الشكل واللغة',[['icons','🎨 الأيقونات والترتيب'],['buttons','🔘 الأزرار'],['look','🎛️ الشكل'],['p5','🎨 التصميم والصوت'],['lang','🌐 اللغات']]],
 ['🧠 الذكاء والأمان',[['p4','🧠 خدمات ذكية'],['users','👥 المستخدمون والصلاحيات']]],
 ['☁️ البيانات والنسخ',[['backup','☁️ النسخ والربط'],['sync','🔄 المزامنة']]],
 ['📱 الجهاز والأندرويد',[['dev','📱 دوال الأندرويد واختبارها']]],
 ['🩺 الصحة والربط',[['chk','🩺 فحص وربط النظام']]]];
function p8HubHtml(){
 const lastB=DB.meta.lastBackup||'لا يوجد',c3=p3c(),st=p8c();
 const sum=`<div class="p8sum"><div><small>آخر نسخة احتياطية</small><b>${esc(lastB)}</b></div><div><small>الإرسال التلقائي</small><b>${c3.auto?'مفعّل ('+({wa:'واتساب',tg:'تيليجرام',sms:'رسالة'}[c3.autoCh]||c3.autoCh)+')':'مطفأ'}</b></div><div><small>إقفال الفترة</small><b>${st.lockDate?'حتى '+esc(st.lockDate):'غير مفعّل'}</b></div><div><small>الحسابات / المستندات</small><b>${DB.accounts.length} / ${DB.invoices.length+DB.vouchers.length+DB.journals.length+DB.exchanges.length}</b></div></div>`;
 return `<div class="card"><h4 class="sech">🗂️ مركز إعدادات النظام</h4><div class="note">كل إعدادات النظام مجمّعة هنا حسب الموضوع. ابحث أو اضغط على أي بطاقة.</div>
 <input id="p8hq" placeholder="🔎 ابحث في الإعدادات…" style="width:100%;margin:6px 0" oninput="p8HubFilter(this.value)">${sum}
 ${P8_HUB.map(([t,l])=>`<div class="p8hg"><div class="p8gt">${t}</div><div class="p8gc">${l.map(([k,n])=>`<button class="btn sm p8hb" data-s="${esc((t+' '+n).toLowerCase())}" onclick="setSTab('${k}')">${n}</button>`).join('')}</div></div>`).join('')}</div>`}
function p8HubFilter(q){q=q.trim().toLowerCase();document.querySelectorAll('.p8hb').forEach(b=>b.style.display=!q||b.dataset.s.includes(q)?'':'none');document.querySelectorAll('.p8hg').forEach(g=>g.style.display=[...g.querySelectorAll('.p8hb')].some(b=>b.style.display!=='none')?'':'none')}
function p8AccTabHtml(){const c=p8c();
 return `<div class="card"><h4 class="sech">📚 قواعد المحاسبة</h4>
 ${fld('🔒 إقفال الفترة حتى تاريخ (لا إضافة ولا تعديل ولا حذف لأي مستند بتاريخ يساويه أو يسبقه)',`<input type="date" id="p8_lock" value="${esc(c.lockDate||'')}">`)}
 <label class="chk3"><input type="checkbox" id="p8_hideEG" ${c.hideEmptyGroups!==false?'checked':''}> إخفاء الأقسام الرئيسية الفارغة (بدون حركات) في صفحة الحسابات</label>
 <div class="note">يُطبَّق الإقفال على الفواتير والسندات والقيود والمصارفة، ويشمل الاسترجاع من المحذوفات. اتركه فارغاً لإلغاء الإقفال.</div>
 <button class="btn orange" onclick="p8AccSave()">💾 حفظ</button>
 <button class="btn gold" onclick="p8Lock30()">🔒 إقفال حتى نهاية الشهر الماضي</button></div>`}
function p8AccSave(){const c=p8c();c.lockDate=V('p8_lock')||'';c.hideEmptyGroups=$('#p8_hideEG').checked;commit();toast('تم الحفظ ✔','ok');render()}
function p8Lock30(){const d=new Date();d.setDate(0);const s=d.toISOString().slice(0,10);p8c().lockDate=s;commit();toast('أُقفلت الفترة حتى '+s,'ok');render()}
function p8Checks(){const R=[],ok=(t,d)=>R.push({s:'ok',t,d}),wn=(t,d,fix)=>R.push({s:'warn',t,d,fix}),er=(t,d)=>R.push({s:'err',t,d});
 const ids=new Set(DB.accounts.map(a=>a.id));let bd=0,bc=0,orphLines=0;
 DB.entries.forEach(e=>e.lines.forEach(l=>{bd+=l.bdr;bc+=l.bcr;if(!ids.has(l.acc))orphLines++}));
 Math.abs(bd-bc)<0.01?ok('توازن القيد المزدوج','مجموع المدين = مجموع الدائن ('+num(bd)+' '+baseCur()+')'):er('توازن القيد المزدوج','الفرق '+num(bd-bc)+' '+baseCur());
 orphLines?er('قيود على حسابات غير موجودة',orphLines+' سطر قيد يشير إلى حساب محذوف'):ok('سلامة ربط القيود بالحسابات','كل سطور القيود مرتبطة بحسابات موجودة');
 const col={inv:'invoices',vch:'vouchers',jrn:'journals',exc:'exchanges',mjr:'mjournals'};const has=new Set(DB.entries.map(e=>e.docType+':'+e.docId));const noEnt=[];
 Object.entries(col).forEach(([t,c])=>(DB[c]||[]).forEach(d=>{if(!has.has(t+':'+d.id))noEnt.push(t+' '+d.number)}));
 noEnt.length?wn('مستندات بلا قيد محاسبي',noEnt.length+' مستند: '+noEnt.slice(0,6).join('، ')):ok('ربط المستندات بالقيود','كل فاتورة وسند وقيد ومصارفة لها قيدها');
 let orphE=0;DB.entries.forEach(e=>{const c=col[e.docType];if(c&&!(DB[c]||[]).some(d=>d.id===e.docId))orphE++});
 orphE?wn('قيود بلا مستند',orphE+' قيد لمستند محذوف'):ok('قيود يتيمة','لا توجد');
 const badRate=DB.currencies.filter(c=>!(c.rate>0)&&!c.base);badRate.length?er('أسعار الصرف','عملات بلا سعر صرف: '+badRate.map(c=>c.code).join('، ')):ok('أسعار الصرف','كل العملات لها سعر');
 const noPh=DB.accounts.filter(a=>a.phone&&!/^\+?\d{8,15}$/.test(String(normPhone(a.phone)))),np2=DB.accounts.filter(a=>['customers','suppliers'].includes(a.group)&&!a.phone);
 noPh.length?wn('أرقام جوال غير صالحة',noPh.length+' حساب: '+noPh.slice(0,5).map(a=>a.name).join('، '),()=>{noPh.forEach(a=>a.phone=normPhone(a.phone));commit();toast('طُبّعت الأرقام','ok');render()}):ok('أرقام الجوال','صالحة');
 np2.length?wn('عملاء/موردون بلا رقم جوال',np2.length+' حساب لن تصلهم الإشعارات: '+np2.slice(0,5).map(a=>a.name).join('، ')):ok('جاهزية الإشعارات','كل العملاء والموردين لديهم أرقام');
 p12Checks(ok,wn,er);
 const c3=p3c();c3.auto?ok('الإرسال التلقائي','مفعّل عبر '+({wa:'واتساب',tg:'تيليجرام',sms:'رسالة نصية'}[c3.autoCh]||c3.autoCh)):wn('الإرسال التلقائي','مطفأ — لن تُرسل الإشعارات عند الحفظ');
 const lb=DB.meta.lastBackup;if(!lb)wn('النسخ الاحتياطي','لم تؤخذ أي نسخة بعد');else{const dd=(Date.now()-new Date(lb.replace(' ','T')).getTime())/864e5;dd>7?wn('النسخ الاحتياطي','آخر نسخة قبل '+Math.floor(dd)+' يوماً'):ok('النسخ الاحتياطي','آخر نسخة: '+lb)}
 const lk=p8c().lockDate;ok('إقفال الفترة',lk?'مقفلة حتى '+lk:'غير مفعّل (اختياري)');
 const neg=(DB.items||[]).filter(i=>{try{return stockQty(i.id)<0}catch(e){return false}});neg.length?wn('مخزون سالب',neg.length+' صنف: '+neg.slice(0,5).map(i=>i.name).join('، ')):ok('المخزون','لا توجد أرصدة سالبة');
 ok('عملاء بسيط','مستقل عن المحاسبة: '+((DB.simple&&DB.simple.parties.length)||0)+' حساب، لا يدخل في القيود');
 return R}
function p8ChkHtml(){const R=p8Checks(),ic={ok:'✅',warn:'⚠️',err:'❌'};const n={ok:0,warn:0,err:0};R.forEach(r=>n[r.s]++);
 window.__p8fix=R.map(r=>r.fix);
 return `<div class="card"><h4 class="sech">🩺 فحص وربط النظام</h4><div class="note">يفحص ترابط الحسابات والمستندات والقيود والمخزون والإشعارات. ✅ ${n.ok} • ⚠️ ${n.warn} • ❌ ${n.err}</div>
 ${R.map((r,i)=>`<div class="p8ck ${r.s}"><b>${ic[r.s]} ${esc(r.t)}</b><div>${esc(r.d)}</div>${r.fix?`<button class="btn gold sm" onclick="window.__p8fix[${i}]()">🔧 إصلاح تلقائي</button>`:''}</div>`).join('')}
 <button class="btn orange" onclick="render()">🔄 إعادة الفحص</button></div>`}

function p8SaveFolder(){const b=DB.settings.backup;b.folder=(V('p8_bfolder')||'QwairahSoft/Backups').trim();b.target=V('p8_btarget')||'phone';commit();toast('تم حفظ وجهة ومسار النسخ ✔','ok')}
/* ---------- صفحة النسخ (جوجل) + الاسترجاع + المزامنة بنفس الإيميل ---------- */
const _p10gd=PAGES.gdrive;
PAGES.gdrive=function(a){const o=_p10gd(a),b=DB.settings.backup,sc=syncCfg();
 o.html+=`<div class="card"><h4 class="sech">🎯 وجهة الحفظ والمجلد</h4><div class="grid2">${fld('وجهة النسخة',sel('p8_btarget',[['phone','📱 ملفات الجوال'],['drive','☁️ Google Drive'],['both','📱+☁️ الاثنان']],b.target||'phone'))}${fld('مجلد الجوال (داخل المستندات)',`<input id="p8_bfolder" value="${esc(b.folder||'QwairahSoft/Backups')}" dir="ltr">`)}</div>
 <div class="actions"><button class="btn orange" onclick="p8SaveFolder()">💾 حفظ الوجهة</button><button class="btn gold" onclick="p8PickFolder()">📂 اختيار مجلد (متصفح/كمبيوتر)</button><button class="btn" onclick="go('restore')">♻️ استرجاع من Drive / الجوال</button></div>
 <div class="note">على أندرويد: «Google Drive» تفتح قائمة المشاركة فتختار Drive ثم المجلد الذي تريده. أما الاسترجاع فيفتح منتقي ملفات النظام الذي يعرض ملفات الجوال و Google Drive معاً.</div></div>
 <div class="card"><h4 class="sech">🔄 المزامنة بين أجهزتك بنفس الإيميل</h4><div class="note">اجعل «اسم المجموعة» هو إيميلك على كل جهاز، مع نفس رابط الخادم، فتتزامن البيانات تلقائياً. ${sc.url?'الخادم مضبوط ✔':'<b>يلزم ضبط رابط الخادم (قاعدة Firebase الخاصة بك) مرة واحدة من الإعدادات ← المزامنة.</b>'}</div>
 <div class="actions"><button class="btn gold" onclick="p10SyncEmail()">🔗 اعتماد الإيميل كاسم للمجموعة</button><button class="btn orange" onclick="syncNow()">🔄 مزامنة الآن</button><button class="btn" onclick="go('settings');STAB='sync';render()">⚙️ إعدادات المزامنة</button></div></div>`;return o};
function p10SyncEmail(){const em=(V('gd_email')||DB.settings.backup.gmail||'').trim();if(!em){toast('اكتب الإيميل أولاً','err');return}
 DB.settings.backup.gmail=em;const c=syncCfg();c.room=em.toLowerCase().replace(/[.$#\[\]\/@]/g,'_');commit();toast('اسم المجموعة: '+c.room,'ok');if(c.url)syncNow()}
const _p10rs=PAGES.restore;
PAGES.restore=function(a){const o=_p10rs(a);
 o.html=o.html.replace('<input type="file" id="rs_file">','<input type="file" id="rs_file" accept=".qsdb,.json,.db,.sqlite,application/json,application/octet-stream,*/*" onchange="if(this.files[0])toast(\'تم اختيار: \'+this.files[0].name+\' — اضغط استرجاع الآن\',\'ok\')"><div class="muted" style="font-size:12px">زر الاختيار يعرض ملفات الجوال و Google Drive</div>');return o};

/* ---------- دوال الأندرويد: عرض واختبار ---------- */
function p10DevHtml(){const B=(f,l,c)=>`<button class="btn ${c||'gold'}" onclick="${f}">${l}</button>`;
 return `<div class="card"><h4 class="sech">📱 دوال الأندرويد</h4>
 <div class="note">البيئة الحالية: <b>${isNative?'تطبيق أندرويد (APK) — كل الدوال الأصلية متاحة':'متصفح — بعض الدوال محدودة (الإرسال المباشر بالصور وجهات الاتصال والرسائل تعمل في الـ APK)'}</b></div>
 <div class="actions">${B('p8GrantAll()','🔐 منح كل الأذونات','orange')}</div>
 <h4 class="sech">📷 الكاميرا والفيديو</h4><div class="actions">${B("p10Cam('environment')",'📷 الكاميرا الخلفية')}${B("p10Cam('user')",'🤳 الكاميرا الأمامية')}${B("p10Cam('environment',1)",'🎥 فيديو (خلفية)')}${B("p10Cam('user',1)",'🎥 فيديو (أمامية)')}</div>
 <h4 class="sech">🎙️ الصوت</h4><div class="actions">${B('p10Listen()','🎙️ اختبار الاستماع')}${B("speakText('مرحباً بكم في قويره سوفت، النطق يعمل بنجاح',true)",'🔊 اختبار النطق')}${B('voiceAssistant()','🤖 المساعد الصوتي (يسمع ويجاوب)','orange')}</div>
 <h4 class="sech">📍 الموقع والاتصال</h4><div class="actions">${B('p10Loc()','📍 الموقع الجغرافي')}${B("pickContact('p10_ph')",'👤 جهات الاتصال')}</div>
 <h4 class="sech">💬 إرسال تجريبي</h4><div class="grid2">${fld('رقم الجوال (مع المفتاح)',`<input id="p10_ph" dir="ltr" placeholder="967777123456">`)}</div>
 <div class="actions">${B("p10Test('wa')",'💬 واتساب (نص + صورة)','green')}${B("p10Test('tg')",'✈️ تيليجرام')}${B("p10Test('sms')",'✉️ رسالة نصية')}${B("p10TestPdf()",'📄 اختبار PDF')}${B('backupDb()','💾 اختبار حفظ نسخة')}</div>
 <div id="p10out" class="muted" style="margin-top:8px"></div></div>`}
const p10o=t=>{const e=document.getElementById('p10out');if(e)e.textContent=t};
async function p10Cam(facing,video){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){const i=document.createElement('input');i.type='file';i.accept=video?'video/*':'image/*';i.setAttribute('capture',facing);i.onchange=()=>p10o('تم الالتقاط: '+(i.files[0]?i.files[0].name:''));i.click();return}
 try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing}},audio:!!video});
  modal({title:(facing==='user'?'🤳 الكاميرا الأمامية':'📷 الكاميرا الخلفية')+(video?' — فيديو':''),body:'<video id="p10v" autoplay playsinline muted style="width:100%;border-radius:12px;background:#000"></video><img id="p10i" style="width:100%;display:none;border-radius:12px;margin-top:6px">',
   buttons:[{label:video?'⏺️ تسجيل 5 ثوان':'📸 التقاط',cls:'btn orange',keep:true,fn:async()=>{const v=$('#p10v');
     if(video&&window.MediaRecorder){const ch=[],r=new MediaRecorder(st);r.ondataavailable=e=>ch.push(e.data);r.onstop=async()=>{const b=new Blob(ch,{type:r.mimeType||'video/webm'});p10o('تم تسجيل فيديو '+Math.round(b.size/1024)+' ك.ب');await deliverFile(b,'qwairah_video_'+Date.now()+'.webm',{share:true})};r.start();toast('جارٍ التسجيل…','ok');setTimeout(()=>r.stop(),5000);return}
     const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);const im=$('#p10i');im.src=c.toDataURL('image/jpeg',.85);im.style.display='block';p10o('تم التقاط صورة '+c.width+'×'+c.height)}},{label:'إغلاق',cls:'btn',fn:()=>st.getTracks().forEach(t=>t.stop())}]});
  setTimeout(()=>{const v=$('#p10v');if(v)v.srcObject=st},120)}
 catch(e){p10o('تعذّر فتح الكاميرا: '+(e.message||e)+' — امنح إذن الكاميرا');toast('تعذّر فتح الكاميرا: '+(e.message||e),'err')}}
async function p10Listen(){p10o('تحدث الآن…');try{const t=await listenOnce();p10o('سمعتُ: '+t);speakText('سمعت: '+t,true)}catch(e){p10o('تعذّر: '+(e.message||e))}}
function p10Loc(){if(!navigator.geolocation){p10o('الموقع غير مدعوم');return}p10o('جارٍ تحديد الموقع…');
 navigator.geolocation.getCurrentPosition(p=>{const s=p.coords.latitude.toFixed(6)+','+p.coords.longitude.toFixed(6);p10o('الموقع: '+s+' (دقة '+Math.round(p.coords.accuracy)+'م)');openExternal('https://maps.google.com/?q='+s)},e=>p10o('تعذّر الموقع: '+e.message+' — فعّل GPS وامنح الإذن'),{enableHighAccuracy:true,timeout:15000})}
async function p10Test(k){const ph=V('p10_ph');if(!ph){toast('اكتب رقم الجوال','err');return}const t='رسالة تجريبية من قـويــره سوفت — '+today();
 const doc=()=>({kind:'list',title:'تجربة إرسال',meta:[['التاريخ',today()]],sections:[],totals:[['الحالة','يعمل ✔']]});
 try{if(k==='wa')await waDirect(ph,t,doc,'img_text');else if(k==='tg')await tgDirect(ph,t,doc,'img_text');else openChannel('sms',ph,t)}catch(e){p10o('خطأ: '+(e.message||e))}}
async function p10TestPdf(){try{const d={kind:'list',title:'اختبار PDF',meta:[['التاريخ',today()]],sections:[],totals:[['الحالة','يعمل ✔']]};await deliverFile(await docPdfBlob(d),'اختبار.pdf',{share:false});p10o('تم إنشاء PDF')}catch(e){p10o('خطأ: '+(e.message||e))}}
