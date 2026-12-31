/* ===== mod_p4.js — الأوامر الصوتية المحاسبية، سجل التدقيق والمخاطر، سلة الاسترجاع، القوالب، التحليلات، الوضع المبسّط ===== */
const P4_DEF={plain:false,big:false,speakSel:false,audit:true,risk:true,cap:0,lockDelete:false,voiceConfirm:true};
function p4c(){const s=DB.settings;s.p4=Object.assign({},P4_DEF,s.p4||{});return s.p4}
const p4Style=document.createElement('style');
p4Style.textContent=`body.p4big .btn,body.p4big .tb{font-size:19px!important;padding:14px 18px!important}body.p4big input,body.p4big select{font-size:19px!important;min-height:50px}body.p4big .tile .tt{font-size:1.2em}
.p4card{font-size:20px;line-height:1.9;text-align:center;padding:10px}.p4risk-high{color:#c0392b;font-weight:700}.p4risk-medium{color:#d68910;font-weight:700}.p4risk-low{color:#0d6e3f}`;
document.head.appendChild(p4Style);

/* ---------- الصلاحية الإدارية ---------- */
const p4IsAdmin=()=>{const u=curUser();return !!(u&&u.perms&&u.perms.users)||u.id==='u_admin'};

/* ---------- سجل التدقيق + سلة الاسترجاع ---------- */
function p4Audit(){if(!DB.audit)DB.audit=[];return DB.audit}
function p4Trash(){if(!DB.trash)DB.trash=[];return DB.trash}
function p4Log(act,kind,d,before,risk){
 if(p4c().audit===false)return;
 const u=curUser(),L=p4Audit();
 L.unshift({t:Date.now(),u:u.name,act,kind,no:d&&d.number,acc:d&&(d.acc||d.from||d.box),amt:d&&(d.net||d.amount||d.amtFrom),cur:d&&(d.cur||d.fromCur),dev:(DB.meta.device||'').slice(0,8),risk:risk&&risk.level,why:risk&&risk.why.join('، '),before:before?JSON.stringify(before).slice(0,4000):''});
 p12Seal(L);if(L.length>1500)L.length=1500}
const P4_COL={inv:'invoices',vch:'vouchers',jrn:'journals',exc:'exchanges'};
const p4Val=d=>d?(d.net!==undefined?d.net:(d.amount!==undefined?d.amount:d.amtFrom))*(d.rate||1):0;
function p4Risk(kind,d){
 const why=[],c=p4c();let lv=0;if(!d)return{level:'low',why};
 const col=DB[P4_COL[kind]]||[],acc=d.acc||d.from,v=p4Val(d);
 const same=col.filter(x=>x.id!==d.id&&(x.acc||x.from)===acc&&(x.type||'')===(d.type||''));
 if(same.some(x=>x.date===d.date&&p4Val(x)===v&&v>0)){why.push('تكرار نفس المبلغ لنفس الحساب في نفس اليوم');lv=Math.max(lv,1)}
 if(same.length>=3){const avg=same.reduce((s,x)=>s+p4Val(x),0)/same.length;if(avg>0&&v>avg*5){why.push('المبلغ أكبر من 5 أضعاف متوسط الحساب');lv=Math.max(lv,2)}}
 const h=new Date().getHours();if(h<5){why.push('تنفيذ في وقت متأخر ليلاً');lv=Math.max(lv,1)}
 if(d.date&&(Date.now()-new Date(d.date).getTime())>30*864e5){why.push('تاريخ المستند أقدم من 30 يوماً');lv=Math.max(lv,1)}
 if(c.cap>0&&v>c.cap){why.push('تجاوز السقف المالي');lv=Math.max(lv,2)}
 return{level:['low','medium','high'][lv],why}}
function p4Cap(d){if(d&&typeof d==='object'&&!d.date)d.date=today();const c=p4c();if(c.cap>0&&!p4IsAdmin()&&p4Val(d)>c.cap)throw new Error('المبلغ يتجاوز سقف صلاحيتك ('+num(c.cap)+') — يلزم مدير')}
function p4After(act,kind,r,old){const rk=p4c().risk===false?null:p4Risk(kind,r);p4Log(act,kind,r,old,rk);
 if(rk&&rk.level!=='low'&&Date.now()-(window.__p4tt||0)>4000){window.__p4tt=Date.now();toast('⚠️ تنبيه مخاطرة ('+(rk.level==='high'?'مرتفعة':'متوسطة')+'): '+rk.why.join('، '),'err');try{if(p3c().speakOps)speakText('تنبيه، '+rk.why[0],true)}catch(e){}}}
