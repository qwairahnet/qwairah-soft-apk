/* ============ قارئ SQLite (ملفات .db) + استيراد قواعد التطبيقات الأخرى + الاسترجاع ============ */
function sqliteOpen(buf){
 const u8=new Uint8Array(buf),dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 if(u8.length<100||String.fromCharCode(...u8.subarray(0,15))!=='SQLite format 3')throw new Error('ليس ملف SQLite صالحاً');
 let ps=dv.getUint16(16);if(ps===1)ps=65536;
 const U=ps-u8[20],encId=dv.getUint32(56);
 const dec=new TextDecoder(encId===2?'utf-16le':encId===3?'utf-16be':'utf-8');
 const varint=p=>{let v=0;for(let i=0;i<8;i++){const b=u8[p+i];v=v*128+(b&127);if(!(b&128))return[v,i+1]}
  let big=0n;for(let i=0;i<8;i++)big=(big<<7n)|BigInt(u8[p+i]&127);big=(big<<8n)|BigInt(u8[p+8]);if(big>=(1n<<63n))big-=(1n<<64n);return[Number(big),9]};
 function payload(p,plen){
  const X=U-35,M=(((U-12)*32/255)|0)-23;let local=plen;
  if(plen>X){const K=M+((plen-M)%(U-4));local=K<=X?K:M}
  if(local>=plen)return u8.subarray(p,p+plen);
  const out=new Uint8Array(plen);out.set(u8.subarray(p,p+local));let got=local,ov=dv.getUint32(p+local);
  while(got<plen&&ov){const base=(ov-1)*ps,next=dv.getUint32(base),n=Math.min(U-4,plen-got);out.set(u8.subarray(base+4,base+4+n),got);got+=n;ov=next}
  return out;
 }
 function record(b){
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength);
  const vi=p=>{let v=0;for(let i=0;i<8;i++){const x=b[p+i];v=v*128+(x&127);if(!(x&128))return[v,i+1]}return[v*256+b[p+8],9]};/* أنواع الأعمدة والأطوال صغيرة دائماً */
  let[hs,o]=vi(0);const types=[];while(o<hs){const[t,n]=vi(o);types.push(t);o+=n}
  const row=[];let p=hs;
  for(const t of types){
   if(t===0)row.push(null);
   else if(t>=1&&t<=6){const n=[0,1,2,3,4,6,8][t];let v=0n;for(let i=0;i<n;i++)v=(v<<8n)|BigInt(b[p+i]);if(b[p]&128)v-=(1n<<BigInt(8*n));row.push(Number(v));p+=n}
   else if(t===7){row.push(d.getFloat64(p));p+=8}
   else if(t===8)row.push(0);else if(t===9)row.push(1);
   else if(t>=12&&t%2===0){const n=(t-12)/2;row.push(b.slice(p,p+n));p+=n}
   else if(t>=13){const n=(t-13)/2;row.push(dec.decode(b.subarray(p,p+n)));p+=n}
   else row.push(null);
  }
  return row;
 }
 function walk(pn,cb,depth=0){
  if(depth>40||!pn)return;
  const base=(pn-1)*ps,hb=pn===1?base+100:base,t=u8[hb],nc=dv.getUint16(hb+3);
  if(t===0x0d){
   for(let i=0;i<nc;i++){const cp=dv.getUint16(hb+8+2*i);let p=base+cp;const[plen,n1]=varint(p);p+=n1;const[rowid,n2]=varint(p);p+=n2;cb(rowid,record(payload(p,plen)))}
  }else if(t===0x05){
   for(let i=0;i<nc;i++){const cp=dv.getUint16(hb+12+2*i);walk(dv.getUint32(base+cp),cb,depth+1)}
   walk(dv.getUint32(hb+8),cb,depth+1);
  }
 }
 const master=[];walk(1,(id,r)=>master.push({type:r[0],name:r[1],root:r[3],sql:r[4]}));
 const colsOf=sql=>{
  if(!sql)return[];const a=sql.indexOf('('),z=sql.lastIndexOf(')');if(a<0)return[];
  const body=sql.slice(a+1,z),parts=[];let d=0,cur='',q='';
  for(const ch of body){
   if(q){cur+=ch;if(ch===q)q='';continue}
   if(ch==='"'||ch==="'"||ch==='`'){q=ch;cur+=ch;continue}
   if(ch==='(')d++;if(ch===')')d--;
   if(ch===','&&d===0){parts.push(cur);cur=''}else cur+=ch}
  parts.push(cur);
  const out=[];
  parts.forEach(s=>{s=s.replace(/--.*$/gm,'').trim();if(!s)return;if(/^(primary|unique|foreign|check|constraint)\b/i.test(s))return;
   const m=s.match(/^(?:"([^"]+)"|`([^`]+)`|\[([^\]]+)\]|([^\s]+))\s*(.*)$/s);if(!m)return;
   out.push({name:m[1]||m[2]||m[3]||m[4],ipk:/\binteger\s+primary\s+key\b/i.test(m[5]||'')})});
  return out;
 };
 return{
  tables:()=>master.filter(m=>m.type==='table').map(m=>m.name),
  table(name){
   const m=master.find(x=>x.type==='table'&&x.name===name);if(!m)return[];
   const cols=colsOf(m.sql),rows=[];
   walk(m.root,(rowid,r)=>{const o={};cols.forEach((c,i)=>{o[c.name]=c.ipk&&r[i]==null?rowid:(r[i]===undefined?null:r[i])});rows.push(o)});
   return rows;
  }
 };
}
const isSqliteBuf=buf=>{const u=new Uint8Array(buf,0,Math.min(15,buf.byteLength));return String.fromCharCode(...u)==='SQLite format 3'};

