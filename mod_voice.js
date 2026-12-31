/* ===== mod_voice.js — الصوت: نطق، إدخال صوتي، مساعد صوتي، تنبيهات المخزون ===== */
function voiceCfg(){const v=(DB&&DB.settings&&DB.settings.voice)||{};
 return Object.assign({enabled:true,autoSpeak:true,lang:'ar-YE',rate:0.98,pitch:1,volume:1,voiceName:'',loginVoice:true,replyOnSend:true,stockAlertEnabled:true,stockThreshold:5,speakOnStockCheck:true},v)}

function speakText(txt,force){
 const v=voiceCfg();
 if(!force&&(!v.enabled||!v.autoSpeak))return false;
 if(!txt)return false;
 try{
  if(isNative){
   nat('QwairahNative','speak',{text:String(txt),lang:v.lang}).catch(()=>{});return true}
  if(!('speechSynthesis' in window))return false;
  const ss=window.speechSynthesis;ss.cancel();
  const u=new SpeechSynthesisUtterance(String(txt));u.lang=v.lang||'ar-YE';u.rate=+v.rate||1;u.pitch=+v.pitch||1;u.volume=v.volume==null?1:+v.volume;
  if(v.voiceName){const f=ss.getVoices().find(x=>x.name===v.voiceName);if(f)u.voice=f}
  else{const f=ss.getVoices().find(x=>x.lang&&x.lang.toLowerCase().startsWith((v.lang||'ar').slice(0,2).toLowerCase()));if(f)u.voice=f}
  ss.speak(u);return true;
 }catch(e){return false}
}

/* الاستماع مرة واحدة: أندرويد (RecognizerIntent عبر QwairahNative) أو Web Speech */
function listenOnce(lang){
 lang=lang||voiceCfg().lang||'ar-YE';
 return new Promise(async(res,rej)=>{
  try{
   if(isNative){
    const r=await nat('QwairahNative','recognizeSpeech',{lang,prompt:'تحدث الآن'});
    return (r&&r.text)?res(fixNum(r.text).trim()):rej(new Error('لم يتم التقاط صوت'));
   }
  }catch(e){return rej(e)}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR)return rej(new Error('الإدخال الصوتي غير مدعوم في هذا الجهاز/المتصفح'));
  const rec=new SR();rec.lang=lang;rec.interimResults=false;rec.maxAlternatives=1;
  rec.onresult=ev=>res(fixNum(ev.results[0][0].transcript||'').trim());
  rec.onerror=ev=>rej(new Error(ev.error==='not-allowed'?'لم يُسمح باستخدام الميكروفون':'تعذّر التقاط الصوت'));
  rec.onend=()=>{};
  try{rec.start()}catch(e){rej(e)}
 });
}

