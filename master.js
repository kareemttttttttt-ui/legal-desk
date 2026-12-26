/* استيراد "شيت الأعمال" (المدير فقط). الملف بيتقري من الجهاز ومابيترفعش على GitHub */
(()=>{
const norm=s=>String(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
const date=v=>typeof v=='number'&&v>30000&&v<60000?new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10):'';
let n=0;
function run(wb){
  const add={},K=['clients','files','poa','sessions','tasks','orig'];K.forEach(k=>add[k]=0);let bad=[];
  const done=new Set(K.flatMap(k=>R(k).concat(window.TRASH?.[k]||[])).map(r=>r.x&&r.x.k));
  const set=(k,r,l,v)=>{const i=S[k].f.findIndex(f=>f.split(':')[0]==l);if(i>=0&&v!==''&&!r.v[i])r.v[i]=String(v)};
  const rec=(k,o={})=>{const r={id:++n,v:S[k].f.map(()=>''),...o};R(k).push(r);add[k]++;return r};
  const names=new Map(R('clients').map(c=>[norm(c.v[0]),c]));
  const client=nm=>{nm=String(nm).trim();if(!nm)return null;let c=names.get(norm(nm));if(!c){c=rec('clients');c.v[0]=nm;names.set(norm(nm),c)}return c};
  const find=t=>{t=' '+norm(t)+' ';let best=null;for(const[k,c]of names)if(k.length>5&&t.includes(' '+k+' ')&&(!best||k.length>norm(best.v[0]).length))best=c;return best};
  function each(sheet,must,fn){
    const nm=wb.SheetNames.find(x=>x.trim()==sheet);if(!nm)return bad.push('ورقة ناقصة: '+sheet);
    const a=XLSX.utils.sheet_to_json(wb.Sheets[nm],{header:1,raw:true,defval:''});
    const h=a.findIndex(r=>r.some(c=>String(c).trim()==must));if(h<0)return bad.push('عناوين مش مفهومة: '+sheet);
    const head=a[h].map((c,i)=>String(c).trim()||'خانة '+(i+1));
    for(const row of a.slice(h+1)){
      if(row.filter(c=>String(c).trim()).length<2)continue;
      const o={};head.forEach((t,i)=>{let key=t;while(key in o)key+=' 2';o[key]=String(row[i]??'').trim();o['#'+key]=row[i]});
      const vals=Object.entries(o).filter(([t,v])=>t[0]!='#'&&v!=='');
      const x={k:sheet+'|'+vals.map(e=>e[1]).join('|')};if(done.has(x.k))continue;done.add(x.k);
      fn(o,x,vals.map(([t,v])=>t+': '+(/تاريخ/.test(t)&&date(o['#'+t])||v)).join('\n'));
    }
  }
  each('الجدول المتداول','اسم العميل',(o,x,all)=>{
    if(!o['اسم العميل'])return;
    const no=o['رقم الملف'];let f=no&&R('files').find(r=>String(r.fno)==no),c=f&&R('clients').find(r=>r.id==val('files',f,'العميل'));
    if(c&&norm(c.v[0])!=norm(o['اسم العميل']))bad.push('ملف '+no+': '+c.v[0]+' / '+o['اسم العميل']);
    if(!c)c=client(o['اسم العميل']);
    set('clients',c,'الرقم القومي',o['الرقم القومي']);
    if(!f)f=rec('files',{fno:no});f.x=x;
    set('files',f,'العميل',c.id);set('files',f,'نوع الملف',o['الخدمة المطلوبة']);set('files',f,'عنوان الملف',o['الخدمة المطلوبة']);
    set('files',f,'الجهة أو الحي',o['الجهة']);set('files',f,'رقم المعاملة أو التظلم',o[Object.keys(o).find(t=>t.startsWith('رقم المعاملة'))]||'');
    set('files',f,'عنوان المخالفة',o['عنوان المخالفة']);set('files',f,'المتابعة',all);
    const st=o['حالة الملف'];set('files',f,'الحالة',st.startsWith('متداول')?'متداول (فعلي)':st);
  });
  each('التوكيلات والملفات','الاسم',(o,x,all)=>{
    const c=client(o['الاسم']);if(!c)return;const r=rec('poa',{x});
    set('poa',r,'الموكل',c.id);set('poa',r,'رقم التوكيل',o['بيانات التوكيل']||o['رقم التوكيل']);set('poa',r,'مكان حفظ الأصل',o['رقم الحفظ']);set('poa',r,'الملفات المرتبطة',o['رقم الملف']);set('poa',r,'الصلاحيات',all);
  });
  each('الجلسات','بيانات الدعوى',(o,x,all)=>{
    const d=date(o['#التاريخ']);if(!d&&!o['بيانات الدعوى'])return;const r=rec('sessions',{x}),c=find(o['أطراف الدعوى']||'');
    if(c)set('sessions',r,'العميل',c.id);set('sessions',r,'رقم القضية',o['بيانات الدعوى']);set('sessions',r,'تاريخ الجلسة',d);set('sessions',r,'الموضوع',o['أطراف الدعوى']);set('sessions',r,'القرار',o['القرار']);set('sessions',r,'المطلوب قبل الجلسة',all);
  });
  let last='';
  const task=(o,x,all,title,who,emp,place,d)=>{const r=rec('tasks',{x}),c=find(who);set('tasks',r,'المهمة',title||place);if(c)set('tasks',r,'العميل',c.id);set('tasks',r,'الموظف',emp);set('tasks',r,'مكان العمل',place);set('tasks',r,'تاريخ التسليم',d);set('tasks',r,'ما تم',all)};
  each('مقترح توزيع العمل','المطلوب',(o,x,all)=>{last=date(o['#التاريخ'])||last;task(o,x,all+(last?'\nتاريخ اليوم: '+last:''),o['المطلوب'],o['العميل'],o['المحامي'],o['مكان العمل'],last)});
  each('الأعمال الإدارية','موضوع العمل',(o,x,all)=>task(o,x,all,'أعمال إدارية: '+o['مكان العمل'],o['موضوع العمل'],'',o['مكان العمل'],''));
  each('حركة الملفات والتوكيلات','نوع المستند',(o,x,all)=>{
    const c=client(o['اسم العميل']);if(!c)return;const r=rec('orig',{x});
    set('orig',r,'العميل',c.id);set('orig',r,'اسم المستند',o['نوع المستند']+' '+o['الرقم']);set('orig',r,'الوصف',all);set('orig',r,'تاريخ الاستلام',date(o['#تاريخ الاستلام']));set('orig',r,'من استلمه',o['المستلم']);
  });
  return {add,bad};
}
const T={clients:'العملاء',files:'الملفات',poa:'التوكيلات',sessions:'الجلسات',tasks:'المهام',orig:'أصول المستندات'};
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='home'||!window.ME||ME.role!='admin')return;
  const box=document.createElement('div');box.className='c';
  box.innerHTML='<label>📥 استيراد شيت الأعمال<input type="file" accept=".xlsx"></label><div></div>';
  const out=box.lastChild;
  box.querySelector('input').onchange=async e=>{
    try{
      const wb=XLSX.read(await e.target.files[0].arrayBuffer(),{type:'array'});
      /* معاينة على نسخة مؤقتة من البيانات */
      const keep=JSON.stringify(DB);n=Date.now()*1000;const p=run(wb);DB=JSON.parse(keep);
      out.innerHTML=`<p>${Object.keys(T).map(k=>T[k]+': <b>'+p.add[k]+'</b>').join('<br>')}</p>${p.bad.length?'<p>⚠️ '+p.bad.map(esc).join('<br>')+'</p>':''}<button class="p">حفظ في البرنامج</button>`;
      out.querySelector('button').onclick=()=>{n=Date.now()*1000;run(wb);cloudSync();draw();alert('اتبعت للحفظ. سيب الصفحة مفتوحة دقيقتين.')};
    }catch(x){out.textContent=x.message}
  };
  $('a').prepend(box);
};
window.__master=run;
})();