const p4Snap=(col,id)=>{const d=id&&DB[col].find(x=>x.id===id);return d?JSON.parse(JSON.stringify(d)):null};
function saveInvoice(inv,editId){p4Cap(inv);const old=p4Snap('invoices',editId);p8Lock(inv.date,old&&old.date);const r=saveInvoice_o(inv,editId);p4After(editId?'edit':'add','inv',r,old);return r}
function saveVoucher(v,editId){p4Cap(v);const old=p4Snap('vouchers',editId);p8Lock(v.date,old&&old.date);const r=saveVoucher_o(v,editId);p4After(editId?'edit':'add','vch',r,old);return r}
function saveJournal(j,editId){p4Cap(j);const old=p4Snap('journals',editId);p8Lock(j.date,old&&old.date);const r=saveJournal_o(j,editId);p4After(editId?'edit':'add','jrn',r,old);return r}
function saveExchange(x,editId){if(!x.date)x.date=today();const old=p4Snap('exchanges',editId);p8Lock(x.date,old&&old.date);const r=saveExchange_o(x,editId);p4After(editId?'edit':'add','exc',r,old);return r}
function removeDoc(kind,id){
 if(p4c().lockDelete&&!p4IsAdmin())throw new Error('الحذف مقفل لغير المدير');
 const col=P4_COL[kind],d=col&&p4Snap(col,id);if(d)p8Lock(d.date);
 removeDoc_o(kind,id);
 if(d){p4Trash().unshift({t:Date.now(),kind,u:curUser().name,doc:d});if(DB.trash.length>200)DB.trash.length=200;commit();p4Log('delete',kind,d,d,null)}}
function p4Restore(i){const t=p4Trash()[i];if(!t)return;
 try{const d=Object.assign({},t.doc);delete d.id;({inv:saveInvoice,vch:saveVoucher,jrn:saveJournal,exc:saveExchange}[t.kind])(d);DB.trash.splice(i,1);commit();toast('تم الاسترجاع','ok');render()}catch(e){toast('تعذّر الاسترجاع: '+e.message,'err')}}
const P4_KN={inv:'فاتورة',vch:'سند',jrn:'قيد',exc:'مصارفة'},P4_AN={add:'إضافة',edit:'تعديل',delete:'حذف'};
let P4_AF='';
PAGES.audit=function(){
 const L=p4Audit().filter(x=>!P4_AF||x.act===P4_AF||x.risk===P4_AF).slice(0,300),T=p4Trash();
 return{title:'🕵️ سجل التدقيق والمخاطر',html:`<div class="filters">${fld('تصفية',sel('p4_af',[['','الكل'],['add','إضافة'],['edit','تعديل'],['delete','حذف'],['medium','مخاطرة متوسطة'],['high','مخاطرة مرتفعة']],P4_AF,'onchange="P4_AF=this.value;render()"'))}</div>
 ${tbl(['الوقت','المستخدم','العملية','المستند','الحساب','المبلغ','المخاطرة'],L.map(x=>[new Date(x.t).toLocaleString('ar-EG',{hour12:false}),esc(x.u),P4_AN[x.act]||x.act,`${P4_KN[x.kind]||x.kind} ${esc(x.no||'')}`,esc(x.acc?accName(x.acc):''),x.amt?num(x.amt)+' '+esc(x.cur||''):'',x.risk?`<span class="p4risk-${x.risk}" title="${esc(x.why||'')}">${{low:'منخفضة',medium:'متوسطة',high:'مرتفعة'}[x.risk]}</span>`:''] ))}
 <h4 class="sech">🗑️ سلة الاسترجاع (${T.length})</h4>${tbl(['الوقت','المحذوف بواسطة','المستند','المبلغ',''],T.map((t,i)=>[new Date(t.t).toLocaleString('ar-EG',{hour12:false}),esc(t.u),`${P4_KN[t.kind]||t.kind} ${esc(t.doc.number||'')}`,num(p4Val(t.doc)/(t.doc.rate||1)),`<button class="btn sm gold" onclick="p4Restore(${i})">↩️ استرجاع</button>`]))}`}};

