/* فتح ملف تلقائي للعميل الجديد، أرشيف الأصول في صفحة العميل، وطباعة موحدة باللوجو */
(()=>{
const oldSay=say;
const canFile=()=>typeof allowed!='function'||allowed('files','add');
const allFiles=()=>R('files').concat(window.TRASH?.files||[]);
const nextNo=()=>String(Math.max(0,...allFiles().map(f=>parseInt(f.fno)||0))+1);
say=function(){
  if(hist.at(-1)!='clients+'||edit)return oldSay();
  const ids=new Set(R('clients').map(r=>r.id)),typed=$('newfno')?.value.trim();
  if(typed&&allFiles().some(f=>f.fno==typed)&&!confirm('رقم الملف '+typed+' مستخدم قبل كده. تكمل بنفس الرقم؟'))return;
  oldSay();
  const c=R('clients').find(r=>!ids.has(r.id));
  if(!c||!canFile())return;
  const v=S.files.f.map(f=>{const l=f.split(':')[0];return l=='العميل'?String(c.id):l=='عنوان الملف'?'ملف '+c.v[0]:l=='تاريخ الفتح'?day(0):l=='الحالة'?ST[0]:''});
  const fno=typed||nextNo();
  R('files').push({id:Date.now()+1,v,fno});cloudSync();draw();
};
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)=='clients+'&&!edit&&canFile()&&!$('newfno')){const b=$('a').querySelector('button[onclick="say()"]');b?.insertAdjacentHTML('beforebegin',`<label>رقم الملف (تلقائي، وتقدر تغيّره)<input id="newfno" value="${nextNo()}"></label>`)}
  if(hist.at(-1)=='orig+'&&client&&!edit){const i=S.orig.f.findIndex(f=>isC(f.split(':')[0])),e=$('a').querySelector(`[data-i="${i}"]`);if(e&&e.value!=client){e.value=client;e.dispatchEvent(new Event('change',{bubbles:true}))}}
  if(hist.at(-1)!='file'||!client||(typeof allowed=='function'&&!allowed('orig','view')))return;
  const ci=S.orig.f.findIndex(f=>isC(f.split(':')[0])),list=R('orig').filter(r=>r.v[ci]==client);
  const box=document.createElement('div');
  box.innerHTML='<h3>🗃️ أرشيف أصول المستندات</h3>'+
    (typeof allowed!='function'||allowed('orig','add')?'<button class="p" onclick="go(\'orig+\')">+ أرشفة أصل</button>':'')+
    (list.map(r=>`<small>${r.fno?'تبع ملف رقم '+esc(r.fno):'من غير رقم ملف'}</small>`+card('orig',r)).join('')||'<div class="c">لسه مفيش أصول للعميل ده.</div>');
  $('a').append(box);
};
const oldPrint=printText;printText=(title,text)=>window.printDoc?printDoc(title,text):oldPrint(title,text);
document.head.insertAdjacentHTML('beforeend',`<style>@media print{@page{size:A4;margin:14mm}
body.pr #rep{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body.pr #rep th{background:#101B2D;color:#fff}
body.pr #rep tr:nth-child(even) td{background:#f6f2e8}
body.pr #rep tr{break-inside:avoid}
body.pr #rep .sig{margin-top:32px;text-align:left;break-inside:avoid}}</style>`);
})();