/* ---------- استيراد قاعدة تطبيق محاسبي آخر (عملاء/عملات/أصناف/حركات) ---------- */
function fdate(s){s=String(s||'').trim();let m=s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);if(m)return`${m[3]}-${p2(m[2])}-${p2(m[1])}`;m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return`${m[1]}-${p2(m[2])}-${p2(m[3])}`;return today()}
function importForeignDb(buf){
 const sq=sqliteOpen(buf),T=n=>{try{return sq.table(n)}catch(e){return[]}};
 const names=sq.tables();
 if(!names.includes('customers')||!names.includes('transactions'))throw new Error('هيكل قاعدة البيانات غير معروف (لا توجد جداول customers / transactions)');
 const st={accounts:0,accountsMerged:0,currencies:0,items:0,entries:0,moves:0,skipped:0,warehouses:0};
 const baseC=baseCur();
 /* العملات */
 const fcur=T('currency'),prices=T('currency_price');
 const latest={};prices.forEach(p=>{const k=p.curr_id,d=fdate(p.f_date);if(!latest[k]||d>=latest[k].d)latest[k]={d,price:+p.price||0}});
 const CODEMAP={SR:'SAR',YR:'YER',RY:'YER',YER:'YER',SAR:'SAR',USD:'USD',EUR:'EUR'};
 const fbase=fcur.find(c=>+c.curr_type===0)||fcur[0];
 const codeOf=c=>{const raw=String(c.code_name||'').trim().toUpperCase();if(CODEMAP[raw])return CODEMAP[raw];if(/يمن/.test(c.name)&&!/شمال/.test(c.name))return'YER';if(/دولار/.test(c.name))return'USD';if(/سعود/.test(c.name)&&!/شمال/.test(c.name))return'SAR';return raw||('C'+c.id)};
 const curMap={};
 const fbaseCode=fbase?codeOf(fbase):baseC;
 let fbaseRate=rateOf(fbaseCode);if(!fbaseRate||!curObj(fbaseCode))fbaseRate=1;
 fcur.forEach(c=>{
  const code=codeOf(c);curMap[c.id]=code;
  if(!curObj(code)){
   const pr=c===fbase?1:(latest[c.id]&&latest[c.id].price)||1;
   DB.currencies.push({code,name:String(c.name).trim(),symbol:code,rate:r2(pr*fbaseRate*1e4)/1e4||1,base:false,hist:[]});st.currencies++;
  }
 });
 const rate=code=>code===baseC?1:(curObj(code)?curObj(code).rate:1);
 const curOfRow=id=>curMap[id]||fbaseCode||baseC;
 /* الحسابات */
 const GM={0:'cust',1:'supp',2:'othcur',4:'cash',5:'opx',6:'orev',7:'othcur'};
 const SYSBYNAME=[[/رأس.?المال|راس.?المال/,'capital'],[/فوارق.*عملات|فروقات.*عملات/,'fx'],[/^(ال)?صندوق/,'cash'],[/مبيعات/,'sales'],[/مصاريف|مصروفات/,'opx']];
 const accMap={};
 T('customers').forEach(c=>{
  const name=String(c.name||'').trim();if(!name){st.skipped++;return}
  const ex=DB.accounts.find(a=>normName(a.name)===normName(name));
  if(ex){accMap[c.id]=ex.id;st.accountsMerged++;return}
  let group=GM[c.cus_type_id]||'othcur';
  if(+c.cus_type_id===2)group=/شراء|مشتريات/.test(name)?'pret':/مبيع/.test(name)?'sales':'othcur';
  if(+c.id<0&&/رأس.?المال|راس.?المال/.test(name))group='capital';
  if(+c.id<0&&/تسوية.*مخزون/.test(name))group='sadj';
  const a={id:uid(),code:nextCode(group),name,group,phone:String(c.gsm||'').trim(),address:String(c.ADDRESS||'').trim(),relatives:'',enName:'',identity:'',attachment:'',attachmentName:'',notes:[c.remarks,'مستورد من قاعدة بيانات خارجية'].filter(Boolean).join(' — '),wa:!!c.wa||!!c.gsm,sms:!!c.sms,tg:false,limit:0,sys:null,created:fdate(c.date_)};
  DB.accounts.push(a);accMap[c.id]=a.id;st.accounts++;
 });
 const accOf=id=>accMap[id];
 /* المخازن والوحدات والأصناف */
 const whMap={};T('branches').forEach(b=>{const n=String(b.name||'').trim();if(!n)return;let w=DB.warehouses.find(x=>normName(x.name)===normName(n));if(!w){w={id:uid(),name:n};DB.warehouses.push(w);st.warehouses++}whMap[b.id]=w.id});
 const unitMap={};T('units').forEach(u=>{const n=String(u.name||'').trim();if(n&&n!=='بدون'){unitMap[u.id]=n;if(!DB.units.includes(n))DB.units.push(n)}});
 const ipr={};T('item_price').forEach(p=>{const k=p.item_id,d=fdate(p.date_);if(!ipr[k]||d>=ipr[k].d)ipr[k]={d,p:+p.SLS_U_PRICE||0}});
 const itMap={};
 T('items').forEach(i=>{
  const name=String(i.name||'').trim();if(!name)return;
  let it=itemByName(name);
  if(!it){it={id:uid(),code:String(DB.items.length+1).padStart(4,'0'),name,unit:unitMap[i.unit_id]||DB.units[0],category:DB.categories[0],igroup:DB.itemGroups[0],buy:+i.o_cost||0,sell:(ipr[i.id]&&ipr[i.id].p)||+i.price||0,prices:[],units:[],barcode:i.barcode||'',min:0};DB.items.push(it);st.items++}
  itMap[i.id]=it.id;
 });
 /* حركات المخزون من الفواتير */
 const bills={};T('bills').forEach(b=>bills[b.id]=b);
 const wh0=DB.warehouses[0].id;
 T('bill_transactions').forEach(l=>{
  const b=bills[l.bill_id],it=itMap[l.item_id];if(!b||!it)return;
  const tt=+b.tr_type;if(tt!==1&&tt!==2)return;
  const docId='imp_b'+b.id;if(DB.moves.some(m=>m.docId===docId&&m.item===it))return;
  const q=(+l.qty_pr||+l.qty||0)*(+l.u_val||1)||0;if(!q)return;
  const dir=(tt===2?1:-1)*(+b.is_back?-1:1);
  DB.moves.push({id:uid(),date:fdate(b.date_),item:it,wh:whMap[b.br_id]||wh0,qty:dir*q,cost:+l.cost_price||0,docType:'imp',docId});st.moves++;
 });
 /* القيود: كل مجموعة سند (p_id) قيد واحد، والفرق يُرحَّل إلى «الأرصدة الافتتاحية» */
 const rows=T('transactions'),groups=new Map();
 rows.forEach(r=>{const k=+r.p_id>0?'p'+r.p_id:'r'+r.id;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)});
 const have=new Set(DB.entries.map(e=>e.docId));const opening=sys('opening');
 groups.forEach((rs,k)=>{
  const docId='imp_'+k;if(have.has(docId))return;
  const lines=[];let curs=new Set();
  rs.forEach(r=>{const acc=accOf(r.cus_id);const amt=Math.abs(parseFloat(r.out)||0),sg=parseFloat(r.in)||0;if(!acc||!amt||!sg){st.skipped++;return}
   const cur=curOfRow(+r.curr_id),rt=rate(cur);curs.add(cur);
   lines.push({acc,cur,dr:sg>0?amt:0,cr:sg<0?amt:0,rate:rt})});
  if(!lines.length)return;
  const bd=lines.reduce((s,l)=>s+l.dr*l.rate,0),bc=lines.reduce((s,l)=>s+l.cr*l.rate,0),diff=r2(bd-bc);
  if(Math.abs(diff)>0.004&&curs.size===1){const cur=[...curs][0],rt=rate(cur),a=r2(Math.abs(diff)/rt);lines.push({acc:opening,cur,dr:diff<0?a:0,cr:diff>0?a:0,rate:rt,bdr:diff<0?Math.abs(diff):0,bcr:diff>0?Math.abs(diff):0})}
  const first=rs[0];
  addEntry({date:fdate(first.date_),docType:'imp',docId,desc:String(first.p_remarks||first.remarks||'حركة مستوردة').slice(0,160),lines});st.entries++;
 });
 return st;
}