/* ---------- الأرقام العربية المنطوقة ---------- */
const P4_N={};(()=>{const add=(a,v)=>a.split(' ').forEach(w=>P4_N[normName(w)]=v);
 add('صفر',0);add('واحد واحده',1);add('اثنين اثنان اثنتين',2);add('ثلاثه ثلاث',3);add('اربعه اربع',4);add('خمسه خمس',5);add('سته ست',6);add('سبعه سبع',7);add('ثمانيه ثماني ثمان',8);add('تسعه تسع',9);add('عشره عشر',10);add('احد',1);add('اثنا اثني',2);
 add('عشرين',20);add('ثلاثين',30);add('اربعين',40);add('خمسين',50);add('ستين',60);add('سبعين',70);add('ثمانين',80);add('تسعين',90);
 add('مائه مئه ميه مايه',100);add('مئتين مائتين ميتين',200);add('ثلاثمائه ثلثمائه ثلاثميه ثلثميه',300);add('اربعمائه اربعميه',400);add('خمسمائه خمسميه',500);add('ستمائه ستميه',600);add('سبعمائه سبعميه',700);add('ثمانمائه ثمانميه',800);add('تسعمائه تسعميه',900);
 add('الف الاف الفين',1000);add('مليون ملايين',1e6)})();
function p4Words(s){
 let t=fixNum(s).replace(/(\d),(\d)/g,'$1$2');const m=t.match(/\d+(\.\d+)?/);if(m)return parseFloat(m[0])*(/(الف|ألف)/.test(t.slice(m.index+m[0].length,m.index+m[0].length+8))?1000:/مليون/.test(t.slice(m.index+m[0].length,m.index+m[0].length+10))?1e6:1);
 const toks=t.split(/\s+/).map(w=>normName(w.replace(/^و/,''))).filter(Boolean);let tot=0,cur=0,any=false;
 for(const w of toks){let k=w;if(P4_N[k]===undefined&&w.startsWith('ال'))k=w.slice(2);const v=P4_N[k];if(v===undefined){if(any)break;continue}any=true;
  if(k==='الفين'||w==='الفين'){tot+=2000;continue}
  if(v>=1000){tot+=(cur||1)*v;cur=0}else cur+=v}
 return any?tot+cur:NaN}
function p4SayNum(n){return num(n)}

/* ---------- محرك الأوامر الصوتية ---------- */
let P4_CTX={acc:null};
function p4FindAcc(q){q=normName(q).replace(/^(حساب|عميل|المورد|مورد|السيد)\s+/,'').trim();if(!q)return[];
 const ex=DB.accounts.filter(a=>normName(a.name)===q);if(ex.length)return ex;
 const inc=DB.accounts.filter(a=>normName(a.name).includes(q)||(a.enName&&a.enName.toLowerCase().includes(q)));if(inc.length)return inc;
 const toks=q.split(' ');return DB.accounts.filter(a=>toks.every(t=>normName(a.name).includes(t)))}
function p4Cur(t){const n=normName(t);for(const c of DB.currencies){if(n.includes(normName(c.name||''))&&c.name)return c.code}
 if(/دولار/.test(t))return DB.currencies.find(c=>c.code==='USD')?'USD':null;if(/سعودي/.test(t))return DB.currencies.find(c=>c.code==='SAR')?'SAR':null;if(/يمني/.test(t))return DB.currencies.find(c=>c.code==='YER')?'YER':null;return null}
