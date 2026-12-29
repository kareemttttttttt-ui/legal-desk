/* استيراد شيت الأعمال من خانة العملاء (المدير فقط). الجدول المتداول هنا، وباقي الأوراق في master.js. كل صف = ملف، والعميل المتكرر بيتسجل مرة واحدة. مابيمسحش ومابيكتبش فوق بيانات موجودة */
(()=>{
const SHEET='الجدول المتداول';
const text=v=>String(v??'').trim();
const clean=v=>text(v).replace(/\s+/g,' ');
const at=(k,l)=>S[k].f.findIndex(f=>f.split(':')[0]==l);
const get=(k,r,l)=>r.v[at(k,l)]||'';
const fill=(k,r,l,v)=>{const i=at(k,l);if(i>=0&&v!==''&&!r.v[i]){r.v[i]=String(v);return true}return false};
/* أقسام الشيت نفسها. النص التفصيلي بيتحفظ في "عنوان الملف". الترتيب مهم: "تصالح على ... تراخيص" يبقى تصالح */
const CATS=['تصالح','تراخيص','قضايا','شركات','تسجيل شهر عقاري','متنوع'];
const RULES=[['تصالح',/تصالح/],['قضايا',/قضا|قضيه|دعوي|جنح|مستانف|وقف التنفيذ/],['شركات',/شرك/],['تسجيل شهر عقاري',/تسجيل|شهر عقاري/],['تراخيص',/رخص|ترخيص|تراخيص|بيان صلاحيه|تعديلات معماريه|مطابقه|انتظار مركبات/]];
const category=t=>{const n=arNorm(t);return n?(RULES.find(r=>r[1].test(n))||['متنوع'])[0]:''};
function parse(wb){
  for(const sn of [...wb.SheetNames].sort((a,b)=>(b.trim()==SHEET)-(a.trim()==SHEET))){
    const a=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''});
    const h=a.findIndex(r=>r.some(c=>text(c)=='اسم العميل')&&r.some(c=>text(c)=='رقم الملف'));
    if(h<0)continue;
    const head=a[h].map((c,i)=>text(c)||'خانة '+(i+1));
    const table=a.slice(h+1).filter(r=>r.filter(c=>text(c)).length>=2).map(row=>{
      const o={};head.forEach((t,i)=>{let key=t;while(key in o)key+=' 2';o[key]=text(row[i])});
      const vals=Object.entries(o).filter(([,v])=>v!=='');
      /* نفس بصمة الاستيراد القديم عشان السجلات اللي اتستوردت قبل كده ماتتكررش */
      return {o,k:SHEET+'|'+vals.map(e=>e[1]).join('|'),all:vals.map(([t,v])=>t+': '+v).join('\n')};
    });
    return Object.assign(table,{wb});
  }
  throw Error('مش لاقي الجدول: لازم يكون فيه عمود "رقم الملف" وعمود "اسم العميل"');
}
/* بيعدّل على DB؛ المعاينة بتشغّله على نسخة وترجّعها */
function run(rows){
  const res={rows:rows.length,clients:0,files:0,old:0,noName:[],noStatus:[],badId:[],diff:[],noId:0,fixed:0,cats:{},other:[]};
  let n=Date.now()*1000;
  const rec=(k,o={})=>{const r={id:++n,v:S[k].f.map(()=>''),...o};R(k).push(r);return r};
  const trash=window.TRASH?.files||[];
  const done=new Set(R('files').concat(trash).map(r=>r.x&&r.x.k).filter(Boolean));
  const before=[...R('files')],used=new Set(before.filter(f=>rows.some(r=>f.x?.k==r.k)));
  const names=new Map(R('clients').map(c=>[arNorm(c.v[0]),c])),added=new Set(),touched=new Set();
  const num=r=>parseInt(r.o['رقم الملف'])||Infinity;
  for(const{o,k,all}of [...rows].sort((a,b)=>num(a)-num(b)||0)){
    const no=o['رقم الملف']||'',service=o['الخدمة المطلوبة']||'',cat=category(service);
    if(done.has(k)){
      res.old++;
      /* ملف اتستورد قبل كده ونوعه لسه نص الشيت: نحطه في قسمه */
      const f=before.find(x=>x.x?.k==k),i=at('files','نوع الملف');
      if(f&&cat&&f.v[i]==service&&service!=cat){f.v[i]=cat;fill('files',f,'عنوان الملف',service);res.fixed++}
      continue;
    }
    let nm=clean(o['اسم العميل']);
    if(!nm){nm='بدون اسم — ملف '+(no||'?');res.noName.push(no||'؟')}
    let f=no&&before.find(x=>!used.has(x)&&String(x.fno)==no&&arNorm(name(get('files',x,'العميل')))==arNorm(nm));
    let c=f?R('clients').find(x=>x.id==get('files',f,'العميل')):names.get(arNorm(nm));
    if(!c){c=rec('clients');c.v[0]=nm;names.set(arNorm(nm),c);added.add(c);res.clients++}
    const nid=o['الرقم القومي']||'';
    if(nid){
      const have=get('clients',c,'الرقم القومي');
      if(!have)fill('clients',c,'الرقم القومي',nid);
      else if(added.has(c)&&!have.split(' / ').includes(nid))c.v[at('clients','الرقم القومي')]=have+' / '+nid;
      if(!/^\d{14}$/.test(nid))res.badId.push(nm+' (ملف '+no+')');
    }
    const st=o['حالة الملف']||'',status=st.startsWith('متداول')?'متداول (فعلي)':st;
    if(!status)res.noStatus.push(no||nm);
    if(f){
      used.add(f);res.old++;
      const now=get('files',f,'المتابعة');if(now&&now!=all)res.diff.push(no);
    }else{f=rec('files',{fno:no,x:{k}});done.add(k);res.files++}
    fill('files',f,'العميل',c.id);
    if(fill('files',f,'نوع الملف',cat)){res.cats[cat]=(res.cats[cat]||0)+1;if(cat=='متنوع')res.other.push(no||nm)}
    fill('files',f,'عنوان الملف',service);
    fill('files',f,'الجهة أو الحي',o['الجهة']||'');
    fill('files',f,'رقم المعاملة أو التظلم',o[Object.keys(o).find(t=>t.startsWith('رقم المعاملة'))]||'');
    fill('files',f,'عنوان المخالفة',o['عنوان المخالفة']||'');
    fill('files',f,'المتابعة',all);
    fill('files',f,'الحالة',status);
    if(added.has(c))touched.add(c);
  }
  /* ملخص ملفات العميل الجديد في خانة الملاحظات */
  for(const c of touched)fill('clients',c,'ملاحظات',R('files').filter(f=>get('files',f,'العميل')==c.id)
    .map(f=>['ملف '+(f.fno||'—'),clean(get('files',f,'نوع الملف')),clean(get('files',f,'الجهة أو الحي')),get('files',f,'الحالة')].filter(Boolean).join(' — ')).join('\n'));
  /* باقي أوراق الشيت (توكيلات، جلسات، مهام، حركة المستندات) */
  const more=__master(rows.wb),clientsNow=more.add.clients;
  res.clients+=clientsNow;res.files+=more.add.files;res.more=more.add;res.updated=more.updated;
  res.bad=more.bad.filter(x=>!x.startsWith('ورقة ناقصة'));res.missing=more.bad.filter(x=>x.startsWith('ورقة ناقصة'));res.diff=[];
  /* من غير حالة السجل مابيظهرش في أي تبويب، فنحدد حالة للي جاي من الشيت ولسه فاضي */
  const statusFor={poa:()=>'يحتاج مراجعة',
    orig:r=>/حالة المستند: تم (إ|ا)عادته/.test(get('orig',r,'الوصف'))?'داخل المكتب':'يحتاج مراجعة',
    tasks:r=>{const t=get('tasks',r,'ما تم');return /(^|\n)ما تم في العمل: *\S/.test(t)?'مكتملة':/(^|\n)موضوع العمل: /.test(t)?'قيد التنفيذ':'جديدة'}};
  res.status=0;
  for(const k in statusFor)for(const r of R(k))if(r.x?.k&&fill(k,r,'الحالة',statusFor[k](r)))res.status++;
  /* سجلات اتستوردت قبل كده من غير تاريخ لأنه كان مكتوب كنص */
  for(const[k,field,from,title]of [['sessions','تاريخ الجلسة','المطلوب قبل الجلسة','التاريخ'],['orig','تاريخ الاستلام','الوصف','تاريخ الاستلام']])
    for(const r of R(k)){
      if(!r.x?.k||get(k,r,field))continue;
      const line=get(k,r,from).match(new RegExp('(?:^|\\n)'+title+': *([^\\n]*(?:\\n[^:\\n]*(?=\\n|$))?)'))?.[1]||'';
      const iso=line.match(/20\d\d-\d\d-\d\d/),m=line.match(/(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(20\d\d)/);
      if(fill(k,r,field,iso?iso[0]:m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''))res.status++;
    }
  /* العميل اللي كل ملفاته محفوظة يروح "حفظ العملاء". autoArch: لو رجّعته بإيدك مايتحفظش تاني */
  res.archived=0;
  for(const c of R('clients')){
    const mine=R('files').filter(f=>get('files',f,'العميل')==c.id);
    if(!c.arch&&!c.autoArch&&mine.some(f=>f.x?.k)&&mine.every(f=>get('files',f,'الحالة')=='محفوظ')){c.arch=day(0);c.autoArch=1;res.archived++}
  }
  res.noId=[...added].filter(c=>!get('clients',c,'الرقم القومي')).length;
  return res;
}
const list=(t,a)=>a.length?`<p>⚠️ ${t} (${a.length}): ${esc([...new Set(a)].join('، '))}</p>`:'';
const report=p=>`<p>صفوف الجدول: <b>${p.rows}</b><br>عملاء جداد: <b>${p.clients}</b><br>ملفات جديدة: <b>${p.files}</b><br>ملفات موجودة قبل كده: ${p.old}<br>توكيلات: <b>${p.more.poa}</b><br>جلسات: <b>${p.more.sessions}</b><br>مهام: <b>${p.more.tasks}</b><br>أصول مستندات: <b>${p.more.orig}</b>${p.updated?'<br>ملفات متابعتها هتتحدث: <b>'+p.updated+'</b>':''}${p.fixed?'<br>ملفات هيتظبط تصنيفها: <b>'+p.fixed+'</b>':''}<br>هينزلوا حفظ العملاء: <b>${p.archived}</b>${p.status?'<br>سجلات هتتحدد حالتها: <b>'+p.status+'</b>':''}<br>عملاء من غير رقم قومي في الشيت: ${p.noId}</p>`
  +(p.files?'<p>'+CATS.map(c=>c+': <b>'+(p.cats[c]||0)+'</b>').join('<br>')+'</p>':'')+list('متنوع (راجع تصنيفها)، أرقام الملفات',p.other)+list('صفوف من غير اسم عميل، أرقام ملفاتها',p.noName)+list('من غير حالة، أرقام الملفات',p.noStatus)+list('الرقم القومي محتاج مراجعة',p.badId)+list('للمراجعة',p.bad)+list('أوراق مش موجودة في الملف',p.missing);
let state=null;
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='clients'||!window.ME||ME.role!='admin')return;
  const box=document.createElement('details');box.className='c';box.open=!!state;
  box.innerHTML='<summary>📥 استيراد شيت الأعمال</summary><label>اختار ملف الإكسل<input type="file" accept=".xlsx,.xls"></label><div></div>';
  const out=box.querySelector('div');
  const show=()=>{
    if(!state)return;
    if(state.error){out.textContent=state.error;return}
    const keep=JSON.stringify(DB);let p;try{p=run(state.rows)}finally{DB=JSON.parse(keep)}
    out.innerHTML=report(p)+(p.files||p.clients||p.fixed||p.updated||p.status||p.archived||Object.values(p.more).some(Boolean)?'<button class="p">حفظ في البرنامج</button>':'<p>مفيش حاجة جديدة تتضاف.</p>');
    const b=out.querySelector('button');
    if(b)b.onclick=()=>{b.disabled=true;const r=run(state.rows);state=null;cloudSync();
      const missing=CATS.filter(c=>!fileTypes().includes(c));if(missing.length)saveTypes([...fileTypes(),...missing]);draw();alert('اتبعت للحفظ: '+r.clients+' عميل و'+r.files+' ملف وباقي بيانات الشيت. سيب الصفحة مفتوحة لحد ما تظهر رسالة تم الحفظ.')};
  };
  box.querySelector('input').onchange=async e=>{
    try{state={rows:parse(XLSX.read(await e.target.files[0].arrayBuffer(),{type:'array'}))}}
    catch(x){state={error:x.message}}
    show();
  };
  const h=$('a').querySelector(':scope>header');h?h.after(box):$('a').prepend(box);show();
};
window.__cimp={parse,run};
/* حساب العميل: نخفي أدوات حسابات المكتب كلها */
const beforeAcc=draw;
draw=function(){
  beforeAcc();
  if(hist.at(-1)!='money'||!client)return;
  for(const e of [...$('a').querySelectorAll('button,.c')])
    if(/مصروفات الملفات|مصروفات المكتب|عهدة الموظفين|استيراد مصروفات|حركة المكتب/.test(e.textContent)&&(e.tagName=='BUTTON'||e.querySelector('input[type=file]')||e.textContent.trim().startsWith('💼 حركة المكتب')))e.remove();
};
/* فلتر التصنيف في خانة الملفات */
let pick='';
const before_=draw;
draw=function(){
  before_();
  if(hist.at(-1)!='files')return;
  const a=$('a'),types=new Map(R('files').map(f=>[String(f.id),get('files',f,'نوع الملف')]));
  const cards=[...a.querySelectorAll('.c[onclick^="openRec(\'files\'"]')].map(e=>[e,types.get(e.getAttribute('onclick').match(/\d+/)[0])||'']);
  const all=[...new Set([...CATS,...cards.map(c=>c[1])])].filter(t=>t&&cards.some(c=>c[1]==t));
  if(!all.length)return;
  if(!all.includes(pick))pick='';
  const box=document.createElement('label');box.textContent='التصنيف';
  const sel=document.createElement('select');
  sel.innerHTML=[['','الكل ('+cards.length+')'],...all.map(t=>[t,t+' ('+cards.filter(c=>c[1]==t).length+')'])].map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');
  sel.value=pick;
  const show=()=>{pick=sel.value;cards.forEach(([e,t])=>e.hidden=!!pick&&t!=pick)};
  sel.onchange=show;box.append(sel);
  const h=a.querySelector('.t')||a.querySelector(':scope>header');h?h.after(box):a.prepend(box);show();
};
})();