/* التقرير: من أول تعامل لحد النهارده تلقائي، ونسخة Word قابلة للتعديل */
(()=>{
const base=report;
report=fin=>{
  Q.from='';Q.to='9999-12-31';
  const lines=base(fin).split('\n');lines[1]='من أول تعامل مع المكتب حتى '+day(0);
  let out=lines.join('\n');
  const mineR=k=>R(k).filter(r=>val(k,r,'العميل')==Q.c||val(k,r,'الموكل')==Q.c);
  const sec=(t,a)=>`\n${t}:\n${a.length?a.map(x=>'- '+x).join('\n'):'- لا يوجد'}\n`;
  if(!fin)out+=sec('ملفات العميل',mineR('files').map(r=>[r.fno,val('files',r,'نوع الملف'),val('files',r,'عنوان الملف'),val('files',r,'الحالة')].map(v=>v||'—').join(' | ')))
    +sec('أصول المستندات',mineR('orig').map(r=>[r.v[0],val('orig',r,'الحالة'),r.fno?'ملف '+r.fno:''].map(v=>v||'—').join(' | ')));
  return out;
};
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
async function word(){
  try{
    if(!window.docx)await script('docx.js');
    const D=window.docx,navy='101B2D',gold='B99A5B';
    const P=(t,o={})=>new D.Paragraph({bidirectional:true,alignment:o.align,spacing:{after:120},heading:o.heading,children:[new D.TextRun({text:t,rightToLeft:true,bold:o.bold,size:o.size||24,color:o.color,font:'Arial'})]});
    const table=rows=>{const n=Math.max(...rows.map(r=>r.length));return new D.Table({visuallyRightToLeft:true,width:{size:100,type:'pct'},rows:rows.map(r=>new D.TableRow({children:r.map((c,i)=>new D.TableCell({columnSpan:i==r.length-1?n-r.length+1:1,margins:{left:100,right:100,top:60},children:[P(c,{size:21})]}))}))})};
    const lines=Q.text.split('\n'),body=[];let rows=[];
    const flush=()=>{if(rows.length){body.push(table(rows));rows=[]}};
    for(let l of lines.slice(2)){
      l=l.trim();if(!l){continue}
      if(l.endsWith(':')&&!l.startsWith('- ')){flush();body.push(P(l.slice(0,-1),{bold:true,size:28,color:navy,heading:D.HeadingLevel.HEADING_2}))}
      else if(l.includes(' | '))rows.push(l.replace(/^- /,'').split(' | '));
      else{flush();body.push(P(l.replace(/^- /,'• ')))}
    }
    flush();
    const top=[];
    try{const res=await fetch('logo.png');if(res.ok)top.push(new D.Paragraph({alignment:'center',children:[new D.ImageRun({type:'png',data:await res.arrayBuffer(),transformation:{width:100,height:100}})]}))}catch(e){}
    const office=localStorage.getItem('office')||'مؤسسة جي بي إس للاستشارات القانونية';
    const doc=new D.Document({sections:[{children:[...top,
      P(office,{bold:true,size:30,color:navy,align:'center'}),P('info@gps-lawyers.com',{size:20,align:'center'}),
      P(lines[0],{bold:true,size:32,color:gold,align:'center'}),P(lines[1]||'',{size:21,align:'center'}),
      ...body,P('التوقيع والختم: ........................'),P('مستند خاص وسري',{size:18,align:'center'})]}]});
    const a=document.createElement('a');a.href=URL.createObjectURL(await D.Packer.toBlob(doc));
    a.download=(lines[0]||'تقرير').replace(/[\\/:*?"<>|]/g,'-')+'.docx';a.click();
  }catch(e){console.error(e);alert('ملف Word ماتعملش: '+e.message)}
}
const prev=draw;
draw=function(){
  if(hist.at(-1)=='reports'&&Q.c&&!Q.text.startsWith('تقرير '+(tab==1?'مالي':'فني')))Q.text=report(tab==1);
  prev();
  if(hist.at(-1)!='reports')return;
  const a=$('a');
  a.querySelectorAll('input[type="date"]').forEach(e=>e.closest('label').style.display='none');
  a.querySelectorAll('button[onclick*="Q.from"]').forEach(e=>e.style.display='none');
  const sel=a.querySelector('select[onchange*="Q.c"]');
  if(sel)sel.onchange=()=>{Q.c=sel.value;Q.text=Q.c?report(tab==1):'';draw()};
  if(Q.text&&(typeof allowed!='function'||allowed('reports','download'))){
    const b=document.createElement('button');b.className='p';b.textContent='📄 تنزيل Word للتعديل';b.onclick=word;
    a.querySelector('textarea')?.after(b);
  }
};
})();

/* تقرير العميل المختصر (المفيد بس)، والمفصل للمكتب */
(()=>{
const full=report;let brief=true;
report=fin=>{
  const all=full(fin);if(!brief)return all;
  const of=k=>R(k).filter(r=>val(k,r,'العميل')==Q.c||val(k,r,'الموكل')==Q.c);
  let out=all.split('\n').slice(0,2).join('\n')+'\n';
  const sec=(t,a)=>{if(a.length)out+=`\n${t}:\n${a.map(x=>'- '+x).join('\n')}\n`};
  const join=a=>a.filter(Boolean).join(' | ');
  if(fin)sec('الإجمالي الحالي',balanceLines(balance(Q.c),true).filter(([l,v])=>parseFloat(String(v).replace(/,/g,''))!=0).map(([l,v])=>l+': '+v));
  else{
    sec('حالة الملفات',of('files').map(r=>join([r.fno?'ملف '+r.fno:'',val('files',r,'نوع الملف')||val('files',r,'عنوان الملف'),val('files',r,'الحالة')])));
    sec('ما تم',[...of('sessions').filter(r=>val('sessions',r,'القرار')).map(r=>join([val('sessions',r,'تاريخ الجلسة'),val('sessions',r,'القرار')])),...of('tasks').filter(r=>val('tasks',r,'الحالة')=='مكتملة').map(r=>join([r.v[0],val('tasks',r,'ما تم')]))]);
    sec('الخطوة القادمة',of('sessions').filter(r=>val('sessions',r,'تاريخ الجلسة')>day(0)).map(r=>join(['جلسة '+val('sessions',r,'تاريخ الجلسة'),val('sessions',r,'المطلوب قبل الجلسة')])));
    sec('المطلوب من حضرتك',of('docs').filter(r=>val('docs',r,'حالة الورقة')=='ناقص').map(r=>r.v[0]));
  }
  return out;
};
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='reports')return;
  const sel=$('a').querySelector('select[onchange*="Q.c"]');if(!sel)return;
  const box=document.createElement('div');
  for(const [v,t] of [[true,'مختصر للعميل'],[false,'مفصل ليا']]){
    const b=document.createElement('button');b.textContent=(brief==v?'✅ ':'')+t;
    b.onclick=()=>{brief=v;Q.text=Q.c?report(tab==1):'';draw()};box.append(b);
  }
  sel.closest('label').after(box);
};
})();

