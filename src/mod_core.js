/* ============ الجسر الأصلي (Capacitor) + الشعار + الملفات + PDF حقيقي + التنقل ============ */
const LOGO_SRC='__LOGO_DATA_URI__';
const logoSrc=()=>{const l=DB&&DB.settings&&DB.settings.personal&&DB.settings.personal.logo;if(l&&l!=='QWAIRAH_SOFT.png')return l;const rb=DB&&DB.meta&&DB.meta.remote&&DB.meta.remote.brand;return(rb&&rb.logo)?rb.logo:LOGO_SRC};
const brandName=()=>{const rb=DB&&DB.meta&&DB.meta.remote&&DB.meta.remote.brand;return(rb&&rb.app)||'قـويــره سوفت'};
function applyLogos(){$$('img[data-logo]').forEach(i=>{const s=logoSrc();if(i.getAttribute('src')!==s)i.setAttribute('src',s)})}
$$('img[data-logo]').forEach(i=>i.setAttribute('src',LOGO_SRC));

const CAP=window.Capacitor;
const isNative=!!(CAP&&typeof CAP.isNativePlatform==='function'&&CAP.isNativePlatform());
/* استدعاء إضافة أصلية: يعمل مع Capacitor 6 بدون حزمة bundler */
function nat(plugin,method,opts){
 if(!isNative)return Promise.reject(new Error('web'));
 if(typeof CAP.nativePromise==='function')return CAP.nativePromise(plugin,method,opts||{});
 const P=CAP.Plugins&&CAP.Plugins[plugin];
 if(P&&typeof P[method]==='function')return P[method](opts||{});
 return Promise.reject(new Error('plugin '+plugin+' unavailable'));
}
const isCancel=e=>/cancel|dismiss|abort|canceled/i.test((e&&(e.message||e.errorMessage||e.name))||String(e||''));

function openExternal(url){
 if(isNative){try{location.href=url}catch(e){}}
 else return window.open(url,'_blank');
}

