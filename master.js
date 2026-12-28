/* خانات إضافية يضيفها المدير بنفسه من غير برمجة */
const XF=(()=>{
const names={},drafts={},subs=new Set();
const ref=k=>firebase.firestore().collection('settings').doc('xf_'+k);
function mount(k,before){
  const d=drafts[k]||(drafts[k]={}),el=document.createElement('div');before.before(el);
  const save=list=>{names[k]=list;ref(k).set({xf:list}).catch(()=>alert('لم يتم حفظ الخانة'));draw()};
  const draw=()=>{const admin=window.ME?.role=='admin';el.textContent='';
    (names[k]||[]).forEach(n=>{const l=document.createElement('label'),i=document.createElement('input');l.textContent=n;i.value=d[n]||'';i.oninput=()=>d[n]=i.value;l.append(i);el.append(l);
      if(admin){const x=document.createElement('button');x.type='button';x.textContent='حذف خانة '+n;x.onclick=()=>{if(confirm('حذف خانة «'+n+'»؟'))save(names[k].filter(y=>y!=n))};el.append(x)}});
    if(admin){const b=document.createElement('button');b.type='button';b.textContent='+ إضافة خانة';b.onclick=()=>{const n=(prompt('اسم الخانة الجديدة')||'').trim();if(n&&!(names[k]||[]).includes(n))save([...(names[k]||[]),n])};el.append(b)}};
  draw();
  if(!subs.has(k)){subs.add(k);ref(k).onSnapshot(s=>{names[k]=s.data()?.xf||[];if(el.isConnected)draw();else document.querySelector('[data-xf="'+k+'"]')?.redraw()},()=>subs.delete(k))}
  el.dataset.xf=k;el.redraw=draw;
}
return {mount,take(k){const out={};for(const n of names[k]||[]){const v=(drafts[k]?.[n]||'').trim();if(v)out[n]=v}drafts[k]={};return out},
  html:o=>Object.entries(o||{}).map(([n,v])=>'<br><small>'+esc(n)+': '+esc(v)+'</small>').join('')};
})();