function p4Clean(s){return s.replace(/(نقدا|نقداً|نقد|ريال يمني|ريال سعودي|ريال|دولار|بالدولار|يمني|سعودي|للحساب|من فضلك|لو سمحت)/g,' ').replace(/[\d,٫.]+/g,' ').replace(/(الف|ألف|الاف|آلاف|مليون|مائة|ميه|مية)/g,' ').replace(/\s+/g,' ').trim()}
async function p4Voice(raw){
 const t=fixNum(raw||'').trim();if(!t)return false;
 /* حساب: «احسب لي 15 كرتون بسعر 3200 مع خصم 500» */
 let m=t.match(/^(?:احسب|حساب)(?:\s+لي)?\s+(.+)/);
 if(m){const body=m[1];let q,p,d=0;const nq=body.match(/^([\d.,٠-٩]+|[^\d]+?)\s*(?:\S+\s+)?بسعر\s+(.+?)(?:\s+مع\s+خصم\s+(.+))?$/);
  if(nq){q=p4Words(nq[1]);p=p4Words(nq[2]);d=nq[3]?p4Words(nq[3]):0}
  if(q&&p){const r=q*p-(d||0);voiceSay(`الناتج ${p4SayNum(r)}. ${p4SayNum(q)} في ${p4SayNum(p)}${d?' ناقص خصم '+p4SayNum(d):''}. لم يتم تسجيل أي قيد لأنها عملية حسابية فقط.`);return true}
  try{const v=p3Eval(body.replace(/\s+(في|ضرب)\s+/g,'×').replace(/\s+(زائد|زيادة)\s+/g,'+').replace(/\s+(ناقص|ناقصاً)\s+/g,'-').replace(/\s+(تقسيم|على)\s+/g,'÷'));voiceSay(`الناتج ${p4SayNum(v)}. لم يتم تسجيل أي قيد لأنها عملية حسابية فقط.`);return true}catch(e){}
  return false}
 /* استعلام: كم باقي على X / رصيد X / رصيده */
 m=t.match(/(?:كم\s+(?:باقي|الباقي|المتبقي)\s+(?:على|عند|لدى|عن)|رصيد)\s+(.+)/);
 if(m){const w=m[1].trim();let a;if(/^(ه|ها|له|لها)$|^(نفسه|نفسها)$/.test(w)&&P4_CTX.acc)a=[getAcc(P4_CTX.acc)];else a=p4FindAcc(w);
  if(!a.length||!a[0]){voiceSay('لم أجد حساباً باسم '+w);return true}P4_CTX.acc=a[0].id;voiceSay(voiceAnswerBalance(a[0].name)||'لا رصيد');return true}
 /* قبض/صرف */
 m=t.match(/(?:سجل|سجّل|اعمل|عمل|اكتب|اضف|أضف)?\s*(?:له\s+|لها\s+)?(?:سند\s+)?(قبض|صرف|دفع|استلم|استلمت|دفعت)\s+(.+)/);
 if(m){const rcv=/قبض|استلم/.test(m[1]),rest=m[2];
  let accPart,amtPart;const sep=rest.match(/^(.+?)\s+(?:من|لـ|الى|إلى|ل)\s*(.+)$/);
  if(sep){amtPart=sep[1];accPart=sep[2]}else{amtPart=rest;accPart=''}
  const amt=p4Words(amtPart);if(!(amt>0)){voiceSay('لم يتضح المبلغ جيداً، لو سمحت اذكر المبلغ مرة أخرى.');return true}
  const cur=p4Cur(rest)||baseCur();let a;
  if(!accPart||/^(له|لها|ه|ها)$/.test(accPart.trim())){a=P4_CTX.acc?[getAcc(P4_CTX.acc)]:[]}
  else a=p4FindAcc(p4Clean(accPart));
  if(/^\s*(له|لها)\s/.test(t)||/\sله\s|\sلها\s/.test(' '+t+' ')&&!sep&&P4_CTX.acc)a=[getAcc(P4_CTX.acc)];
  if(!a.length||!a[0]){voiceSay('لم أفهم اسم الحساب، لو سمحت اذكره مرة أخرى.');return true}
  if(a.length>1){p4Pick(a,A=>p4Draft(rcv,A,amt,cur));return true}
  p4Draft(rcv,a[0],amt,cur);return true}
 return false}
function p4Pick(list,cb){modal({title:'🎙️ أي حساب تقصد؟',body:list.slice(0,6).map(a=>`<button class="btn big" style="width:100%;margin:4px 0" onclick="closeTopModal();window.__p4pk(${list.indexOf(a)})">${esc(a.name)}</button>`).join(''),buttons:[{label:'إلغاء',cls:'btn'}]});
 window.__p4pk=i=>cb(list[i]);speakText('يوجد أكثر من حساب بهذا الاسم، اختر واحداً',true)}