/* ---------- الملفات: تنزيل في المتصفح، ومشاركة/حفظ عبر قائمة أندرويد ---------- */
const blobB64=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(b)});
const b64ToU8=b=>{const bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u};
function dataUriToBlob(uri){const m=String(uri).match(/^data:([^;,]+)?(;base64)?,(.*)$/s);if(!m)return new Blob([]);const type=m[1]||'application/octet-stream';return m[2]?new Blob([b64ToU8(m[3])],{type}):new Blob([decodeURIComponent(m[3])],{type})}
function browserDownload(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
async function deliverFile(blob,name,{text='',title='',share=true}={}){
 if(share){const pf=(DB&&DB.settings&&DB.settings.p3&&DB.settings.p3.openFile)||'share';
  if(pf==='download')share=false;
  else if(pf==='ask'&&typeof p3AskOpen==='function'){const c=await p3AskOpen(name);if(c==='cancel')return 'cancel';if(c==='download')share=false}}
 if(isNative&&!share){
  try{const data=await blobB64(blob);const w=await nat('Filesystem','writeFile',{path:'QwairahSoft/'+name,data,directory:'DOCUMENTS',recursive:true});
   toast('تم حفظ الملف في المستندات: QwairahSoft/'+name,'ok');return 'saved'}
  catch(e){toast('تعذّر الحفظ: '+(e.message||e),'err');return 'fail'}
 }
 if(isNative){
  try{
   const data=await blobB64(blob);
   const w=await nat('Filesystem','writeFile',{path:'qs/'+name,data,directory:'CACHE',recursive:true});
   await nat('Share','share',{title:title||name,text:text||'',files:[w.uri],dialogTitle:title||name});
   return 'shared';
  }catch(e){if(isCancel(e))return 'cancel';toast('تعذّرت مشاركة الملف: '+(e.message||e),'err');return 'fail'}
 }
 if(share&&navigator.canShare&&navigator.share){
  try{const f=new File([blob],name,{type:blob.type});if(navigator.canShare({files:[f]})){await navigator.share({title,text,files:[f]});return 'shared'}}
  catch(e){if(e&&e.name==='AbortError')return 'cancel'}
 }
 browserDownload(blob,name);return 'saved';
}
function downloadBlob(blob,name){return deliverFile(blob,name,{share:false})}

/* ---------- PDF حقيقي (صفحات A4) بدون مكتبات خارجية ---------- */
function pdfFromJpegs(pages){
 const enc=new TextEncoder(),parts=[],offs=[];let len=0;
 const push=b=>{const u=typeof b==='string'?enc.encode(b):b;parts.push(u);len+=u.length};
 const obj=(n,fn)=>{offs[n]=len;push(n+' 0 obj\n');fn();push('\nendobj\n')};
 push(new Uint8Array([37,80,68,70,45,49,46,52,10,37,0xE2,0xE3,0xCF,0xD3,10]));
 const N=pages.length;
 obj(1,()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
 obj(2,()=>push(`<< /Type /Pages /Count ${N} /Kids [${pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')}] >>`));
 pages.forEach((p,i)=>{const pg=3+i*3,cs='q 595.28 0 0 841.89 0 0 cm /Im0 Do Q';
  obj(pg,()=>push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${pg+2} 0 R >> >> /Contents ${pg+1} 0 R >>`));
  obj(pg+1,()=>push(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
  obj(pg+2,()=>{push(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`);push(p.bytes);push('\nendstream')});
 });
 const total=3+N*3,xref=len;
 push(`xref\n0 ${total}\n0000000000 65535 f \n`);
 for(let n=1;n<total;n++)push(String(offs[n]).padStart(10,'0')+' 00000 n \n');
 push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
 return new Blob(parts,{type:'application/pdf'});
}
async function buildPdf(bodies){
 const pages=[];
 for(const body of [].concat(bodies)){
  const c=await bodyToCanvas(body,840),sc=c.width/840,pageH=Math.round(1188*sc),n=Math.max(1,Math.ceil(c.height/pageH));
  for(let i=0;i<n;i++){
   const p=document.createElement('canvas');p.width=c.width;p.height=pageH;
   const x=p.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,p.width,p.height);
   const sh=Math.min(pageH,c.height-i*pageH);x.drawImage(c,0,i*pageH,c.width,sh,0,0,c.width,sh);
   pages.push({w:p.width,h:p.height,bytes:b64ToU8(p.toDataURL('image/jpeg',.92).split(',')[1])});
  }
 }
 return pdfFromJpegs(pages);
}
async function docPdfBlob(d){return buildPdf(docBody(typeof d==='function'?d():d))}

/* طباعة / حفظ / مشاركة المستندات (PDF حقيقي + صورة + Excel) */
async function outDoc(d,how){
 try{
  if(!hasPerm('print')){toast('صلاحياتك لا تسمح بالطباعة والتصدير','err');return}
  if(typeof d==='function')d=d();
  const name=safeName(d.title+'_'+today());
  if(how==='pdf'){const b=await docPdfBlob(d);await deliverFile(b,name+'.pdf',{title:d.title,share:isNative});toast('تم إنشاء ملف PDF','ok');return}
  if(how==='print'){printHtml(docPage(docBody(d)));return}
  if(how==='xls'){await deliverFile(toExcel(d),name+'.xls',{title:d.title,share:false});toast('تم تصدير ملف Excel','ok');return}
  if(how==='jpg'||how==='png'){const c=await bodyToCanvas(docBody(d)),b=await canvasBlob(c,how);await deliverFile(b,name+'.'+how,{title:d.title,share:false});toast('تم حفظ الصورة','ok');return}
  if(how==='share'){
   const text=docText(d);let blob=null,fn=name+'.pdf';
   try{blob=await docPdfBlob(d)}catch(e){try{blob=await canvasBlob(await bodyToCanvas(docBody(d)),'png');fn=name+'.png'}catch(_){}}
   if(blob){const r=await deliverFile(blob,fn,{title:d.title,text,share:true});if(r==='shared'||r==='cancel')return}
   await copyText(text);toast('تم نسخ بيانات المستند — الصقها في أي تطبيق','ok');
  }
 }catch(e){toast('تعذّر التنفيذ: '+e.message,'err')}
}
const outTools=getDoc=>`<button class="tb" onclick="outDoc(${getDoc},'pdf')">📄 PDF</button><button class="tb" onclick="outDoc(${getDoc},'jpg')">🖼️ JPG</button><button class="tb" onclick="outDoc(${getDoc},'png')">🖼️ PNG</button><button class="tb" onclick="outDoc(${getDoc},'xls')">📗 Excel</button><button class="tb" onclick="outDoc(${getDoc},'print')">🖨️ طباعة</button><button class="tb" onclick="outDoc(${getDoc},'share')">📤 مشاركة</button>`;