/* ---------- النسخ الاحتياطي ---------- */
const backupName=()=>`QwairahSoft_${today()}_${nowTime().replace(':','-')}.qsdb`;
async function backupDb(){
 if(!requirePerm('backup'))return;
 const blob=new Blob([JSON.stringify({format:'QWAIRAH_SOFT_DB',version:3,exportedAt:today()+' '+nowTime(),db:JSON.parse(dbPayload())})],{type:'application/octet-stream'});
 const em=DB.settings.backup.gmail;
 const r=await p8SaveBackup2(blob,backupName(),{title:'نسخة احتياطية قـويــره سوفت',text:`نسخة احتياطية — ${DB.settings.personal.name} — ${today()} ${nowTime()}${em?'\nالإيميل المحدد: '+em:''}`,share:isNative});
 if(r!=='cancel'&&r!=='fail'){DB.meta.lastBackup=today()+' '+nowTime();commit();if(DB.settings.backup.notifyAdd)toast(isNative?'اختر Gmail أو Drive أو أي تطبيق لحفظ النسخة':'تم حفظ ملف النسخة الاحتياطية','ok')}
}
function openGmailBackup(){
 const em=V('gd_email').trim()||DB.settings.backup.gmail||'';
 const subj=encodeURIComponent(`نسخة احتياطية قـويــره سوفت (${today()})`);
 const body=encodeURIComponent(`نسخة احتياطية من نظام قـويــره سوفت بتاريخ ${today()} ${nowTime()}.\nأرفق ملف النسخة (.qsdb) الذي تم حفظه.`);
 openExternal(`mailto:${em}?subject=${subj}&body=${body}`);
}
function openGmailSearchRestore(){
 const em=V('rs_email').trim()||DB.settings.backup.gmail||'';
 if(em){DB.settings.backup.gmail=em;commit()}
 openExternal('https://mail.google.com/mail/u/0/#search/'+encodeURIComponent('نسخة احتياطية قـويــره سوفت has:attachment'));
}
PAGES.gdrive=()=>{
 const b=DB.settings.backup;
 return{title:'☁️ حفظ النسخة في جوجل / الإيميل',html:`<div class="card">
  <div class="note"><b>الخطوات:</b> 1) اختر/اكتب الإيميل أو الجيميل. 2) اضغط «حفظ وإرسال النسخة» فتظهر قائمة الجوال: اختر <b>Gmail</b> (لإرسالها لنفسك) أو <b>Drive</b> (للحفظ في جوجل درايف). للاسترجاع: نزّل الملف من الإيميل ثم اختره من شاشة «استرجاع نسخة».</div>
  <div class="grid2">
   ${fld('إيميل / جيميل النسخ الاحتياطي والاسترجاع',`<div class="plus">${inp('gd_email',b.gmail||'','type="email" dir="ltr" placeholder="yourname@gmail.com"')}<button type="button" class="btn gold sq" onclick="quickSaveBackupEmail()">حفظ الإيميل</button></div>`)}
   ${fld('اسم مجلد النسخ في جوجل درايف',inp('gd_folder',b.driveFolder||'QwairahSoft_Backup','dir="ltr"'))}
  </div>
  <div class="actions"><button class="btn orange big" onclick="backupDb()">☁️ حفظ وإرسال النسخة (Gmail / Drive)</button><button class="btn gold" onclick="openGmailBackup()">✉️ فتح رسالة جديدة إلى الإيميل</button><a class="btn gold" onclick="openExternal('https://drive.google.com/drive/my-drive')">📂 فتح Google Drive</a></div>
  <div class="muted" style="font-size:12.5px">آخر نسخة: ${DB.meta.lastBackup||'—'} • البريد: ${esc(b.gmail||'غير محدد')}</div></div>`}};