function p4Predict(a,cur,rcv,amt){const b=balance(a.id).cur[cur];const n=b?r2(b.dr-b.cr):0;const nn=r2(n+(rcv?-amt:amt));return `${num(Math.abs(nn))} ${curName(cur)} ${nn>0?'عليه':nn<0?'له':''}`.trim()}
function p4Draft(rcv,a,amt,cur,opt={}){
 closeTopModal();P4_CTX.acc=a.id;
 const title=rcv?'سند قبض':'سند صرف',pred=p4Predict(a,cur,rcv,amt);
 const say=`${title} بمبلغ ${num(amt)} ${curName(cur)} ${rcv?'من':'إلى'} حساب ${a.name}. الرصيد الجديد المتوقع ${pred}. هل أعتمد وأحفظ العملية؟`;
 modal({title:'🎙️ مسودة عملية — راجع وأكّد',body:`<div class="p4card"><b>${title}</b><br>${num(amt)} ${esc(curName(cur))}<br>${rcv?'من':'إلى'}: <b>${esc(a.name)}</b><br><small>الرصيد المتوقع: ${esc(pred)}</small></div><div class="note" id="p4_vs">اضغط 🎙️ وقل «اعتمد» أو «إلغاء» أو «أعد».</div>`,
  buttons:[{label:'✔ اعتمد وأحفظ',cls:'btn orange',fn:()=>{p4Commit(rcv,a,amt,cur,opt)}},{label:'🎙️ رد صوتي',cls:'btn gold',keep:true,fn:async()=>{try{const r=fixNum(await listenOnce());if(/(نعم|اعتمد|موافق|احفظ|تمام)/.test(r)){closeTopModal();p4Commit(rcv,a,amt,cur,opt)}else if(/(لا|الغ|إلغ|ألغ)/.test(r)){closeTopModal();speakText('تم الإلغاء',true)}else if(/اعد|أعد/.test(r)){speakText(say,true)}else{$('#p4_vs').textContent='سمعت: '+r;speakText('لم أفهم، قل اعتمد أو إلغاء أو أعد',true)}}catch(e){toast('تعذّر الاستماع','err')}}},{label:'🔁 أعد القراءة',cls:'btn',keep:true,fn:()=>speakText(say,true)},{label:'✖ إلغاء',cls:'btn',fn:()=>speakText('تم الإلغاء',true)}]});
 if(p4c().voiceConfirm!==false)speakText(say,true)}
function p4Commit(rcv,a,amt,cur,opt={}){
 try{if(!canOp())return;
  const v={type:rcv?'receipt':'payment',cur,rate:rateOf(cur),box:opt.box||sys('cash'),acc:a.id,amount:amt,date:today(),desc:opt.desc||'بالأمر الصوتي'};
  const s=saveVoucher(v);toast('تم حفظ السند ✔','ok');render();
  const title=`${rcv?'سند قبض':'سند صرف'} رقم ${s.number}`;
  setTimeout(()=>{offerNotice(a.id,title,`المبلغ: ${num(s.amount)} ${s.cur}\nالبيان: ${s.desc}`,voucherDoc(s));speakText(`تم حفظ ${rcv?'سند القبض':'سند الصرف'} رقم ${s.number} بمبلغ ${num(amt)} ${curName(cur)} ${rcv?'من':'إلى'} ${a.name}، وتم تحديث الرصيد والصندوق. الرصيد الآن ${balanceLine(a.id)}`,true)},300)
 }catch(e){toast(e.message,'err');speakText('تعذّر الحفظ. '+e.message,true)}}

/* ---------- قوالب العمليات السريعة ---------- */
function p4Presets(){if(!DB.presets)DB.presets=[];return DB.presets}
PAGES.presets=function(){const L=p4Presets();
 return{title:'⚡ قوالب العمليات السريعة',tools:`<button class="tb orange" onclick="p4PresetModal()">➕ قالب جديد</button>`,
  html:`<div class="note">اضغط على القالب وأدخل المبلغ فقط، ثم يظهر ملخص بالتأكيد.</div>${L.map((p,i)=>`<div class="p3acc"><button class="btn orange big" style="flex:1" onclick="p4PresetRun(${i})">${p.type==='receipt'?'💵':'💸'} ${esc(p.name)}</button><button class="btn sm" onclick="p4PresetDel(${i})">🗑️</button></div>`).join('')||'<div class="muted" style="padding:14px">لا قوالب بعد</div>'}`}};