/* ---------- الإشعارات: كتابة / صورة / PDF (مع الكتابة أو بدونها) ---------- */
function normPhone(p){let s=fixNum(p).replace(/[^\d+]/g,'');if(s.startsWith('00'))s='+'+s.slice(2);if(!s.startsWith('+')){if(/^7\d{8}$/.test(s))s='+967'+s;else if(s.startsWith('0'))s='+967'+s.slice(1)}return s}
function openChannel(ch,phone,text){
 const p=normPhone(phone),dg=p.replace(/\D/g,'');
 if(ch==='wa'||ch==='w4b'){const pv=window.__waOvr;if(ch==='w4b')window.__waOvr='w4b';try{openExternal(typeof p8WaUrl==='function'?p8WaUrl(dg,text):`https://wa.me/${dg}?text=${encodeURIComponent(text)}`)}finally{window.__waOvr=pv}}
 else if(ch==='sms')openExternal(`sms:${p}?body=${encodeURIComponent(text)}`);
 else{copyText(text);toast('تم نسخ الرسالة — الصقها في محادثة تيليجرام','ok');openExternal(isNative?`tg://resolve?phone=${dg}&text=${encodeURIComponent(text)}`:`https://t.me/+${dg}`)}
}
async function shareNoticeAttachment(mode,accId,text,doc){
 const d=typeof doc==='function'?doc():doc;
 const withText=(mode==='img_text'||mode==='pdf_text'||mode==='both');
 const msg=withText?text:'';
 let blob,fn;
 if(mode==='pdf_only'||mode==='pdf_text'){blob=await docPdfBlob(d);fn=safeName(d.title)+'.pdf'}
 else{const ext=(DB.settings.notif.imgType||'PNG').toLowerCase()==='jpg'?'jpg':'png';blob=await canvasBlob(await bodyToCanvas(docBody(d)),ext);fn=safeName(d.title)+'.'+ext}
 const r=await deliverFile(blob,fn,{title:d.title,text:msg,share:true});
 if(r==='saved'){if(msg)await copyText(msg);toast('تم حفظ الملف'+(msg?' ونسخ النص':'')+' — أرفقه في المحادثة','ok')}
 return r;
}
function sendNotice(accId,text,doc,mode0){
 const a=getAcc(accId);if(!a)return;const n=DB.settings.notif;
 if(!a.phone){toast('لا يوجد رقم جوال مسجّل لهذا الحساب','err');return}
 const chans=[['wa','💬 واتساب',a.wa],['sms','✉️ رسالة نصية',a.sms],['tg','✈️ تيليجرام',a.tg]];
 const pref={wa:n.wa,sms:n.sms,tg:n.tg};
 modal({
  title:'📨 إرسال إشعار إلى '+esc(a.name),
  body:`<pre class="msgprev">${esc(text)}</pre>
   <div class="fld" style="margin-top:8px"><label>نوع الإرسال</label>${sel('nd_mode',[['text_only','كتابة فقط'],['img_only','صورة فقط'],['img_text','صورة مع الكتابة'],['pdf_only','ملف PDF فقط'],['pdf_text','ملف PDF مع الكتابة']],(mode0||(n.sendMode==='both'?'img_text':n.sendMode)))}</div>
   <div class="muted" style="font-size:12.5px;margin-top:6px">الرقم: <span dir="ltr">${esc(normPhone(a.phone))}</span><br>الكتابة فقط تُرسل مباشرة إلى رقم العميل. الصورة / PDF تُرسل عبر قائمة المشاركة: اختر التطبيق ثم جهة العميل.</div>`,
  buttons:[...chans.map(([k,l,on])=>({label:l,cls:'btn '+(pref[k]&&on?'orange':'gold'),keep:true,fn:async()=>{
    const m=V('nd_mode');
    if(!doc||m==='text_only'||k==='sms'){openChannel(k,a.phone,text);return}
    try{const r=await shareNoticeAttachment(m,accId,text,doc);if(r==='saved'&&k==='wa'&&(m==='img_text'||m==='pdf_text')){openChannel('wa',a.phone,text)}}
    catch(e){if(!isCancel(e))toast(e.message,'err')}
  }})),{label:'إغلاق',cls:'btn'}]
 });
}

