/* ============ Phase 13: مستورد شامل لنسخ الأنظمة المحاسبية الأخرى (SQLite) ============
   - كشف تلقائي لهيكل القاعدة (محوّلات adapters) + محوّل عام احتياطي
   - يستورد: الحسابات (مع التصنيف)، العملات وأسعارها، الأصناف والوحدات والأسعار، الفواتير (بسطورها)،
     السندات، القيود، المصارفات، التسويات المخزنية، الأرصدة الافتتاحية، التنبيهات، والسنوات السابقة كاملة
   - معاينة قبل الاعتماد + تقرير مطابقة الأرصدة + منع التكرار + تراجع كامل عن أي دفعة استيراد */
const P13={fmt:'QS_ANDROID'};
function p13Iso(s){s=String(s==null?'':s).trim();let m=s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);if(m)return`${m[3]}-${p2(m[2])}-${p2(m[1])}`;m=s.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/);if(m)return`${m[1]}-${p2(m[2])}-${p2(m[3])}`;return''}
const p13N=v=>{const n=parseFloat(v);return isFinite(n)?n:0};
const p13R=(n,d=4)=>Math.round(n*Math.pow(10,d))/Math.pow(10,d);

/* ---------- كشف النوع ---------- */
function p13Detect(sq){
 const t=new Set(sq.tables());
 if(t.has('customers')&&t.has('transactions')&&t.has('currency'))return'qs_android';
 return'generic';
}

