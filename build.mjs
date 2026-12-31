// build.mjs — يجمع src/base.html + الوحدات → www/index.html
import fs from 'fs';
import path from 'path';
import {createRequire} from 'module';
const require=createRequire(import.meta.url);
let ts;
for(const p of ['typescript','/opt/node22/lib/node_modules/typescript','/usr/lib/node_modules/typescript','/usr/local/lib/node_modules/typescript']){try{ts=require(p);break}catch(e){}}
if(!ts){console.error('typescript غير متوفر');process.exit(1)}
const R=p=>path.join(path.dirname(new URL(import.meta.url).pathname),p);
const rd=p=>fs.readFileSync(R(p),'utf8');

const MODS=['mod_core','mod_users','mod_sqlite','mod_voice','mod_barcode','mod_sync','mod_cloudbak','mod_p3','mod_p3b','mod_p3c','mod_p4','mod_p5','mod_assets','mod_p6','mod_p7','mod_p8','mod_p9','mod_p11','mod_p12','mod_p13','mod_ui'];
let base=rd('src/base_script.js');
for(const n of ['saveInvoice','saveVoucher','saveJournal','saveExchange','removeDoc','noticeText','invoiceDoc','voucherDoc','journalDoc','exchangeDoc','docBody']){if(base.split('function '+n+'(').length!==2){console.error('rename fail',n);process.exit(2)}base=base.replace('function '+n+'(','function '+n+'_o(')}
const mods=MODS.map(m=>rd('src/'+m+'.js'));

function parse(src){return ts.createSourceFile('x.js',src,ts.ScriptTarget.ES2022,true,ts.ScriptKind.JS)}
function declNames(st){
 if(ts.isFunctionDeclaration(st)&&st.name)return[st.name.text];
 if(ts.isVariableStatement(st))return st.declarationList.declarations.flatMap(d=>ts.isIdentifier(d.name)?[d.name.text]:[]);
 return[];
}
const modNames=new Set();
for(const m of mods){const sf=parse(m);sf.statements.forEach(s=>declNames(s).forEach(n=>modNames.add(n)))}