/* استيراد "شيت الأعمال" (المدير فقط). الملف بيتقري من الجهاز ومابيترفعش على GitHub */
(()=>{
const norm=s=>String(s).replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
const date=v=>typeof v=='number'&&v>30000&&v<60000?new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10):'';
let n=0;
function run(wb){
  const add={},K=['clients','files','poa','sessions','tasks','orig'];K.forEach(k=>add[k]=0);let bad=[];
  const upd=new Set(),twice=new Set();
  const sn=wb.SheetNames.find(x=>x.trim()=='الجدول المتداول');
  if(sn){const a=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''}),h=a.findIndex(r=>r.some(c=>String(c).trim()=='اسم العميل'));
    if(h>=0){const i=a[h].findIndex(c=>String(c).trim()=='رقم الملف'),seen=new Set();for(const r of a.slice(h+1)){const v=String(r[i]??'').trim();if(v&&String(r[a[h].findIndex(c=>String(c).trim()=='اسم العميل')]??'').trim()){if(seen.has(v))twice.add(v);seen.add(v)}}}}
  /* المتابعة اللي في البرنامج لسه زي ما جت من الشيت؟ (محدش عدّل عليها) */
  const untouched=(f,titles)=>{const now=val('files',f,'المتابعة');if(!now)return true;if(!f.x?.k)return false;
    const re=new RegExp('(?:^|\\n)(?:'+titles.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+'): ');
    return 'الجدول المتداول|'+now.replace(/\r/g,'').split(re).slice(1).join('|')==String(f.x.k).replace(/\r/g,'')};
  const put=(r,l,v)=>{const i=S.files.f.findIndex(f=>f.split(':')[0]==l);if(i>=0)r.v[i]=v};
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
    const st=o['حالة الملف']||'',mapped=st.startsWith('متداول')?'متداول (فعلي)':st;
    if(!f){f=rec('files',{fno:no});f.x=x}
    else if(no&&twice.has(no))bad.push('ملف '+no+' متكرر في الشيت، ماتحدثش. راجعه بإيدك');
    else if(c&&norm(c.v[0])==norm(o['اسم العميل'])&&val('files',f,'المتابعة')!=all){
      const titles=Object.keys(o).filter(t=>t[0]!='#');
      if(untouched(f,titles)){
        const was=(val('files',f,'المتابعة').match(/(?:^|\n)حالة الملف: (.*)/)||[])[1]||'',wasSt=was.startsWith('متداول')?'متداول (فعلي)':was;
        if(mapped&&(!val('files',f,'الحالة')||val('files',f,'الحالة')==wasSt))put(f,'الحالة',mapped);
        put(f,'المتابعة',all);f.x=x;upd.add(f.id);
      }else bad.push('ملف '+no+' متعدّل من جوه البرنامج، فماتحدثش من الشيت. راجعه بإيدك');
    }
    if(!f.x)f.x=x;
    set('files',f,'العميل',c.id);set('files',f,'نوع الملف',o['الخدمة المطلوبة']);set('files',f,'عنوان الملف',o['الخدمة المطلوبة']);
    set('files',f,'الجهة أو الحي',o['الجهة']);set('files',f,'رقم المعاملة أو التظلم',o[Object.keys(o).find(t=>t.startsWith('رقم المعاملة'))]||'');
    set('files',f,'عنوان المخالفة',o['عنوان المخالفة']);set('files',f,'المتابعة',all);
    set('files',f,'الحالة',mapped);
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
  return {add,bad,updated:upd.size};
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
      out.innerHTML=`<p>${Object.keys(T).map(k=>T[k]+': <b>'+p.add[k]+'</b>').join('<br>')}<br>ملفات متابعتها هتتحدث: <b>${p.updated}</b></p>${p.bad.length?'<p>⚠️ '+p.bad.map(esc).join('<br>')+'</p>':''}<button class="p">حفظ في البرنامج</button>`;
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
  const p=text.split(/(?:^|\s)([0-9٠-٩]{1,3})\s*[\/\-_ـ.)–]+\s*بتاريخ\s*/),steps=[];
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
  /* الخدمة المطلوبة لوحدها، والخطوات المكتوبة معاها تتفصل، والمتكرر يتشال */
  const key=t=>t.replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/\s+/g,' ').trim();
  let service='',all=steps;const short=[],had=new Set();
  const take=text=>{const p=parse(text);if(p.steps.length>all.length)all=p.steps;return p.steps.length?String(text).split(/(?:^|\s)[0-9٠-٩]{1,3}\s*[\/\-_ـ.)–]+\s*بتاريخ/)[0].trim():String(text).trim()};
  for(const[l,v]of[...rows,...info.filter(x=>key(x[0])=='الخدمه المطلوبه')]){
    if(key(l)=='الخدمه المطلوبه'){const t=take(v);if(t.length>service.length)service=t;continue}
    const clean=take(v).replace(/^(رقم المعامله|رقم المعاملة|رقم الملف|العنوان)\s*:\s*/,'').trim();
    if(!clean||had.has(key(clean)))continue;had.add(key(clean));short.push([l,clean]);
  }
  const title=[name(r.v[0]),r.v[2]||r.v[1],r.fno?'ملف رقم '+r.fno:''].filter(Boolean).join(' — ');
  const last=all.at(-1);
  return `<div class="c fv" onclick="openRec('files',${r.id})"><h4>${esc(title)}</h4><dl>${short.map(([l,v])=>`<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${service?`<h3>الخدمة المطلوبة</h3><div class="st">${esc(service)}</div>`:''}${last?`<h3>آخر إجراء</h3>${step(last)}<details onclick="event.stopPropagation()"><summary>📋 كل الخطوات اللي تمت (${all.length})</summary>${all.map(step).join('')}</details>`:''}</div>`;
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

/* عهدة الموظفين (للمدير): بتتسجل جوه الحسابات، ومصروف الملف بينزل في حساب الملف */
(()=>{
let box;
const num=r=>Number(val('money',r,'المبلغ'))||0, fmt=n=>(Math.round(n*100)/100).toLocaleString('en');
const all=()=>R('money').filter(r=>r.x&&r.x.cu&&!r.del);
const set=(r,l,v)=>{const i=S.money.f.findIndex(f=>f.split(':')[0]==l);if(i>=0)r.v[i]=String(v)};
function add(cu,type,amt,date,note){
  const r={id:Date.now()*1000+Math.floor(Math.random()*1000),v:S.money.f.map(()=>''),x:{cu}};
  set(r,'نوع العملية',type);set(r,'المبلغ',amt);set(r,'التاريخ',date);set(r,'ملاحظات',note);R('money').push(r);return r;
}
function settle(emp,open,bal,carry){
  if(!confirm('تسوية عهدة '+emp+'؟ الباقي '+fmt(bal)+' ج'+(carry?' هيترحّل':' هيتقفل (اترد أو اتدفع)')))return;
  const s=add({emp,t:'settle'},'تسوية عهدة',bal,day(0),'تسوية عهدة '+emp);
  open.forEach(r=>r.x={...r.x,cu:{...r.x.cu,s:s.id}});
  if(carry&&bal)add({emp,t:'give'},'عهدة موظف',bal,day(0),'رصيد مرحّل — '+emp);
  cloudSync();show();
}
function save(){
  const q=i=>box.querySelector('#'+i).value.trim();
  const emp=q('cu_e'),amt=Number(q('cu_a')),date=q('cu_d'),note=q('cu_n'),t=q('cu_t'),code=q('cu_f');
  if(!emp||!(amt>0)||!date)return alert('اكتب اسم الموظف والمبلغ والتاريخ');
  const cat=t=='spend'?q('cu_c'):'',other=cat=='أخرى'?q('cu_o'):'';
  if(t=='spend'&&!cat)return alert('اختار نوع المصروف');
  if(cat=='أخرى'&&!other)return alert('اكتب إيه هي الأخرى');
  const kind=other?cat+': '+other:cat;
  if(t=='give')add({emp,t},'عهدة موظف',amt,date,'عهدة '+emp+(note?' — '+note:''));
  else if(!code)set(add({emp,t,cat,other},'مصروف من العهدة',amt,date,emp+' — '+kind+(note?' — '+note:'')),'نوع المصروف',cat);
  else{
    const f=R('files').find(f=>String(f.fno)==code);if(!f)return alert('مفيش ملف برقم '+code);
    const src=q('cu_s');
    window.__led.put({'التاريخ':date,'كود الملف':code,'العميل':name(val('files',f,'العميل')),'نوع المصروف':cat,'البيان':[other,note].filter(Boolean).join(' — '),'المبلغ (ج.م)':amt,'طريقة الدفع':'نقدي','مصدر السداد':src,'مين المتحمل':src,'مغطى بأمانة':src=='أمانة'?amt:0,'مستحق على العميل':src.includes('مستحق')?amt:0,'ملاحظات':'من عهدة '+emp},null);
    const r=R('money').at(-1);r.x={...r.x,cu:{emp,t,cat,other}};
  }
  const extra=XF.take('custody');if(Object.keys(extra).length){const r=R('money').at(-1);r.x={...r.x,extra}}
  cloudSync();show();
}
function show(){
  const list=all(),emps=[...new Set([...list.map(r=>r.x.cu.emp),...(window.staff?staff().map(u=>u.name):[])])];
  const line=r=>`<div style="border-bottom:1px solid var(--line);padding:6px 0">${esc(val('money',r,'التاريخ'))} — <b>${r.x.cu.t=='give'?'+':'−'}${fmt(num(r))} ج</b> ${r.x.cu.cat?'• '+esc(r.x.cu.cat):''} ${r.fno?'• ملف '+esc(r.fno):''}<br><small>${esc(r.x.row?r.x.row['البيان']:val('money',r,'ملاحظات'))}</small>${XF.html(r.x.extra)}</div>`;
  const cards=[...new Set(list.map(r=>r.x.cu.emp))].map((e,i)=>{
    const mine=list.filter(r=>r.x.cu.emp==e),open=mine.filter(r=>r.x.cu.t!='settle'&&!r.x.cu.s);
    const sum=t=>open.filter(r=>r.x.cu.t==t).reduce((a,r)=>a+num(r),0),bal=sum('give')-sum('spend');
    const late=open.some(r=>val('money',r,'التاريخ')<=day(-7)),last=mine.filter(r=>r.x.cu.t=='settle').at(-1);
    return `<div class="c" data-e="${i}"><h3>${esc(e)}</h3>العهدة: <b>${fmt(sum('give'))}</b> • المصروف: <b>${fmt(sum('spend'))}</b> • الباقي: <b>${fmt(bal)}</b> ج
    ${late?'<div style="color:#d9534f">⏰ عدى أسبوع، محتاجة تسوية</div>':''}${last?'<br><small>آخر تسوية: '+esc(val('money',last,'التاريخ'))+'</small>':''}
    <details><summary>التفاصيل (${open.length})</summary>${open.map(line).join('')}</details>
    ${open.length?'<button class="p" data-s="0">تسوية وقفل</button><button data-s="1">تسوية وترحيل الباقي</button>':''}</div>`});
  box.innerHTML=`<button id="cu_x">✕ رجوع</button><h3>💼 عهدة الموظفين</h3><div class="c">
  <label>الحركة<select id="cu_t"><option value="give">تسليم عهدة</option><option value="spend">مصروف من العهدة</option></select></label>
  <label>الموظف<input id="cu_e" list="cu_l"></label><datalist id="cu_l">${emps.map(e=>`<option value="${esc(e)}">`).join('')}</datalist>
  <label>المبلغ<input id="cu_a" type="number" min="0" step="any"></label><label>التاريخ<input id="cu_d" type="date" value="${day(0)}"></label>
  <label>البيان<input id="cu_n"></label>
  <div id="cu_w" hidden><label>نوع المصروف<select id="cu_c"><option value="">اختار</option>${CFG.list('types').map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
  <label id="cu_ow" hidden>إيه هي الأخرى؟<input id="cu_o"></label><label>رقم الملف (لو المصروف تبع ملف)<input id="cu_f"></label>
  <label>يتحمله<select id="cu_s"><option>من فلوس المكتب ومستحق على العميل</option><option>من فلوس المكتب وتكلفة عليه</option><option>أمانة</option></select></label></div>
  <button class="p" id="cu_ok">حفظ</button></div>${cards.join('')||'<div class="c">لسه مفيش عهد.</div>'}`;
  XF.mount('custody',box.querySelector('#cu_ok'));window.BULK?.mount(box,'custody',show);
  box.querySelector('#cu_x').onclick=()=>{box.remove();draw()};
  box.querySelector('#cu_t').onchange=e=>box.querySelector('#cu_w').hidden=e.target.value!='spend';
  box.querySelector('#cu_c').onchange=e=>{box.querySelector('#cu_ow').hidden=e.target.value!='أخرى';const w=CFG.rule(e.target.value);if(w)box.querySelector('#cu_s').value=w.custody};
  box.querySelector('#cu_ok').onclick=save;
  [...new Set(list.map(r=>r.x.cu.emp))].forEach((e,i)=>box.querySelectorAll(`[data-e="${i}"] [data-s]`).forEach(b=>b.onclick=()=>{
    const open=list.filter(r=>r.x.cu.emp==e&&r.x.cu.t!='settle'&&!r.x.cu.s);
    settle(e,open,open.reduce((a,r)=>a+(r.x.cu.t=='give'?num(r):-num(r)),0),b.dataset.s=='1')}));
}
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='money'||!window.ME||ME.role!='admin')return;
  const b=document.createElement('button');b.className='p';b.textContent='💼 عهدة الموظفين';
  b.onclick=()=>{box=document.createElement('div');box.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:50;overflow:auto;padding:16px';document.body.append(box);show()};
  $('a').prepend(b);
};
})();

/* استلام وتسليم الأصول: اسم جديد + صور الأصل من أول التسجيل */
(()=>{
S.orig.t='استلام وتسليم الأصول';S.orig.add='استلام أصل جديد';
const MAX=900000;let photos=[],busy=false;
const thumbs=a=>a.filter(x=>String(x.data).startsWith('data:image/')).map(x=>`<img src="${esc(x.data)}" alt="" style="width:80px;height:80px;object-fit:cover;border-radius:8px;margin:4px">`).join('');
const prev=draw;
draw=function(){
  prev();
  if(!['orig+','poa+'].includes(hist.at(-1))||edit)return;
  photos=[];
  const box=document.createElement('div');box.className='c';
  box.innerHTML='<label>📷 إرفاق صور (تقدر تختار أكتر من صورة)<input type="file" accept="image/*" multiple></label><div></div>';
  box.querySelector('input').onchange=async e=>{
    busy=true;
    for(const f of e.target.files){const data=await readFile(f);if(!data)continue;
      if(JSON.stringify(photos).length+data.length>MAX){alert('وصلت لأقصى حجم للصور في السجل الواحد، الباقي ما اتضافش');break}
      photos.push({name:f.name,data,at:new Date().toLocaleString('ar-EG')})}
    busy=false;e.target.value='';box.lastChild.innerHTML=thumbs(photos);
  };
  const save=$('a').querySelector('button[onclick="say()"]');save?save.before(box):$('a').append(box);
};
const oldSay=say;
say=function(){
  const sec=hist.at(-1).slice(0,-1);
  if(!['orig','poa'].includes(sec)||edit)return oldSay();
  if(busy)return alert('استنى ثانية، الصور لسه بتتجهز');
  const ids=new Set(R(sec).map(r=>r.id)),add=photos;
  oldSay();
  const r=R(sec).find(r=>!ids.has(r.id));
  if(r&&add.length){r.att=[...(r.att||[]),...add];photos=[];cloudSync();draw()}
};
const oldOpen=openRec;
openRec=(k,id)=>{
  oldOpen(k,id);if(k!='orig')return;
  const a=$('a'),h=[...a.querySelectorAll('h3')].find(e=>e.textContent=='المرفقات'),first=a.querySelector('.c');
  if(!h||!first)return;
  const part=[h];while(part.at(-1).nextElementSibling)part.push(part.at(-1).nextElementSibling);
  h.textContent='صور الأصول';first.after(...part);
};
const oldMove=move;
move=function(id){const n=()=>R('orig').find(x=>x.id==id)?.m?.length||0,b=n();oldMove(id);if(n()>b)openRec('orig',id)};
const oldCard=card;
card=function(k,r){const html=oldCard(k,r);return ['orig','poa'].includes(k)&&r.att?.length?html.replace(/<\/div>$/,'<div>'+thumbs(r.att)+'</div></div>'):html};
})();

/* توزيع العمل لوحده، واليوميات لوحدها */
(()=>{
S.dist=P('🗂️','توزيع العمل');
const prev=draw;
draw=function(){
  const k=hist.at(-1);if(k!='daily'&&k!='dist')return prev();
  if(k=='dist')hist[hist.length-1]='daily';
  try{prev()}finally{if(k=='dist')hist[hist.length-1]='dist'}
  const a=$('a');let work=false;
  for(const e of [...a.children]){
    if(e.tagName=='HEADER'){if(k=='dist'&&e.querySelector('b'))e.querySelector('b').textContent='🗂️ توزيع العمل';continue}
    if(e.tagName=='H3'){if(/^(✍️|📋|🗂️)/.test(e.textContent))work=true;else if(/^(📝|📚|⭐)/.test(e.textContent))work=false}
    if(e.classList.contains('t'))work=false;
    if(work!=(k=='dist'))e.remove();
  }
};
})();

/* ملف العرض: الزميل يعرض على المدير، والمدير يرد */
(()=>{
S.show=P('📤','ملف العرض');
let items=[],binned=[],uid=null,stop=null,err='',staff=[];
const col=()=>firebase.firestore().collection('show');
const admin=()=>window.ME?.role=='admin';
function listen(){
  const u=firebase.auth().currentUser?.uid;if(!window.ME||!u||u==uid)return;
  if(stop)stop();uid=u;items=[];
  const db=firebase.firestore(),dir=db.collection('settings').doc('staff');
  if(admin())db.collection('users').get().then(s=>{staff=s.docs.filter(d=>d.data().active).map(d=>({uid:d.id,name:d.data().name,admin:d.data().role=='admin'}));return dir.set({list:staff})}).catch(()=>{});
  else dir.get().then(d=>{staff=d.data()?.list||[]}).catch(()=>{});
  const parts=[];
  const got=n=>s=>{err='';parts[n]=s.docs.map(d=>d.data());const all=[...new Map(parts.flat().filter(Boolean).map(d=>[d.id,d])).values()].sort((a,b)=>b.id-a.id);items=all.filter(x=>!x.del);binned=all.filter(x=>x.del);
    if(['show','home'].includes(hist.at(-1))&&!document.activeElement?.matches('input,textarea,select'))draw()};
  const bad=()=>{err='ملف العرض محتاج قواعد Firebase الجديدة.';uid=null};
  const stops=(admin()?[col()]:[col().where('uid','==',u),col().where('to','==',u)]).map((q,n)=>q.onSnapshot(got(n),bad));
  stop=()=>stops.forEach(f=>f());
}
const fail=()=>alert('لم يتم الحفظ: انشر قواعد Firebase الجديدة وتأكد من الإنترنت');
let draft={t:'',f:'',p:[''],to:''};
const mineTo=x=>x.to==uid||(admin()&&!x.to);
const pts=x=>x.items||[{t:x.body||x.title,status:x.status,reply:x.reply,at:x.replyAt}];
const waiting=x=>pts(x).some(p=>!p.status);
function page(a){
  const h=a.querySelector('header');h.querySelector('b').textContent='📤 ملف العرض';
  [...a.children].forEach(e=>{if(e!=h)e.remove()});
  const others=staff.filter(s=>s.uid!=uid&&!s.admin);
  const point=(x,i,p,j)=>`<div style="border-top:1px solid var(--line);padding:8px 0"><div style="white-space:pre-wrap"><b>${j+1}.</b> ${esc(p.t)}</div><small>${esc(p.status||'⏳ مستني الرد')}</small>
  ${p.reply?`<div style="border-right:3px solid #C9A45C;padding-right:10px;white-space:pre-wrap"><b>الرد:</b> ${esc(p.reply)}<br><small>${esc(p.at)}</small></div>`:''}
  ${admin()||x.to==uid?`<textarea id="sh_r${i}_${j}" rows="2" placeholder="اكتب ردك على البند"></textarea><button class="p" data-i="${i}" data-j="${j}" data-s="✅ موافق">موافق</button><button data-i="${i}" data-j="${j}" data-s="❌ مرفوض">مرفوض</button><button data-i="${i}" data-j="${j}" data-s="💬 تم الرد">رد بس</button>`:''}</div>`;
  a.insertAdjacentHTML('beforeend',(err?`<div class="c">⚠️ ${err}</div>`:'')+
  `<div class="c"><label>إلى<select id="sh_to"><option value="">${admin()?'اختر الزميل':'المدير'}</option>${others.map(s=>`<option value="${esc(s.uid)}"${draft.to==s.uid?' selected':''}>${esc(s.name)}</option>`).join('')}</select></label><label>الموضوع<input id="sh_t" value="${esc(draft.t)}"></label><label>رقم الملف (اختياري)<input id="sh_f" value="${esc(draft.f)}"></label><div id="sh_p"></div><button id="sh_add">+ إضافة بند</button><button class="p" id="sh_ok">إرسال</button></div>`+
  (items.map((x,i)=>`<div class="c"><b>${esc(x.title)}</b><br><small>من ${esc(x.by)} إلى ${esc(x.toName||'المدير')} • ${esc(x.at)}${x.file?' • ملف '+esc(x.file):''}</small>${XF.html(x.extra)}${pts(x).map((p,j)=>point(x,i,p,j)).join('')}</div>`).join('')||'<div class="c">لسه مفيش عروض.</div>'));
  const rows=()=>{$('sh_p').innerHTML=draft.p.map((v,j)=>`<label>البند ${j+1}<textarea rows="2" data-p="${j}">${esc(v)}</textarea></label>${draft.p.length>1?`<button data-x="${j}">حذف البند ${j+1}</button>`:''}`).join('');
    $('sh_p').querySelectorAll('[data-p]').forEach(e=>e.oninput=()=>draft.p[e.dataset.p]=e.value);
    $('sh_p').querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>{draft.p.splice(e.dataset.x,1);rows()})};
  rows();
  window.BULK?.mount(a,'show',draw,{live:items,binned});
  XF.mount('show',$('sh_ok'));
  $('sh_to').onchange=e=>draft.to=e.target.value;
  $('sh_t').oninput=e=>draft.t=e.target.value;$('sh_f').oninput=e=>draft.f=e.target.value;
  $('sh_add').onclick=()=>{draft.p.push('');rows();$('sh_p').querySelector(`[data-p="${draft.p.length-1}"]`).focus()};
  $('sh_ok').onclick=()=>{
    const title=draft.t.trim(),list=draft.p.map(t=>t.trim()).filter(Boolean);if(!title||!list.length)return alert('اكتب الموضوع وبند واحد على الأقل');
    if(admin()&&!draft.to)return alert('اختار الزميل');
    const id=Date.now()*1000+Math.floor(Math.random()*1000);
    col().doc(String(id)).set({id,uid,by:ME.name,to:draft.to,toName:others.find(s=>s.uid==draft.to)?.name||'',title,file:draft.f.trim(),items:list.map(t=>({t})),extra:XF.take('show'),at:new Date().toLocaleString('ar-EG')}).catch(fail);
    draft={t:'',f:'',p:[''],to:''};document.activeElement.blur();setTimeout(draw,300);
  };
  a.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{
    const {i,j,s}=b.dataset,x=items[i],list=pts(x).map(p=>Object.fromEntries(Object.entries(p).filter(e=>e[1]!==undefined)));
    list[j]={...list[j],status:s,reply:$('sh_r'+i+'_'+j).value.trim()||list[j].reply||'',at:new Date().toLocaleString('ar-EG')};
    col().doc(String(x.id)).update({items:list}).catch(fail);
    b.blur();setTimeout(draw,300);
  });
}
const prev=draw;
draw=function(){
  prev();listen();if(!window.ME)return;
  const a=$('a'),k=hist.at(-1);
  if(k=='show')page(a);
  if(k=='home'){const n=items.filter(x=>mineTo(x)&&waiting(x)).length;
    a.querySelector('header').insertAdjacentHTML('afterend',`<button class="p" onclick="go('show')">📤 ملف العرض${n?' ('+n+' مستني ردك)':''}</button><button class="p" onclick="go('dist')">🗂️ توزيع العمل</button>`)}
};
})();

/* مصروفات المكتب (للمدير): بتتسجل في الحسابات كـ "رسوم المكتب" من غير عميل */
(()=>{
let box,month='';
const num=r=>Number(val('money',r,'المبلغ'))||0, fmt=n=>(Math.round(n*100)/100).toLocaleString('en');
function show(){
  const list=R('money').filter(r=>r.x&&r.x.office&&!r.del&&val('money',r,'التاريخ').startsWith(month)).sort((a,b)=>val('money',b,'التاريخ').localeCompare(val('money',a,'التاريخ'))||b.id-a.id);
  const total=l=>l.reduce((a,r)=>a+num(r),0);
  box.innerHTML=`<button id="of_x">✕ رجوع</button><h3>🏢 مصروفات المكتب</h3><div class="c">
  <label>البند<select id="of_c">${CFG.list('office').map(c=>`<option>${esc(c)}</option>`).join('')}</select></label>
  <label id="of_w" hidden>ملاحظات (إيه هي الأخرى؟)<input id="of_n"></label>
  <label>المبلغ<input id="of_a" type="number" min="0" step="any"></label><label>التاريخ<input id="of_d" type="date" value="${day(0)}"></label>
  <button class="p" id="of_ok">حفظ</button></div>
  <label>الشهر<input id="of_m" type="month" value="${month}"></label>
  <div class="c"><b>الإجمالي: ${fmt(total(list))} ج</b>${[...new Set([...CFG.list('office'),...list.map(r=>r.x.office.cat)])].map(c=>{const t=total(list.filter(r=>r.x.office.cat==c));return t?`<br>${c}: ${fmt(t)} ج`:''}).join('')}</div>
  ${list.map(r=>`<div class="c">${esc(val('money',r,'التاريخ'))} — <b>${esc(r.x.office.cat)}</b> — ${fmt(num(r))} ج${r.x.office.note?'<br><small>'+esc(r.x.office.note)+'</small>':''}${XF.html(r.x.extra)}<br><button data-id="${r.id}">مسح</button></div>`).join('')}`;
  const q=i=>box.querySelector('#'+i);
  XF.mount('office',q('of_ok'));window.BULK?.mount(box,'office',show);
  q('of_x').onclick=()=>{box.remove();draw()};
  q('of_c').onchange=()=>q('of_w').hidden=q('of_c').value!='أخرى';
  q('of_m').onchange=()=>{month=q('of_m').value;show()};
  q('of_ok').onclick=()=>{
    const cat=q('of_c').value,note=cat=='أخرى'?q('of_n').value.trim():'',amt=Number(q('of_a').value),date=q('of_d').value;
    if(!(amt>0)||!date)return alert('اكتب المبلغ والتاريخ');
    if(cat=='أخرى'&&!note)return alert('اكتب في الملاحظات إيه هي الأخرى');
    const r={id:Date.now()*1000+Math.floor(Math.random()*1000),v:S.money.f.map(()=>''),x:{office:{cat,note},extra:XF.take('office')}};
    const set=(l,v)=>{const i=S.money.f.findIndex(f=>f.split(':')[0]==l);if(i>=0)r.v[i]=String(v)};
    set('نوع العملية','رسوم المكتب');set('المبلغ',amt);set('التاريخ',date);set('نوع المصروف',cat);set('ملاحظات',note);
    R('money').push(r);cloudSync();month=date.slice(0,7);show();
  };
  box.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{
    if(!confirm('مسح المصروف ده؟'))return;
    const r=R('money').find(r=>r.id==b.dataset.id);r.del=new Date().toLocaleString('ar-EG');cloudSync();
    R('money').splice(R('money').indexOf(r),1);((window.TRASH||(window.TRASH={})).money||(TRASH.money=[])).push(r);show();
  });
}
const prev=draw;
draw=function(){
  prev();
  if(!['home','money'].includes(hist.at(-1))||!window.ME||ME.role!='admin')return;
  const b=document.createElement('button');b.className='p';b.textContent='🏢 مصروفات المكتب';
  b.onclick=()=>{box=document.createElement('div');box.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:50;overflow:auto;padding:16px';document.body.append(box);month=day(0).slice(0,7);show()};
  const h=$('a').querySelector('header');h?h.after(b):$('a').prepend(b);
};
})();

/* حذف عميل ومعاه ملفاته (للمدير)، بيروح سلة المحذوفات ويتسترجع. الحسابات مابتتمسحش */
(()=>{
const KS=['files','cases','sessions','tasks','visits','poa','orig','docs'];
const tr=k=>{const t=window.TRASH||(window.TRASH={});return t[k]||(t[k]=[])};
function move(list,del){
  list.forEach(([k,r])=>{if(del){r.del=new Date().toLocaleString('ar-EG');r.cdel=del}else{delete r.del;delete r.cdel;R(k).push(r)}});
  if(!del)cloudSync();
  else{cloudSync();list.forEach(([k,r])=>{DB[k]=R(k).filter(x=>x.id!=r.id);if(!tr(k).some(x=>x.id==r.id))tr(k).push(r)})}
  if(!del)list.forEach(([k,r])=>window.TRASH[k]=tr(k).filter(x=>x.id!=r.id));
}
const prev=draw;
draw=function(){
  prev();
  if(!window.ME||ME.role!='admin')return;
  const k=hist.at(-1),a=$('a'),btn=text=>{const b=document.createElement('button');b.className='p';b.textContent=text;a.append(b);return b};
  if(k=='file'){
    const c=R('clients').find(x=>x.id==client);if(!c)return;
    btn('🗑️ حذف العميل').onclick=()=>{
      const linked=KS.flatMap(s=>{if(!S[s])return[];const i=S[s].f.findIndex(f=>isC(f.split(':')[0]));return i<0?[]:R(s).filter(r=>r.v[i]==c.id).map(r=>[s,r])});
      const files=linked.filter(x=>x[0]=='files').length;
      if(!confirm('حذف العميل «'+c.v[0]+'»؟\nهيتحذف معاه '+files+' ملف و'+(linked.length-files)+' سجل تاني (جلسات، مهام، توكيلات...).\nالحسابات مش هتتمسح.'))return;
      move([['clients',c],...linked],c.id);go('clients');
    };
  }
  if(k=='clients'){
    tr('clients').filter(c=>c.cdel).forEach(c=>{
      btn('↩️ استرجاع العميل: '+c.v[0]).onclick=()=>{
        move(['clients',...KS].flatMap(s=>tr(s).filter(r=>r.cdel==c.id).map(r=>[s,r])),0);draw();
      };
    });
  }
};
})();

/* فاصلة الآلاف وإنت بتكتب أي مبلغ (2,500). البرنامج نفسه بيقرا الرقم من غير فاصلة */
(()=>{
const raw=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const clean=s=>String(s).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/٫/g,'.').replace(/[^\d.-]/g,'');
const pretty=s=>clean(s).replace(/^(-?)(\d+)/,(m,sign,n)=>sign+n.replace(/\B(?=(\d{3})+$)/g,','));
function wire(i){
  if(i.dataset.money||!i.closest('label')?.textContent.trim().startsWith('المبلغ'))return;
  i.dataset.money=1;i.type='text';i.inputMode='decimal';
  Object.defineProperty(i,'value',{get:()=>clean(raw.get.call(i)),set:v=>raw.set.call(i,pretty(v))});
  i.addEventListener('input',()=>{
    const old=raw.get.call(i),left=clean(old.slice(0,i.selectionStart)).length,now=pretty(old);
    raw.set.call(i,now);
    let p=0,c=0;while(p<now.length&&c<left)if(now[p++]!=',')c++;
    i.setSelectionRange(p,p);
  });
  raw.set.call(i,pretty(raw.get.call(i)));
}
const scan=()=>document.querySelectorAll('label input:not([data-money])').forEach(wire);
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan();
})();

/* حفظ العملاء: العميل اللي خلص بيتحوّل للحفظ، وكل حاجته بتختفي من القوايم الشغالة (مفيش حاجة بتتمسح) */
(()=>{
const PAGES=['home','clients','files','cases','sessions','tasks','daily','visits','poa','orig','docs','route'];
let box,q='';
const gone=()=>new Set(R('clients').filter(c=>c.arch).map(c=>c.id));
const cidOf=(k,r)=>{
  if(k=='clients')return r.id;
  const i=S[k].f.findIndex(f=>isC(f.split(':')[0]));
  let id=i<0?0:+r.v[i]||0;
  if(!id&&r.fno){const f=R('files').find(f=>f.fno==r.fno);if(f)id=+val('files',f,'العميل')||0}
  return id;
};
function show(){
  const all=R('clients').filter(c=>c.arch&&arNorm(c.v[0]).includes(arNorm(q)));
  box.innerHTML=`<button id="ar_x">✕ رجوع</button><h3>🗄️ حفظ العملاء (${all.length})</h3><input id="ar_q" placeholder="ابحث بالاسم ثم Enter" value="${esc(q)}">`+
  (all.map(c=>{const due=window.ME?.role=='admin'?balance(c.id).due:0;
    return `<div class="c"><b>${esc(c.v[0])}</b><br><small>اتحفظ: ${esc(c.arch)}</small>${due>0?'<br>⚠️ لسه عليه '+fm(due)+' ج':''}${XF.html(c.archx)}<br><button data-o="${c.id}">فتح</button></div>`}).join('')||'<div class="c">مفيش عملاء في الحفظ.</div>');
  box.querySelector('#ar_x').onclick=()=>box.remove();
  box.querySelector('#ar_q').onchange=e=>{q=e.target.value.trim();show()};
  box.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{box.remove();openClient(+b.dataset.o)});
}
function open(){box=document.createElement('div');box.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:50;overflow:auto;padding:16px';document.body.append(box);q='';show()}
function clientButton(){
  const c=R('clients').find(c=>c.id==client);if(!c||window.ME?.role!='admin')return;
  const card=document.createElement('div');card.className='c';
  const b=document.createElement('button');b.className='p';card.append(b);
  if(c.arch){
    card.insertAdjacentHTML('afterbegin','<b>🗄️ العميل ده في الحفظ</b>'+XF.html(c.archx));
    b.textContent='↩️ رجّعه من الحفظ';
    b.onclick=()=>{if(!confirm('ترجّع '+c.v[0]+' للعملاء الشغالين؟'))return;delete c.arch;cloudSync();draw()};
  }else{
    b.textContent='🗄️ خلصنا، حوّله للحفظ';
    b.onclick=()=>{
      const due=balance(c.id).due;
      if(!confirm((due>0?'⚠️ لسه عليه '+fm(due)+' ج.\n':'')+'تحوّل '+c.v[0]+' وكل حاجته للحفظ؟'))return;
      c.arch=day(0);c.archx=XF.take('archive');cloudSync();client=0;back();
    };
  }
  $('a').querySelector('header').after(card);
  if(!c.arch)XF.mount('archive',b);
}
const prev=draw;
draw=function(){
  const k=hist.at(-1),ids=gone(),keep={};
  /* وقت رسم القوايم العامة بس بنخبي المحفوظين، وبعدها بنرجّع البيانات زي ما هي */
  if(ids.size&&!client&&PAGES.includes(k))for(const s of LIVE)if(s!='money'){keep[s]=R(s);DB[s]=keep[s].filter(r=>!ids.has(cidOf(s,r)))}
  if(ids.size&&!client&&k=='home'){keep.money=R('money');DB.money=keep.money.filter(r=>!ids.has(cidOf('money',r)))}
  try{prev()}finally{Object.assign(DB,keep)}
  if(k=='file')clientButton();
  /* في الإضافة الجديدة: المحفوظين مايظهروش في اختيار العميل */
  if(k.endsWith('+')&&!edit){const i=S[k.slice(0,-1)]?.f.findIndex(f=>isC(f.split(':')[0]));
    $('a').querySelectorAll(`select[data-i="${i}"] option`).forEach(o=>{if(ids.has(+o.value)&&+o.value!=client)o.remove()})}
  if(['home','clients'].includes(k)&&window.ME){const b=document.createElement('button');b.className='p';b.textContent='🗄️ حفظ العملاء';b.onclick=open;$('a').prepend(b)}
};
/* كشف الحسابات العام: بنود المحفوظين مابتظهرش، والإجماليات زي ما هي */
const oldCard=card;
card=function(k,r){return k=='money'&&hist.at(-1)=='money'&&!client&&gone().has(cidOf(k,r))?'':oldCard(k,r)};
})();

/* حذف الكل في كل قسم (للمدير): سلة محذوفات ← استرجاع أو حذف نهائي */
window.BULK=(()=>{
const col=k=>firebase.firestore().collection(k);
const SUB={office:r=>r.x?.office,custody:r=>r.x?.cu,ledger:r=>r.x?.row};
const TITLE={office:'مصروفات المكتب',custody:'عهدة الموظفين',ledger:'مصروفات الملفات',show:'ملف العرض',approved:'التقارير المعتمدة'};
const title=g=>TITLE[g]||S[g].t;
const bin=k=>{const t=window.TRASH||(window.TRASH={});return t[k]||(t[k]=[])};
const fail=()=>alert('لم يتم: تأكد من الإنترنت وإنك نشرت قواعد Firebase الجديدة');
const sure=text=>(prompt(text+'\nللتأكيد اكتب: مسح')||'').trim()=='مسح';
const rekey=(r,del)=>{if(r.x?.k)r.x={...r.x,k:(del?'del|':'')+String(r.x.k).replace(/^(del\|)+/,'')}};
async function commit(list,fn){for(let i=0;i<list.length;i+=200){const b=firebase.firestore().batch();list.slice(i,i+200).forEach(x=>fn(b,x));await b.commit()}}
function sets(g,extra){
  if(g=='show')return {k:'show',live:extra.live,binned:extra.binned.filter(r=>r.bulk)};
  const k=SUB[g]?'money':g,fit=SUB[g]||(()=>true);
  return {k,live:R(k).filter(fit),binned:[...new Map(bin(k).filter(r=>r.bulk&&fit(r)).map(r=>[r.id,r])).values()]};
}
async function wipe(g,extra,redraw){
  const {k,live}=sets(g,extra);
  const note=g=='clients'?'\nالملفات والجلسات والحسابات مش هتتمسح.':g=='ledger'||g=='custody'?'\nالبنود دي بتختفي كمان من الحسابات.':'';
  if(!sure('هيتنقل '+live.length+' بند من «'+title(g)+'» للمحذوفات.'+note))return;
  const at=new Date().toLocaleString('ar-EG');
  live.forEach(r=>{r.del=at;r.bulk=1;rekey(r,true)});
  R('log').push({at,t:'حذف الكل: '+title(g),after:[String(live.length)]});
  cloudSync();
  if(k=='show'){try{await commit(live,(b,r)=>b.set(col(k).doc(String(r.id)),JSON.parse(JSON.stringify(r))))}catch(e){fail()}}
  else{const ids=new Set(live.map(r=>r.id));DB[k]=R(k).filter(r=>!ids.has(r.id));bin(k).push(...live)}
  redraw();
}
async function undo(g,extra,redraw){
  const {k,binned}=sets(g,extra);
  if(!confirm('استرجاع '+binned.length+' بند؟'))return;
  binned.forEach(r=>{delete r.del;delete r.bulk;rekey(r,false)});
  R('log').push({at:new Date().toLocaleString('ar-EG'),t:'استرجاع الكل: '+title(g),after:[String(binned.length)]});
  if(k=='show'){cloudSync();try{await commit(binned,(b,r)=>b.set(col(k).doc(String(r.id)),JSON.parse(JSON.stringify(r))))}catch(e){fail()}}
  else{const ids=new Set(binned.map(r=>r.id));window.TRASH[k]=bin(k).filter(r=>!ids.has(r.id));R(k).push(...binned);cloudSync()}
  redraw();
}
async function purge(g,extra,redraw){
  const {k,binned}=sets(g,extra);
  let note='';
  if(g=='clients'){const ids=new Set(binned.map(r=>r.id)),n=LIVE.filter(s=>s!='clients').reduce((a,s)=>a+R(s).filter(r=>ids.has(r.cid)).length,0);
    if(n)note='\n⚠️ فيه '+n+' سجل لسه مربوطين بالعملاء دول، هيفضلوا من غير اسم عميل.'}
  if(!sure('حذف نهائي لـ '+binned.length+' بند من «'+title(g)+'». مالوش رجوع.'+note))return;
  try{await commit(binned,(b,r)=>b.delete(col(k).doc(String(r.id))))}catch(e){return fail()}
  const ids=new Set(binned.map(r=>r.id));if(k!='show')window.TRASH[k]=bin(k).filter(r=>!ids.has(r.id));
  R('log').push({at:new Date().toLocaleString('ar-EG'),t:'حذف نهائي: '+title(g),after:[String(binned.length)]});cloudSync();
  redraw();
}
function mount(parent,g,redraw,extra){
  parent.querySelector('[data-bulk]')?.remove();
  if(window.ME?.role!='admin')return;
  const {live,binned}=sets(g,extra);if(!live.length&&!binned.length)return;
  const box=document.createElement('div');box.className='c';box.dataset.bulk=g;
  const btn=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>fn(g,extra,redraw);box.append(b)};
  if(live.length)btn('🗑️ حذف الكل ('+live.length+')',wipe);
  if(binned.length){btn('↩️ استرجاع المحذوف ('+binned.length+')',undo);btn('❌ حذف نهائي ('+binned.length+')',purge)}
  parent.append(box);
}
const prev=draw;
draw=function(){
  prev();
  const k=hist.at(-1);if(client)return;
  if(LIVE.includes(k))mount($('a'),k,draw);
  if(k=='reports')mount($('a'),'approved',draw);
};
return {mount};
})();

/* كود الملف يظهر جنب العميل في القوايم */
(()=>{const old=card;card=function(k,r){const h=old(k,r);return k=='clients'?h.replace('</b>',()=>'</b><br><small>كود الملف: '+esc(ccode(r.id))+'</small>'):h}})();

/* الحساب المبسط في صفحة العميل (للمدير): ملخص + زرارين + كشف للعميل. بيقرا ويكتب في نفس الحسابات */
(()=>{
let off=false,watching=false,box;
const ref=()=>firebase.firestore().collection('settings').doc('simple');
const SRC={'على العميل':'من فلوس المكتب ومستحق على العميل','من أمانته':'أمانة','على المكتب':'من فلوس المكتب وتكلفة عليه'};
const SPENT=['مصروف حكومي','مصروف إداري','رسوم تحمل على العميل (من الأمانة)'];
const fi=l=>S.money.f.findIndex(f=>f.split(':')[0]==l);
const num=r=>Number(val('money',r,'المبلغ'))||0, round=n=>Math.round(n*100)/100;
const client_=()=>R('clients').find(c=>c.id==client);
const filesOf=id=>[...new Set(R('files').filter(f=>f.fno&&val('files',f,'العميل')==id).map(f=>f.fno))];
const rowsOf=(id,fno)=>R('money').filter(r=>val('money',r,'العميل')==id&&!r.del&&(!fno||r.fno==fno)).sort((a,b)=>val('money',a,'التاريخ').localeCompare(val('money',b,'التاريخ'))||a.id-b.id);
function totals(rows){
  const sum=(...t)=>round(rows.filter(r=>t.includes(val('money',r,'نوع العملية'))).reduce((a,r)=>a+num(r),0));
  const t={fees:sum('أتعاب متفق عليها'),spent:sum('مصروف حكومي','مصروف إداري'),paid:sum('محصل من العميل'),amana:sum('رسوم أمانة'),used:sum('رسوم تحمل على العميل (من الأمانة)')};
  t.trust=round(t.amana-t.used);t.need=round(t.fees+t.spent+Math.max(0,-t.trust));t.due=round(t.need-t.paid);return t;
}
const tiles=t=>`<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">${[['المطلوب منه',t.need,'#2f6fb3'],['دفع',t.paid,'#2e8b57'],[t.due<0?'له عندنا':'الباقي عليه',Math.abs(t.due),'#c0392b'],...(t.trust>0?[['باقي في أمانته',t.trust,'#8a6d1d']]:[])]
  .map(([l,v,c])=>`<div style="flex:1;min-width:120px;border:2px solid ${c};border-radius:12px;padding:8px;text-align:center"><small>${l}</small><br><b style="font-size:20px;color:${c}">${fm(v)}</b></div>`).join('')}</div>`;
/* قراءة تلقائية لكل حركة: استلمنا ولا صرفنا، وعلى حساب مين. العهدة المسلّمة وتسويتها مش صرف */
const MOVE={'محصل من العميل':['in','دفعة من العميل'],'رسوم أمانة':['in','أمانة للمصاريف'],'مصروف حكومي':['out','على العميل'],'مصروف إداري':['out','على العميل'],
'رسوم تحمل على العميل (من الأمانة)':['out','من أمانته'],'رسوم المكتب':['out','على المكتب'],'مصروف من العهدة':['out','على المكتب (عهدة)']};
const moveOf=r=>MOVE[val('money',r,'نوع العملية')];
const flow=rows=>{const f={in:0,out:0,office:0};for(const r of rows){const m=moveOf(r);if(!m)continue;f[m[0]]+=num(r);if(m[1].startsWith('على المكتب'))f.office+=num(r)}
  return {in:round(f.in),out:round(f.out),office:round(f.office)}};
const inOut=(label,f)=>`<div style="margin:6px 0">${label}: <b style="color:#2e8b57">استلمنا ${fm(f.in)}</b> • <b style="color:#c0392b">صرفنا ${fm(f.out)}</b>${f.office?` <small>(منها ${fm(f.office)} على المكتب)</small>`:''}</div>`;
const line=(r,who)=>{const m=moveOf(r),note=r.x?.row?.['البيان']||r.x?.office?.note||r.x?.office?.cat||val('money',r,'ملاحظات');
  return `<div style="border-bottom:1px solid var(--line);padding:6px 0">${m[0]=='in'?'🟢 استلمنا':'🔴 صرفنا'} <b>${fm(num(r))}</b> — ${esc(m[1])}<br><small>${esc([val('money',r,'التاريخ'),who?val('money',r,'العميل')&&name(val('money',r,'العميل')):'',r.fno&&'ملف '+r.fno,val('money',r,'نوع المصروف'),note].filter(Boolean).join(' • '))}</small></div>`};
const moves=(rows,who)=>{const list=rows.filter(moveOf).reverse();return list.length?`<details><summary style="cursor:pointer;padding:8px 0;font-weight:800">📋 الحركة بالتفصيل (${list.length})</summary>${list.slice(0,100).map(r=>line(r,who)).join('')}${list.length>100?'<small>ظاهر آخر 100 حركة</small>':''}</details>`:''};
function auto(rows,id){
  const files=filesOf(id);
  return inOut('من الأول',flow(rows))+(files.length>1?files.map(f=>{const mine=rows.filter(r=>r.fno==f);return mine.length?inOut('ملف '+esc(f),flow(mine)):''}).join(''):'')+moves(rows);
}
function office(){
  const rows=[...R('money')].filter(r=>!r.del).sort((a,b)=>val('money',a,'التاريخ').localeCompare(val('money',b,'التاريخ'))||a.id-b.id);
  const month=rows.filter(r=>val('money',r,'التاريخ').startsWith(day(0).slice(0,7)));
  const owe=R('clients').map(c=>[c,totals(rowsOf(c.id)).due]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
  const card=document.createElement('div');card.className='c';
  card.innerHTML='<b>💼 حركة المكتب</b>'+inOut('الشهر ده',flow(month))+inOut('من الأول',flow(rows))+
    `<details><summary style="cursor:pointer;padding:8px 0;font-weight:800">💰 لينا عند العملاء: ${fm(round(owe.reduce((a,x)=>a+x[1],0)))} ج (${owe.length} عميل)</summary>${owe.map(([c,v])=>`<div data-c="${c.id}" style="cursor:pointer;padding:6px 0;border-bottom:1px solid var(--line)">${esc(c.v[0])}: <b>${fm(v)}</b></div>`).join('')}</details>`+moves(rows,true);
  card.querySelectorAll('[data-c]').forEach(e=>e.onclick=()=>openClient(+e.dataset.c));
  return card;
}
function overlay(html){
  box?.remove();box=document.createElement('div');box.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:50;overflow:auto;padding:16px';
  box.innerHTML='<button type="button" data-x>✕ رجوع</button>'+html;document.body.append(box);
  box.querySelector('[data-x]').onclick=()=>{box.remove();draw()};
}
const opts=a=>a.map(x=>`<option>${esc(x)}</option>`).join('');
function form(kind){
  const c=client_(),files=filesOf(c.id);
  if(kind=='spend'&&!files.length)return alert('اعمل ملف للعميل الأول');
  const title={get:'💵 استلمت من العميل',spend:'💸 صرفت على الملف',fees:'🤝 الأتعاب المتفق عليها'}[kind];
  overlay(`<h3>${title} — ${esc(c.v[0])}</h3><div class="c">
  <label>المبلغ<input id="s_a" type="number" min="0" step="any"></label><label>التاريخ<input id="s_d" type="date" value="${day(0)}"></label>
  <label>الملف<select id="s_f">${opts(files)}${kind=='spend'?'':'<option value="">من غير ملف</option>'}</select></label>
  ${kind=='get'?`<label>استلمتها على إنها<select id="s_k"><option>أتعاب</option><option>أمانة للمصاريف</option></select></label>`:''}
  ${kind=='spend'?`<label>هتتحسب على مين؟<select id="s_k">${opts(Object.keys(SRC))}</select></label><label>نوع المصروف<select id="s_t">${opts(CFG.list('types'))}</select></label>`:''}
  <label>${kind=='spend'?'اتصرف في إيه؟ (العميل هيقراها)':'ملاحظة'}<input id="s_n"></label>
  <button class="p" id="s_ok">حفظ</button></div>`);
  const q=i=>box.querySelector('#'+i);
  XF.mount('simple_'+kind,q('s_ok'));
  if(kind=='spend'){const link=()=>{const w=CFG.rule(q('s_t').value);if(w)q('s_k').value=w.simple};q('s_t').onchange=link;link()}
  q('s_ok').onclick=()=>{
    const amt=Number(q('s_a').value),date=q('s_d').value,fno=q('s_f').value,note=q('s_n').value.trim();
    if(!(amt>0)||!date)return alert('اكتب المبلغ والتاريخ');
    if(kind=='spend'&&!note)return alert('اكتب اتصرف في إيه');
    let r;
    if(kind=='spend'){
      window.__led.put({'التاريخ':date,'كود الملف':fno,'العميل':c.v[0],'نوع المصروف':q('s_t').value,'البيان':note,'المبلغ (ج.م)':amt,'طريقة الدفع':'نقدي','مصدر السداد':SRC[q('s_k').value]},null);
      r=R('money').at(-1);r.v[S.money.f.findIndex(f=>isC(f.split(':')[0]))]=String(c.id);
    }else{
      r={id:Date.now()*1000+Math.floor(Math.random()*1000),v:S.money.f.map(()=>''),fno};
      const set=(i,v)=>{if(i>=0)r.v[i]=String(v)};
      set(S.money.f.findIndex(f=>isC(f.split(':')[0])),c.id);
      set(fi('نوع العملية'),kind=='fees'?'أتعاب متفق عليها':q('s_k').value=='أتعاب'?'محصل من العميل':'رسوم أمانة');
      set(fi('المبلغ'),amt);set(fi('التاريخ'),date);set(fi('ملاحظات'),note);R('money').push(r);
    }
    const extra=XF.take('simple_'+kind);if(Object.keys(extra).length)r.x={...r.x,extra};
    cloudSync();box.remove();draw();
  };
}
function statement(fno){
  const c=client_(),rows=rowsOf(c.id,fno),t=totals(rows);
  const what=r=>r.x?.row?.['البيان']||val('money',r,'ملاحظات')||'—', kind=r=>val('money',r,'نوع المصروف')||val('money',r,'نوع العملية');
  const table=(head,list,cells)=>list.length?`<h3>${head}</h3><table style="width:100%;border-collapse:collapse">${list.map(r=>`<tr>${cells(r).map(x=>`<td style="border:1px solid #8888;padding:5px">${esc(String(x))}</td>`).join('')}</tr>`).join('')}</table>`:'';
  const of=(...types)=>rows.filter(r=>types.includes(val('money',r,'نوع العملية')));
  const spent=of(...SPENT),paid=of('محصل من العميل','رسوم أمانة'),direct=of('رسوم العميل مباشرة');
  const lines=[['إجمالي المصروفات',round(t.spent+t.used)],['الأتعاب',t.fees],['دفعت أتعاب ومصروفات',t.paid],...(t.amana?[['دفعت أمانة',t.amana]]:[]),...(t.trust>0?[['الباقي من أمانتك',t.trust]]:[]),[t.due<0?'ليك عندنا':'الباقي عليك',Math.abs(t.due)]];
  const head=`كشف حساب — ${c.v[0]}${fno?' — ملف '+fno:''}`;
  const body=`<h3>${esc(head)}</h3><small>حتى ${day(0)}</small>`+
    table('المصروفات',spent,r=>[val('money',r,'التاريخ'),what(r),kind(r),fm(num(r))])+
    table('رسوم دفعتها بنفسك',direct,r=>[val('money',r,'التاريخ'),what(r),kind(r),fm(num(r))])+
    table('المدفوعات',paid,r=>[val('money',r,'التاريخ'),val('money',r,'نوع العملية')=='رسوم أمانة'?'أمانة للمصاريف':'دفعة',val('money',r,'ملاحظات'),fm(num(r))])+
    `<div class="c">${lines.map(([l,v])=>l+': <b>'+fm(v)+'</b>').join('<br>')}</div>`;
  overlay(`<label>الملف<select id="s_f"><option value="">كل الملفات</option>${filesOf(c.id).map(f=>`<option ${f==fno?'selected':''}>${esc(f)}</option>`).join('')}</select></label>
  <button type="button" class="p" id="s_p">🖨️ طباعة / PDF</button><button type="button" id="s_w">واتساب</button>${body}`);
  box.querySelector('#s_f').onchange=e=>statement(e.target.value);
  box.querySelector('#s_p').onclick=()=>{
    document.getElementById('print')?.remove();const p=document.createElement('div');p.id='print';p.dir='rtl';p.innerHTML=body;document.body.append(p);window.print();
  };
  box.querySelector('#s_w').onclick=()=>{
    let phone=val('clients',c,'رقم الهاتف').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');
    if(/^01\d{9}$/.test(phone))phone='2'+phone;
    window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(head+'\n'+lines.map(([l,v])=>l+': '+fm(v)+' ج').join('\n')),'_blank');
  };
}
function watch(){
  if(watching||!window.ME)return;watching=true;
  ref().onSnapshot(s=>{const v=!!s.data()?.off;if(v!=off){off=v;if(['file','money'].includes(hist.at(-1)))draw()}},()=>{watching=false});
}
const setOff=v=>{off=v;ref().set({off:v}).catch(()=>alert('لم يتم الحفظ'));draw()};
const prev=draw;
draw=function(){
  prev();
  if(window.ME?.role!='admin')return;
  if(hist.at(-1)=='money'&&!client){watch();if(!off)$('a').querySelector('header').after(office());return}
  if(hist.at(-1)!='file'||!client_())return;
  watch();
  const card=document.createElement('div');card.className='c';
  const btn=(text,fn,cls)=>{const b=document.createElement('button');b.type='button';b.textContent=text;if(cls)b.className=cls;b.onclick=fn;card.append(b)};
  if(off)btn('↩️ رجّع الحساب المبسط',()=>setOff(false));
  else{
    card.innerHTML='<b>💼 الحساب المبسط</b>'+tiles(totals(rowsOf(client)))+auto(rowsOf(client),client);
    btn('💵 استلمت من العميل',()=>form('get'),'p');btn('💸 صرفت على الملف',()=>form('spend'),'p');
    btn('🤝 الأتعاب المتفق عليها',()=>form('fees'));btn('📄 كشف حساب العميل',()=>statement(''));
    btn('🗑️ مش عاجباني، شيل الميزة',()=>{if(confirm('تشيل الحساب المبسط؟ العمليات اللي سجلتها هتفضل في الحسابات.'))setOff(true)});
  }
  $('a').querySelector('header').after(card);
};
})();

/* ترتيب الرئيسية وصفحة العميل: المهم فوق، والباقي تحت عناوين بتتفتح. مفيش حاجة بتتشال */
(()=>{
const css=document.createElement('style');css.textContent=`
.gr{border:1px solid var(--line);border-radius:14px;background:var(--card);margin:10px 0;padding:0 14px}
.gr>summary{cursor:pointer;font-weight:800;padding:14px 0;font-size:16px}
.gr[open]{padding-bottom:12px}
.tl{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:10px 0}
.tl>button{width:100%!important;min-width:0!important;margin:0}
#a .hero{padding:12px 16px}#a .hero .av{width:64px;height:80px}#a .hero .tx b{font-size:20px}#a .hero .tx p,#a .hero .art{display:none}
#a .hero{grid-template-columns:auto 1fr}`;
document.head.append(css);
const opened=new Set();
const el=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e};
function group(title,nodes,key){
  nodes=nodes.filter(Boolean);if(!nodes.length)return null;
  const d=el('details','gr'),s=el('summary'),id=key||title;s.textContent=title;d.append(s,...nodes);
  d.open=opened.has(id);d.addEventListener('toggle',()=>d.open?opened.add(id):opened.delete(id));return d;
}
const tools=nodes=>{if(!nodes.length)return null;const t=el('div','tl');t.append(...nodes);return t};
function home(a){
  const head=a.querySelector(':scope>header'),kids=[...a.children].filter(e=>e!=head);
  const top=kids.filter(e=>e.matches('.hero,.k')||e.querySelector('#pf_name'));
  const alerts=kids.filter(e=>e.classList.contains('alert'));
  const buttons=kids.filter(e=>e.tagName=='BUTTON'),out=buttons.filter(b=>b.textContent.includes('تسجيل الخروج'));
  const rest=kids.filter(e=>![...top,...alerts,...buttons].includes(e)),sections=[],loose=[];
  let cur=null;
  for(const e of rest){
    if(e.tagName=='H3'){const t=e.textContent;cur=sections.find(x=>x[0]==t);if(!cur){cur=[t,[]];sections.push(cur)}e.remove()}
    else if(e.classList.contains('g'))sections.push(['📊 أرقام المكتب',[e]]),cur=null;
    else (cur?cur[1]:loose).push(e);
  }
  sections.forEach(x=>{const full=x[1].filter(n=>!/^(لا يوجد|لا يوجد نشاط بعد)$/.test(n.textContent.trim()));const keep=full.length?full:x[1].slice(0,1);x[1].forEach(n=>{if(!keep.includes(n))n.remove()});x[1]=keep});
  const imports=loose.filter(e=>e.textContent.includes('استيراد'));
  const count=n=>{const items=n.flatMap(x=>x.classList.contains('c')&&!x.classList.contains('e')&&!x.classList.contains('cal')?[x]:[]);return items.length>1?' ('+items.length+')':''};
  a.append(...[head,...top,group('🔔 التنبيهات ('+alerts.length+')',alerts,'alerts'),tools(buttons.filter(b=>!out.includes(b))),...loose.filter(e=>!imports.includes(e)),
    ...sections.map(([t,n])=>group(t+count(n),n,t)),group('📥 استيراد البيانات',imports),...out].filter(Boolean));
}
function file(a){
  const head=a.querySelector(':scope>header'),kids=[...a.children].filter(e=>e!=head);
  const card=t=>kids.find(e=>e.classList.contains('c')&&e.textContent.trim().startsWith(t));
  const who=kids.find(e=>e.querySelector(':scope>button[onclick^="openRec(\'clients\'"]'));
  const simple=kids.find(e=>e.classList.contains('c')&&/^(💼 الحساب المبسط|↩️ رجّع)/.test(e.textContent.trim()));
  const lines=card('رسوم الأمانة المدفوعة'),sections=kids.find(e=>e.classList.contains('g'));
  const archived=card('🗄️ العميل ده في الحفظ');
  const archive=kids.find(e=>e!=archived&&e.classList.contains('c')&&[...e.children].some(b=>b.textContent.includes('حوّله للحفظ')));
  const panel=kids.find(e=>e.classList.contains('c')&&e.querySelector(':scope>#fn'));
  const access=[];const h=kids.findIndex(e=>e.tagName=='H3'&&e.textContent.startsWith('من يرى'));
  if(h>=0)for(let i=h;i<kids.length;i++){const e=kids[i];if(i>h&&!['LABEL','BR','BUTTON'].includes(e.tagName))break;access.push(e);if(e.tagName=='BUTTON')break}
  const account=[],extra=[];
  const button=t=>kids.find(e=>e.tagName=='BUTTON'&&e.textContent.includes(t));
  const edit=button('حذف أو إرجاع أقسام'),remove=button('حذف العميل');
  if(simple){
    for(const d of [...simple.children])if(d.tagName=='DETAILS'||(d.tagName=='DIV'&&d.textContent.includes('استلمنا')))account.push(d);
    const b=[...simple.children].filter(e=>e.tagName=='BUTTON');
    extra.push(...b.filter(x=>x.textContent.includes('شيل الميزة')));
    const main=b.filter(x=>!extra.includes(x));if(main.length)simple.append(tools(main));
  }
  if(lines)account.push(lines);
  const moved=[who,simple,lines,sections,archived,archive,panel,edit,remove,...access];
  a.append(...[head,archived,who,simple,...kids.filter(e=>!moved.includes(e)),group('🧾 تفاصيل الحساب',account),group('📁 أقسام العميل',[sections,edit]),
    group('⚙️ إعدادات العميل',[archive,...extra,...access,panel,remove])].filter(Boolean));
}
const prev=draw;
draw=function(){prev();const k=hist.at(-1),a=$('a');if(k=='home')home(a);if(k=='file'&&client)file(a)};
window.bellTap=()=>{if(hist.at(-1)!='home')return go('home');const g=document.querySelector('.alert')?.closest('details');
  if(!g)return alert('مفيش تنبيهات دلوقتي');g.open=true;g.scrollIntoView({behavior:'smooth'})};