/* توحيد الكتابة العربي في البحث: أ/إ/آ = ا، ة = ه، ى = ي، والأرقام العربي = إنجليزي */
window.arNorm=s=>String(s??'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ْـ]/g,'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\s+/g,' ').trim().toLowerCase();

(()=>{
/* تحذير العميل المتكرر */
const oldSay=say;
say=function(){
  if(hist.at(-1)=='clients+'&&!edit){
    const n=arNorm($('a').querySelector('[data-i="0"]')?.value);
    const old=n&&R('clients').find(c=>arNorm(c.v[0])==n);
    if(old&&!confirm('فيه عميل متسجل بنفس الاسم: '+old.v[0]+(old.arch?' (في الحفظ)':'')+'\nتسجله تاني برضو؟'))return;
  }
  oldSay();
};
const prev=draw;
draw=function(){
  prev();
  const k=hist.at(-1),a=$('a');
  if(k=='clients'){const q=a.querySelector('input[placeholder="بحث عن عميل"]');
    if(q)q.oninput=()=>a.querySelectorAll('.c[onclick]').forEach(c=>c.hidden=!arNorm(c.textContent).includes(arNorm(q.value)))}
  /* الملفات اللي من غير حالة (أو حالتها مش في القايمة) تظهر بدل ما تختفي */
  if(k=='files'){
    const gone=new Set(R('clients').filter(c=>c.arch).map(c=>String(c.id)));
    const lost=R('files').filter(f=>!S.files.tabs.includes(val('files',f,'الحالة'))&&(client?val('files',f,'العميل')==client:!gone.has(String(val('files',f,'العميل')))));
    if(lost.length){const box=document.createElement('div');box.innerHTML='<h3>⚠️ ملفات من غير حالة ('+lost.length+')</h3><div class="c">افتح الملف واختار حالته.</div>'+lost.map(f=>card('files',f)).join('');a.append(box)}
  }
};
})();
