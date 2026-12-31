/* ===== mod_barcode.js — باركود Code128 و EAN-13 (SVG) + مسح بالكاميرا + ملصقات ===== */
const C128=['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232'];
const C128_STOP='2331112';
function code128Widths(text){
 const s=String(text);const vals=[104];
 for(const ch of s){const c=ch.charCodeAt(0);if(c<32||c>126)throw new Error('رمز غير مدعوم في Code128: '+ch);vals.push(c-32)}
 let sum=vals[0];for(let i=1;i<vals.length;i++)sum+=vals[i]*i;vals.push(sum%103);
 return vals.map(v=>C128[v]).join('')+C128_STOP;
}
const EAN_L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const EAN_G=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const EAN_R=['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
const EAN_P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function ean13Check(d12){let s=0;for(let i=0;i<12;i++)s+=(+d12[i])*(i%2?3:1);return String((10-s%10)%10)}
function ean13Bits(d){
 d=String(d);if(d.length===12)d+=ean13Check(d);
 if(!/^\d{13}$/.test(d)||ean13Check(d.slice(0,12))!==d[12])return null;
 const p=EAN_P[+d[0]];let b='101';
 for(let i=0;i<6;i++)b+=(p[i]==='L'?EAN_L:EAN_G)[+d[i+1]];
 b+='01010';for(let i=0;i<6;i++)b+=EAN_R[+d[i+7]];
 return b+'101';
}
/* يعيد SVG نصاً. النوع تلقائي: EAN-13 للأرقام الصحيحة (13 خانة) وإلا Code128 */
function barcodeSvg(text,{h=54,mod=2,label=true,fs=12}={}){
 text=String(text||'').trim();if(!text)return '';
 let bars=[],x=10,kind='C128',bits=null;
 if(/^\d{12,13}$/.test(text))bits=ean13Bits(text);
 if(bits){kind='EAN13';if(text.length===12)text+=ean13Check(text);
  for(let i=0;i<bits.length;i++){if(bits[i]==='1')bars.push([x+i*mod,mod])}x+=bits.length*mod}
 else{let w;try{w=code128Widths(text)}catch(e){return ''}
  let bar=true;for(const ch of w){const n=+ch*mod;if(bar)bars.push([x,n]);x+=n;bar=!bar}}
 const W=x+10;
 const rects=bars.map(([bx,bw])=>`<rect x="${bx}" y="4" width="${bw}" height="${h}"/>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" class="bcsvg" data-kind="${kind}" viewBox="0 0 ${W} ${h+(label?fs+10:8)}" width="${W}" height="${h+(label?fs+10:8)}" style="max-width:100%;height:auto"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${rects}</g>${label?`<text x="${W/2}" y="${h+fs+6}" font-size="${fs}" text-anchor="middle" font-family="monospace" fill="#000" direction="ltr">${esc(text)}</text>`:''}</svg>`;
}
function genItemBarcode(inputId){
 const el=$('#'+inputId);if(!el)return;
 let n=(DB.meta.barSeq||0)+1;
 while(DB.items.some(i=>i.barcode===('200'+String(n).padStart(9,'0')+ean13Check('200'+String(n).padStart(9,'0')))))n++;
 const d12='200'+String(n).padStart(9,'0');DB.meta.barSeq=n;
 el.value=d12+ean13Check(d12);el.dispatchEvent(new Event('input',{bubbles:true}));commit();
}
/* ===== مسح بالكاميرا (BarcodeDetector) مع بدائل ===== */
async function scanBarcode(cb){
 const hasBD='BarcodeDetector' in window,hasCam=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);
 if(!(hasBD&&hasCam)){
  const v=await promptBox('📷 المسح بالكاميرا غير متاح هنا — اكتب/الصق الباركود أو استخدم قارئ باركود خارجي','','الباركود');
  if(v)cb(String(v).trim());return;
 }
 let stream=null,stop=false;
 const done=(v)=>{stop=true;try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}closeTopModal();if(v)cb(v)};
 modal({title:'📷 مسح باركود',body:`<video id="bc_v" playsinline muted style="width:100%;border-radius:10px;background:#000;max-height:50vh"></video><div class="note">وجّه الكاميرا نحو الباركود</div>`,buttons:[{label:'إلغاء',cls:'btn',fn:()=>{stop=true;try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}}}],onclose:()=>{stop=true;try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}}});
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
  const v=$('#bc_v');v.srcObject=stream;await v.play();
  const det=new BarcodeDetector({formats:['ean_13','ean_8','code_128','code_39','upc_a','upc_e','qr_code']});
  const loop=async()=>{if(stop)return;try{const r=await det.detect(v);if(r&&r[0]&&r[0].rawValue){done(r[0].rawValue);return}}catch(e){}setTimeout(loop,220)};loop();
 }catch(e){done();toast('تعذّر فتح الكاميرا — تحقق من الصلاحيات','err')}
}
const scanBtn=(targetId)=>`<button type="button" class="btn gold sq" title="مسح باركود" onclick="scanBarcode(v=>{const e=document.getElementById('${targetId}');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))})">📷</button>`;
/* ملصقات الباركود للأصناف */
function barcodeSheetDoc(){
 const cells=DB.items.filter(i=>i.barcode).map(i=>`<div style="display:inline-block;width:32%;margin:3px;border:1px dashed #999;padding:4px;text-align:center;font-size:11px;vertical-align:top"><div style="font-weight:700">${esc(i.name)}</div>${barcodeSvg(i.barcode,{h:40,mod:1.6,fs:10})}<div>${num(i.sell)}</div></div>`).join('');
 return{kind:'rep',title:'ملصقات الباركود',sig:false,raw:cells||'<p>لا توجد أصناف بباركود. افتح الصنف واضغط «توليد».</p>',meta:[['التاريخ',today()]]};
}
function docBarcode(d){
 if(!d||!['inv','vch','jrn','exc','quote'].includes(d.kind))return '';
 const m=(d.meta||[]).find(x=>/رقم/.test(x[0]))||(d.stamp?['',String(d.stamp).replace('#','')]:null);if(!m||!m[1])return '';
 const k={inv:'INV',vch:'VCH',jrn:'JRN',exc:'EXC',quote:'QT'}[d.kind];
 const s=barcodeSvg(k+String(m[1]).replace(/[^\x20-\x7e]/g,''),{h:34,mod:1.5,fs:10});
 return s?`<div class="bcbox">${s}</div>`:'';
}