/* 1) إزالة تعريفات القاعدة التي تعيد الوحدات تعريفها + العبارات المحددة */
const sf=parse(base);
const cuts=[];let removed=[];
for(const st of sf.statements){
 const names=declNames(st);
 const txt=st.getText(sf);
 let drop=false;
 if(names.length&&names.every(n=>modNames.has(n)))drop=true;
 else if(names.some(n=>modNames.has(n))){console.warn('تصريح جزئي:',names)}
 if(ts.isExpressionStatement(st)){
  if(/^window\.addEventListener\('popstate'/.test(txt))drop=true;
  if(/^\(async function boot\(\)/.test(txt))drop=true;
 }
 if(drop){cuts.push([st.getFullStart(),st.getEnd()]);removed.push(names[0]||txt.slice(0,30))}
}
cuts.sort((a,b)=>b[0]-a[0]).forEach(([s,e])=>{base=base.slice(0,s)+'\n'+base.slice(e)});
console.log('removed from base:',removed.length);

/* 2) رقعات نصية */
function patch(label,from,to,all=false){
 const isRe=from instanceof RegExp;
 const count=isRe?(base.match(new RegExp(from.source,from.flags.includes('g')?from.flags:from.flags+'g'))||[]).length:base.split(from).length-1;
 if(count!==1&&!all){console.error('PATCH FAIL',label,'matches:',count);process.exit(2)}
 base=isRe?base.replace(from,()=>to):base.split(from).join(to);
}
patch('docBody head',/const head=\(PR\.showData&&PR\.showHeaderBox\)\?[^\n]*\n/, 'const head=printHeader();\n');
patch('exchange image',"number:V('ex_no'),notes:V('ex_notes')};","number:V('ex_no'),notes:V('ex_notes'),image:window.img_ex_cam||''};");
patch('exchange imgField',"${fld('ملاحظات',inp('ex_notes',''))}</div><div class=\"sumbar\"","${fld('ملاحظات',inp('ex_notes',''))}${imgField('ex_cam')}</div><div class=\"sumbar\"");
patch('acc old phone',"Object.assign(ed,{name:d.name.trim(),phone:","window.__oldPhone=ed.phone;Object.assign(ed,{name:d.name.trim(),phone:");
patch('acc saved hook',"toast(ed?'تم حفظ الحساب':'تم إنشاء الحساب ✔','ok');","toast(ed?'تم حفظ الحساب':'تم إنشاء الحساب ✔','ok');try{p3AccSaved(a||ed,ed?window.__oldPhone:'')}catch(e){}");
patch('personal prog field',/\n\s*\$\{fld\('المهندس والمبرمج المحاسبي',inp\('p_prog',[^\n]*\n/,"\n");
patch('personal phones',"${fld('رقم الجوال / الهاتف',inp('p_phone',P.phone,'type=\"tel\" dir=\"ltr\"'))}","${fld('أرقام الجوال (رقم في كل سطر)',`<textarea id=\"p_phones\" rows=\"3\" dir=\"ltr\">${esc((P.phones&&P.phones.length?P.phones:[P.phone,P.phone2].filter(Boolean)).join('\\n'))}</textarea>`)}${fld('البريد / Gmail (في كل سطر)',`<textarea id=\"p_emails\" rows=\"2\" dir=\"ltr\">${esc((P.emails&&P.emails.length?P.emails:[P.email].filter(Boolean)).join('\\n'))}</textarea>`)}");
patch('personal sign button',"<button class=\"btn orange\" style=\"margin-top:10px\" onclick=\"savePersonal()\">💾 حفظ البيانات</button>","<button class=\"btn orange\" style=\"margin-top:10px\" onclick=\"savePersonal()\">💾 حفظ البيانات</button> <button class=\"btn gold\" style=\"margin-top:10px\" onclick=\"go('sign')\">✍️ التوقيع والختم</button>");
patch('print stamp',"${P.signature?`<img src=\"${P.signature}\">`:''}التوقيع / الختم","${P.signature?`<img src=\"${P.signature}\">`:''}${P.stamp?`<img src=\"${P.stamp}\" style=\"height:70px;opacity:.9\">`:''}التوقيع / الختم");
patch('dev badge',/\s*<div class="dev-badge">[^\n]*<\/div>\n/,'\n');
patch('docBody foot',"<div class=\"pfoot\">${esc(P.name)} — ${esc(P.programmer||'المهندس والمبرمج المحاسبي / محمد عبدالله عبدالله علي قويره')} • طُبع","<div class=\"pfoot\">${esc(P.name)} • طُبع");
patch('docBody barcode+raw','<div class="pmeta">${meta}</div>${secs}','<div class="pmeta">${meta}</div>${docBarcode(d)}${d.raw||\'\'}${secs}');
patch('print css',"@page{size:A4;margin:10mm}`;",".ph3{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;border-bottom:3px double #0d6e3f;padding-bottom:10px;margin-bottom:10px}.ph3 .ar{text-align:right}.ph3 .en{text-align:left;direction:ltr}.ph3 b{font-size:1.35em;color:#0d6e3f}.ph3 div{font-size:.88em;color:#333}.ph3 .lg{text-align:center}.ph3 .lg img{max-width:150px;object-fit:contain}.bcbox{text-align:left;direction:ltr;margin:4px 0}@page{size:A4;margin:10mm}`;");
patch('docKindName mjr',"close:'إقفال'}[t]||''","close:'إقفال',mjr:'قيد مركب'}[t]||''");
patch('docNo mjr',"stk:'stockOps',opn:'openings'}[t];const d=m&&DB[m].find(","stk:'stockOps',opn:'openings',mjr:'mjournals'}[t];const d=m&&(DB[m]||[]).find(");
patch('auto reminders',"function checkReminders(){const due=","function checkReminders(){if(typeof p11RemAutoOn==='function'&&p11RemAutoOn()){p11RemRun();return}const due=");
patch('reminder channels',"sel('rm_ch',[['wa','واتساب'],['sms','رسالة نصية'],['tg','تيليجرام']],'wa')","sel('rm_ch',[['wa','واتساب'],['w4b','واتساب أعمال'],['sms','رسالة نصية'],['tg','تيليجرام']],(DB.settings.p11&&DB.settings.p11.remCh)||'wa')");
patch('alerts labels',"{wa:'واتساب',sms:'رسالة',tg:'تيليجرام'}[r.ch]","{wa:'واتساب',w4b:'واتساب أعمال',sms:'رسالة',tg:'تيليجرام'}[r.ch]||r.ch");
patch('tabs list',"['security','🔐 الأمان'],\n  ['users','👥 إدارة المستخدمين والصلاحيات'],","['users','👥 المستخدمون والصلاحيات'],\n  ['p3','🧩 ميزات متقدمة'],['p4','🧠 خدمات ذكية'],['p5','🎨 التصميم والصوت'],['p7','✍️ التفقيط'],['hub','🗂️ فهرس الإعدادات'],['p9','🧾 تصميم الصور والإشعارات'],['p8','📨 الإشعارات والواتساب'],['acc8','📚 قواعد المحاسبة'],['chk','🩺 فحص وربط النظام'],['p8s','🧰 عملاء بسيط'],['dev','📱 دوال الأندرويد'],['p11','📸 تصوير الفواتير والتنبيهات'],['sync','🔄 المزامنة'],['hdr','🖨️ ترويسة الطباعة'],['look','🎛️ الشكل والأزرار'],['monthly','📅 شهري وترخيص'],");
patch('tab dispatch'," ],STAB,'setSTab');\n let b='';\n"," ],STAB,'setSTab');\n let b='';{const X=(STAB==='sync')?syncTabHtml()+cloudBakCardHtml():(STAB==='p3')?p3TabHtml():(STAB==='p4')?p4TabHtml():(STAB==='p5')?p5TabHtml():(STAB==='p7')?p7TabHtml():(STAB==='hub')?p8HubHtml():(STAB==='p9')?p9TabHtml():(STAB==='acc8')?p8AccTabHtml():(STAB==='chk')?p8ChkHtml():(STAB==='p8')?p8TabHtml():(STAB==='p8s')?p8sTabHtml():(STAB==='dev')?p10DevHtml():(STAB==='p11')?p11TabHtml():extraTabHtml(STAB);if(X!==null&&X!==undefined)b=X}\n");
patch('inv notice lines',"saved.lines.map(l=>`${l.name} × ${qty(l.qty)} = ${num(l.qty*l.price)}`).join('\\n')","saved.lines.map(l=>(DB.settings.p8&&DB.settings.p8.itemsNotice===false)?`${l.name} × ${qty(l.qty)} = ${num(l.qty*l.price)}`:`الصنف: ${l.name} | الكمية: ${qty(l.qty)} ${l.unit||''} | السعر: ${num(l.price)} | المبلغ: ${num(l.qty*l.price)} ${saved.cur}`).join('\\n')");
patch('backup folder btn',"${fld('مجلد الحفظ المحلي',inp('b_fd',B.folder,'dir=\"ltr\"'))}","${fld('مجلد الحفظ المحلي',inp('b_fd',B.folder,'dir=\"ltr\"'))}${p8FolderField()}");
patch('journal notice',"offerNotice(s.to,`قيد يومي رقم ${s.number}`,`المبلغ: ${num(s.amount)} ${s.cur}\\nالبيان: ${s.desc||''}`,journalDoc(s))","p8JrnNotice(s)");
patch('exchange notice',"offerNotice(s.acc,`مصارفة رقم ${s.number}`,`بعنا ${num(s.amtFrom)} ${s.fromCur} واشترينا ${num(s.amtTo)} ${s.toCur}`,exchangeDoc(s))","p8ExNotice(s)");
patch('default tab',"let STAB='personal';","let STAB='hub';");
for(const k of ['voice','security','users']) patch('disable tab '+k,`if(STAB==='${k}'){`,`if(false&&STAB==='${k}'){`);
patch('lookup barcode',"normName(it.code).includes(q))","normName(it.code).includes(q)||(it.barcode&&String(it.barcode).includes(inpEl.value.trim())))");
patch('lookup exact barcode',"const list=DB.items.filter(it=>!q","const bm=inpEl.value.trim().length>=6&&DB.items.find(it=>it.barcode&&String(it.barcode)===inpEl.value.trim());if(bm){selectItemLookup(id,bm.id);return}\n const list=DB.items.filter(it=>!q");
patch('scan button',"${voiceBtn('le_item','function(){openItemLookup(\\'le_item\\')}')}","${voiceBtn('le_item','function(){openItemLookup(\\'le_item\\')}')}${scanBtn('le_item')}");
fs.writeFileSync(R('src/_base_patched.js'),base);

/* 3) تجميع السكربت */
const bootIdx=base.length;
const POLY=`/* polyfills للأندرويد القديم */
(function(){var P=Array.prototype,S=String.prototype,O=Object;
if(!S.replaceAll)S.replaceAll=function(a,b){return a instanceof RegExp?this.replace(a,b):this.split(a).join(b)};
if(!O.fromEntries)O.fromEntries=function(it){var o={};for(var e of it)o[e[0]]=e[1];return o};
if(!O.entries)O.entries=function(o){return Object.keys(o).map(function(k){return[k,o[k]]})};
if(!O.values)O.values=function(o){return Object.keys(o).map(function(k){return o[k]})};
if(!P.flat)P.flat=function(d){d=d===undefined?1:d;return this.reduce(function(a,x){return a.concat(Array.isArray(x)&&d>0?x.flat(d-1):x)},[])};
if(!P.flatMap)P.flatMap=function(f,t){return this.map(f,t).flat()};
if(!P.at)P.at=function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]};
if(!S.at)S.at=function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this.charAt(i)};
if(!P.includes)P.includes=function(x){return this.indexOf(x)>-1};
if(!S.includes)S.includes=function(x,i){return this.indexOf(x,i)>-1};
if(!S.matchAll)S.matchAll=function(r){var g=new RegExp(r.source,r.flags.indexOf('g')<0?r.flags+'g':r.flags),m,o=[];while((m=g.exec(this)))o.push(m);return o[Symbol.iterator]()};
if(!window.structuredClone)window.structuredClone=function(x){return JSON.parse(JSON.stringify(x))};
if(!Promise.allSettled)Promise.allSettled=function(a){return Promise.all(a.map(function(p){return Promise.resolve(p).then(function(v){return{status:'fulfilled',value:v}},function(e){return{status:'rejected',reason:e}})}))};
if(!Element.prototype.closest)Element.prototype.closest=function(s){var e=this;while(e&&e.nodeType===1){if((e.matches||e.msMatchesSelector).call(e,s))return e;e=e.parentElement}return null};
})();
`;
let script0=base+'\n/* ===== الوحدات ===== */\n'+mods.join('\n\n')+'\n';
/* تنزيل الصياغة إلى ES2017 ليعمل على WebView قديم (?. ?? ...) */
const tr=ts.transpileModule(script0,{compilerOptions:{target:ts.ScriptTarget.ES2017,allowJs:true,removeComments:false,newLine:ts.NewLineKind.LineFeed},reportDiagnostics:true});
if(tr.diagnostics&&tr.diagnostics.length){console.error('TRANSPILE DIAG',tr.diagnostics.slice(0,3).map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n')));process.exit(6)}
const script="'use strict';\n"+POLY+tr.outputText.replace(/^\s*["']use strict["'];?/,'');


/* 4) HTML */
let html=rd('src/base.html');
const scriptStart=html.indexOf("<script>'use strict';");
const scriptEnd=html.lastIndexOf('</script>');
if(scriptStart<0||scriptEnd<0){console.error('script bounds');process.exit(3)}
let head=html.slice(0,scriptStart),tail=html.slice(scriptEnd+9);
function hp(label,re,to){const m=head.match(re);if(!m){console.error('HTML PATCH FAIL',label);process.exit(4)}head=head.replace(re,()=>to)}
const css=rd('src/patch.css');
hp('css',/<\/head>/,`<style id="qw-v5">${css}</style>\n</head>`);
hp('favicon',/<link[^>]*rel="icon"[^>]*>/,'<link rel="icon" href="data:,">');
hp('splash',/<div id="splash">[\s\S]*?<div id="lock" hidden>/,rd('src/splash.html')+'\n<div id="lock" hidden>');
hp('lock',/<div id="lock" hidden>[\s\S]*?<div id="app" hidden>/,rd('src/lock.html')+'\n<div id="app" hidden>');
hp('app',/<div id="app" hidden>[\s\S]*?<div id="modal-root"><\/div>/,rd('src/app.html')+'\n<div id="modal-root"></div>');
html=head+'<script>'+script.replace(/<\/script>/g,'<\\/script>')+'</script>'+tail;
const logo=fs.readFileSync(R('src/logo.webp')).toString('base64');
html=html.split('__LOGO_DATA_URI__').join('data:image/webp;base64,'+logo);
if(/DATAURI/.test(html)){console.error('DATAURI leftover');process.exit(5)}
fs.mkdirSync(R('www'),{recursive:true});
fs.writeFileSync(R('www/index.html'),html);
fs.copyFileSync(R('www/QWAIRAH_SOFT.png'),R('www/QWAIRAH_SOFT.png'));
console.log('OK www/index.html',(html.length/1024).toFixed(0)+'KB');

/* لوحة التفعيل: تُولَّد من القالب مع الشعار */
{const tp=R('tools/activation_generator.tpl.html'),out=R('tools/activation_generator.html');
 if(fs.existsSync(tp)){let t=fs.readFileSync(tp,'utf8');t=t.split('__LOGO__').join('data:image/webp;base64,'+logo);try{fs.chmodSync(out,0o644)}catch(e){}fs.writeFileSync(out,t);console.log('OK tools/activation_generator.html')}}
