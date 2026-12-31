/* ============ المستخدمون والصلاحيات (مُلزمة داخل التطبيق) + شاشة الدخول ============ */
const PERM_LIST=[['create','إضافة عمليات'],['edit','تعديل عمليات'],['del','حذف عمليات'],['print','طباعة وتصدير ومشاركة'],['reports','عرض التقارير'],['settings','تعديل الإعدادات'],['users','إدارة المستخدمين'],['backup','النسخ الاحتياطي والاسترجاع']];
const ALLP=()=>Object.fromEntries(PERM_LIST.map(p=>[p[0],true]));
const ROLE_PRESETS={
 'مالك':ALLP(),
 'مساهم':ALLP(),
 'مدير':ALLP(),
 'مدير تنفيذي':{create:true,edit:true,del:false,print:true,reports:true,settings:false,users:false,backup:true},
 'محاسب':{create:true,edit:true,del:false,print:true,reports:true,settings:false,users:false,backup:false},
 'موظف':{create:true,edit:false,del:false,print:true,reports:false,settings:false,users:false,backup:false},
 'أمين مستودع':{create:true,edit:false,del:false,print:true,reports:false,settings:false,users:false,backup:false},
 'مشاهد':{create:false,edit:false,del:false,print:true,reports:true,settings:false,users:false,backup:false}
};
const ROLES=Object.keys(ROLE_PRESETS);
const pinHash=p=>sha256('qs|'+String(p).trim());
function defUsers(){return[{id:'u_admin',name:'المدير العام',role:'مدير',pinHash:'',active:true,perms:ALLP()}]}
const curUser=()=>(DB&&DB.users&&(DB.users.find(u=>u.id===DB.meta.activeUser&&u.active!==false)||DB.users.find(u=>u.active!==false)||DB.users[0]))||{id:'u_admin',name:'المدير العام',role:'مدير',perms:ALLP()};
const hasPerm=p=>!!(curUser().perms&&curUser().perms[p]);
function needPerm(p){if(!hasPerm(p))throw new Error('صلاحيات المستخدم الحالي ('+curUser().role+') لا تسمح بهذا الإجراء')}
function requirePerm(p){if(!hasPerm(p)){toast('صلاحيات المستخدم الحالي ('+curUser().role+') لا تسمح بهذا الإجراء','err');return false}return true}
const needLogin=()=>DB.users.filter(u=>u.active!==false).some(u=>u.pinHash);

function migrateUsers(){
 if(!Array.isArray(DB.users)||!DB.users.length){
  DB.users=defUsers();
  const sec=DB.settings&&DB.settings.security;
  if(sec&&sec.enabled&&sec.pwHash)DB.users[0].pinHash=sec.pwHash;
 }
 DB.users.forEach(u=>{u.perms=Object.assign(ROLE_PRESETS[u.role]||{},u.perms||{});if(u.active===undefined)u.active=true});
 if(!DB.meta.activeUser||!DB.users.some(u=>u.id===DB.meta.activeUser))DB.meta.activeUser=DB.users[0].id;
}

/* ---------- شاشة الدخول ---------- */
function showLogin(onDone){
 const lock=$('#lock'),sel_=$('#lk_user');
 const users=DB.users.filter(u=>u.active!==false);
 sel_.innerHTML=users.map(u=>`<option value="${esc(u.id)}" ${u.id===DB.meta.activeUser?'selected':''}>${esc(u.name)} (${esc(u.role)})</option>`).join('');
 $('#lk_in').value='';$('#lk_err').textContent='';lock.hidden=false;
 const attempt=()=>{
  const u=users.find(x=>x.id===sel_.value);
  if(u&&u.pinHash===pinHash(V('lk_in'))){Promise.resolve(typeof secAfterPin==='function'?secAfterPin(u):true).then(ok=>{if(ok===false){$('#lk_err').textContent='فشل التحقق الأمني';return}DB.meta.activeUser=u.id;lock.hidden=true;onDone()})}
  else{$('#lk_err').textContent='رمز الدخول غير صحيح';speakText('رمز الدخول غير صحيح')}
 };
 $('#lk_btn').onclick=attempt;$('#lk_in').onkeydown=e=>{if(e.key==='Enter')attempt()};
 $('#lk_mic').onclick=async()=>{
  try{const t=await listenOnce(DB.settings.voice.lang||'ar-YE');const d=fixNum(t).replace(/[^\d]/g,'');if(d){$('#lk_in').value=d;attempt()}else toast('لم أسمع أرقاماً — حاول مرة أخرى','err')}
  catch(e){if(!isCancel(e))toast('تعذّر الإدخال الصوتي','err')}
 };
}
async function switchUser(){
 const act=DB.users.filter(u=>u.active!==false);
 if(act.length<2){toast('لا يوجد مستخدمون آخرون — أضف مستخدمين من الإعدادات','info');return}
 DB.meta.loginPending=true;showLogin(()=>{commit();toast('مرحباً '+curUser().name,'ok');speakText('مرحباً '+curUser().name);render()});
}