function p4PresetModal(){modal({title:'➕ قالب جديد',body:`<div class="grid2">${fld('اسم الزر',inp('pp_name','','placeholder="تحصيل أبو رهيب"'))}${fld('النوع',sel('pp_type',[['receipt','قبض'],['payment','صرف']],'receipt'))}${fld('الحساب',accCombo('pp_acc',null,''))}${fld('العملة',sel('pp_cur',curOpts(),baseCur()))}${fld('مبلغ ثابت (اختياري)',numInp('pp_amt',''))}</div>`,
 buttons:[{label:'💾 حفظ',cls:'btn orange',fn:()=>{const ac=accVal('pp_acc'),n=V('pp_name').trim();if(!n||!ac){toast('أدخل الاسم والحساب','err');return false}p4Presets().push({name:n,type:V('pp_type'),acc:ac,cur:V('pp_cur'),amt:N('pp_amt')||0});commit();render()}},{label:'إلغاء',cls:'btn'}]})}
async function p4PresetRun(i){const p=p4Presets()[i];if(!p)return;let amt=p.amt;if(!(amt>0)){const v=await promptBox('المبلغ ('+p.cur+')','','');amt=p4Words(v||'')}
 if(!(amt>0))return;p4Draft(p.type==='receipt',getAcc(p.acc),amt,p.cur)}
function p4PresetDel(i){p4Presets().splice(i,1);commit();render()}

/* ---------- تحليلات: ABC، نفاد المخزون، التدفق ---------- */
PAGES.analytics=function(){
 const base=baseCur(),days=30,cut=new Date(Date.now()-days*864e5).toISOString().slice(0,10);
 const sales={};DB.invoices.filter(i=>i.type==='sale'&&!i.isReturn&&i.acc).forEach(i=>{sales[i.acc]=(sales[i.acc]||0)+i.net*i.rate});
 const arr=Object.entries(sales).sort((a,b)=>b[1]-a[1]),tot=arr.reduce((s,x)=>s+x[1],0)||1;let cum=0;
 const abc=arr.map(([id,v])=>{cum+=v;const sh=cum/tot;const cls=sh-v/tot<0.8?'A':sh-v/tot<0.95?'B':'C';return[esc(accName(id)),num(v),(v/tot*100).toFixed(1)+'%',cls,esc(balanceLine(id)||'—')]});
 const sold={};DB.invoices.filter(i=>i.type==='sale'&&!i.isReturn&&i.date>=cut).forEach(i=>i.lines.forEach(l=>{sold[l.item]=(sold[l.item]||0)+l.qty*(l.factor||1)}));
 const run=DB.items.map(it=>{const avg=(sold[it.id]||0)/days,st=stockQty(it.id);return{it,avg,st,left:avg>0?st/avg:Infinity}}).filter(x=>x.avg>0).sort((a,b)=>a.left-b.left).slice(0,30);
 let rin=0,rout=0;DB.vouchers.filter(v=>v.date>=cut).forEach(v=>{if(v.type==='receipt')rin+=v.amount*v.rate;else rout+=v.amount*v.rate});
 const net=(rin-rout)/days;
 return{title:'📈 تحليلات ذكية',html:`<h4 class="sech">🏷️ تصنيف العملاء ABC (حسب المبيعات)</h4>${tbl(['العميل','المبيعات ('+base+')','النسبة','الفئة','الرصيد'],abc)}
 <h4 class="sech">📦 توقع نفاد المخزون (متوسط بيع آخر ${days} يوماً)</h4>${tbl(['الصنف','المتوفر','المبيع يومياً','الأيام المتبقية'],run.map(x=>[esc(x.it.name),qty(x.st),qty(x.avg),`<span class="${x.left<7?'p4risk-high':x.left<15?'p4risk-medium':''}">${x.left.toFixed(1)}</span>`]))}
 <h4 class="sech">💧 توقع التدفق النقدي (من السندات)</h4><div class="bcards"><div class="bcard"><div>قبض آخر ${days} يوماً</div><b>${num(rin)}</b></div><div class="bcard"><div>صرف آخر ${days} يوماً</div><b>${num(rout)}</b></div><div class="bcard"><div>صافي يومي متوسط</div><b>${num(net)}</b></div><div class="bcard"><div>توقع 7 أيام</div><b>${num(net*7)}</b></div><div class="bcard"><div>توقع 30 يوماً</div><b>${num(net*30)}</b></div></div><div class="muted">${base} — تقدير بسيط من متوسط الأيام السابقة وليس ضماناً.</div>`}};

