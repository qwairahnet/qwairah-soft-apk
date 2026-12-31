/* ===== المرحلة 12: سلسلة تدقيق مختومة + قيد مركب + أعمار الديون + سلامة النسخ ===== */
/* ---------- سلسلة التدقيق ---------- */
function p12Seal(L){const r=L[0];if(!r)return;r.p=L[1]&&L[1].h?L[1].h:'GENESIS';r.h=sha256(r.p+'|'+[r.t,r.u,r.act,r.kind,r.no,r.acc,r.amt,r.cur].join('~'))}
function p12VerifyAudit(){const L=DB.audit||[];let legacy=0,ok=0,bad=0,firstBad=null;
 for(let i=L.length-1;i>=0;i--){const r=L[i];if(!r.h){legacy++;continue}
  const exp=sha256(r.p+'|'+[r.t,r.u,r.act,r.kind,r.no,r.acc,r.amt,r.cur].join('~'));
  const prev=L[i+1];const linkOk=!prev||!prev.h||r.p===prev.h;
  if(exp!==r.h||!linkOk){bad++;if(!firstBad)firstBad=r}else ok++}
 return{ok,bad,legacy,total:L.length,firstBad}}
function p12Checks(ok,wn,er){const a=p12VerifyAudit();
 if(a.bad)er('سلسلة سجل التدقيق','اكتُشف تلاعب أو تلف في '+a.bad+' سجل (أول سجل مشكوك: '+new Date(a.firstBad.t).toLocaleString('en-GB')+' — '+(a.firstBad.act||'')+')');
 else ok('سلسلة سجل التدقيق','سليمة — '+a.ok+' سجل مختوم'+(a.legacy?' ('+a.legacy+' سجل قديم بلا ختم)':''));
 const m=DB.mjournals||[];let bad=0;m.forEach(x=>{const d=x.lines.reduce((s,l)=>s+(+l.dr||0)*(x.rates&&x.rates[l.cur]||rateOf(l.cur)),0),c=x.lines.reduce((s,l)=>s+(+l.cr||0)*(x.rates&&x.rates[l.cur]||rateOf(l.cur)),0);if(Math.abs(d-c)>0.05)bad++});
 m.length&&(bad?wn('القيود المركبة','قيود غير متوازنة بعملتها الأساسية: '+bad):ok('القيود المركبة',m.length+' قيد متوازن'))}
/* ---------- القيد المركب ---------- */
const p12M=()=>DB.mjournals||(DB.mjournals=[]);
let MJ={edit:null,lines:[]};
function p12Line(){return{acc:'',cur:baseCur(),dr:'',cr:'',note:''}}
function p12MTot(){const t={};let bd=0,bc=0;MJ.lines.forEach(l=>{const rt=l.cur===baseCur()?1:rateOf(l.cur);const d=+l.dr||0,c=+l.cr||0;bd+=d*rt;bc+=c*rt;t[l.cur]=t[l.cur]||{dr:0,cr:0};t[l.cur].dr+=d;t[l.cur].cr+=c});return{t,bd:r2(bd),bc:r2(bc),diff:r2(bd-bc)}}
function p12MRows(){const dl=`<datalist id="p12_al">${DB.accounts.filter(a=>!a.sys||true).map(a=>`<option value="${esc(a.name)}">`).join('')}</datalist>`;
 return dl+MJ.lines.map((l,i)=>`<tr><td><input value="${esc(l.acc?accName(l.acc):'')}" list="p12_al" placeholder="الحساب" oninput="p12MAcc(${i},this.value)" style="min-width:130px"></td><td>${sel('p12c'+i,curOpts(),l.cur,`onchange="MJ.lines[${i}].cur=this.value;p12MSum()" style="width:76px"`)}</td><td><input type="number" step="any" value="${l.dr}" oninput="p12MNum(${i},'dr',this.value)" style="width:82px"></td><td><input type="number" step="any" value="${l.cr}" oninput="p12MNum(${i},'cr',this.value)" style="width:82px"></td><td><input value="${esc(l.note)}" oninput="MJ.lines[${i}].note=this.value" placeholder="بيان السطر" style="min-width:90px"></td><td><button class="btn sm" onclick="MJ.lines.splice(${i},1);p12MDraw()">🗑️</button></td></tr>`).join('')}