/* ---------- إدارة المستخدمين ---------- */
function userModal(editId){if(typeof secPendReset==='function')secPendReset();
 if(!requirePerm('users'))return;
 const u=editId?DB.users.find(x=>x.id===editId):null;
 const p=u?u.perms:ROLE_PRESETS['محاسب'];
 const body=`<div class="grid3">
  ${fld('اسم المستخدم',inp('um_name',u?u.name:''))}
  ${fld('الدور الوظيفي',sel('um_role',ROLES,u?u.role:'محاسب','onchange="userRolePreset()"'))}
  ${fld(u?'رمز دخول جديد (اتركه فارغاً للإبقاء)':'رمز الدخول (أرقام)',inp('um_pin','','type="password" inputmode="numeric" autocomplete="new-password" placeholder="••••"'))}
 </div>${typeof secUserHtml==='function'?secUserHtml(u):''}<h4 class="sech">الصلاحيات</h4><div class="chk3">${PERM_LIST.map(([k,l])=>`<label><input type="checkbox" id="up_${k}" ${p[k]?'checked':''}> ${l}</label>`).join('')}</div>`;
 modal({title:u?'✏️ تعديل مستخدم':'➕ مستخدم جديد',body,wide:true,buttons:[{label:'💾 حفظ',cls:'btn orange',fn:()=>{
  const name=V('um_name').trim();if(!name){toast('أدخل الاسم','err');return false}
  if(DB.users.some(x=>x.id!==editId&&normName(x.name)===normName(name))){toast('اسم المستخدم موجود مسبقاً','err');return false}
  const perms=Object.fromEntries(PERM_LIST.map(([k])=>[k,$('#up_'+k).checked]));
  const pin=V('um_pin').trim();
  if(!u&&!pin){toast('حدّد رمز دخول للمستخدم الجديد','err');return false}
  const adminNoPin=DB.users.find(x=>x.active!==false&&!x.pinHash&&x.id!==editId);
  if(!u&&adminNoPin){toast('حدّد رمز دخول للمستخدم «'+adminNoPin.name+'» أولاً (من تعديل المستخدم) ثم أضف بقية المستخدمين','err');return false}
  if(u){u.name=name;u.role=V('um_role');u.perms=perms;if(pin)u.pinHash=pinHash(pin)}
  else DB.users.push({id:uid(),name,role:V('um_role'),pinHash:pinHash(pin),active:true,perms});
  if(!DB.users.some(x=>x.active!==false&&x.perms.users)){toast('يجب بقاء مستخدم واحد على الأقل بصلاحية إدارة المستخدمين','err');return false}
  if(typeof secApplyPending==='function')secApplyPending(u||DB.users[DB.users.length-1]);commit();toast('تم حفظ المستخدم ✔','ok');render();
 }},{label:'إلغاء',cls:'btn'}]});
}
function userRolePreset(){const p=ROLE_PRESETS[V('um_role')];if(p)PERM_LIST.forEach(([k])=>{$('#up_'+k).checked=!!p[k]})}
function toggleUser(id){
 if(!requirePerm('users'))return;const u=DB.users.find(x=>x.id===id);if(!u)return;
 if(u.id===curUser().id){toast('لا يمكن تعطيل المستخدم الحالي','err');return}
 u.active=u.active===false;commit();render();
}
async function delUser(id){
 if(!requirePerm('users'))return;
 if(id===curUser().id){toast('لا يمكن حذف المستخدم الحالي','err');return}
 if(await confirmBox('حذف هذا المستخدم؟')){DB.users=DB.users.filter(x=>x.id!==id);commit();render()}
}
function usersTabHtml(){
 const warn=DB.users.length>1&&DB.users.some(u=>!u.pinHash)?'<div class="note warnc">⚠️ يوجد مستخدم بلا رمز دخول — حدّد له رمزاً.</div>':'';
 return `<div class="card"><h4 class="sech">👥 إدارة المستخدمين والصلاحيات</h4>
  <div class="note">أضف المدير التنفيذي والمحاسبين والموظفين والملاك والمساهمين، وحدّد صلاحية كل واحد (إضافة / تعديل / حذف / طباعة / تقارير / إعدادات / مستخدمين / نسخ احتياطي). تُطبَّق الصلاحيات داخل التطبيق ويُطلب رمز الدخول عند فتحه إذا كان لأي مستخدم رمز. المستخدم الحالي: <b>${esc(curUser().name)}</b> (${esc(curUser().role)}).</div>${warn}
  <div class="actions"><button class="btn orange" onclick="userModal()">➕ مستخدم جديد</button><button class="btn gold" onclick="switchUser()">🔁 تبديل المستخدم</button></div>
  ${tbl(['المستخدم','الدور','الحالة','الصلاحيات',''],DB.users.map(u=>[esc(u.name),esc(u.role),u.active===false?'<span class="tag warn">معطّل</span>':'<span class="tag ok">نشط</span>',PERM_LIST.filter(([k])=>u.perms[k]).map(p=>p[1]).join('، ')||'—',iconBtn('✏️','تعديل',`userModal('${u.id}')`)+iconBtn(u.active===false?'✅':'⏸️','تفعيل/تعطيل',`toggleUser('${u.id}')`)+iconBtn('🗑️','حذف',`delUser('${u.id}')`)]))}</div>`;
}
function saveSec(){
 if(!requirePerm('users'))return;
 const pw=V('s_pw').trim(),admin=DB.users.find(u=>u.perms&&u.perms.users&&u.active!==false)||DB.users[0];
 if(pw){admin.pinHash=pinHash(pw);toast('تم تحديد رمز دخول «'+admin.name+'» ✔','ok')}
 else if($('#s_en')&&!$('#s_en').checked&&DB.users.length===1){admin.pinHash='';toast('تم إلغاء قفل التطبيق','ok')}
 DB.settings.security.enabled=needLogin();commit();render();
}