draw();
})();

/* صفحة الحسابات منظمة: كل مبلغ في خانة واحدة بس (عرض بس، البيانات زي ما هي) */
(()=>{
const css=document.createElement('style');css.textContent=`
.ac-t{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin:8px 0}
.ac-t>button{width:100%;margin:0;min-width:0}.ac-t>button.on{background:#C9A45C;color:#0B1A36;font-weight:800}
.ac-b{cursor:pointer;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ac-r{display:flex;justify-content:space-between;gap:10px}.ac-r>b{white-space:nowrap;font-size:17px}`;
document.head.append(css);
let tab='all',q='',more=50;
const type=r=>val('money',r,'نوع العملية'), num=r=>Number(val('money',r,'المبلغ'))||0;
const sum=(l,...t)=>Math.round(l.filter(r=>!t.length||t.includes(type(r))).reduce((a,r)=>a+num(r),0)*100)/100;
const CLIENT=['أتعاب متفق عليها','محصل من العميل','رسوم أمانة'];
/* القاعدة: كل عملية ليها مكان واحد */
function where(r){
  if(r.x?.cu&&!r.x.row)return 'custody';
  if(CLIENT.includes(type(r)))return 'client';
  if(type(r)=='رسوم المكتب'&&!r.x?.row)return 'office';
  return 'files';
}
const WHO={'مصروف حكومي':'على العميل','مصروف إداري':'على العميل','رسوم تحمل على العميل (من الأمانة)':'من أمانة العميل','رسوم العميل مباشرة':'العميل دفعها بنفسه','رسوم المكتب':'على المكتب'};
const TABS={
  all:['📊 الملخص'],
  client:['🟢 من العملاء','الأتعاب المتفق عليها، والفلوس اللي استلمناها من العملاء.'],
  files:['📒 على الملفات','أي مصروف اتصرف على ملف، ومكتوب جنبه هيتحسب على مين.'],
  office:['🏢 المكتب','مصاريف المكتب نفسه. مابتتحسبش على أي عميل.'],
  custody:['💼 العهدة','فلوس سلمناها للموظفين وتسويتها، واللي اتصرف منها من غير ملف.']
};
function totals(k,l){
  if(k=='client')return [['استلمنا',sum(l,'محصل من العميل','رسوم أمانة')],['منها أمانة',sum(l,'رسوم أمانة')],['أتعاب متفق عليها (لسه مش فلوس)',sum(l,'أتعاب متفق عليها')]];
  if(k=='files')return [['الإجمالي',sum(l)],['على العملاء',sum(l,'مصروف حكومي','مصروف إداري')],['من الأمانة',sum(l,'رسوم تحمل على العميل (من الأمانة)')],['على المكتب',sum(l,'رسوم المكتب')],['دفعها العميل',sum(l,'رسوم العميل مباشرة')]];
  if(k=='office')return [['الإجمالي',sum(l)]];
  return [['سلمنا عهد',sum(l,'عهدة موظف')],['اتصرف منها من غير ملف',sum(l,'مصروف من العهدة')]];
}
const line=a=>a.filter((x,i)=>!i||x[1]).map(([t,v])=>`${t}: <b>${fm(v)}</b>`).join(' • ');
function row(r){
  const k=where(r),cid=val('money',r,'العميل'),t=type(r);
  const title=k=='office'?r.x?.office?.cat||val('money',r,'نوع المصروف')||'مصروف مكتب':k=='custody'?t+' — '+(r.x.cu.emp||''):name(cid)||'بدون عميل';
  const who=k=='client'?t:k=='files'?(WHO[t]||t)+(r.x?.cu?' • من عهدة '+r.x.cu.emp:''):'';
  const note=r.x?.row?.['البيان']??r.x?.office?.note??val('money',r,'ملاحظات');
  const got=t=='محصل من العميل'||t=='رسوم أمانة';
  return `<div class="c"><div class="ac-r"><span><b>${esc(title)}</b>${r.fno?' • ملف '+esc(r.fno):''}</span><b style="color:${got?'#2e8b57':k=='files'||k=='office'?'#c0392b':'inherit'}">${fm(num(r))} ج</b></div>
  <small>${esc([val('money',r,'التاريخ'),who,val('money',r,'نوع المصروف'),note].filter(Boolean).join(' • '))}</small>${XF.html(r.x?.extra)}${r.att?.length?'<br>'+attButtons('money',r,r.att[0]):''}</div>`;
}
function page(a){
  const header=a.querySelector(':scope>header'),kids=[...a.children].filter(e=>e!=header);
  const button=t=>kids.find(e=>e.tagName=='BUTTON'&&e.textContent.includes(t));
  const holds=t=>kids.find(e=>e.tagName=='DIV'&&e.textContent.trim().startsWith(t));
  const add=button('عملية مالية'),ledger=button('مصروفات الملفات'),office=button('مصروفات المكتب'),custody=button('عهدة الموظفين'),excel=button('Excel');
  const imp=holds('📥 استيراد مصروفات'),moving=holds('💼 حركة المكتب'),bulk=kids.find(e=>e.dataset.bulk),warn=holds('⚠️');
  const all=R('money').filter(r=>!r.del).sort((x,y)=>val('money',y,'التاريخ').localeCompare(val('money',x,'التاريخ'))||y.id-x.id);
  const of=k=>all.filter(r=>where(r)==k);
  const el=(html,cls)=>{const d=document.createElement('div');if(cls)d.className=cls;d.innerHTML=html;return d};
  const tabs=el('','ac-t');
  for(const k in TABS){const b=document.createElement('button');b.type='button';b.textContent=TABS[k][0];if(k==tab)b.className='on';b.onclick=()=>{tab=k;q='';more=50;draw()};tabs.append(b)}
  const out=[header,tabs,warn];
  if(tab=='all'){
    for(const k of ['client','files','office','custody']){const l=of(k);const c=el(`<b>${TABS[k][0]}</b><span>${line(totals(k,l).slice(0,2))}</span>`,'c ac-b');c.onclick=()=>{tab=k;q='';more=50;draw()};out.push(c)}
    out.push(moving);
    const tools=document.createElement('details');tools.className='gr';tools.innerHTML='<summary>⚙️ أدوات</summary>';tools.append(...[excel,bulk].filter(Boolean));out.push(tools);
  }else{
    const l=of(tab);
    out.push(el(`<small>${TABS[tab][1]}</small><br>${line(totals(tab,l))}`,'c'),{client:add,files:ledger,office,custody}[tab]);
    if(tab=='files'&&imp){const d=document.createElement('details');d.className='gr';d.innerHTML='<summary>📥 استيراد من إكسل</summary>';d.append(imp);if(imp.textContent.includes('هيتسجل'))d.open=true;out.push(d)}
    const search=document.createElement('input');search.placeholder='🔍 ابحث بالاسم أو رقم الملف أو البيان';search.value=q;
    const list=el('');
    const show=()=>{const found=l.map(r=>[r,row(r)]).filter(([,h])=>!q||h.replace(/<[^>]+>/g,' ').includes(q));
      list.innerHTML=found.slice(0,more).map(x=>x[1]).join('')||'<div class="c">مفيش حاجة هنا.</div>';
      if(found.length>more){const b=document.createElement('button');b.type='button';b.textContent='عرض المزيد ('+(found.length-more)+')';b.onclick=()=>{more+=50;show()};list.append(b)}};
    search.oninput=()=>{q=search.value.trim();more=50;show()};show();out.push(search,list);
  }
  a.replaceChildren(...out.filter(Boolean));
}
const prev=draw;
draw=function(){prev();if(hist.at(-1)=='money'&&!client)page($('a'))};
})();