function p12MAcc(i,v){const a=DB.accounts.find(x=>normName(x.name)===normName(v));MJ.lines[i].acc=a?a.id:''}
function p12MNum(i,k,v){MJ.lines[i][k]=v;if(+v>0)MJ.lines[i][k==='dr'?'cr':'dr']='';p12MSum()}
function p12MDraw(){const b=$('#p12rows');if(b){b.innerHTML=p12MRows()}p12MSum()}
function p12MSum(){const s=p12MTot(),e=$('#p12sum');if(!e)return;const ok=s.diff===0&&s.bd>0;
 e.innerHTML=`مدين: <b>${num(s.bd)}</b> • دائن: <b>${num(s.bc)}</b> (${baseCur()}) — ${ok?'<b style="color:#4ade80">✔ متوازن</b>':'<b style="color:#f87171">الفرق '+num(Math.abs(s.diff))+'</b>'}`}
PAGES.mjr_form=({edit})=>{const old=edit?p12M().find(x=>x.id===edit):null;
 MJ={edit:old?old.id:null,lines:old?old.lines.map(l=>({...l})):[p12Line(),p12Line()]};
 return{title:'<span class="bigt">قيد يومي مركب</span>',tools:`<button class="tb orange" onclick="p12MSave()">💾 حفظ</button>${old?`<button class="tb" onclick="outDoc(p12MDoc(p12M().find(x=>x.id==='${old.id}')),'pdf')">🖨️ PDF</button><button class="tb" onclick="p12MReverse('${old.id}')">↩️ قيد عكسي</button><button class="tb" onclick="p12MDel('${old.id}')">🗑️ حذف</button>`:''}`,
 html:`<div class="card"><div class="note">قيد متعدد الأسطر (رواتب، مخصصات…) — يُحفظ فقط عند تساوي المدين والدائن.</div><div class="grid3">${fld('التاريخ',`<input type="date" id="mj_date" value="${old?old.date:today()}">`)}${fld('رقم القيد',`<input id="mj_no" value="${esc(old?old.number:'')}" placeholder="تلقائي">`)}${fld('البيان',`<input id="mj_desc" value="${esc(old?old.desc||'':'')}">`)}</div>
 <div style="overflow:auto"><table class="tbl" style="width:100%"><thead><tr><th>الحساب</th><th>العملة</th><th>مدين</th><th>دائن</th><th>بيان</th><th></th></tr></thead><tbody id="p12rows">${p12MRows()}</tbody></table></div>
 <div class="actions"><button class="btn gold sm" onclick="MJ.lines.push(p12Line());p12MDraw()">➕ سطر</button><span id="p12sum" style="margin-inline-start:auto"></span></div>${fld('ملاحظات',`<input id="mj_notes" value="${esc(old?old.notes||'':'')}">`)}</div>`}};