PAGES.restore=()=>{
 const b=DB.settings.backup;
 return{title:'♻️ استرجاع نسخة احتياطية',html:`<div class="card">
  <div class="note">يدعم الاسترجاع: <b>نسخ قـويــره سوفت</b> (.qsdb / .json / .db) و<b>قواعد SQLite لتطبيقات محاسبية أخرى</b> (.db) — تُستورد الحسابات والعملات والأصناف والحركات وتُدمج مع بياناتك الحالية دون تكرار.</div>
  <div class="grid2">
   ${fld('إيميل / جيميل الاسترجاع',`<div class="plus">${inp('rs_email',b.gmail||'','type="email" dir="ltr" placeholder="yourname@gmail.com"')}<button type="button" class="btn gold sq" onclick="openGmailSearchRestore()">🔍 فتح الجيميل</button></div>`)}
   ${fld('اختر ملف النسخة (.qsdb / .json / .db)',`<input type="file" id="rs_file">`)}
   ${fld('طريقة الاسترجاع',sel('rs_mode',[['merge','دمج مع البيانات الحالية (الأفضل لقواعد التطبيقات الأخرى)'],['replace','استبدال كامل لبيانات التطبيق (نسخة قـويــره سوفت)']],'merge'))}
  </div>
  <div class="actions"><button class="btn orange big" onclick="restoreFromFile()">♻️ استرجاع الآن</button></div></div>`}};