/* ---------- المحوّل الرئيسي: تطبيق محاسبي أندرويد (customers / transactions / bills …) ---------- */
function p13Qs(sq,B){
 const T=n=>{try{return sq.table(n)}catch(e){return[]}};
 const st=B.st,baseC=baseCur();
 const tag=o=>{o.imp=B.id;return o};
 /* ===== العملات ===== */
 const fcur=T('currency'),cprice=T('currency_price');
 const srcBase=fcur.find(c=>+c.curr_type===0)||fcur[0];
 const CODEMAP={SR:'SAR',YR:'YER',RY:'YER',YER:'YER',SAR:'SAR',USD:'USD',EUR:'EUR'};
 const codeOf=c=>{const raw=String(c.code_name||'').trim().toUpperCase();if(CODEMAP[raw])return CODEMAP[raw];const n=String(c.name||'');if(/يمن/.test(n)&&!/شمال/.test(n))return'YER';if(/دولار/.test(n))return'USD';if(/سعود/.test(n)&&!/شمال/.test(n))return'SAR';return raw||('C'+c.id)};
 const curCode={};fcur.forEach(c=>curCode[c.id]=codeOf(c));
 const srcBaseId=srcBase?srcBase.id:0;
 const hist={};cprice.forEach(p=>{(hist[p.curr_id]=hist[p.curr_id]||[]).push({f:p13Iso(p.f_date)||'0000',t:p13Iso(p.t_date),p:p13N(p.price)})});
 Object.values(hist).forEach(a=>a.sort((x,y)=>x.f<y.f?-1:1));
 const hp=(id,date)=>{if(id===srcBaseId)return 1;const a=hist[id];if(!a||!a.length)return 1;let r=null;for(const h of a){if(h.f<=date&&(!h.t||date<=h.t))r=h}if(!r)for(const h of a){if(h.f<=date)r=h}if(!r)r=a[0];return r.p>0?r.p:1};
 const appBaseSrc=fcur.find(c=>curCode[c.id]===baseC);const abId=appBaseSrc?appBaseSrc.id:null;
 const srcBaseCode=srcBase?curCode[srcBase.id]:baseC;
 const latestD='9999-12-31';
 fcur.forEach(c=>{const code=curCode[c.id];if(!curObj(code)){
  const pr=hp(c.id,latestD),rate=abId!==null?pr/hp(abId,latestD):pr*(curObj(srcBaseCode)?rateOf(srcBaseCode):1);
  const o={code,name:String(c.name).trim(),symbol:code,rate:p13R(rate)||1,base:false,hist:[]};
  (hist[c.id]||[]).forEach((h,i,a)=>{if(i&&abId!==null)o.hist.push({d:h.f,from:p13R(a[i-1].p/hp(abId,h.f)),to:p13R(h.p/hp(abId,h.f))})});
  DB.currencies.push(tag(o));st.currencies++}});
 /* سعر عملة بالنسبة لعملة التطبيق الأساسية: pr = أسعار الأسطر داخل القيد */
 const rateFor=(cid,date,pmap)=>{const cc=curCode[cid]||baseC;if(cc===baseC)return 1;
  const pc=pmap&&pmap[cid]>0?pmap[cid]:(cid===srcBaseId?1:hp(cid,date));
  if(abId!==null){const pb=pmap&&abId!==srcBaseId&&pmap[abId]>0?pmap[abId]:hp(abId,date);return pc/pb}
  return pc*(curObj(srcBaseCode)&&srcBaseCode!==baseC?rateOf(srcBaseCode):1)};
 /* ===== الحسابات ===== */
 const TREE={};T('account_tree').forEach(t=>TREE[t.id]=t);
 const TG={11:'fixed',12:'othcur',121:'cash',122:'bank',123:'cust',124:'othcur',125:'inv',1251:'inv',1252:'inv',1253:'inv',21:'capital',211:'capital',212:'pl',213:'draw',214:'share',22:'othpay',221:'supp',222:'othpay',223:'othpay',2221:'othpay',23:'fixliab',31:'prod',311:'prod',312:'sret',313:'dall',314:'sadj',3141:'sadj',315:'dmg',316:'cogs',32:'opx',321:'opx',322:'gax',323:'oex',41:'sales',411:'sales',412:'pret',413:'dearn',42:'orev'};
 const GM={0:'cust',1:'supp',2:'othcur',4:'cash',5:'opx',6:'orev',7:'othcur'};
 const SYSID={'-13':'capital','-27':'fx','-19':'cogs','-3':'cash','-17':'pl','-16':'damaged'};
 const treeInfo=id=>{let n=+id,g=null,path=[];for(let i=0;i<6&&n;i++){const t=TREE[n];if(t)path.push(t.name);if(!g&&TG[n])g=TG[n];n=t?+t.parent_id:0}return{g,path}};
 const accMap={},taken=new Set();
 const cust=T('customers');
 cust.forEach(c=>{
  const name=String(c.name||'').trim()||('حساب #'+c.id);
  const sk=SYSID[String(c.id)];
  if(sk&&sys(sk)){accMap[c.id]=sys(sk);st.accountsMerged++;return}
  let ex=DB.accounts.find(a=>normName(a.name)===normName(name)&&!taken.has(a.id));
  if(ex){accMap[c.id]=ex.id;taken.add(ex.id);st.accountsMerged++;return}
  const ti=treeInfo(c.acc_p_id);let group=ti.g;
  if(group==='othcur'&&+c.cus_type_id===0)group='cust';
  if(!group)group=GM[c.cus_type_id]||'othcur';
  if(+c.cus_type_id===2&&!ti.g)group=/شراء|مشتريات/.test(name)?'pret':/مبيع/.test(name)?'sales':'othcur';
  const a=tag({id:uid(),code:nextCode(group),name,group,phone:String(c.gsm||'').trim(),address:String(c.ADDRESS||'').trim(),relatives:'',enName:'',identity:String(c.vat_no||'').trim(),attachment:'',attachmentName:'',notes:[c.remarks,ti.path.length?'التصنيف الأصلي: '+ti.path.join(' ‹ '):''].filter(Boolean).join(' — '),wa:!!c.wa||!!String(c.gsm||'').trim(),sms:!!c.sms,tg:false,limit:0,sys:null,created:p13Iso(c.date_)||today(),srcId:c.id});
  DB.accounts.push(a);accMap[c.id]=a.id;taken.add(a.id);st.accounts++});
 const accOf=id=>{id=+id;if(accMap[id])return accMap[id];
  const a=tag({id:uid(),code:nextCode('othcur'),name:'حساب محذوف من المصدر #'+id,group:'othcur',phone:'',address:'',relatives:'',wa:false,sms:false,tg:false,limit:0,notes:'حساب مفقود في المصدر أُنشئ للحفاظ على الحركات',sys:null,created:today(),srcId:id});
  DB.accounts.push(a);accMap[id]=a.id;st.accounts++;st.missingAcc=(st.missingAcc||0)+1;return a.id};
 /* ===== المخازن والوحدات والأصناف ===== */
 const whMap={};T('branches').forEach(b=>{const n=String(b.name||'').trim();if(!n)return;let w=DB.warehouses.find(x=>normName(x.name)===normName(n));if(!w){w=tag({id:uid(),name:n});DB.warehouses.push(w);st.warehouses++}whMap[b.id]=w.id});
 const wh0=DB.warehouses[0].id;
 const unitName={};T('units').forEach(u=>{const n=String(u.name||'').trim();if(n&&+u.id!==0){unitName[u.id]=n;if(!DB.units.includes(n)){DB.units.push(n);st.units=(st.units||0)+1}}});
 const uItems={};T('unit_item').forEach(u=>(uItems[u.item_id]=uItems[u.item_id]||[]).push(u));
 const iprice={};T('item_price').forEach(p=>(iprice[p.item_id]=iprice[p.item_id]||[]).push({cur:curCode[p.curr_id]||baseC,unit:unitName[p.unit_id]||'',price:p13N(p.SLS_U_PRICE),date:p13Iso(p.date_)}));
 const iph={};T('item_price_history').forEach(p=>{(iph[p.item_id]=iph[p.item_id]||[]).push(p)});
 const itMap={};const srcItems=T('items');
 const mkItem=(i,name)=>{let it=itemByName(name);if(it){return it}
  const bu=unitName[i&&i.unit_id]||DB.units[0];
  const extra=(uItems[i&&i.id]||[]).filter(u=>+u.unit_id!==0&&unitName[u.unit_id]&&unitName[u.unit_id]!==bu).map(u=>({name:unitName[u.unit_id],factor:p13N(u.u_val)||1}));
  const pr=(iprice[i&&i.id]||[]).slice().sort((a,b)=>a.date<b.date?-1:1);
  const pick=pr.filter(p=>p.cur===baseC&&(!p.unit||p.unit===bu)).pop()||pr.filter(p=>p.cur===baseC).pop();
  it=tag({id:uid(),code:String(DB.items.length+1).padStart(4,'0'),name,unit:bu,category:DB.categories[0],igroup:DB.itemGroups[0],buy:p13N(i&&i.o_cost),sell:pick?pick.price:0,prices:[],units:extra,barcode:(i&&i.barcode)||'',min:0,srcPrices:pr,srcPriceHistory:(iph[i&&i.id]||[]).length});
  DB.items.push(it);st.items++;return it};
 srcItems.forEach(i=>{const name=String(i.name||'').trim();if(!name)return;itMap[i.id]=mkItem(i,name).id});
 const itemOf=id=>{if(itMap[id])return itMap[id];const it=mkItem({id},'صنف محذوف #'+id);itMap[id]=it.id;return it.id};
 /* ===== الحركات من كل الجداول (الحالية + السنوات السابقة) ===== */
 const SRC=[['cur','transactions'],['h','transactions_h'],['h2','transactions_h2'],['x','transactions_4_1_3_2025']];
 const known=new Set(sq.tables());
 SRC.push(...sq.tables().filter(n=>/^transactions_(h\d*|\d.*)$/.test(n)&&!SRC.some(s=>s[1]===n)).map(n=>['x',n]));
 const rows=[];
 SRC.forEach(([s,tn])=>{if(!known.has(tn))return;T(tn).forEach(r=>{
  const d=p13Iso(r.date_);if(!d||!(+r.cus_id||+r.cus_id===0)){st.skipped++;return}
  const sg=p13N(r['in']),amt=Math.abs(p13N(r.out));
  rows.push({s,tn,id:+r.id||0,cus:+r.cus_id,t:+r.t_cus_id||0,sg:sg>0?1:sg<0?-1:0,amt,d,cur:+r.curr_id||0,pr:p13N(r.curr_price),bill:r.bill_id==null?0:+r.bill_id,p:+r.p_id||0,rem:String(r.remarks||'').trim(),prem:String(r.p_remarks||'').trim(),cash:r.cash_id==null?null:+r.cash_id,tt:r.tr_type==null?0:+r.tr_type,now:r.now_})})});
 st.srcRows=rows.length;
 /* الأرصدة الافتتاحية المرحَّلة بين السنوات (تُستبدل بقيد ترحيل مطابق للمصدر) */
 const nonCarry=rows.filter(r=>!(r.bill===-1&&/-01-01$/.test(r.d)));
 const minYear=nonCarry.length?Math.min(...nonCarry.map(r=>+r.d.slice(0,4))):0;
 const carry=rows.filter(r=>r.bill===-1&&/-01-01$/.test(r.d)&&+r.d.slice(0,4)>minYear);
 const carrySet=new Set(carry);const body=rows.filter(r=>!carrySet.has(r));
 st.carryRows=carry.length;
 /* ===== جداول الفواتير ===== */
 const bills={};[['bills'],['bills_h'],['bills2'],['bills2_h'],['bills3'],['bills3_h']].forEach(([n])=>T(n).forEach(b=>{const k=b.id+'|'+p13Iso(b.date_);if(!bills[k])bills[k]=b}));
 const blines={};['bill_transactions','bill_transactions_h','bill_transactions2','bill_transactions2_h','bill_transactions3','bill_transactions3_h'].forEach(n=>T(n).forEach(l=>{const k=l.bill_id+'|'+p13Iso(l.date_);(blines[k]=blines[k]||[]).push(l)}));
 /* ===== تجميع الحركات إلى مستندات ===== */
 const groups=new Map();
 body.forEach(r=>{let k;
  if(r.bill>0)k='b|'+r.bill+'|'+r.d;else if(r.bill===-3&&r.p)k='v|'+r.p+'|'+r.d;else k='r|'+r.tn+'|'+r.id;
  if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});
 const glist=[...groups.entries()].map(([k,rs])=>({k,rs,d:rs[0].d,mid:Math.min(...rs.map(x=>x.id))})).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.mid-b.mid);
 const have=new Set(DB.entries.map(e=>e.docId));
 const cum=new Map();const addCum=(acc,cur,v)=>{const k=acc+'|'+cur;cum.set(k,(cum.get(k)||0)+v)};
 const pmapOf=rs=>{const m={};rs.forEach(r=>{if(r.pr>0&&!m[r.cur])m[r.cur]=r.pr});return m};
 const linesOf=rs=>{const L=[];rs.forEach(r=>{if(!r.sg||r.amt<0.005)return;const dr=r.sg>0?r.amt:0,cr=r.sg<0?r.amt:0;
   L.push({acc:accOf(r.cus),cid:r.cur,dr,cr});if(r.t)L.push({acc:accOf(r.t),cid:r.cur,dr:cr,cr:dr})});return L};
 const mk=(date,docType,docId,desc,L,pm)=>{
  const lines=L.map(l=>({acc:l.acc,cur:curCode[l.cid]||baseC,dr:l.dr,cr:l.cr,rate:rateFor(l.cid,date,pm)}));
  const e=addEntry({date,docType,docId,desc:String(desc||'').slice(0,160),lines});e.imp=B.id;st.entries++;
  L.forEach(l=>addCum(l.acc,curCode[l.cid]||baseC,r2(l.dr)-r2(l.cr)));return e};
 const mergeL=L=>{const m=new Map();L.forEach(l=>{const k=l.acc+'|'+l.cid;const o=m.get(k)||{acc:l.acc,cid:l.cid,dr:0,cr:0};o.dr+=l.dr;o.cr+=l.cr;m.set(k,o)});
  return[...m.values()].map(o=>{const n=r2(o.dr-o.cr);return{acc:o.acc,cid:o.cid,dr:n>0?n:0,cr:n<0?-n:0}}).filter(o=>o.dr||o.cr)};
 const pidTag='x'+B.hash8+'_';
 const cashAccOf=r=>r.cash!=null&&accMap[r.cash]?accMap[r.cash]:null;
 const isBoxGroup=a=>{const g=getAcc(a)&&getAcc(a).group;return g==='cash'||g==='bank'};
 let jn=0;
 const mkMj=(g,L,pm,title)=>{const id=pidTag+g.k,r0=g.rs[0];if(have.has(id))return;
  const m=tag({id,number:String(nextSeq('mjournal')),date:g.d,desc:title||r0.prem||r0.rem,notes:'مستورد — '+g.k,created:g.d,lines:L.map(l=>({acc:l.acc,cur:curCode[l.cid]||baseC,dr:l.dr,cr:l.cr,note:''})),rates:{}});
  L.forEach(l=>{const c=curCode[l.cid]||baseC;m.rates[c]=rateFor(l.cid,g.d,pm)});
  mk(g.d,'mjr',id,`قيد مركب — ${m.desc||''}`,L,pm);DB.mjournals=DB.mjournals||[];DB.mjournals.push(m);st.mjr++};
 st.inv=0;st.vch=0;st.jrn=0;st.exc=0;st.stk=0;st.opn=0;st.mjr=0;st.moves=0;
 glist.forEach(g=>{
  const rs=g.rs,r0=rs[0],pm=pmapOf(rs),L=mergeL(linesOf(rs));
  if(!L.length){st.skipped+=rs.length;return}
  const id=pidTag+g.k;if(have.has(id)){st.dup=(st.dup||0)+1;return}
  /* ---- فاتورة / تسوية مخزنية ---- */
  if(r0.bill>0){
   const b=bills[r0.bill+'|'+r0.d];
   if(!b){mkMj(g,L,pm,'حركة فاتورة #'+r0.bill+' (بيانات الفاتورة غير موجودة في المصدر)');return}
   const ls=blines[r0.bill+'|'+r0.d]||[];const tt=+b.tr_type,back=!!+b.is_back,wh=whMap[b.br_id]||wh0;
   if(tt===4||tt===3||tt===7){
    const aj=+b.adj_id,sgn=(aj===2||aj===4)?1:-1;
    const lines=ls.map(l=>{const it=getItem(itemOf(l.item_id)),q=(p13N(l.qty_pr)||p13N(l.qty)*(p13N(l.u_val)||1))*sgn;return{item:it.id,name:it.name,unit:it.unit,factor:1,qty:q,costU:p13N(l.cost_price)*rateFor(+l.curr_id,g.d,pm),cost:0}});
    const s=tag({id,type:aj===3?'issue':'adjust',reason:aj===3?'damaged':'',number:String(b.bill_no2||b.id),date:g.d,wh,lines:aj===3?lines.map(l=>({...l,qty:Math.abs(l.qty)})):lines,notes:String(b.remarks||'').trim(),created:g.d});
    s.lines.forEach(l=>{const q=aj===3?-Math.abs(l.qty):l.qty;if(q){DB.moves.push(tag({id:uid(),date:g.d,item:l.item,wh,qty:q,cost:l.costU,docType:'stk',docId:id}));st.moves++}});
    mk(g.d,'stk',id,`${STK_NAMES[s.type]} رقم ${s.number}`,L,pm);DB.stockOps.push(s);st.stk++;return}
   const sale=tt===1,cashM=+b.bill_type===1;const bc=+b.curr_id||0;
   const lines=ls.map(l=>{const it=getItem(itemOf(l.item_id)),f=p13N(l.u_val)||1,q=p13N(l.qty);const p0=sale?p13N(l.sls_u_price):p13N(l.cost_price);
    const price=+l.curr_id===bc?p0:p0*rateFor(+l.curr_id,g.d,pm)/(rateFor(bc,g.d,pm)||1);
    return{item:it.id,name:it.name,unit:unitName[l.unit_id]||it.unit,factor:f,qty:q,price:p13R(price,6),cost:p13N(l.cost_price)*rateFor(+l.curr_id,g.d,pm)/f}});
   const total=r2(lines.reduce((s,l)=>s+l.qty*l.price,0)),disc=r2(p13N(b.d_amount)),net=r2(p13N(b.amount)||total-disc),paid=cashM?net:r2(Math.min(p13N(b.paid_amount),net));
   const party=accOf(b.cus_id),bx=cashAccOf(r0)||(b.cash_id!=null&&accMap[b.cash_id])||sys('cash');
   const inv=tag({id,type:sale?'sale':'purchase',isReturn:back,mode:cashM?'cash':'credit',acc:party,box:bx,cur:curCode[bc]||baseC,rate:rateFor(bc,g.d,pm),date:g.d,number:String(+b.bill_no2||b.id),wh,lines,discount:disc,fees:0,total,net,paid,rem:r2(net-paid),notes:String(b.remarks||'').trim(),created:g.d+' '+String(b.time_||'00:00:00').slice(0,5)});
   lines.forEach(l=>{const q=l.qty*l.factor*((sale?-1:1)*(back?-1:1));if(q){DB.moves.push(tag({id:uid(),date:g.d,item:l.item,wh,qty:q,cost:l.cost,docType:'inv',docId:id}));st.moves++}});
   mk(g.d,'inv',id,`${invTitle(inv)} رقم ${inv.number} — ${accName(party)}`,L,pm);DB.invoices.push(inv);st.inv++;
   const k=invKey(inv);DB.meta.seq[k]=Math.max(DB.meta.seq[k]||0,+inv.number||0);return}
  /* ---- سند قبض/صرف أو مصارفة ---- */
  if(r0.bill===-3&&r0.p){
   const curs=new Set(L.map(l=>l.cid));
   if(L.length===2&&curs.size===2&&L[0].acc&&L[1].acc){
    const cr=L.find(l=>l.cr>0),dr=L.find(l=>l.dr>0);
    if(cr&&dr&&cr!==dr){const x=tag({id,acc:cr.acc,accTo:dr.acc,date:g.d,fromCur:curCode[cr.cid]||baseC,toCur:curCode[dr.cid]||baseC,amtFrom:cr.cr,amtTo:dr.dr,number:String(r0.p),notes:r0.prem||r0.rem,created:g.d});
     mk(g.d,'exc',id,`مصارفة رقم ${x.number}: ${num(x.amtFrom)} ${x.fromCur} ← ${num(x.amtTo)} ${x.toCur}`,L,pm);DB.exchanges.push(x);st.exc++;return}}
   if(L.length===2&&curs.size===1){
    const dr=L.find(l=>l.dr>0),cr=L.find(l=>l.cr>0);
    if(dr&&cr&&dr!==cr&&Math.abs(dr.dr-cr.cr)<0.02){
     const cb=cashAccOf(r0);let box=cb&&(dr.acc===cb||cr.acc===cb)?cb:(isBoxGroup(dr.acc)?dr.acc:isBoxGroup(cr.acc)?cr.acc:null);
     if(!box)box=r0.tt===6?cr.acc:dr.acc;const rc=box===dr.acc;const other=rc?cr.acc:dr.acc;
     const v=tag({id,type:rc?'receipt':'payment',box,acc:other,cur:curCode[dr.cid]||baseC,amount:dr.dr,rate:rateFor(dr.cid,g.d,pm),date:g.d,number:String(r0.p),desc:r0.prem||r0.rem,created:g.d});
     mk(g.d,'vch',id,`${rc?'سند قبض':'سند صرف'} رقم ${v.number} — ${v.desc||accName(other)}`,L,pm);DB.vouchers.push(v);st.vch++;return}}
   mkMj(g,L,pm,r0.prem||r0.rem||'سند متعدد الأطراف');return}
  /* ---- رصيد افتتاحي ---- */
  if(r0.bill===-1&&L.length===2){
   const dr=L.find(l=>l.dr>0),cr=L.find(l=>l.cr>0);
   if(dr&&cr&&dr.cid===cr.cid&&Math.abs(dr.dr-cr.cr)<0.02){
    const sysAcc=a=>{const x=getAcc(a);return x&&x.sys};const main=sysAcc(dr.acc)?cr:dr;
    const o=tag({id,number:String(nextSeq('opening')),date:g.d,acc:main.acc,cur:curCode[dr.cid]||baseC,amount:main===dr?dr.dr:cr.cr,side:main===dr?'dr':'cr',notes:r0.rem});
    mk(g.d,'opn',id,`رصيد افتتاحي — ${accName(o.acc)}${r0.rem?' — '+r0.rem:''}`,L,pm);DB.openings.push(o);st.opn++;return}}
  /* ---- قيد يومي ---- */
  if(L.length===2){
   const dr=L.find(l=>l.dr>0),cr=L.find(l=>l.cr>0);
   if(dr&&cr&&dr.cid===cr.cid&&Math.abs(dr.dr-cr.cr)<0.02&&dr.acc!==cr.acc){
    const j=tag({id,from:dr.acc,to:cr.acc,cur:curCode[dr.cid]||baseC,amount:dr.dr,rate:rateFor(dr.cid,g.d,pm),date:g.d,number:String(++jn+(DB.meta.seq.journal||0)),desc:r0.rem||r0.prem,created:g.d});
    mk(g.d,'jrn',id,`قيد يومي رقم ${j.number} — ${j.desc||''}`,L,pm);DB.journals.push(j);st.jrn++;return}}
  mkMj(g,L,pm,r0.rem||r0.prem)});
 DB.meta.seq.journal=(DB.meta.seq.journal||0)+jn;
 /* ===== ترحيل الأرصدة بين السنوات (مطابق لما فعله النظام المصدر عند إقفال السنة) ===== */
 const bounds=[...new Set(carry.map(r=>r.d))].sort();st.adjust=[];
 const bodyLines=[];body.forEach(r=>{if(!r.sg||r.amt<0.005)return;const dr=r.sg>0?r.amt:0,cr=r.sg<0?r.amt:0;bodyLines.push({d:r.d,acc:accOf(r.cus),cur:curCode[r.cur]||baseC,v:r.sg*r.amt});if(r.t)bodyLines.push({d:r.d,acc:accOf(r.t),cur:curCode[r.cur]||baseC,v:-r.sg*r.amt})});
 /* cum أعلاه يحتوي سلفاً كل حركات المستندات؛ نعيد حسابه بتسلسل زمني للحدود */
 const run=new Map();const addRun=(a,c,v)=>{const k=a+'|'+c;run.set(k,(run.get(k)||0)+v)};
 bodyLines.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);let bi=0;
 bounds.forEach(Bd=>{
  while(bi<bodyLines.length&&bodyLines[bi].d<Bd){addRun(bodyLines[bi].acc,bodyLines[bi].cur,bodyLines[bi].v);bi++}
  const tgt=new Map();carry.filter(r=>r.d===Bd).forEach(r=>{if(!r.sg||r.amt<0.005)return;const c=curCode[r.cur]||baseC;addTo(tgt,accOf(r.cus),c,r.sg*r.amt);if(r.t)addTo(tgt,accOf(r.t),c,-r.sg*r.amt)});
  function addTo(m,a,c,v){const k=a+'|'+c;m.set(k,(m.get(k)||0)+v)}
  const keys=new Set([...tgt.keys(),...run.keys()]);const L=[];const dEnd=addDays(Bd,-1);
  keys.forEach(k=>{const d=r2((tgt.get(k)||0)-(run.get(k)||0));if(Math.abs(d)<0.005)return;const[a,c]=k.split('|');
   L.push({acc:a,cur:c,dr:d>0?d:0,cr:d<0?-d:0});addRun(a,c,d);
   const acc=getAcc(a);if(acc&&grpMain(acc.group)<3&&!acc.sys)st.adjust.push({date:Bd,name:acc.name,cur:c,diff:d})});
  if(L.length){const id=pidTag+'close|'+Bd;if(!have.has(id)){const e=addEntry({date:dEnd,docType:'close',docId:id,desc:`ترحيل الأرصدة إلى سنة ${Bd.slice(0,4)} (إقفال سنة ${dEnd.slice(0,4)} كما في النظام المصدر)`,lines:L.map(l=>({acc:l.acc,cur:l.cur,dr:l.dr,cr:l.cr,rate:rateFor(Object.keys(curCode).find(x=>curCode[x]===l.cur)*1,dEnd,null)}))});e.imp=B.id;st.entries++;st.closeEntries=(st.closeEntries||0)+1}}
  st.boundaries=(st.boundaries||[]).concat(Bd)});
 /* ===== التنبيهات ===== */
 T('reminders').forEach(r=>{const acc=accMap[r.cus_id];if(!acc)return;const d=p13Iso(r.date_);if(!d)return;
  const id=pidTag+'rm'+r.id;if(DB.reminders.some(x=>x.id===id))return;
  DB.reminders.push(tag({id,acc,when:d+'T'+String(r.time_||'09:00').slice(0,5),ch:'wa',text:String(r.remarks||''),done:d<today()}));st.reminders=(st.reminders||0)+1});
 /* ===== أرصدة المخزون الافتتاحية من جدول الأصناف ===== */
 srcItems.forEach(i=>{const q=p13N(i.o_qty);if(q&&itMap[i.id]){const d=p13Iso(i.o_date)||p13Iso(i.date_)||today();DB.moves.push(tag({id:uid(),date:d,item:itMap[i.id],wh:whMap[i.o_br_id]||wh0,qty:q,cost:p13N(i.o_cost),docType:'imp',docId:pidTag+'ob'+i.id}));st.moves++}});
 /* ===== مطابقة الأرصدة مع المصدر ===== */
 const exp=new Map();rows.filter(r=>r.s==='cur').forEach(r=>{if(!r.sg||r.amt<0.005)return;const c=curCode[r.cur]||baseC;const add=(a,v)=>{const k=a+'|'+c;exp.set(k,(exp.get(k)||0)+v)};add(accOf(r.cus),r.sg*r.amt);if(r.t)add(accOf(r.t),-r.sg*r.amt)});
 const got=new Map(),tot=(m,a,c,v)=>m.set(a+'|'+c,(m.get(a+'|'+c)||0)+v);
 const impE=DB.entries.filter(e=>e.imp===B.id);impE.forEach(e=>e.lines.forEach(l=>{if(getAcc(l.acc)&&getAcc(l.acc).sys==='fx'&&l.cur===baseC&&false)return;tot(got,l.acc,l.cur,r2(l.dr)-r2(l.cr))}));
 /* المقارنة تتم على الحسابات والعملات في ملف المصدر فقط (قيود فروق العملة التلقائية تُستثنى) */
 const bad=[];if(exp.size||got.size){const ks=new Set([...exp.keys()]);ks.forEach(k=>{const[a]=k.split('|');const ac=getAcc(a);if(ac&&ac.sys==='fx')return;const d=r2((got.get(k)||0)-(exp.get(k)||0));if(Math.abs(d)>0.05)bad.push({name:ac?ac.name:a,cur:k.split('|')[1],expected:r2(exp.get(k)||0),got:r2(got.get(k)||0)})})}
 st.verified=exp.size;st.mismatch=bad;
 st.notes=[];
 const ign=['act_req','valid','z_units','chat_rooms','messages','excel_data','error_exception','cus_curr_temp','cus_search_tmp','br_curr_temp','items_cost_calc','items_cost_calc_m','items_cost_calc_t','items_cost_calc_temp','items_cost_calc_temp2','tr_p_temps','bills_log','requests'];
 st.ignored=ign.filter(n=>known.has(n));
 st.prevYears=[...new Set(rows.filter(r=>r.s!=='cur').map(r=>r.d.slice(0,4)))].sort();
 st.closing=T('closing_year').map(c=>p13Iso(c.date_));
 st.users=T('users').length;
}

