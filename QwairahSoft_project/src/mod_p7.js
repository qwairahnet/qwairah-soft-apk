/* ===== المرحلة 7: التفقيط الكامل + كشف الحساب المميز + إرسال PDF كامل لواتساب ===== */
const P7_DEF={doc:true,notice:true,live:true,prefix:'فقط',suffix:'لا غير',sub:true,only:true,subNames:{YER:'فلس',SAR:'هللة',USD:'سنت',AED:'فلس',EUR:'سنت',EGP:'قرش',KWD:'فلس',QAR:'درهم',OMR:'بيسة',BHD:'فلس',JOD:'قرش'},stmtTotal:true,pdfStmt:true,webMode:'chat'};
function p7c(){const s=DB.settings;const o=s.p7=Object.assign({},P7_DEF,s.p7||{});o.subNames=Object.assign({},P7_DEF.subNames,o.subNames||{});return o}
function p7CodeByName(n){try{const l=(DB.currencies||DB.curs||[]);const f=l.find(c=>c.name===n||c.code===n);return f?f.code:n}catch(e){return n}}
/* التفقيط: يستبدل الدالة الأساسية (تُستخدم في الفواتير والسندات والقيود) */
function tafqeet(amount,curNm){
 const c=p7c(),code=p7CodeByName(curNm),a=Math.abs(+amount||0),i=Math.floor(a+1e-9),f=Math.round((a-i)*100);
 let t=numWords(i)+' '+(curNm||'');
 if(f&&c.sub!==false)t+=' و'+numWords(f)+' '+((c.subNames&&c.subNames[code])||'جزء من مائة');
 else if(f)t+=' و'+numWords(f)+' من مائة';
 return [c.only?c.prefix:'',t,c.only?c.suffix:''].filter(Boolean).join(' ').trim()}
function p7Words(amount,code){return tafqeet(amount,curName(code))}
/* معاينة فورية أسفل خانات المبالغ */
const P7_IDS={vc_amt:'vc_cur',jc_amt:'jc_cur',ex_af:'ex_fc',ex_at:'ex_tc',st_amt:'st_cur',iv_paid:'iv_cur',iv_disc:'iv_cur',iv_fees:'iv_cur',pq_amt:'',pq_total:''};
document.addEventListener('input',e=>{const el=e.target;if(!el||!el.id||!(el.id in P7_IDS)||!p7c().live)return;p7Hint(el)},true);
function p7Hint(el){let h=document.getElementById(el.id+'_tfq');
 if(!h){h=document.createElement('div');h.id=el.id+'_tfq';h.className='p7hint';(el.closest('.plus')||el).insertAdjacentElement('afterend',h)}
 const v=parseFloat(String(el.value).replace(/,/g,''));if(!(v>0)){h.textContent='';return}
 const cs=P7_IDS[el.id],cur=(cs&&document.getElementById(cs)&&document.getElementById(cs).value)||baseCur();h.textContent='✍️ '+p7Words(v,cur)}
/* ===== تبويب الإعدادات ===== */
function p7TabHtml(){const c=p7c(),PR=DB.settings.print;
 const cur=(DB.currencies||[]).map(x=>`<div class="fld"><label>${esc(x.code)} — ${esc(x.name)}: اسم الجزء الأصغر</label><input id="p7_sub_${x.code}" value="${esc((c.subNames||{})[x.code]||'')}" placeholder="مثال: فلس"></div>`).join('');
 return `<div class="card"><h4 class="sech">✍️ التفقيط (المبلغ بالحروف)</h4>
 <div class="note">يحوّل أي مبلغ إلى كتابة عربية، ويظهر في المستندات والإشعارات وتحت خانة المبلغ أثناء الإدخال.</div>
 <label class="chk3"><input type="checkbox" id="p7_doc" ${PR.tafqeet?'checked':''}> إظهار التفقيط في الفواتير والسندات والقيود (PDF/صورة/طباعة)</label>
 <label class="chk3"><input type="checkbox" id="p7_notice" ${c.notice?'checked':''}> إضافة «المبلغ كتابةً» في رسالة الواتساب/الإشعار</label>
 <label class="chk3"><input type="checkbox" id="p7_live" ${c.live?'checked':''}> معاينة فورية تحت خانة المبلغ أثناء الكتابة</label>
 <label class="chk3"><input type="checkbox" id="p7_only" ${c.only?'checked':''}> إضافة عبارة البداية والنهاية (فقط … لا غير)</label>
 <label class="chk3"><input type="checkbox" id="p7_sub" ${c.sub!==false?'checked':''}> تسمية الكسور بالجزء الأصغر (فلس/هللة/سنت)</label>
 <div class="grid2">${fld('عبارة البداية',`<input id="p7_prefix" value="${esc(c.prefix)}">`)}${fld('عبارة النهاية',`<input id="p7_suffix" value="${esc(c.suffix)}">`)}</div>
 <h4 class="sech">🪙 أسماء الأجزاء الأصغر لكل عملة</h4><div class="grid2">${cur}</div>
 <h4 class="sech">💬 طريقة الإرسال عبر المتصفح</h4><label class="chk3"><input type="checkbox" id="p7_webShare" ${c.webShare?'checked':''}> فتح قائمة المشاركة بالصورة (تختار جهة الاتصال بنفسك) بدل فتح محادثة الرقم مباشرة بالنص</label><div class="note">المتصفحات لا تسمح بإرفاق صورة داخل محادثة رقم محدد. الافتراضي: فتح محادثة الرقم نفسه مباشرة مع نص مفصّل. صورة المستند تُرسل مباشرة للرقم فقط من تطبيق الأندرويد (APK).</div><div class="fld"><label>معاينة</label><div class="note" id="p7_prev">${esc(tafqeet(1250.5,curName(baseCur())))}</div></div>
 <button class="btn orange" onclick="p7Save()">💾 حفظ</button></div>
 <div class="card"><h4 class="sech">📒 كشف الحساب والواتساب</h4><div class="note">في صفحة أي حساب: يظهر الرصيد في أسفل الصفحة، وزر واتساب يرسل كشف الحساب كاملاً (التاريخ والمستند والبيان والمدين والدائن والرصيد) بملف PDF إلى رقم الحساب مباشرة.</div></div>`}
function p7Save(){const c=p7c();DB.settings.print.tafqeet=$('#p7_doc').checked;
 ['notice','live','only','sub','webShare'].forEach(k=>c[k]=$('#p7_'+k).checked);c.webMode=V('p7_webMode');c.prefix=V('p7_prefix');c.suffix=V('p7_suffix');
 (DB.currencies||[]).forEach(x=>{const e=$('#p7_sub_'+x.code);if(e)c.subNames[x.code]=e.value.trim()});
 commit();toast('تم حفظ إعدادات التفقيط ✔','ok');render()}