/* لوحة التحكم (للمدير): القوايم، الأقسام، الخانات، وربط نوع المصروف باللي بيتحمله */
window.CFG=(()=>{
const DEF={types:['رسوم جهات حكومية','رسوم عامة','انتقالات','تصوير وطباعة','إكرامية','أخرى'],
  office:['صيانة أجهزة','مرافق حكومية','بوفيه','نظافة','أدوات مكتبية','إكرامية','مشتريات','انتقالات','أخرى'],status:[...S.files.tabs]};
const LISTS={types:'أنواع المصروف (العهدة والصرف على الملفات)',office:'بنود مصروفات المكتب',status:'حالات الملف'};
/* نفس الاختيار بصيغته في شاشة "صرفت على الملف" وفي شاشة العهدة */
const WHO={client:{label:'على العميل',simple:'على العميل',custody:'من فلوس المكتب ومستحق على العميل'},
  trust:{label:'من أمانته',simple:'من أمانته',custody:'أمانة'},office:{label:'على المكتب',simple:'على المكتب',custody:'من فلوس المكتب وتكلفة عليه'}};
S.panel=P('🎛️','لوحة التحكم');
const names={};for(const k in S)names[k]=S[k].t;
let cfg={},fields={},watching=false,open='',section='clients';
const list=k=>cfg[k]?.length?cfg[k]:DEF[k];
const doc=id=>firebase.firestore().collection('settings').doc(id);
function apply(){for(const k in S)if(names[k]!==undefined)S[k].t=cfg.names?.[k]||names[k];S.files.tabs=list('status')}
function save(patch){cfg={...cfg,...patch};apply();doc('panel').set(cfg).catch(()=>alert('لم يتم الحفظ: تأكد من الإنترنت'));draw()}
function watch(){
  if(watching||!window.ME)return;watching=true;
  const redraw=()=>{if(!hist.at(-1).endsWith('+')&&!document.activeElement?.matches('input,textarea,select'))draw()};
  doc('panel').onSnapshot(s=>{cfg=s.data()||{};apply();redraw()},()=>{watching=false});
  doc('fields').onSnapshot(s=>{fields=s.data()?.custom||{};if(hist.at(-1)=='panel')redraw()},()=>{});
}
const el=(tag,text,fn)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(fn){e.type='button';e.onclick=fn}return e};
const row=(label,...buttons)=>{const d=el('div');d.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--line);padding:6px 0';
  const t=el('span',label);t.style.flex='1';d.append(t,...buttons);return d};
