/* ===== المرحلة 11: تصوير الفاتورة الورقية وإدخالها + إرسال التنبيهات تلقائياً ===== */
const P11_DEF={engine:'claude',key:'',model:'claude-sonnet-4-5',remAuto:true,remCh:'wa',remMode:'pdf_text'};
function p11c(){const s=DB.settings;return(s.p11=Object.assign({},P11_DEF,s.p11||{}))}
/* ---------- قراءة الصورة ---------- */
function p11Pick(camera){return new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept='image/*';if(camera)i.setAttribute('capture','environment');
 i.onchange=()=>{const f=i.files&&i.files[0];if(!f)return res(null);const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res(null);r.readAsDataURL(f)};i.oncancel=()=>res(null);i.click()})}
function p11Shrink(url,max=1600,q=.85){return new Promise(res=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',q))};im.onerror=()=>res(url);im.src=url})}
const P11_PROMPT=`هذه صورة فاتورة ورقية (قد تكون بخط اليد وبالعربية). استخرج بياناتها وأعد JSON فقط بلا أي شرح وبهذا الشكل:
{"party":"اسم العميل أو المورد كما هو مكتوب","kind":"sale أو purchase أو null إن لم يتضح","date":"YYYY-MM-DD أو فارغ","number":"رقم الفاتورة أو فارغ","currency":"اسم العملة أو رمزها أو فارغ","items":[{"name":"اسم الصنف","qty":رقم,"price":رقم سعر الوحدة,"amount":رقم الإجمالي}],"discount":رقم,"paid":رقم المدفوع إن وُجد,"total":رقم إجمالي الفاتورة,"notes":"ملاحظات"}
اقرأ كل الأصناف دون إهمال أي سطر، واستخدم الأرقام اللاتينية 0-9، واكتب الأسماء كما هي بالعربية.`;
function p11Json(t){t=String(t||'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)throw new Error('لم يُفهم رد القراءة');return JSON.parse(t.slice(a,b+1))}
async function p11Claude(url){const c=p11c();if(!c.key)throw new Error('أدخل مفتاح API من الإعدادات ← 📸 تصوير الفواتير');
 const img=await p11Shrink(url),m=/^data:(.+?);base64,(.+)$/.exec(img);
 const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':c.key.trim(),'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
  body:JSON.stringify({model:c.model||'claude-sonnet-4-5',max_tokens:3000,messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:m[1],data:m[2]}},{type:'text',text:P11_PROMPT}]}]})});
 const j=await r.json();if(!r.ok)throw new Error((j.error&&j.error.message)||('HTTP '+r.status));
 return p11Json((j.content||[]).map(x=>x.text||'').join(''))}
