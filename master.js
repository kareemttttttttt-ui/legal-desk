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

/* عرض الملف بشكل منسق (عرض بس، البيانات المحفوظة مابتتغيرش) */
(()=>{
const css=document.createElement('style');css.textContent=`
.fv h4{margin:0 0 10px;font-size:18px;color:#B08A34;border-bottom:1px solid var(--line);padding-bottom:8px}
.fv dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px;margin:0}
.fv dl div{border:1px solid var(--line);border-radius:10px;padding:6px 10px}
.fv dt{font-size:12px;opacity:.7}.fv dd{margin:0;font-weight:700;overflow-wrap:anywhere}
.fv .st{border-right:3px solid #C9A45C;padding:4px 12px;margin:10px 0;line-height:1.9;white-space:pre-wrap}
.fv .st b{display:block;color:#B08A34;font-size:13px}
.fv summary{cursor:pointer;margin-top:12px;font-weight:800;padding:8px 0}`;
document.head.append(css);
const step=e=>`<div class="st"><b>${esc(e.n)} • ${esc(e.d||'بدون تاريخ')}</b>${esc(e.t)}</div>`;
function parse(text){
  let status='';text=String(text).replace(/\n\s*حالة الملف\s*:\s*([^\n]*)\s*$/,(m,s)=>{status=s;return''});
  const p=text.split(/(?:^|\s)([0-9٠-٩]{1,3})\s*\/\s*بتاريخ\s*/),steps=[];
  for(let i=1;i<p.length;i+=2){const m=p[i+1].match(/^\(?\s*([0-9٠-٩]{1,4}\/[0-9٠-٩]{1,2}\/[0-9٠-٩]{1,4}|غير مدون)?\s*\)?\s*([\s\S]*)$/);
    steps.push({n:p[i],d:m[1],t:m[2].trim()})}
  const info=[];for(const line of p[0].split('\n')){const m=line.match(/^([^:\n]{2,40}):\s*(.*)$/);
    if(m)info.push([m[1].trim(),m[2].trim()]);else if(line.trim()){if(info.length)info.at(-1)[1]+=' '+line.trim();else info.push(['ملاحظات',line.trim()])}}
  return {info,steps,status};
}
const old=card;
card=function(k,r){
  if(k!='files')return old(k,r);
  let notes='';const rows=[];
  S.files.f.forEach((f,i)=>{const l=f.split(':')[0],v=r.v[i];if(!v)return;if(l=='المتابعة')notes=v;else if(l!='العميل')rows.push([l,v])});
  const {info,steps,status}=parse(notes),seen=new Set(rows.map(x=>String(x[1]).trim()));
  if(r.fno)rows.unshift(['رقم الملف',r.fno]);seen.add(String(r.fno));
  for(const[l,v]of info)if(v&&!seen.has(v)&&!/المتابعة|اسم العميل|رقم الملف$|الخدمة المطلوبة/.test(l)){seen.add(v);rows.push([l,v])}
  if(status&&!rows.some(x=>x[0]=='الحالة'))rows.push(['الحالة',status]);
  const title=[name(r.v[0]),r.v[2]||r.v[1],r.fno?'ملف رقم '+r.fno:''].filter(Boolean).join(' — ');
  const last=steps.at(-1);
  return `<div class="c fv" onclick="openRec('files',${r.id})"><h4>${esc(title)}</h4><dl>${rows.map(([l,v])=>`<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${last?`<h3>آخر إجراء</h3>${step(last)}<details onclick="event.stopPropagation()"><summary>📋 سجل المتابعة كامل (${steps.length})</summary>${[...steps].reverse().map(step).join('')}</details>`:''}</div>`;
};
})();

/* أي قايمة طويلة (زي العملاء) تفتح بخانة بحث */
(()=>{
const norm=s=>String(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
let pop=null,off=null;
const close=()=>{if(!pop)return;pop.remove();pop=null;off.abort()};
function open(s){
  close();off=new AbortController();const r=s.getBoundingClientRect();
  const h=Math.min(380,Math.max(innerHeight-r.bottom,r.top)-8),up=innerHeight-r.bottom<r.top&&innerHeight-r.bottom<300;
  pop=document.createElement('div');
  pop.style.cssText=`position:fixed;z-index:99;left:${r.left}px;width:${r.width}px;${up?'bottom:'+(innerHeight-r.top+4):'top:'+(r.bottom+4)}px;max-height:${h}px;display:flex;flex-direction:column;background:var(--bg);border:2px solid #C9A45C;border-radius:12px;padding:8px`;
  pop.innerHTML='<input placeholder="🔍 اكتب للبحث" style="margin:0 0 6px;flex:none"><div style="overflow:auto"></div>';
  const q=pop.firstChild,list=pop.lastChild;
  const pick=o=>{s.value=o.value;close();s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))};
  const found=()=>[...s.options].filter(o=>!o.disabled&&norm(o.text).includes(norm(q.value)));
  const show=()=>{list.textContent='';for(const o of found()){const d=document.createElement('div');d.textContent=o.text;
    d.style.cssText='padding:9px 10px;cursor:pointer;border-bottom:1px solid var(--line)'+(o.selected?';color:#B08A34;font-weight:800':'');
    d.onclick=()=>pick(o);list.append(d)}if(!list.firstChild)list.textContent='مفيش نتيجة'};
  q.oninput=show;q.onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();const o=found()[0];if(o)pick(o)}if(e.key=='Escape')close()};
  document.body.append(pop);show();q.focus();
  addEventListener('mousedown',e=>{if(!pop.contains(e.target)&&e.target!=s)close()},{signal:off.signal});
  addEventListener('scroll',e=>{if(!pop.contains(e.target))close()},{capture:true,signal:off.signal});
}
document.addEventListener('mousedown',e=>{const s=e.target.closest?.('select');if(!s||s.multiple||s.disabled||s.options.length<12)return;e.preventDefault();pop?close():open(s)},true);
})();

/* مسح كل الحسابات مرة واحدة (للمدير)، بيروح سلة المحذوفات ويتسترجع */
(()=>{
const trash=()=>((window.TRASH||(window.TRASH={})).money||(window.TRASH.money=[]));
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='money'||!window.ME||ME.role!='admin')return;
  const box=document.createElement('div');box.className='c';
  const n=R('money').length,back=trash().filter(r=>r.bulk);
  const btn=(text,fn)=>{const b=document.createElement('button');b.className='p';b.textContent=text;b.onclick=fn;box.append(b)};
  if(n)btn('🗑️ مسح كل الحسابات ('+n+')',()=>{
    if((prompt('هيتمسح '+R('money').length+' بند من الحسابات. للتأكيد اكتب: مسح')||'').trim()!='مسح')return;
    const all=[...R('money')];
    all.forEach(r=>{r.del=new Date().toLocaleString('ar-EG');r.bulk=1;if(r.x)r.x={...r.x,k:'del|'+r.x.k}});
    cloudSync();DB.money=[];trash().push(...all);draw();
  });
  if(back.length)btn('↩️ استرجاع اللي اتمسح ('+back.length+')',()=>{
    if(!confirm('استرجاع '+back.length+' بند؟'))return;
    back.forEach(r=>{delete r.del;delete r.bulk;if(r.x)r.x={...r.x,k:String(r.x.k).replace(/^(del\|)+/,'')};R('money').push(r)});
    cloudSync();window.TRASH.money=trash().filter(r=>!back.includes(r));draw();
  });
  if(box.firstChild)$('a').append(box);
};
})();