setTimeout(()=>{},0);
function p12MSave(){try{const L=MJ.lines.filter(l=>l.acc||+l.dr||+l.cr);
 if(L.length<2)throw new Error('القيد المركب يحتاج سطرين على الأقل');
 L.forEach((l,i)=>{if(!l.acc)throw new Error('السطر '+(i+1)+': اختر حساباً موجوداً');const d=+l.dr||0,c=+l.cr||0;if((d>0)===(c>0))throw new Error('السطر '+(i+1)+': أدخل مديناً أو دائناً فقط')});
 MJ.lines=L;const s=p12MTot();if(s.diff!==0)throw new Error('القيد غير متوازن — الفرق '+num(Math.abs(s.diff))+' '+baseCur());
 const date=V('mj_date')||today();checkDate(date);const old=MJ.edit?p12M().find(x=>x.id===MJ.edit):null;p8Lock(date,old&&old.date);
 if(old){delDocEntries('mjr',old.id);DB.mjournals=p12M().filter(x=>x.id!==old.id)}
 const m={id:old?old.id:uid(),number:V('mj_no').trim()||String(nextSeq('mjournal')),date,desc:V('mj_desc'),notes:V('mj_notes'),created:old?old.created:today()+' '+nowTime(),lines:L.map(l=>({acc:l.acc,cur:l.cur,dr:+l.dr||0,cr:+l.cr||0,note:l.note||''})),rates:{}};
 L.forEach(l=>m.rates[l.cur]=l.cur===baseCur()?1:rateOf(l.cur));
 addEntry({date,docType:'mjr',docId:m.id,desc:`قيد مركب رقم ${m.number} — ${m.desc||''}`,lines:m.lines.map(l=>({acc:l.acc,cur:l.cur,dr:l.dr,cr:l.cr,rate:m.rates[l.cur]}))});
 p12M().push(m);if(!old)countOp();LEDGER_CACHE=null;try{p4Log(old?'edit':'add','jrn',{number:m.number,amount:s.bd,cur:baseCur()})}catch(e){}commit();toast('تم حفظ القيد المركب ✔','ok');back()}catch(e){toast(e.message,'err')}}
async function p12MDel(id){if(!await confirmBox('حذف القيد المركب وعكس أثره؟'))return;const m=p12M().find(x=>x.id===id);try{p8Lock(m.date)}catch(e){toast(e.message,'err');return}
 delDocEntries('mjr',id);DB.mjournals=p12M().filter(x=>x.id!==id);LEDGER_CACHE=null;try{p4Log('delete','jrn',{number:m.number,amount:0},m)}catch(e){}commit();toast('حُذف','ok');go('mjournals')}
function p12MReverse(id){const m=p12M().find(x=>x.id===id);if(!m)return;MJ={edit:null,lines:m.lines.map(l=>({acc:l.acc,cur:l.cur,dr:l.cr||'',cr:l.dr||'',note:'عكس: '+(l.note||m.number)}))};
 go('mjr_form',{});setTimeout(()=>{MJ.lines=m.lines.map(l=>({acc:l.acc,cur:l.cur,dr:l.cr||'',cr:l.dr||'',note:'عكس: '+(l.note||m.number)}));if($('#mj_desc'))$('#mj_desc').value='قيد عكسي للقيد رقم '+m.number;p12MDraw()},150)}
function p12MDoc(m){const s=m.lines.reduce((a,l)=>a+l.dr*(m.rates[l.cur]||1),0);
 return{kind:'jrn',title:'قيد يومي مركب',meta:[['رقم القيد',m.number],['التاريخ',m.date],['البيان',m.desc||'']],sections:[{cols:['الحساب','العملة','مدين','دائن','بيان'],txt:[0,4],rows:m.lines.map(l=>[esc(accName(l.acc)),l.cur,l.dr?num(l.dr):'',l.cr?num(l.cr):'',esc(l.note||'')]),foot:[['الإجمالي ('+baseCur()+')','',num(s),num(s),'']]}],notes:m.notes||undefined,sig:true}}
PAGES.mjournals=()=>{const L=[...p12M()].sort((a,b)=>a.date<b.date?1:-1);
 return{title:'📚 القيود المركبة',search:true,tools:`<button class="tb orange" onclick="go('mjr_form',{})">➕ قيد مركب</button>`,html:tbl(['الرقم','التاريخ','البيان','عدد الأسطر','الإجمالي',''],L.map(m=>[m.number,m.date,esc(m.desc||''),m.lines.length,num(m.lines.reduce((a,l)=>a+l.dr*(m.rates[l.cur]||1),0)),iconBtn('✏️','تعديل',`go('mjr_form',{edit:'${m.id}'})`)+iconBtn('🖨️','طباعة',`outDoc(p12MDoc(p12M().find(x=>x.id==='${m.id}')),'pdf')`)]))}};