function mergeQsdb(src){
 let a=0,i=0,e=0,ids=new Set(DB.accounts.map(x=>x.id)),idm={};
 (src.accounts||[]).forEach(x=>{if(!x||!x.name)return;const ex=DB.accounts.find(y=>normName(y.name)===normName(x.name));if(ex){idm[x.id]=ex.id;return}DB.accounts.push({...x});a++});
 (src.items||[]).forEach(x=>{if(x&&x.name&&!itemByName(x.name)){DB.items.push({...x});i++}});
 const known=new Set(DB.entries.map(x=>x.id));
 (src.entries||[]).forEach(x=>{if(!known.has(x.id)&&x.lines.every(l=>ids.has(l.acc)||DB.accounts.some(y=>y.id===l.acc))){DB.entries.push(x);e++}});
 return{a,i,e};
}
async function restoreFromFile(){
 if(!requirePerm('backup'))return;
 const f=$('#rs_file')&&$('#rs_file').files[0];if(!f){toast('اختر ملف النسخة أولاً','err');return}
 const mode=V('rs_mode')||'merge';
 try{
  const buf=await readFile(f,'buf');
  if(isSqliteBuf(buf)){
   if(!await confirmBox('تم التعرف على قاعدة بيانات SQLite من تطبيق آخر. سيتم <b>دمج</b> الحسابات والعملات والأصناف والحركات مع بياناتك الحالية. يُنصح بأخذ نسخة احتياطية أولاً. متابعة؟'))return;
   const st=importForeignDb(buf);ensureSystem();LEDGER_CACHE=null;commit();await flush();
   modal({title:'✅ تم استيراد القاعدة',body:`<div class="note">${[`حسابات جديدة: <b>${st.accounts}</b>`,`حسابات متطابقة بالاسم (دُمجت): <b>${st.accountsMerged}</b>`,`عملات جديدة: <b>${st.currencies}</b>`,`أصناف: <b>${st.items}</b>`,`حركات مخزون: <b>${st.moves}</b>`,`قيود محاسبية: <b>${st.entries}</b>`,`سطور متجاوزة: <b>${st.skipped}</b>`].join('<br>')}</div><p class="muted" style="line-height:1.8">الفواتير القديمة تظهر كقيود في كشف الحساب وحركات للمخزون (وليست مستندات قابلة للتعديل). راجع أسعار الصرف في شاشة العملات.</p>`,buttons:[{label:'الرئيسية',cls:'btn orange',fn:()=>goHome()},{label:'إغلاق',cls:'btn'}]});
   speakText('تم استيراد قاعدة البيانات بنجاح');return;
  }
  const txt=new TextDecoder('utf-8').decode(buf);let parsed;
  try{parsed=JSON.parse(txt)}catch(e){throw new Error('الملف ليس نسخة قـويــره سوفت ولا قاعدة SQLite معروفة')}
  const src=parsed.db||parsed;
  if(!src||!Array.isArray(src.accounts))throw new Error('ملف نسخة احتياطية غير صالح');
  if(mode==='replace'){
   if(!await confirmBox('سيتم <b>استبدال</b> جميع بيانات التطبيق الحالية بمحتوى النسخة. متابعة؟'))return;
   const oldMeta=DB.meta,oldUsers=DB.users;
   DB=src;DB.meta=Object.assign({},DB.meta||{},{device:oldMeta.device,activated:oldMeta.activated,actCode:oldMeta.actCode,renewal:oldMeta.renewal,ops:Math.max(oldMeta.ops||0,(DB.meta&&DB.meta.ops)||0),activeUser:oldMeta.activeUser});
   if(!DB.users||!DB.users.length)DB.users=oldUsers;
   migrate();migrateUsers();ensureSystem();LEDGER_CACHE=null;await flush();applyAppearance();toast('تم استرجاع النسخة بنجاح ✔','ok');speakText('تم استرجاع النسخة الاحتياطية');goHome();
  }else{
   const r=mergeQsdb(src);ensureSystem();commit();toast(`تم دمج ${r.a} حساب و ${r.i} صنف و ${r.e} قيد`,'ok');render();
  }
 }catch(e){toast('فشل الاسترجاع: '+e.message,'err')}
}

async function p8SaveBackup2(blob,name,o){if(typeof p8SaveBackup==='function'&&(o&&o.share===false||true)){return p8SaveBackup(blob,name)}return deliverFile(blob,name,o)}