let P11_TESS=null;
function p11LoadTess(){if(window.Tesseract)return Promise.resolve();return P11_TESS||(P11_TESS=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=()=>no(new Error('تعذّر تحميل محرك القراءة المجاني (يلزم إنترنت)'));document.head.appendChild(s)}))}
async function p11Tess(url){await p11LoadTess();toast('جارٍ قراءة الصورة… قد يستغرق دقيقة','ok');const r=await Tesseract.recognize(await p11Shrink(url,2200,.92),'ara+eng');return p11ParseText(r.data.text||'')}
const p11Num=s=>{s=String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/٫/g,'.').replace(/٬|,/g,'');return parseFloat(s)};
function p11ParseText(txt){const out={party:'',kind:null,date:'',number:'',currency:'',items:[],discount:0,paid:0,total:0,notes:''};
 const lines=String(txt).split(/\n/).map(x=>x.trim()).filter(Boolean);
 const nre=/[\d٠-٩۰-۹][\d٠-٩۰-۹.,٫٬]*/g;
 for(const ln of lines){
  let m;if(!out.party&&(m=/(?:السيد|السادة|المطلوب من|اسم العميل|اسم المورد|المكرم|الأخ|الاخ|العميل|المورد)\s*[:\-]?\s*(.+)$/.exec(ln)))out.party=m[1].replace(nre,'').trim();
  if(!out.date&&(m=/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(ln)))out.date=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  if(!out.date&&(m=/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/.exec(ln)))out.date=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  if(!out.number&&(m=/(?:رقم|No|#)\s*[:\-]?\s*(\d+)/i.exec(ln)))out.number=m[1];
  if(/(الإجمالي|الاجمالي|المجموع|الصافي|اجمالي|Total)/i.test(ln)){const n=(ln.match(nre)||[]).map(p11Num).filter(x=>x>0);if(n.length&&!out.total)out.total=n[n.length-1];continue}
  if(/(المدفوع|دفعة|مدفوع)/.test(ln)){const n=(ln.match(nre)||[]).map(p11Num).filter(x=>x>0);if(n.length)out.paid=n[n.length-1];continue}
  if(/(خصم)/.test(ln)){const n=(ln.match(nre)||[]).map(p11Num).filter(x=>x>0);if(n.length)out.discount=n[n.length-1];continue}
  if(/(التاريخ|التأريخ|Date|هاتف|جوال|تلفون|العنوان|رقم الفاتورة|فاتورة رقم)/i.test(ln)||(out.party&&ln.includes(out.party)))continue;
  const nums=(ln.match(nre)||[]).map(p11Num).filter(x=>!isNaN(x));const name=ln.replace(nre,' ').replace(/[|_=:\-—*]+/g,' ').replace(/\s+/g,' ').trim();
  if(nums.length>=2&&name.length>=2){let q,p,a;
   if(nums.length>=3){[q,p,a]=nums.slice(-3);if(Math.abs(q*p-a)>Math.max(1,a*.02)){if(Math.abs(p*a-q)<Math.max(1,q*.02))[q,p,a]=[p,a,q];else if(Math.abs(nums[nums.length-1]*nums[nums.length-2]-nums[nums.length-3])<Math.max(1,nums[nums.length-3]*.02))[a,p,q]=[nums[nums.length-3],nums[nums.length-2],nums[nums.length-1]]}}
   else{[q,a]=nums;p=q?a/q:a}
   out.items.push({name,qty:q,price:p,amount:a})}}
 return out}
/* ---------- المطابقة ---------- */
function p11Tokens(s){return normName(s).split(/\s+/).filter(x=>x.length>1)}
function p11Sim(a,b){const A=p11Tokens(a),B=p11Tokens(b);if(!A.length||!B.length)return 0;const n=A.filter(x=>B.some(y=>y===x||(x.length>3&&(y.includes(x)||x.includes(y))))).length;return n/Math.max(A.length,B.length)}
function p11FindAcc(name,kind){if(!name)return null;const cand=DB.accounts.filter(a=>!a.sys);let ex=cand.find(a=>normName(a.name)===normName(name));if(ex)return ex;
 let best=null,bs=0;cand.forEach(a=>{let s=p11Sim(name,a.name);if(['cust','supp'].includes(a.group)&&(kind==='sale'?a.group==='cust':a.group==='supp'))s+=.05;if(s>bs){bs=s;best=a}});return bs>=.6?best:null}
function p11FindItem(name){let ex=itemByName(name);if(ex)return ex;let best=null,bs=0;DB.items.forEach(i=>{const s=p11Sim(name,i.name);if(s>bs){bs=s;best=i}});return bs>=.75?best:null}
function p11FindCur(t){if(!t)return baseCur();t=String(t).trim();const u=t.toUpperCase();let c=DB.currencies.find(x=>x.code===u);if(c)return c.code;
 c=DB.currencies.find(x=>t.includes(curName(x.code))||curName(x.code).includes(t)||(x.name&&(t.includes(x.name)||x.name.includes(t))));if(c)return c.code;
 if(/(سعودي|ر\.?\s*س)/.test(t)&&curObj('SAR'))return 'SAR';if(/(دولار|\$)/.test(t)&&curObj('USD'))return 'USD';if(/(يمني)/.test(t))return baseCur();return baseCur()}
/* ---------- نافذة المراجعة ---------- */
let P11={};
function p11Start(kind){P11={kind,img:''};
 modal({title:'📸 إدخال فاتورة من صورة',body:`<div class="note">صوّر الفاتورة الورقية أو اخترها من المعرض، وسيُقرأ منها الحساب والأصناف والكميات والمبالغ والعملة، وتراجعها قبل إدخالها في الفاتورة.<br>المحرك الحالي: <b>${{claude:'Claude (دقيق للخط اليدوي — يحتاج إنترنت ومفتاح)',tess:'محرك مجاني (يحتاج إنترنت، دقته أقل)',manual:'إدخال يدوي بعد التصوير'}[p11c().engine]}</b> — يُغيَّر من الإعدادات ← 📸 تصوير الفواتير.</div>`,
  buttons:[{label:'📷 تصوير بالكاميرا',cls:'btn orange',fn:()=>p11Go(true)},{label:'🖼️ من المعرض',cls:'btn gold',fn:()=>p11Go(false)},{label:'إلغاء',cls:'btn'}]})}
async function p11Go(cam){const url=await p11Pick(cam);if(!url)return;P11.img=await p11Shrink(url,1400,.8);const e=p11c().engine;let d;
 if(e==='manual')d={party:'',kind:P11.kind,items:[{name:'',qty:1,price:0,amount:0}]};
 else{toast('جارٍ قراءة الفاتورة…','ok');try{d=e==='tess'?await p11Tess(url):await p11Claude(url)}catch(err){toast('تعذّرت القراءة: '+(err.message||err)+' — أدخل البيانات يدوياً','err');d={party:'',kind:P11.kind,items:[{name:'',qty:1,price:0,amount:0}]}}}
 p11Review(d)}
function p11Rows(){return P11.items.map((l,i)=>`<tr><td><input value="${esc(l.name)}" oninput="P11.items[${i}].name=this.value" style="min-width:110px"></td><td><input type="number" step="any" value="${l.qty}" oninput="p11Edit(${i},'qty',this.value)" style="width:62px"></td><td><input type="number" step="any" value="${l.price}" oninput="p11Edit(${i},'price',this.value)" style="width:78px"></td><td id="p11a${i}"><b>${num(l.qty*l.price)}</b></td><td><button class="btn sm" onclick="P11.items.splice(${i},1);p11Redraw()">🗑️</button></td></tr>`).join('')}
function p11Tot(){const t=P11.items.reduce((s,l)=>s+l.qty*l.price,0);const e=$('#p11tot');if(e)e.textContent=num(t-(+P11.discount||0))+' '+P11.cur}
function p11Edit(i,k,v){P11.items[i][k]=+v||0;const e=$('#p11a'+i);if(e)e.innerHTML='<b>'+num(P11.items[i].qty*P11.items[i].price)+'</b>';p11Tot()}
function p11Redraw(){const b=$('#p11rows');if(b)b.innerHTML=p11Rows();p11Tot()}
function p11Review(d){const kind=P11.kind;
 P11.items=(d.items||[]).map(x=>{let q=+x.qty||0,p=+x.price||0,a=+x.amount||0;if(!q&&a&&p)q=a/p;if(!q)q=1;if(!p&&a)p=a/q;return{name:String(x.name||'').trim(),qty:r2(q),price:r2(p)}});
 if(!P11.items.length)P11.items=[{name:'',qty:1,price:0}];
 P11.cur=p11FindCur(d.currency);P11.discount=+d.discount||0;P11.paid=+d.paid||0;
 const a=p11FindAcc(d.party,kind);
 modal({title:'🧾 مراجعة الفاتورة المقروءة',wide:true,body:`${P11.img?`<img src="${P11.img}" style="max-width:100%;max-height:170px;border-radius:10px;display:block;margin:0 auto 8px">`:''}
  <div class="grid2">${fld('اسم '+(kind==='sale'?'العميل':'المورد')+(a?' ✔ موجود':' (سيُنشأ حساب جديد)'),`<input id="p11_party" value="${esc(a?a.name:(d.party||''))}" list="p11_dl" oninput="P11.partyTouched=1"><datalist id="p11_dl">${DB.accounts.filter(x=>!x.sys).map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist>`)}
  ${fld('العملة',sel('p11_cur',curOpts(),P11.cur,'onchange="P11.cur=this.value;p11Tot()"'))}
  ${fld('التاريخ',`<input type="date" id="p11_date" value="${/^\d{4}-\d{2}-\d{2}$/.test(d.date||'')?d.date:today()}">`)}${fld('رقم الفاتورة',`<input id="p11_no" value="${esc(d.number||'')}">`)}
  ${fld('المدفوع',`<input type="number" step="any" id="p11_paid" value="${P11.paid||''}">`)}${fld('خصم',`<input type="number" step="any" id="p11_disc" value="${P11.discount||''}" oninput="P11.discount=+this.value||0;p11Tot()">`)}</div>
  <table class="tbl" style="width:100%"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th></th></tr></thead><tbody id="p11rows">${p11Rows()}</tbody></table>
  <div class="actions"><button class="btn gold sm" onclick="P11.items.push({name:'',qty:1,price:0});p11Redraw()">➕ صنف</button><span style="margin-inline-start:auto">الصافي: <b id="p11tot"></b></span></div>
  <div class="muted" style="font-size:12px">الأصناف غير الموجودة تُنشأ تلقائياً، وتستطيع تعديل أي شيء بعد الإدخال في نموذج الفاتورة قبل الحفظ.</div>`,
  buttons:[{label:'✅ إدخال في الفاتورة',cls:'btn orange',fn:()=>p11Apply()},{label:'إلغاء',cls:'btn'}]});setTimeout(p11Tot,50)}
/* ---------- التطبيق على نموذج الفاتورة ---------- */
function p11Apply(){const kind=P11.kind,name=V('p11_party').trim();
 const items=P11.items.filter(l=>l.name&&l.qty);if(!items.length){toast('أضف صنفاً واحداً على الأقل','err');return false}
 const data={name,cur:V('p11_cur')||baseCur(),date:V('p11_date')||today(),no:V('p11_no'),paid:N('p11_paid'),disc:+P11.discount||0,items:items.map(l=>({...l})),img:P11.img};
 go('invoice_form',{kind});setTimeout(()=>p11Fill(data),450)}
function p11Fill(d){const kind=P11.kind||INV.kind;
 try{let acc=d.name?p11FindAcc(d.name,kind):null;
  if(d.name&&!acc){acc=addAccount({name:d.name,group:kind==='sale'?'cust':'supp'});toast('أُنشئ حساب جديد: '+d.name,'ok')}
  if(acc&&$('#iv_acc'))$('#iv_acc').value=acc.name;
  if($('#iv_cur')){$('#iv_cur').value=d.cur;curChanged('iv_cur')}
  if($('#iv_date')&&DB.settings.other.editDate)$('#iv_date').value=d.date;
  if($('#iv_no')&&d.no)$('#iv_no').value=d.no;
  LE.lines=[];
  d.items.forEach(l=>{let it=p11FindItem(l.name);if(!it){it=addItem({name:l.name,buy:kind==='sale'?0:l.price,sell:kind==='sale'?l.price:0})}
   LE.lines.push({item:it.id,name:it.name,unit:it.unit,factor:1,qty:l.qty,price:l.price})});
  if($('#iv_disc')&&d.disc)$('#iv_disc').value=d.disc;
  leRender();if($('#iv_paid')&&d.paid){$('#iv_paid').value=d.paid;if(d.paid>0&&typeof invMode==='function'&&INV.mode==='credit'&&d.paid>=d.items.reduce((s,l)=>s+l.qty*l.price,0)-d.disc)invMode()}
  if(d.img){window.img_iv_cam=d.img;INV.image=d.img;const pv=$('#iv_cam_pv');if(pv)pv.innerHTML='<img src="'+d.img+'">'}
  if(typeof invCalc==='function')invCalc();toast('أُدخلت الفاتورة بكل أصنافها — راجعها ثم اضغط حفظ ✔','ok')}
 catch(e){toast(e.message,'err')}}
/* أزرار الدخول */
const _p11l=PAGES.invoices;PAGES.invoices=function(a){const o=_p11l(a);o.tools=(o.tools||'')+`<button class="tb" onclick="p11Start('${a.kind}')">📸 من صورة</button>`;return o};
const _p11f=PAGES.invoice_form;PAGES.invoice_form=function(a){const o=_p11f(a);if(!a.edit)o.tools=(o.tools||'')+`<button class="tb" onclick="p11Start('${a.kind}')">📸 تصوير فاتورة</button>`;return o};
/* ---------- إرسال التنبيهات تلقائياً ---------- */
const p11RemAutoOn=()=>p11c().remAuto!==false;
let P11_BUSY=false;
async function p11RemRun(){if(P11_BUSY||!DB)return;const c=p11c(),due=DB.reminders.filter(r=>!r.done&&!r.autoFail&&r.when<=today()+'T'+nowTime());if(!due.length)return;P11_BUSY=true;
 try{for(const r of due){const a=getAcc(r.acc);if(!a||!a.phone){r.autoFail='no-phone';continue}
  const text=noticeText(r.acc,'🔔 تنبيه: '+(r.text||'تذكير بالرصيد'),'');const keep=P8_DF[r.acc];P8_DF[r.acc]='';
  try{
   if(c.remCh==='sms'){if(isNative){await nat('QwairahNative','sendSms',{phone:normPhone(a.phone),text})}else openChannel('sms',a.phone,text)}
   else if(c.remCh==='tg')await tgDirect(a.phone,text,()=>accDoc(r.acc),c.remMode);
   else{const prev=window.__waOvr;window.__waOvr=c.remCh==='w4b'?'w4b':'wa';try{await waDirect(a.phone,text,()=>accDoc(r.acc),c.remMode)}finally{window.__waOvr=prev}}
   r.done=true;r.sentAt=Date.now();r.sentCh=c.remCh;commit();toast('أُرسل التنبيه إلى '+a.name,'ok')}
  catch(e){r.autoFail=String(e.message||e);toast('تعذّر إرسال التنبيه: '+r.autoFail,'err')}
  finally{P8_DF[r.acc]=keep}
  await new Promise(x=>setTimeout(x,2500))}
 }finally{P11_BUSY=false;try{render()}catch(e){}}}
setInterval(()=>{try{if(DB&&p11RemAutoOn())p11RemRun()}catch(e){}},45000);
/* ---------- الإعدادات ---------- */
function p11TabHtml(){const c=p11c();
 return `<div class="card"><h4 class="sech">📸 تصوير الفواتير الورقية</h4>
 <div class="note">في صفحة الفواتير وفي نموذج الفاتورة زر «📸». المحرك الدقيق للخط اليدوي العربي يستعمل خدمة Claude عبر الإنترنت بمفتاح API خاص بك يُحفظ على جهازك فقط، وتُرسل الصورة إلى الخدمة عند كل قراءة.</div>
 <div class="grid2">${fld('محرك القراءة',sel('p11_engine',[['claude','Claude (الأدق — إنترنت + مفتاح)'],['tess','محرك مجاني Tesseract (إنترنت — دقة أقل)'],['manual','يدوي (تصوير ثم تعبئة بنفسي)']],c.engine))}
 ${fld('مفتاح API',`<input id="p11_key" type="password" dir="ltr" value="${esc(c.key)}" placeholder="sk-ant-...">`)}
 ${fld('الموديل',inp('p11_model',c.model,'dir="ltr"'))}</div>
 <h4 class="sech">🔔 إرسال التنبيهات تلقائياً</h4>
 <label class="chk3"><input type="checkbox" id="p11_remAuto" ${c.remAuto!==false?'checked':''}> عند حلول موعد التنبيه يُرسَل كشف الحساب والرصيد تلقائياً إلى رقم الحساب بدون ضغط أي أيقونة</label>
 <div class="grid2">${fld('قناة الإرسال',sel('p11_remCh',[['wa','واتساب العادي'],['w4b','واتساب للأعمال'],['sms','رسالة نصية'],['tg','تيليجرام']],c.remCh))}
 ${fld('المرفق',sel('p11_remMode',[['pdf_text','كشف حساب PDF + كتابة'],['img_text','صورة الكشف + كتابة'],['text_only','كتابة فقط']],c.remMode))}</div>
 <div class="note">الإرسال يتم والتطبيق مفتوح (أو في الخلفية). في الـ APK: الرسالة النصية تُرسل تلقائياً بالكامل، أما واتساب وتيليجرام فتُفتح محادثة صاحب الحساب مع الكشف ويبقى ضغط «إرسال» داخل التطبيق نفسه.</div>
 <button class="btn orange" onclick="p11Save()">💾 حفظ</button></div>`}
function p11Save(){const c=p11c();c.engine=V('p11_engine');c.key=V('p11_key').trim();c.model=V('p11_model').trim()||'claude-sonnet-4-5';c.remAuto=$('#p11_remAuto').checked;c.remCh=V('p11_remCh');c.remMode=V('p11_remMode');commit();toast('تم الحفظ ✔','ok');render()}