async function startVoiceInput(targetId,afterCb){
 if(!voiceCfg().enabled){toast('الإدخال الصوتي معطّل من الإعدادات','err');return}
 toast('🎙️ تحدث الآن... جارٍ الاستماع','info');
 try{
  const spoken=await listenOnce();
  const el=document.getElementById(targetId);
  if(el){
   if(el.type==='number'||el.inputMode==='decimal'||el.dataset.num){const m=spoken.match(/-?\d+(\.\d+)?/);el.value=m?m[0]:spoken.replace(/[^\d.-]/g,'')}
   else el.value=spoken;
   el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  toast('تم الإدخال الصوتي: '+spoken,'ok');
  if(voiceCfg().replyOnSend)speakText('تم تسجيل '+spoken);
  if(typeof afterCb==='function')afterCb(spoken);
 }catch(e){toast(e.message||'تعذّر التقاط الصوت','err')}
}
const voiceBtn=(targetId,afterCb)=>`<button type="button" class="btn gold sq" title="إدخال بالصوت" onclick="startVoiceInput('${targetId}',${afterCb?afterCb:'null'})">🎙️</button>`;

/* ===== المساعد الصوتي: أوامر منطوقة ===== */
const VOICE_CMDS=[
 [/(فاتورة|فواتير)?\s*(مبيعات|بيع)/,()=>go('invoices',{kind:'sale'}),'فتح المبيعات'],
 [/(فاتورة|فواتير)?\s*(مشتريات|شراء)/,()=>go('invoices',{kind:'purchase'}),'فتح المشتريات'],
 [/مصارف/,()=>go('exchange'),'فتح مصارفة العملات'],
 [/سند|قبض|صرف/,()=>go('vouchers'),'فتح السندات'],
 [/قيد/,()=>go('journals'),'فتح القيود اليومية'],
 [/(ملخص|الملخص)/,()=>go('summary'),'الملخص المالي'],
 [/حساب(ات)?/,()=>go('accounts'),'فتح الحسابات'],
 [/تقرير|تقارير/,()=>go('reports'),'فتح التقارير'],
 [/صنف|أصناف|اصناف/,()=>go('items'),'فتح الأصناف'],
 [/مخزن|مخزون|مستودع/,()=>go('stock'),'فتح العمليات المخزنية'],
 [/إعداد|اعداد/,()=>go('settings'),'فتح الإعدادات'],
 [/نسخ(ة)? احتياط/,()=>backupDb(),'حفظ نسخة احتياطية']
];
function voiceAnswerBalance(name){
 const q=normName(name);if(!q)return null;
 const a=DB.accounts.find(x=>normName(x.name)===q)||DB.accounts.find(x=>normName(x.name).includes(q));
 if(!a)return null;const b=balance(a.id),ks=Object.keys(b.cur);
 if(!ks.length)return `رصيد ${a.name} صفر`;
 return `رصيد ${a.name}: `+ks.map(k=>{const n=r2(b.cur[k].dr-b.cur[k].cr);return `${num(Math.abs(n))} ${curName(k)} ${n>0?'عليه':n<0?'له':''}`}).join('، ');
}
function voiceAnswerStock(name){
 const q=normName(name);const it=DB.items.find(x=>normName(x.name)===q)||DB.items.find(x=>normName(x.name).includes(q));
 if(!it)return null;return `الكمية المتوفرة من ${it.name}: ${qty(stockQty(it.id))} ${it.unit||''}`;
}
async function handleVoiceCommand(text){
 const t=fixNum(text||'').trim();if(!t)return;
 if(typeof p5Voice==='function'&&await p5Voice(t))return;
 let m=t.match(/رصيد\s+(.+)/);if(m){const r=voiceAnswerBalance(m[1]);return voiceSay(r||('لم أجد حساباً باسم '+m[1]))}
 m=t.match(/(?:كمية|مخزون|رصيد الصنف)\s+(.+)/);if(m){const r=voiceAnswerStock(m[1]);return voiceSay(r||('لم أجد صنفاً باسم '+m[1]))}
 if(/تنبيه.*(مخزون|كمية)|نفاد|نواقص/.test(t)){return announceStockSummary(true)}
 for(const [re,fn,say] of VOICE_CMDS){if(re.test(t)){closeTopModal();fn();speakText(say,true);return}}
 voiceSay('لم أفهم الأمر: '+t);
}
function voiceSay(t){const o=document.getElementById('va_out');if(o)o.innerHTML=esc(t);speakText(t,true);return t}
function voiceAssistant(){
 modal({title:'🎙️ المساعد الصوتي',body:`<div class="note">قل مثلاً: «مبيعات» • «سند قبض» • «رصيد أحمد» • «كمية سكر» • «الملخص» • «نواقص المخزون»</div>
 <div style="text-align:center;margin:12px 0"><button class="btn orange big" id="va_btn" onclick="voiceListen()">🎙️ اضغط وتحدث</button></div>
 <div id="va_out" class="note" style="min-height:40px"></div>
 <div class="fld"><label>أو اكتب الأمر</label><div style="display:flex;gap:6px"><input id="va_txt" placeholder="مثال: رصيد عميل"><button class="btn gold sm" onclick="handleVoiceCommand(V('va_txt'))">تنفيذ</button></div></div>`,buttons:[{label:'إغلاق',cls:'btn'}]});
}
async function voiceListen(){
 const o=$('#va_out');if(o)o.textContent='جارٍ الاستماع...';
 try{const t=await listenOnce();if(o)o.textContent='سمعت: '+t;await handleVoiceCommand(t)}catch(e){if(o)o.textContent=e.message||'تعذّر الاستماع'}
}

/* ===== تنبيهات المخزون ===== */
function lowStockList(){
 const v=voiceCfg();const out=[];
 DB.items.forEach(it=>{const th=(+it.min>0)?+it.min:+v.stockThreshold;if(!(th>=0))return;
  const q=stockQty(it.id);if(q<=th)out.push({it,q,th})});
 return out.sort((a,b)=>a.q-b.q);
}
function announceStockSummary(force){
 const v=voiceCfg();if(!force&&!(v.stockAlertEnabled&&v.speakOnStockCheck))return;
 const l=lowStockList();
 const msg=l.length?`تنبيه مخزون: ${l.length} أصناف قاربت على النفاد. ${l.slice(0,5).map(x=>`${x.it.name} متبقي ${qty(x.q)}`).join('، ')}`:'جميع الأصناف بكميات كافية';
 speakText(msg,true);if(force)toast(msg,l.length?'err':'ok');
 return msg;
}
function lowStockModal(){
 const l=lowStockList();
 const supp=DB.accounts.filter(a=>a.group==='supp'&&a.phone);
 const owners=DB.accounts.filter(a=>a.group==='share'&&a.phone);
 const users=(DB.users||[]).filter(u=>u.phone);
 const body=!l.length?'<div class="note">لا توجد أصناف تحت حد التنبيه.</div>':`
 ${tbl(['الصنف','المتوفر','الحد','المورد'],l.map(x=>[esc(x.it.name),qty(x.q),qty(x.th),esc((DB.accounts.find(a=>a.id===x.it.supplier)||{}).name||'—')]))}
 <div class="fld"><label>إرسال رسالة نقص إلى</label>
  <select id="ls_to"><option value="supp">الموردين (${supp.length})</option><option value="own">الملّاك/المساهمين (${owners.length})</option><option value="mgr">المدراء (${users.filter(u=>['manager','executive','owner'].includes(u.role)).length})</option></select></div>`;
 modal({title:'⚠️ نواقص المخزون',body,wide:true,buttons:[
  ...(l.length?[{label:'📨 إرسال الرسائل',cls:'btn orange',fn:()=>{sendLowStockMessages(V('ls_to'));return false}},{label:'🔊 نطق',cls:'btn gold',fn:()=>{announceStockSummary(true);return false}}]:[]),{label:'إغلاق',cls:'btn'}]});
}
function lowStockText(l){
 return `${DB.settings.notif.intro}\n*${DB.settings.personal.name}*\nتنبيه: الأصناف التالية قاربت على النفاد:\n`+l.map(x=>`• ${x.it.name}: المتبقي ${qty(x.q)} ${x.it.unit||''}`).join('\n')+`\n${DB.settings.notif.outro}`;
}
async function sendLowStockMessages(kind){
 const l=lowStockList();if(!l.length)return;
 let targets=[];
 if(kind==='supp')targets=DB.accounts.filter(a=>a.group==='supp'&&a.phone).map(a=>({name:a.name,phone:a.phone,items:l.filter(x=>x.it.supplier===a.id||!x.it.supplier)}));
 else if(kind==='own')targets=DB.accounts.filter(a=>a.group==='share'&&a.phone).map(a=>({name:a.name,phone:a.phone,items:l}));
 else targets=(DB.users||[]).filter(u=>u.phone&&['manager','executive','owner'].includes(u.role)).map(u=>({name:u.name,phone:u.phone,items:l}));
 targets=targets.filter(t=>t.items.length);
 if(!targets.length){toast('لا توجد أرقام جوال لهذه الفئة','err');return}
 const ch=(DB.settings.notif.tg?'tg':DB.settings.notif.sms?'sms':'wa');
 const t=targets[0];
 openChannel(ch,t.phone,lowStockText(t.items));
 if(targets.length>1)toast(`تم فتح الرسالة الأولى. المتبقي ${targets.length-1} — كرر الزر للتالي`,'info');
 DB.meta.lowStockCursor=(DB.meta.lowStockCursor||0);
}
function checkLowStockOnStart(){
 const v=voiceCfg();if(!v.stockAlertEnabled)return;
 const l=lowStockList();if(!l.length)return;
 DB.meta.lastLowStock=DB.meta.lastLowStock||'';
 if(DB.meta.lastLowStock===today())return;DB.meta.lastLowStock=today();commit();
 setTimeout(()=>{announceStockSummary();toast(`⚠️ ${l.length} صنف تحت حد التنبيه`,'err')},1500);
}