const _p12j=PAGES.journals;PAGES.journals=function(a){const o=_p12j(a);o.tools=(o.tools||'')+`<button class="tb" onclick="go('mjr_form',{})">➕ قيد مركب</button><button class="tb" onclick="go('mjournals')">📚 المركبة</button>`;return o};
/* ---------- أعمار الديون ---------- */
function p12Age(acc,cur,sign){const L=LEDGER().filter(l=>l.acc===acc.id&&l.cur===cur),open=[];let adv=0;
 for(const l of L){const inc=sign>0?l.dr:l.cr,dec=sign>0?l.cr:l.dr;let a=inc;if(a>0&&adv>0){const t=Math.min(a,adv);adv-=t;a-=t}if(a>0)open.push({d:l.date,a});
  let rest=dec;while(rest>0&&open.length){const o=open[0],t=Math.min(o.a,rest);o.a-=t;rest-=t;if(o.a<=0.0001)open.shift()}if(rest>0)adv+=rest}
 const b=[0,0,0,0],t0=new Date(today()).getTime();open.forEach(o=>{const days=Math.max(0,Math.floor((t0-new Date(o.d).getTime())/864e5));b[days<=30?0:days<=60?1:days<=90?2:3]+=o.a});return{b,adv}}
REPORTS.aging={t:'أعمار الديون',ic:'⏳',F:[],b:f=>{const d=repHdr('تقرير أعمار الديون (عملاء وموردون)',f,[['حتى تاريخ',today()]]);d.sections=[];
 [['cust','العملاء (مستحق لنا)',1],['supp','الموردون (مستحق علينا)',-1]].forEach(([g,title,sg])=>{
  DB.currencies.forEach(c=>{const rows=[],T=[0,0,0,0,0];
   DB.accounts.filter(a=>a.group===g).forEach(a=>{const r=p12Age(a,c.code,sg),tot=r.b.reduce((x,y)=>x+y,0);if(!tot&&!r.adv)return;r.b.forEach((v,i)=>T[i]+=v);T[4]+=tot;rows.push([esc(a.name),...r.b.map(v=>v?num(v):'—'),num(tot),r.adv?num(r.adv):'—'])});
   if(rows.length)d.sections.push({title:title+' — '+curName(c.code),cols:['الحساب','0–30 يوم','31–60','61–90','أكثر من 90','الإجمالي','دفعات مقدمة'],txt:[0],rows,foot:[['الإجمالي',...T.map(v=>num(v)),'']]})})});
 if(!d.sections.length)d.notes='لا توجد ديون مفتوحة';return d}};
if(typeof MORE_R!=='undefined'&&!MORE_R.includes('aging'))MORE_R.push('aging');
/* ---------- سلامة النسخ الاحتياطية ---------- */
async function p12Sum(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const p12b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const p12u8=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function p12Key(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function p12Enc(text,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await p12Key(pw,salt);
 const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(text)));return JSON.stringify({format:'QWAIRAH_SOFT_ENC',v:1,salt:p12b64(salt),iv:p12b64(iv),data:p12b64(ct)})}
async function p12Dec(o,pw){const k=await p12Key(pw,p12u8(o.salt));try{return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:p12u8(o.iv)},k,p12u8(o.data)))}catch(e){throw new Error('كلمة المرور خاطئة أو الملف تالف')}}
function p12AskPw(two){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};
 modal({title:'🔐 كلمة مرور النسخة الاحتياطية',body:`<div class="note">${two?'ستُشفَّر النسخة بـ AES-256. <b>احفظ كلمة المرور — لا يمكن استرجاع النسخة بدونها.</b>':'هذه النسخة مشفَّرة. أدخل كلمة المرور.'}</div>${fld('كلمة المرور','<input id="p12_pw" type="password" autocomplete="off">')}${two?fld('تأكيد كلمة المرور','<input id="p12_pw2" type="password" autocomplete="off">'):''}`,
  buttons:[{label:'متابعة',cls:'btn orange',fn:()=>{const a=V('p12_pw');if(a.length<4){toast('كلمة المرور 4 أحرف على الأقل','err');return false}if(two&&a!==V('p12_pw2')){toast('كلمتا المرور غير متطابقتين','err');return false}fin(a)}},{label:'إلغاء',cls:'btn',fn:()=>fin(null)}],onclose:()=>fin(null)})})}