/* ---------- جهات الاتصال (أندرويد) ---------- */
async function pickContact(inputId){
 const el=$('#'+inputId);
 if(isNative){
  try{const r=await nat('QwairahNative','pickContact');
   if(r&&r.phone){el.value=String(r.phone).replace(/[\s-]/g,'');const nm=$('#na_name');if(nm&&!nm.value&&r.name)nm.value=r.name;el.dispatchEvent(new Event('change'))}
   return;
  }catch(e){if(!isCancel(e))toast('تعذّر فتح جهات الاتصال','err');if(isCancel(e))return}
 }
 if('contacts' in navigator&&navigator.contacts&&navigator.contacts.select){
  try{const r=await navigator.contacts.select(['name','tel'],{multiple:false});
   if(r&&r.length&&r[0].tel&&r[0].tel.length){el.value=r[0].tel[0].replace(/\s/g,'');const nm=$('#na_name');if(nm&&!nm.value&&r[0].name&&r[0].name[0])nm.value=r[0].name[0];return}}catch(e){}
 }
 const m=await promptBox('أدخل رقم الجوال','','+9677XXXXXXXX');if(m)el.value=m;
}

/* ---------- عرض الصور وملفات PDF المرفقة ---------- */
function openAttachment(uri,name){
 if(!uri){toast('لا يوجد مرفق','info');return}
 if(/^data:image/i.test(uri)){
  modal({title:'🖼️ '+esc(name||'صورة'),wide:true,body:`<div style="text-align:center"><img src="${uri}" alt="" style="max-width:100%;max-height:70vh;border-radius:8px"></div>`,
   buttons:[{label:'📤 فتح في تطبيق آخر',cls:'btn gold',keep:true,fn:()=>deliverFile(dataUriToBlob(uri),(name||'image')+'.'+(uri.slice(11,15).startsWith('png')?'png':'jpg'),{share:true})},{label:'إغلاق',cls:'btn'}]});return}
 const blob=dataUriToBlob(uri);
 if(isNative)deliverFile(blob,(name||'file.pdf'),{share:true});
 else{const u=URL.createObjectURL(blob);window.open(u,'_blank');setTimeout(()=>URL.revokeObjectURL(u),60000)}
}