/* ---------- المحوّل العام (قواعد غير معروفة): جدول حسابات + جدول حركات بمدين/دائن ---------- */
function p13Generic(sq,B){
 const st=B.st,tag=o=>{o.imp=B.id;return o};
 const lc=s=>String(s).toLowerCase();
 const info=sq.tables().map(n=>{let r=[];try{r=sq.table(n)}catch(e){}return{n,r,c:r[0]?Object.keys(r[0]):[]}});
 const find=(c,re)=>c.find(x=>re.test(lc(x)));
 let led=null;
 info.forEach(t=>{if(!t.r.length)return;const dc=find(t.c,/^(debit|dr|db|deb|مدين|in_?amount)$/),cc=find(t.c,/^(credit|cr|cre|دائن|out_?amount)$/),ac=find(t.c,/(acc|account|cus|customer|حساب|client)/),dt=find(t.c,/(date|تاريخ)/);
  if(dc&&cc&&ac&&(!led||t.r.length>led.t.r.length))led={t,dc,cc,ac,dt,gk:find(t.c,/(voucher|doc|entry|journal|trans|قيد|سند).*(id|no|num)|^(doc|voucher|entry)$/),cur:find(t.c,/(curr|عملة)/),ds:find(t.c,/(desc|note|remark|بيان|statement|memo)/)}});
 if(!led)throw new Error('لم أتعرف على هيكل هذه القاعدة (لا يوجد جدول حركات بأعمدة مدين/دائن). أرسل الملف لإضافة محوّل مخصص له.');
 const an=info.filter(t=>t!==led.t&&t.c.length&&find(t.c,/^(name|اسم|account_?name|acc_?name|title|الاسم)$/)&&find(t.c,/^(id|code|no|رقم|acc_?id|account_?id)$/)).sort((a,b)=>b.r.length-a.r.length)[0];
 const nameOf={};if(an){const nk=find(an.c,/^(name|اسم|account_?name|acc_?name|title|الاسم)$/),ik=find(an.c,/^(id|code|no|رقم|acc_?id|account_?id)$/);an.r.forEach(a=>nameOf[a[ik]]=String(a[nk]||'').trim())}
 const accMap={};const accOf=k=>{const nm=nameOf[k]||('حساب '+k);if(accMap[k])return accMap[k];
  let ex=DB.accounts.find(a=>normName(a.name)===normName(nm));if(ex){accMap[k]=ex.id;st.accountsMerged++;return ex.id}
  const a=tag({id:uid(),code:nextCode('othcur'),name:nm,group:'othcur',phone:'',address:'',relatives:'',wa:false,sms:false,tg:false,limit:0,notes:'مستورد (هيكل عام)',sys:null,created:today()});DB.accounts.push(a);accMap[k]=a.id;st.accounts++;return a.id};
 const groups=new Map();led.t.r.forEach((r,i)=>{const k=led.gk&&r[led.gk]!=null?String(r[led.gk]):('r'+i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});
 const baseC=baseCur();st.mjr=0;let n=0;
 groups.forEach((rs,k)=>{const lines=[];rs.forEach(r=>{const dr=Math.abs(p13N(r[led.dc])),cr=Math.abs(p13N(r[led.cc]));if(!dr&&!cr)return;const c=led.cur&&r[led.cur]&&curObj(String(r[led.cur]).toUpperCase())?String(r[led.cur]).toUpperCase():baseC;lines.push({acc:accOf(r[led.ac]),cur:c,dr,cr})});
  if(!lines.length)return;const date=(led.dt&&p13Iso(rs[0][led.dt]))||today();const id='x'+B.hash8+'_g'+k;if(DB.entries.some(e=>e.docId===id))return;
  const e=addEntry({date,docType:'mjr',docId:id,desc:led.ds?String(rs[0][led.ds]||'').slice(0,160):'قيد مستورد',lines:lines.map(l=>({...l,rate:rateOf(l.cur)}))});e.imp=B.id;
  DB.mjournals=DB.mjournals||[];DB.mjournals.push(tag({id,number:String(nextSeq('mjournal')),date,desc:led.ds?String(rs[0][led.ds]||''):'',notes:'مستورد',created:date,lines:lines.map(l=>({...l,note:''})),rates:Object.fromEntries(lines.map(l=>[l.cur,rateOf(l.cur)]))}));st.mjr++;st.entries++;n++});
 st.notes=['استُورد بالمحوّل العام (كل حركة كقيد مركب). الفواتير/الأصناف غير مدعومة لهذا الهيكل بعد.'];st.mismatch=[];
}

/* ---------- التشغيل: معاينة ← اعتماد/إلغاء ---------- */
function importForeignDb(buf,hash8){
 const sq=sqliteOpen(buf);const kind=p13Detect(sq);
 const B={id:'imp'+Date.now().toString(36),hash8:hash8||'00000000',st:{accounts:0,accountsMerged:0,currencies:0,items:0,entries:0,moves:0,skipped:0,warehouses:0,kind}};
 DB.meta.seq=DB.meta.seq||{};
 if(kind==='qs_android')p13Qs(sq,B);else p13Generic(sq,B);
 B.st.id=B.id;ensureSystem();LEDGER_CACHE=null;return B.st}
async function p13Start(buf,fname){
 if(!requirePerm('backup'))return;
 let h8='00000000';try{h8=(await p12Sum(String(buf.byteLength)+'|'+[...new Uint8Array(buf.slice(0,4096))].join(',')+'|'+[...new Uint8Array(buf.slice(Math.max(0,buf.byteLength-4096)))].join(','))).slice(0,8)}catch(e){}
 const prior=((DB.meta.imports||[]).find(x=>x.hash8===h8));
 if(prior&&!await confirmBox(`هذا الملف استُورد سابقاً بتاريخ <b>${esc(prior.date)}</b>. إعادة الاستيراد لن تكرر أي مستند (يُتجاوز الموجود)، وستُضاف فقط البيانات الناقصة. متابعة؟`))return;
 const snap=JSON.stringify(DB);let st;
 try{st=importForeignDb(buf,h8)}catch(e){DB=JSON.parse(snap);LEDGER_CACHE=null;toast('تعذر الاستيراد: '+e.message,'err');return}
 const KN={qs_android:'تطبيق محاسبي أندرويد (عملاء/حركات/فواتير)',generic:'هيكل عام'}[st.kind]||st.kind;
 const row=(a,b)=>`<tr><td style="padding:3px 8px">${a}</td><td style="padding:3px 8px"><b>${b}</b></td></tr>`;
 const mm=st.mismatch||[];
 const rep=`<div class="note">نوع الملف: <b>${KN}</b> — هذه <b>معاينة</b>: لم يُحفظ شيء بعد.</div>
 <table style="width:100%;font-size:14px">${[
  row('حسابات جديدة',st.accounts),row('حسابات متطابقة بالاسم (دُمجت)',st.accountsMerged),row('عملات جديدة',st.currencies),row('أصناف',st.items),
  st.inv!=null?row('فواتير (بسطورها)',st.inv):'',st.vch!=null?row('سندات قبض/صرف',st.vch):'',st.jrn!=null?row('قيود يومية',st.jrn):'',st.exc!=null?row('مصارفات عملات',st.exc):'',
  st.stk?row('تسويات/جرد مخزني',st.stk):'',st.opn?row('أرصدة افتتاحية',st.opn):'',st.mjr?row('قيود مركبة',st.mjr):'',row('حركات مخزون',st.moves),
  st.reminders?row('تنبيهات',st.reminders):'',row('إجمالي القيود المحاسبية',st.entries),
  st.prevYears&&st.prevYears.length?row('السنوات السابقة المستوردة',st.prevYears.join('، ')):'',
  st.closeEntries?row('قيود ترحيل بين السنوات',st.closeEntries):'',
  st.dup?row('مستندات موجودة مسبقاً (تُجوزت)',st.dup):'',st.missingAcc?row('حسابات مفقودة في المصدر أُنشئت',st.missingAcc):'',st.skipped?row('أسطر فارغة/متجاوزة',st.skipped):''].join('')}</table>
 ${st.verified!=null?`<div class="note" style="margin-top:8px;${mm.length?'background:#fff3cd;color:#5a4300':'background:#e6f6ea;color:#14401f'}">${mm.length?`⚠️ <b>${mm.length}</b> فرق في أرصدة الحسابات مقارنة بالمصدر من أصل ${st.verified} رصيد:<br>${mm.slice(0,8).map(x=>esc(x.name)+' ('+x.cur+'): المصدر '+num(x.expected)+' ≠ '+num(x.got)).join('<br>')}`:`✅ <b>مطابقة كاملة:</b> أرصدة جميع الحسابات والعملات (${st.verified} رصيداً) تطابق المصدر تماماً.`}</div>`:''}
 ${st.adjust&&st.adjust.length?`<div class="muted" style="margin-top:6px;font-size:12.5px">ℹ️ النظام المصدر غيّر ${st.adjust.length} رصيداً عند إقفال السنوات (ترحيل/تصفية)، وقد سُجّل كل فرق في قيد «ترحيل الأرصدة» ليبقى كشف الحساب متصلاً ومطابقاً لأرصدة المصدر.</div>`:''}
 ${st.ignored&&st.ignored.length?`<div class="muted" style="margin-top:4px;font-size:12px">جداول مؤقتة/سجلات لم تُستورد عمداً: ${st.ignored.length}</div>`:''}
 ${(st.notes||[]).map(x=>`<div class="muted" style="font-size:12.5px">${esc(x)}</div>`).join('')}`;
 modal({title:'📥 معاينة الاستيراد الشامل',wide:true,body:rep,buttons:[
  {label:'✅ اعتماد وحفظ',cls:'btn orange',fn:async()=>{DB.meta.imports=(DB.meta.imports||[]).concat([{id:st.id,hash8:h8,date:today()+' '+nowTime(),file:fname||'',kind:st.kind,entries:st.entries,accounts:st.accounts}]);commit();await flush();toast('تم الاستيراد بنجاح ✔','ok');speakText('تم استيراد قاعدة البيانات بنجاح');goHome()}},
  {label:'❌ إلغاء (لا تحفظ)',cls:'btn',fn:()=>{DB=JSON.parse(snap);LEDGER_CACHE=null;toast('أُلغي الاستيراد ولم يتغير شيء','ok')}}]});
}
/* ---------- تراجع عن دفعة استيراد ---------- */
async function p13Undo(id){
 const im=(DB.meta.imports||[]).find(x=>x.id===id);if(!im)return;
 if(!await confirmBox(`حذف كل ما استُورد في دفعة <b>${esc(im.file||im.id)}</b> (${esc(im.date)}) — الحسابات والفواتير والسندات والقيود والأصناف؟ لا رجعة بعد ذلك.`))return;
 const k=o=>o&&o.imp===id;
 DB.entries=DB.entries.filter(e=>!k(e));DB.moves=DB.moves.filter(m=>!k(m));
 ['invoices','vouchers','journals','exchanges','mjournals','openings','stockOps','reminders','items','warehouses','currencies'].forEach(c=>{if(Array.isArray(DB[c]))DB[c]=DB[c].filter(x=>!k(x))});
 const used=new Set();DB.entries.forEach(e=>e.lines.forEach(l=>used.add(l.acc)));
 DB.accounts=DB.accounts.filter(a=>!(k(a)&&!used.has(a.id)));
 DB.meta.imports=DB.meta.imports.filter(x=>x.id!==id);LEDGER_CACHE=null;commit();await flush();toast('تم التراجع عن الاستيراد ✔','ok');render()}
const _p13rf=restoreFromFile;
restoreFromFile=async function(){
 const f=$('#rs_file')&&$('#rs_file').files[0];
 if(f){try{const buf=await readFile(f,'buf');if(isSqliteBuf(buf))return p13Start(buf,f.name)}catch(e){toast('فشل قراءة الملف: '+e.message,'err');return}}
 return _p13rf()};
const _p13pr=PAGES.restore;
PAGES.restore=function(a){const o=_p13pr(a);const L=(DB.meta.imports||[]);
 if(L.length)o.html+=`<div class="card"><h4 class="sech">دفعات الاستيراد السابقة</h4>${tbl(['الملف','التاريخ','النوع','قيود',''],L.map(x=>[esc(x.file||'—'),esc(x.date),esc(x.kind||''),x.entries||0,`<button class="btn sq" onclick="p13Undo('${x.id}')">↩️ تراجع</button>`]))}</div>`;
 o.html=o.html.replace('تُستورد الحسابات والعملات والأصناف والحركات وتُدمج مع بياناتك الحالية دون تكرار.','تُستورد الحسابات والعملات والأصناف والفواتير والسندات والقيود والمصارفات والسنوات السابقة بالكامل، مع معاينة وتقرير مطابقة الأرصدة وإمكانية التراجع.');return o};

/* ---------- استيراد ملفات CSV/TSV (كشوف حسابات، أرصدة افتتاحية، سجلات من أنظمة أخرى) ---------- */
function p13Num(v){if(typeof v==='number')return isFinite(v)?v:0;const s=String(v==null?'':v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').replace(/[٬,\s]/g,'').replace(/[^\d.\-()]/g,'');const neg=/^\(.*\)$/.test(s);const n=parseFloat(s.replace(/[()]/g,''));return isFinite(n)?(neg?-n:n):0}
function p13ParseCsv(t){
 t=t.replace(/^\uFEFF/,'');const first=t.split(/\r?\n/,1)[0]||'';const sep=[',',';','\t','|'].map(c=>[c,first.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
 const rows=[];let cur=[],f='',q=false;
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true;else if(c===sep){cur.push(f);f=''}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;cur.push(f);f='';if(cur.some(x=>x.trim()))rows.push(cur);cur=[]}
  else f+=c}
 if(f||cur.length){cur.push(f);if(cur.some(x=>x.trim()))rows.push(cur)}
 return rows}
const P13_DICT={date:['date','التاريخ','تاريخ','txn_date','posting_date'],ref:['ref','reference','المرجع','رقم','invoice','فاتورة','voucher','سند','no'],party:['party','customer','vendor','client','account','العميل','المورد','الاسم','الحساب','اسم الحساب','name'],debit:['debit','dr','مدين','عليه','منه'],credit:['credit','cr','دائن','له'],amount:['amount','total','المبلغ','الإجمالي','الاجمالي','value','balance','الرصيد'],currency:['currency','curr','العملة','عملة'],desc:['desc','description','note','notes','البيان','الوصف','ملاحظات','statement'],phone:['phone','mobile','gsm','tel','الهاتف','الجوال','رقم الجوال']};
function p13AutoMap(h){const m={};h.forEach((x,i)=>{const n=String(x).trim().toLowerCase();for(const[f,al]of Object.entries(P13_DICT)){if(m[f]!==undefined)continue;if(al.some(a=>n===a.toLowerCase())){m[f]=i;break}}});
 h.forEach((x,i)=>{if(Object.values(m).includes(i))return;const n=String(x).trim().toLowerCase();for(const[f,al]of Object.entries(P13_DICT)){if(m[f]!==undefined)continue;if(al.some(a=>n.includes(a.toLowerCase()))){m[f]=i;break}}});return m}
function p13CsvRun(rows,map,B,mode){
 const st=B.st;const base=baseCur();const op=sys('opening');const tag=o=>{o.imp=B.id;return o};
 const seen=new Set(DB.entries.map(e=>e.docId));st.jrn=0;st.dupRows=0;st.bad=[];
 const dateOf=v=>{const d=p13Iso(String(v).replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)));return d||today()};
 rows.forEach((r,i)=>{
  const g=k=>map[k]!==undefined?r[map[k]]:'';
  const name=String(g('party')||'').trim();let dr=Math.abs(p13Num(g('debit'))),cr=Math.abs(p13Num(g('credit')));
  if(!dr&&!cr&&map.amount!==undefined){const a=p13Num(g('amount'));if(a>0)dr=a;else cr=-a}
  if(!name||(!dr&&!cr)){st.skipped++;if(st.bad.length<6)st.bad.push('سطر '+(i+2)+': '+(!name?'بدون اسم':'بدون مبلغ'));return}
  const date=dateOf(g('date')),ref=String(g('ref')||'').trim(),cc=String(g('currency')||'').trim().toUpperCase();
  const cur=curObj(cc)?cc:(DB.currencies.find(c=>normName(c.name)===normName(cc))||{code:base}).code;
  const key='x'+B.hash8+'_'+[date,name,dr,cr,ref,cur,i].join('|');if(seen.has(key)){st.dupRows++;return}seen.add(key);
  let acc=DB.accounts.find(a=>normName(a.name)===normName(name));
  if(!acc){const grp=mode==='supp'?'supp':'cust';acc=tag({id:uid(),code:nextCode(grp),name,group:grp,phone:String(g('phone')||'').trim(),address:'',relatives:'',wa:true,sms:false,tg:false,limit:0,notes:'مستورد من ملف CSV',sys:null,created:today()});DB.accounts.push(acc);st.accounts++}else st.accountsMerged++;
  const amt=r2(dr||cr),rate=rateOf(cur);const from=dr?acc.id:op,to=dr?op:acc.id;
  const j=tag({id:key,from,to,cur,amount:amt,rate,date,number:String(nextSeq('journal')),desc:String(g('desc')||ref||'رصيد مستورد'),created:date});
  const e=addEntry({date,docType:'jrn',docId:key,desc:`قيد يومي رقم ${j.number} — ${j.desc}`,lines:[{acc:from,cur,dr:amt,cr:0,rate},{acc:to,cur,dr:0,cr:amt,rate}]});e.imp=B.id;
  DB.journals.push(j);st.jrn++;st.entries++})}
async function p13CsvStart(buf,fname){
 if(!requirePerm('backup'))return;
 let txt=new TextDecoder('utf-8',{fatal:false}).decode(buf);if(/\uFFFD/.test(txt.slice(0,4000))){try{txt=new TextDecoder('windows-1256').decode(buf)}catch(e){}}
 const all=p13ParseCsv(txt);if(all.length<2){toast('الملف فارغ أو بلا صفوف بيانات','err');return}
 const head=all[0],map=p13AutoMap(head),data=all.slice(1);
 const sample=`<div style="overflow:auto;max-height:150px"><table style="font-size:12px;width:100%">${all.slice(0,6).map((r,i)=>'<tr>'+r.map(c=>`<${i?'td':'th'} style="padding:2px 6px;border:1px solid #2d5a48">${esc(c)}</${i?'td':'th'}>`).join('')+'</tr>').join('')}</table></div>`;
 const F=[['party','الاسم/الحساب'],['date','التاريخ'],['debit','مدين'],['credit','دائن'],['amount','المبلغ'],['currency','العملة'],['ref','المرجع'],['desc','البيان'],['phone','الجوال']];
 const opts=sel=>'<option value="">— غير مستخدم —</option>'+head.map((h,i)=>`<option value="${i}"${sel===i?' selected':''}>${esc(h)}</option>`).join('');
 modal({title:'📄 استيراد ملف جداول (CSV)',wide:true,body:`<div class="note">${data.length} صفاً. تم ربط الأعمدة تلقائياً — عدّل إن لزم. كل صف يُرحَّل كقيد بين حساب الطرف و«الأرصدة الافتتاحية» (مدين = عليه، دائن = له).</div>${sample}
  <div class="grid2" style="margin-top:8px">${F.map(([k,l])=>`<label>${l}<select id="p13m_${k}">${opts(map[k])}</select></label>`).join('')}
   <label>نوع الأطراف الجديدة<select id="p13_mode"><option value="cust">عملاء</option><option value="supp">موردون</option></select></label></div>`,
  buttons:[{label:'👁️ معاينة',cls:'btn orange',fn:()=>{const m={};F.forEach(([k])=>{const v=V('p13m_'+k);if(v!=='')m[k]=+v});const mode=V('p13_mode');
   const snap=JSON.stringify(DB);const B={id:'imp'+Date.now().toString(36),hash8:String(buf.byteLength)+'c',st:{accounts:0,accountsMerged:0,currencies:0,items:0,entries:0,moves:0,skipped:0,kind:'csv'}};
   try{DB.meta.seq=DB.meta.seq||{};p13CsvRun(data,m,B,mode);ensureSystem();LEDGER_CACHE=null}catch(e){DB=JSON.parse(snap);LEDGER_CACHE=null;toast('تعذر: '+e.message,'err');return false}
   const st=B.st;let dr=0,cr=0;DB.entries.filter(e=>e.imp===B.id).forEach(e=>e.lines.forEach(l=>{if(getAcc(l.acc).sys!=='opening'){dr+=l.bdr;cr+=l.bcr}}));
   setTimeout(()=>modal({title:'📥 معاينة استيراد CSV',body:`<div class="note">لم يُحفظ شيء بعد.</div><div style="line-height:2">قيود ستُنشأ: <b>${st.jrn}</b><br>حسابات جديدة: <b>${st.accounts}</b> • مطابقة بالاسم: <b>${st.accountsMerged}</b><br>صفوف متجاوزة: <b>${st.skipped}</b> • مكررة: <b>${st.dupRows}</b><br>إجمالي المدين: <b>${num(dr)}</b> • الدائن: <b>${num(cr)}</b> ${base0()}${st.bad.length?'<br><small>'+st.bad.map(esc).join('<br>')+'</small>':''}</div>`,
    buttons:[{label:'✅ اعتماد وحفظ',cls:'btn orange',fn:async()=>{DB.meta.imports=(DB.meta.imports||[]).concat([{id:B.id,hash8:B.hash8,date:today()+' '+nowTime(),file:fname,kind:'csv',entries:st.entries,accounts:st.accounts}]);commit();await flush();toast('تم الاستيراد ✔','ok');goHome()}},
     {label:'❌ إلغاء',cls:'btn',fn:()=>{DB=JSON.parse(snap);LEDGER_CACHE=null;toast('أُلغي ولم يتغير شيء','ok')}}]}),50)}},{label:'إغلاق',cls:'btn'}]})}
const base0=()=>baseCur();
const _p13rf2=restoreFromFile;
restoreFromFile=async function(){
 const f=$('#rs_file')&&$('#rs_file').files[0];
 if(f&&/\.(csv|tsv|txt)$/i.test(f.name)){try{return p13CsvStart(await readFile(f,'buf'),f.name)}catch(e){toast('فشل: '+e.message,'err');return}}
 return _p13rf2()};