async function p12MakeBackup(){const ds=dbPayload(),dbo=JSON.parse(ds),json=JSON.stringify(dbo);
 const counts={accounts:dbo.accounts.length,entries:(dbo.entries||[]).length,invoices:(dbo.invoices||[]).length,vouchers:(dbo.vouchers||[]).length,items:(dbo.items||[]).length};
 let body=JSON.stringify({format:'QWAIRAH_SOFT_DB',version:3,exportedAt:today()+' '+nowTime(),counts,checksum:await p12Sum(json),db:dbo});
 if(DB.settings.backup.encrypt){const pw=await p12AskPw(true);if(!pw)throw new Error('cancel');body=await p12Enc(body,pw)}
 return new Blob([body],{type:'application/octet-stream'})}
/* فحص النسخة قبل الاسترجاع + لقطة احتياطية */
const _p12rf=restoreFromFile;
restoreFromFile=async function(){const f=$('#rs_file')&&$('#rs_file').files[0];if(!f)return _p12rf();
 try{const head=new TextDecoder().decode((await f.slice(0,200).arrayBuffer()));
  if(head.trimStart().startsWith('{')){const txt=await f.text();let o;try{o=JSON.parse(txt)}catch(e){return _p12rf()}
   if(o.format==='QWAIRAH_SOFT_ENC'){const pw=await p12AskPw(false);if(!pw)return;const dec=await p12Dec(o,pw);o=JSON.parse(dec);
    const dt=new DataTransfer();dt.items.add(new File([dec],'decrypted.qsdb'));$('#rs_file').files=dt.files}
   if(o.format==='QWAIRAH_SOFT_DB'||o.db){const db=o.db||o;
    if(!db||!Array.isArray(db.accounts)||!Array.isArray(db.currencies)||!Array.isArray(db.entries||[]))throw new Error('هيكل النسخة غير صالح — لن يُسترجع شيء');
    const issues=[];if(o.checksum){const cs=await p12Sum(JSON.stringify(db));if(cs!==o.checksum)issues.push('بصمة الملف (checksum) لا تطابق المحتوى — الملف مُعدَّل أو تالف')}
    let bd=0,bc=0;(db.entries||[]).forEach(e=>e.lines.forEach(l=>{bd+=l.bdr||0;bc+=l.bcr||0}));if(Math.abs(bd-bc)>0.05)issues.push('القيود في النسخة غير متوازنة (الفرق '+num(bd-bc)+')');
    const sm=`حسابات: <b>${db.accounts.length}</b> • قيود: <b>${(db.entries||[]).length}</b> • فواتير: <b>${(db.invoices||[]).length}</b> • تاريخ النسخة: <b>${esc(o.exportedAt||'—')}</b>`;
    if(issues.length&&!await confirmBox('<b>⚠️ مشاكل في سلامة النسخة:</b><br>'+issues.map(x=>'• '+x).join('<br>')+'<br><br>'+sm+'<br>هل تتابع الاسترجاع رغم ذلك؟'))return;
    if((V('rs_mode')||'merge')==='replace'){window.__preRestore=dbPayload();try{await p8SaveBackup2(new Blob([window.__preRestore],{type:'application/octet-stream'}),'قبل_الاسترجاع_'+today()+'_'+nowTime().replace(/:/g,'-')+'.qsdb',{share:false});toast('أُخذت لقطة من بياناتك الحالية قبل الاستبدال','ok')}catch(e){}}}
  }}catch(e){toast(e.message,'err');return}
 return _p12rf()};