/* ---------- الوضع المبسّط: مصطلحات يومية + تأكيد صوتي عند الاختيار ---------- */
const P4_PLAIN={'سند قبض':'قبضنا فلوس','سند صرف':'صرفنا فلوس','سندات القبض والصرف':'قبض وصرف فلوس','مدين':'عليه','دائن':'له','قيد يومي':'نقل بين حسابين','القيود اليومية':'النقل بين الحسابات','آجل':'على الحساب','المتبقي':'متبقي عليه','الرصيد':'الباقي','مصارفة العملات':'تبديل عملات','فروق العملة':'فرق الصرف','فرق الصرف':'فرق الأسعار','المدفوع':'اللي دفعه','الصافي':'المجموع النهائي'};
const P4_PK=Object.keys(P4_PLAIN).sort((a,b)=>b.length-a.length),P4_PO=new Map();let P4_PMO=null;
function p4PlainNode(root){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const L=[];while(w.nextNode())L.push(w.currentNode);
 L.forEach(n=>{if(!n.parentNode||/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(n.parentNode.nodeName))return;const v=n.nodeValue;if(!/[؀-ۿ]/.test(v))return;let o=v;for(const k of P4_PK)if(o.includes(k))o=o.split(k).join(P4_PLAIN[k]);if(o!==v){P4_PO.set(n,v);n.nodeValue=o}})}
function p4ApplyMode(){
 const c=p4c();document.body.classList.toggle('p4big',!!c.big);
 if(P4_PMO){P4_PMO.disconnect();P4_PMO=null}
 if(!c.plain||p3c().ui!=='ar'){P4_PO.forEach((v,n)=>{if(n.isConnected)n.nodeValue=v});P4_PO.clear();return}
 p4PlainNode(document.body);let q=0;
 P4_PMO=new MutationObserver(()=>{if(q)return;q=setTimeout(()=>{q=0;P4_PMO&&P4_PMO.disconnect();try{p4PlainNode(document.body)}finally{P4_PMO&&P4_PMO.observe(document.body,{childList:true,subtree:true})}},80)});
 P4_PMO.observe(document.body,{childList:true,subtree:true})}
document.addEventListener('change',e=>{const t=e.target;if(!t||!p4c().speakSel||!t.id)return;
 if(/_(acc|from|to|box)$/.test(t.id)&&t.value)speakText(t.value,true);
 else if(/_(amt|af|at)$/.test(t.id)&&t.value)speakText('المبلغ '+t.value,true)});
function p4Init(){try{p4c();p4ApplyMode()}catch(e){}}

/* ---------- تبويب الإعدادات ---------- */
const p4Chk=(k,l)=>`<label><input type="checkbox" id="p4_${k}" ${p4c()[k]?'checked':''}> ${l}</label>`;
function p4TabHtml(){const c=p4c();
 return `<div class="card"><h4 class="sech">🧠 الخدمات الذكية والرقابة</h4>
 <div class="chk3">${p4Chk('plain','الوضع المبسّط: مصطلحات يومية بدل المحاسبية («قبضنا فلوس» بدل «سند قبض»)')}${p4Chk('big','أزرار وخطوط كبيرة')}${p4Chk('speakSel','نطق الحساب/الصنف/المبلغ عند اختياره')}${p4Chk('voiceConfirm','نطق ملخص العملية قبل الحفظ بالأمر الصوتي')}${p4Chk('audit','تسجيل سجل التدقيق (من نفّذ ومتى)')}${p4Chk('risk','تقييم المخاطرة وتنبيه الحالات غير المعتادة')}${p4Chk('lockDelete','منع الحذف لغير المدير')}</div>
 <div class="grid3">${fld('سقف العملية لغير المدير (بالعملة الرسمية، 0 = بلا سقف)',numInp('p4_cap',c.cap||''))}</div>
 <div class="actions"><button class="btn orange" onclick="p4Save()">💾 حفظ</button><button class="btn gold" onclick="go('audit')">🕵️ سجل التدقيق</button><button class="btn gold" onclick="go('presets')">⚡ القوالب</button><button class="btn gold" onclick="go('analytics')">📈 التحليلات</button><button class="btn gold" onclick="voiceAssistant()">🎙️ المساعد الصوتي</button></div></div>`}
function p4Save(){const c=p4c();Object.keys(P4_DEF).forEach(k=>{const e=$('#p4_'+k);if(!e)return;if(e.type==='checkbox')c[k]=e.checked;else c[k]=parseFloat(e.value)||0});commit();p4ApplyMode();toast('تم الحفظ ✔','ok');render()}