const ask=(text,old)=>(prompt(text,old||'')||'').replace(/[<>&"'`\\]/g,'').trim();
function group(id,title,nodes){const d=el('details');d.className='gr';d.open=open==id;d.append(el('summary',title),...nodes);
  d.addEventListener('toggle',()=>{if(d.open)open=id;else if(open==id)open=''});return d}
function editList(k){
  const items=list(k),set=a=>save({[k]:a});
  const used=v=>k=='status'&&R('files').some(f=>val('files',f,'الحالة')==v);
  const nodes=items.map((v,i)=>{
    if(v=='أخرى'||(k=='status'&&DEF.status.includes(v)))return row(v+' (أساسي)');
    return row(v,el('button','✏️',()=>{if(used(v))return alert('فيه ملفات على الحالة دي، غيّر حالتها الأول');const n=ask('الاسم الجديد',v);if(n&&!items.includes(n))set(items.map((x,j)=>j==i?n:x))}),
      el('button','🗑️',()=>{if(used(v))return alert('فيه ملفات على الحالة دي');if(confirm('تشيل «'+v+'» من القايمة؟ القديم هيفضل زي ما هو.'))set(items.filter((_,j)=>j!=i))}))});
  nodes.push(el('button','+ إضافة اختيار',()=>{const n=ask('اسم الاختيار الجديد');if(n&&!items.includes(n))set([...items.filter(x=>x!='أخرى'),n,...items.filter(x=>x=='أخرى')])}));
  return nodes;
}
function links(){
  const note=el('small','لما تختار نوع المصروف، البرنامج يحدد لوحده مين يتحمله (وتقدر تغيره وقتها).');
  return [note,...list('types').map(t=>{const d=el('label',t),s=el('select');
    s.append(new Option('من غير ربط',''),...Object.entries(WHO).map(([v,w])=>new Option(w.label,v)));s.value=cfg.rules?.[t]||'';
    s.onchange=()=>{s.blur();save({rules:{...cfg.rules,[t]:s.value}})};d.append(s);return d})];
}
function sections(){
  const hidden=window.HIDDEN||[];
  return Object.keys(names).filter(k=>names[k]&&!['home','file','panel','settings','users'].includes(k)).map(k=>row(S[k].t,
    el('button','✏️ الاسم',()=>{const n=ask('اسم القسم (سيبه فاضي يرجع للأصلي)',S[k].t);save({names:{...cfg.names,[k]:n}})}),
    el('button',hidden.includes(k)?'👁️ إظهار':'🙈 إخفاء',()=>{const next=hidden.includes(k)?hidden.filter(x=>x!=k):[...hidden,k];window.HIDDEN=next;window.saveHidden?.(next);draw()})));
}
function fieldEditor(){
  const pick=el('label','القسم'),s=el('select');s.append(...LIVE.map(k=>new Option(S[k].t,k)));s.value=section;s.onchange=()=>{section=s.value;s.blur();draw()};pick.append(s);
  const mine=(fields[section]||[]).map((f,i)=>row(f.n+(f.off?' (مخفية)':''),el('button',f.off?'إظهار':'إخفاء',()=>window.toggleField(section,i))));
  const name=el('input');name.id='fn';name.placeholder='اسم الخانة الجديدة';
  const kind=el('select');kind.id='ft';kind.append(new Option('كلام أو رقم','t'),new Option('تاريخ','d'),new Option('ملاحظة طويلة','a'));
  return [pick,...mine,name,kind,el('button','+ إضافة الخانة',()=>{name.blur();window.addField(section)})];
}
/* أقسام ينفع سجلاتها تظهر جوه صفحة العميل */
const LINKABLE=['cases','sessions','tasks','visits','docs','poa','orig'];
const check=(label,on,change)=>{const l=el('label'),c=el('input');c.type='checkbox';c.checked=on;c.style.width='auto';c.onchange=()=>{c.blur();change(c.checked)};l.style.display='block';l.append(c,' '+label);return l};
const flip=(a,v,on)=>on?[...new Set([...a,v])]:a.filter(x=>x!=v);
function dailyLinks(){
  const d=cfg.daily||{},set=x=>save({daily:{...d,...x}});
  const pick=el('label','يوميات الزملاء تتضاف على العميل إزاي؟'),s=el('select');
  s.append(new Option('تلقائي: من اسم العميل أو رقم الملف','auto'),new Option('بس البنود اللي اتحدد لها عميل وقت الحفظ','manual'),new Option('ماتتضافش على العميل','off'));
  s.value=d.mode||'auto';s.onchange=()=>{s.blur();set({mode:s.value})};pick.append(s);
  const who=[...new Set([...(window.staff?window.staff().map(u=>u.name):[]),...R('daily').map(r=>r.by&&r.entries?r.by:''),...(d.skip||[])])].filter(Boolean);
  return [pick,el('small','يوميات مين تظهر عند العملاء؟'),...who.map(w=>check(w,!(d.skip||[]).includes(w),on=>set({skip:flip(d.skip||[],w,!on)}))),
    el('small','ولو بند اتربط غلط، افتح العميل ودوس "فك من العميل".')];
}
function clientLinks(){
  return [el('small','علّم على القسم اللي عايز سجلاته تظهر على طول جوه صفحة العميل:'),...LINKABLE.map(k=>check(S[k].t,(cfg.show||[]).includes(k),on=>save({show:flip(cfg.show||[],k,on)})))];
}
function linked(a){
  const first=a.querySelector(':scope>details.gr');
  for(const k of cfg.show||[]){
    const rows=R(k).filter(r=>S[k].f.some((f,i)=>isC(f.split(':')[0])&&r.v[i]==client));if(!rows.length)continue;
    const d=el('div');d.innerHTML='<h3>'+esc(S[k].t)+' ('+rows.length+')</h3>'+rows.map(r=>card(k,r)).join('');a.insertBefore(d,first);
  }
}
function page(a){
  const header=a.querySelector(':scope>header');header.querySelector('b').textContent='🎛️ '+S.panel.t;
  if(window.ME?.role!='admin')return a.replaceChildren(header,el('div','للمدير بس.'));
  a.replaceChildren(header,
    ...Object.keys(LISTS).map(k=>group(k,'📋 '+LISTS[k],editList(k))),
    group('links','🔗 الربط: مين يتحمل المصروف',links()),
    group('daily','📝 ربط اليوميات بالعميل',dailyLinks()),
    group('client','👤 ربط الأقسام بصفحة العميل',clientLinks()),
    group('sections','🗂️ الأقسام: الاسم والإخفاء',sections()),
    group('fields','➕ خانات الأقسام',fieldEditor()));
}
const prev=draw;
draw=function(){
  prev();watch();
  const k=hist.at(-1),a=$('a');
  if(k=='panel')page(a);
  if(k=='file'&&client)linked(a);
  if(k=='home'&&window.ME?.role=='admin'){const b=el('button','🎛️ '+S.panel.t,()=>go('panel'));b.className='p';
    const t=a.querySelector(':scope>.tl');if(t)t.prepend(b);else a.querySelector('header').after(b)}
  /* القسم المخفي يختفي من القايمة الجانبية و"المزيد" وصفحة العميل */
  const off=window.HIDDEN||[];
  document.querySelectorAll('nav button[onclick^="go("],#a .g button[onclick^="go("]').forEach(b=>{const key=b.getAttribute('onclick').match(/go\('(\w+)'\)/)?.[1];b.style.display=off.includes(key)?'none':''});
  document.querySelectorAll('nav button[onclick^="go("]').forEach(b=>{const key=b.getAttribute('onclick').match(/go\('(\w+)'\)/)?.[1],text=b.lastChild;
    if(key&&key!='home'&&key!='more'&&S[key]&&text){const span=b.querySelector('span');if(text!=span&&text.nodeType==3)text.textContent=S[key].t}});
};
return {list,get:()=>cfg,save,rule:t=>WHO[cfg.rules?.[t]],daily:()=>cfg.daily||{}};
})();