/* ---------- التنقل: زر الرجوع لا يُخرج التطبيق ---------- */
const modalOpen=()=>!!document.querySelector('#modal-root .mback');
function closeTopModal(){const m=[...document.querySelectorAll('#modal-root .mback')].pop();if(m){const x=m.querySelector('.x');x?x.click():m.remove();return true}return false}
let exitArmed=0;
function homeBack(){
 if(Date.now()-exitArmed<2200){if(isNative){nat('App','exitApp').catch(()=>{})}return}
 exitArmed=Date.now();history.pushState({n:1},'');toast('اضغط رجوع مرة أخرى للخروج من التطبيق','info');
}
function go(page,params={}){
 const need={settings:'settings',reports:'reports',report:'reports',restore:'backup',gdrive:'backup',sync:'backup'}[page];
 if(need&&!hasPerm(need)){toast('صلاحيات المستخدم الحالي ('+curUser().role+') لا تسمح بهذه الشاشة','err');return}
 NAV.push({page,params});history.pushState({n:NAV.length},'');render();
}
function back(){if(NAV.length>1)history.back();else toast('أنت في الشاشة الرئيسية','info')}
window.addEventListener('popstate',()=>{
 if(window.__jump){window.__jump=false;NAV.length=1;render();history.pushState({n:1},'');return}
 if(modalOpen()){closeTopModal();history.pushState({n:NAV.length},'');return}
 if(NAV.length>1){NAV.pop();render();return}
 homeBack();
});
if(isNative){
 try{(CAP.addListener?CAP.addListener('App','backButton',()=>{if(modalOpen()){closeTopModal();return}if(NAV.length>1){history.back();return}homeBack()}):0)}catch(e){}
}

/* إرسال مباشر إلى محادثة واتساب الرقم نفسه (صورة/PDF + نص) */
async function waDirect(phone,text,docFn,mode){
 const dg=normPhone(phone).replace(/\D/g,'');let blob=null,fn='',mime='image/png';
 try{if(docFn&&mode!=='text_only'){const d=typeof docFn==='function'?docFn():docFn;
  if(mode==='pdf_only'||mode==='pdf_text'){blob=await docPdfBlob(d);fn=safeName(d.title)+'.pdf';mime='application/pdf'}
  else{blob=await canvasBlob(await bodyToCanvas(docBody(d)),'png');fn=safeName(d.title)+'.png'}}}catch(e){blob=null}
 if(isNative){
  try{let b64='';if(blob){b64=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.readAsDataURL(blob)})}
   await nat('QwairahNative','sendWhatsApp',{phone:dg,text,base64:b64,mime,name:fn||'x.png',pkg:(typeof p8WaApp==='function'&&p8WaApp()==='w4b')?'com.whatsapp.w4b':'com.whatsapp'});return true}catch(e){}
  openChannel('wa',phone,text);return true;
 }
 if(blob&&(DB.settings.p7||{}).webShare){try{await deliverFile(blob,fn,{title:fn,text,share:true});return true}catch(e){if(isCancel(e))return false}}
 if(blob&&typeof p7c==='function'&&p7c().webMode==='share'&&navigator.canShare){try{const f=new File([blob],fn,{type:mime});if(navigator.canShare({files:[f]})){await navigator.share({files:[f],text});return true}}catch(e){if(isCancel(e))return false}}
 if(blob&&mime==='application/pdf'){try{browserDownload(blob,fn);toast('نُزّل ملف PDF — أرفقه في المحادثة المفتوحة','ok')}catch(e){}}
 else if(blob&&navigator.clipboard&&window.ClipboardItem){try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);toast('نُسخت الصورة — الصقها في المحادثة','ok')}catch(e){}}
 const url=typeof p8WaUrl==='function'?p8WaUrl(dg,text):`https://wa.me/${dg}?text=${encodeURIComponent(text)}`;
 const w=openExternal(url);
 if(!w){modal({title:'💬 واتساب',body:'<div class="note">المتصفح منع الفتح التلقائي. اضغط الزر لفتح محادثة العميل.</div>',buttons:[{label:'💬 فتح محادثة واتساب',cls:'btn green',fn:()=>{openExternal(url)}},{label:'إغلاق',cls:'btn'}]})}
 return true;
}
