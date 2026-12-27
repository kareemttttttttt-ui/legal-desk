/* مركز التحكم (MASTER CONTROL CENTER): أقسام جديدة، أتمتة، شكل البرنامج، أرقام وأخطاء */
(()=>{
const cfg=()=>window.CFG.get(), save=p=>window.CFG.save(p);
const admin=()=>window.ME?.role=='admin';
const col=()=>firebase.firestore().collection('custom');
const newId=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const el=(tag,text,fn)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(fn){e.type='button';e.onclick=fn}return e};
const ask=(t,old)=>(prompt(t,old||'')||'').replace(/[<>&"'`\\]/g,'').trim();
const field=(label,input)=>{const l=el('label',label);l.append(input);return l};
const select=(pairs,value,change)=>{const s=el('select');pairs.forEach(([v,t])=>s.append(new Option(t,v)));s.value=value;if(change)s.onchange=()=>{s.blur();change(s.value)};return s};
const input=(value,type)=>{const i=el(type=='note'?'textarea':'input');if(type!='note')i.type=type=='date'?'date':type=='number'?'number':'text';i.value=value||'';return i};
const line=(label,...buttons)=>{const d=el('div');d.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-bottom:1px solid var(--line);padding:6px 0';const s=el('span',label);s.style.flex='1';d.append(s,...buttons);return d};
const opened=new Set();
const group=(title,nodes)=>{const d=el('details');d.className='gr';d.open=opened.has(title);d.append(el('summary',title),...nodes);d.addEventListener('toggle',()=>d.open?opened.add(title):opened.delete(title));return d};
const redraw=()=>{if(!hist.at(-1).endsWith('+')&&!document.activeElement?.matches('input,textarea,select'))draw()};

/* ---------- سجل الأخطاء (على الجهاز ده) ---------- */
const errors=()=>{try{return JSON.parse(localStorage.getItem('ld-errors')||'[]')}catch(e){return []}};
const note=m=>{try{localStorage.setItem('ld-errors',JSON.stringify([{at:new Date().toLocaleString('ar-EG'),m:String(m).slice(0,200)},...errors()].slice(0,30)))}catch(e){}};
addEventListener('error',e=>note(e.message));addEventListener('unhandledrejection',e=>note(e.reason?.message||e.reason));

/* ---------- الأقسام الجديدة ---------- */
const TYPES=[['t','كلام'],['number','رقم'],['date','تاريخ'],['note','كلام طويل'],['client','عميل من البرنامج']];
let recs=[],sub='',stop=null,editing=null,find='';
const mods=()=>cfg().modules||[];
const visible=m=>!m.off&&(admin()||(cfg().open||[]).includes(m.id));
function listen(){
  if(!window.ME)return;
  const open=(cfg().open||[]).slice(0,10),key=admin()?'admin':open.join();
  if(key==sub)return;sub=key;stop?.();stop=null;recs=[];
  if(!admin()&&!open.length)return;
  stop=(admin()?col():col().where('mod','in',open)).onSnapshot(s=>{recs=s.docs.map(d=>d.data()).sort((a,b)=>b.id-a.id);redraw()},()=>{sub=''});
}
function register(){
  const ids=new Set(mods().filter(visible).map(m=>'c_'+m.id));
  for(const k in S)if(k.startsWith('c_')&&!ids.has(k))delete S[k];
  for(const m of mods())if(visible(m)){const k='c_'+m.id;S[k]=S[k]||P(m.icon||'📁',m.name);S[k].t=m.name}
}
const put=r=>{const i=recs.findIndex(x=>x.id==r.id);i<0?recs.unshift(r):recs[i]=r;
  col().doc(String(r.id)).set(JSON.parse(JSON.stringify(r))).catch(()=>alert('لم يتم الحفظ: انشر قواعد Firebase الجديدة وتأكد من الإنترنت'))};
const show=(f,v)=>f.t=='client'?name(+v):f.t=='number'?fm(v):v;
const cells=(m,r)=>m.fields.map((f,i)=>r.vals[f.id]?(i?'<br><small>':'<b>')+esc(f.n)+': '+esc(show(f,r.vals[f.id]))+(i?'</small>':'</b>'):'').join('')||'<b>سجل</b>';
function modulePage(a,m){
  const header=a.querySelector(':scope>header');header.querySelector('b').textContent=(m.icon||'📁')+' '+m.name;
  const out=[header],mine=recs.filter(r=>r.mod==m.id),live=mine.filter(r=>!r.del),bin=mine.filter(r=>r.del);
  if(!m.fields.length)out.push(el('div','القسم ده لسه من غير خانات. ضيفها من مركز التحكم.'));
  else if(admin()){
    if(editing){
      const vals={...editing.vals},box=el('div');box.className='c';
      m.fields.forEach(f=>{const i=f.t=='client'?select([['','—'],...R('clients').map(c=>[String(c.id),c.v[0]])],vals[f.id]||''):input(vals[f.id],f.t);i.dataset.f=f.id;box.append(field(f.n,i))});
      const ok=el('button','حفظ',()=>{const v={};box.querySelectorAll('[data-f]').forEach(i=>v[i.dataset.f]=i.value.trim());
        if(!Object.values(v).some(Boolean))return alert('اكتب بيانات الأول');
        put({...editing,vals:v});editing=null;document.activeElement?.blur();draw()});ok.className='p';
      box.append(ok,el('button','إلغاء',()=>{editing=null;draw()}));out.push(box);
    }else{const b=el('button','+ إضافة',()=>{editing={id:newId(),mod:m.id,vals:{},by:firebase.auth().currentUser?.uid||'',at:new Date().toLocaleString('ar-EG')};draw()});b.className='p';out.push(b)}
  }
  const search=input(find);search.placeholder='🔍 ابحث';const list=el('div');
  const render=()=>{list.textContent='';const found=live.filter(r=>!find||m.fields.some(f=>String(show(f,r.vals[f.id]||'')).includes(find)));
    for(const r of found){const d=el('div');d.className='c';d.innerHTML=cells(m,r)+'<br>';
      if(admin())d.append(el('button','✏️ تعديل',()=>{editing={...r};draw();scrollTo(0,0)}),el('button','🗑️ مسح',()=>{if(confirm('نقل للمحذوفات؟')){put({...r,del:new Date().toLocaleString('ar-EG')});draw()}}));list.append(d)}
    if(!found.length)list.append(el('div','مفيش بيانات.'))};
  search.oninput=()=>{find=search.value.trim();render()};render();out.push(search,list);
  out.push(el('button','تصدير Excel',()=>{const w=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([m.fields.map(f=>f.n),...live.map(r=>m.fields.map(f=>show(f,r.vals[f.id]||'')))]);w.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(w,ws,'بيانات');XLSX.writeFile(w,'قسم-'+day(0)+'.xlsx')}));
  if(admin()&&bin.length)out.push(group('🗑️ المحذوفات ('+bin.length+')',bin.map(r=>{const d=el('div');d.className='c';d.innerHTML=cells(m,r)+'<br>';
    d.append(el('button','↩️ استرجاع',()=>{const x={...r};delete x.del;put(x);draw()}),el('button','❌ حذف نهائي',()=>{if((prompt('حذف نهائي، مالوش رجوع. اكتب: مسح')||'').trim()!='مسح')return;
      col().doc(String(r.id)).delete().catch(()=>alert('لم يتم الحذف'));recs=recs.filter(x=>x.id!=r.id);draw()}));return d})));
  a.replaceChildren(...out);
}
function moduleEditor(){
  const set=list=>save({modules:list}),change=(m,patch)=>set(mods().map(x=>x.id==m.id?{...x,...patch}:x));
  const open=cfg().open||[];
  return [...mods().map(m=>{
    const name_=el('input');name_.placeholder='اسم خانة جديدة';const kind=select(TYPES,'t');
    return group((m.off?'(مخفي) ':'')+(m.icon||'📁')+' '+m.name,[
      el('button','✏️ الاسم',()=>{const n=ask('اسم القسم',m.name);if(n)change(m,{name:n})}),
      el('button','😀 الأيقونة',()=>{const n=ask('اكتب إيموجي',m.icon);if(n)change(m,{icon:n})}),
      el('button',m.off?'👁️ إظهار':'🙈 إخفاء',()=>change(m,{off:!m.off})),
      el('button',open.includes(m.id)?'👥 الموظفين بيشوفوه (اقفله)':'🔒 للمدير بس (افتحه للموظفين)',()=>{if(!open.includes(m.id)&&open.length>=10)return alert('أقصى حاجة ١٠ أقسام مفتوحة للموظفين');save({open:open.includes(m.id)?open.filter(x=>x!=m.id):[...open,m.id]})}),
      ...m.fields.map((f,i)=>line(f.n+' — '+TYPES.find(t=>t[0]==f.t)[1],el('button','✏️',()=>{const n=ask('اسم الخانة',f.n);if(n)change(m,{fields:m.fields.map((x,j)=>j==i?{...x,n}:x)})}),
        el('button','🗑️',()=>{if(confirm('تشيل الخانة «'+f.n+'»؟'))change(m,{fields:m.fields.filter((_,j)=>j!=i)})}))),
      name_,kind,el('button','+ إضافة خانة',()=>{const n=name_.value.replace(/[<>&"'`\\]/g,'').trim();if(!n)return alert('اكتب اسم الخانة');name_.blur();change(m,{fields:[...m.fields,{id:'f'+newId(),n,t:kind.value}]})})]);
  }),el('button','➕ قسم جديد',()=>{const n=ask('اسم القسم الجديد');if(!n)return;opened.add('📁 '+n);set([...mods(),{id:String(newId()),name:n,icon:'📁',fields:[]}])})];
}

/* ---------- الأتمتة: لما يحصل → بشرط → اعمل ---------- */
const SECTIONS=['clients','files','cases','sessions','tasks','visits','poa','orig','docs','money','daily'];
const rules=()=>cfg().auto||[];
const labels=k=>S[k].f.map(f=>f.split(':')[0]);
const statusOf=(k,r)=>val(k,r,'الحالة');
let seen=new Map();
const remember=()=>{seen=new Map();for(const k of SECTIONS)if(S[k].f.includes('الحالة'))for(const r of R(k))seen.set(k+r.id,statusOf(k,r))};
const clientOf=(k,r)=>{if(k=='clients')return r.id;const i=S[k].f.findIndex(f=>isC(f.split(':')[0]));return i<0?'':r.v[i]||''};
function act(rule,k,r){
  const cid=clientOf(k,r),who=cid?name(+cid):'',text=(rule.text||rule.name).replace('{العميل}',who).replace('{القسم}',S[k].t);
  if(rule.action=='task'){
    const t={id:newId(),fno:r.fno||'',v:S.tasks.f.map(()=>'')};
    const set=(l,v)=>{const i=labels('tasks').indexOf(l);if(i>=0)t.v[i]=String(v||'')};
    set('المهمة',text);set('العميل',cid);set('الموظف',rule.who);set('الحالة','جديدة');set('تاريخ التسليم',day(Number(rule.days)||0));R('tasks').push(t);
  }
  R('log').push({at:new Date().toLocaleString('ar-EG'),t:'⚡ '+rule.name,after:[text,S[k].t],auto:rule.action,d:day(0)});
}
function automate(){
  const active=rules().filter(x=>!x.off);if(!active.length)return;
  for(const k of SECTIONS){
    const hits=active.filter(x=>x.section==k);if(!hits.length)continue;
    const fresh=R(k).filter(r=>!r.by);
    for(const rule of hits){
      const found=rule.when=='add'?(fresh.length>5?[]:fresh):R(k).filter(r=>r.by&&seen.has(k+r.id)&&seen.get(k+r.id)!=statusOf(k,r));
      for(const r of found){
        const v=rule.field?String(isC(rule.field)?name(+clientOf(k,r)):val(k,r,rule.field)):'';
        if(!rule.field||v.includes(rule.value))act(rule,k,r);
      }
    }
  }
}
const oldSync=window.cloudSync;
window.cloudSync=()=>{try{automate()}catch(e){note('أتمتة: '+e.message)}oldSync();remember()};
let draft={section:'clients',when:'add',field:'',value:'',action:'task',text:'',who:'',days:1};
function autoEditor(){
  const set=list=>save({auto:list});
  const d=draft,keep=p=>{draft={...draft,...p};draw()};
  const names=[...new Set([...(window.staff?window.staff().map(u=>u.name):[])])];
  const value=input(d.value),text=input(d.text),days=input(d.days,'number');
  value.oninput=()=>draft.value=value.value;text.oninput=()=>draft.text=text.value;days.oninput=()=>draft.days=days.value;
  const status=S[d.section].f.includes('الحالة');
  return [...rules().map((x,i)=>line((x.off?'⏸️ ':'⚡ ')+x.name,el('button',x.off?'تشغيل':'إيقاف',()=>set(rules().map((y,j)=>j==i?{...y,off:!y.off}:y))),
      el('button','✏️',()=>{draft={...x,edit:x.id};draw()}),el('button','🗑️',()=>{if(confirm('تمسح القاعدة؟'))set(rules().filter((_,j)=>j!=i))}))),
    el('b',d.edit?'تعديل قاعدة':'قاعدة جديدة'),
    field('لما في قسم',select(SECTIONS.map(k=>[k,S[k].t]),d.section,v=>keep({section:v,field:'',when:'add'}))),
    field('يحصل',select([['add','إضافة سجل جديد'],...(status?[['status','تغيير الحالة']]:[])],d.when,v=>keep({when:v}))),
    field('بشرط (اختياري): الخانة',select([['','من غير شرط'],...labels(d.section).map(l=>[l,l])],d.field,v=>keep({field:v}))),
    ...(d.field?[field('فيها الكلام ده',value)]:[]),
    field('اعمل',select([['task','مهمة جديدة'],['alert','تنبيه للمدير في الرئيسية']],d.action,v=>keep({action:v}))),
    field('نص المهمة أو التنبيه (ممكن تكتب {العميل})',text),
    ...(d.action=='task'?[field('الموظف',select([['','من غير'],...names.map(n=>[n,n])],d.who,v=>keep({who:v}))),field('التسليم بعد كام يوم',days)]:[]),
    el('button',d.edit?'حفظ التعديل':'+ إضافة القاعدة',()=>{
      const t=draft.text.replace(/[<>&"'`\\]/g,'').trim();if(!t)return alert('اكتب نص المهمة أو التنبيه');
      if(draft.field&&!draft.value.trim())return alert('اكتب قيمة الشرط');
      const rule={...draft,text:t,name:t.slice(0,40),value:draft.value.trim(),id:draft.edit||String(newId())};delete rule.edit;
      set(draft.id&&draft.edit?rules().map(x=>x.id==draft.edit?rule:x):[...rules(),rule]);
      draft={section:'clients',when:'add',field:'',value:'',action:'task',text:'',who:'',days:1};document.activeElement?.blur();draw()}),
    el('b','سجل التنفيذ'),...R('log').filter(l=>l.auto).slice(-20).reverse().map(l=>el('div',l.at+' — '+l.t+' — '+l.after.join(' | '))),
    el('small','القواعد بتشتغل وقت ما حد يضيف أو يعدل من البرنامج. استيراد الإكسل (أكتر من ٥ سجلات مرة واحدة) مابيشغلهاش.')];
}

/* ---------- الشكل والترتيب ---------- */
const style=document.createElement('style');document.head.append(style);
const BASE_TITLE=document.title;
function theme(){
  const t=cfg().theme||{},ok=c=>/^#[0-9a-f]{6}$/i.test(c||'');
  style.textContent=(ok(t.main)?`header,nav,.p,#a .hero{background:${t.main}!important}`:'')+(ok(t.accent)?`header{border-bottom-color:${t.accent}!important}.p,nav{border-color:${t.accent}!important}nav button.on,.ac-t>button.on{background:${t.accent}!important}h3{border-right-color:${t.accent}!important}`:'');
  document.title=t.title||BASE_TITLE;
  const app=document.querySelector('.appn');if(app&&t.title&&app.lastChild.nodeType==3&&app.lastChild.textContent.trim()!=t.title)app.lastChild.textContent=' '+t.title;
}
function order(){
  const list=cfg().order||[];if(!list.length)return;
  const now=Object.keys(S),want=[...list.filter(k=>S[k]),...now.filter(k=>!list.includes(k))];
  if(want.join()==now.join())return;
  const all={...S};for(const k of now)delete S[k];for(const k of want)S[k]=all[k];
}
function looks(){
  const t=cfg().theme||{},set=p=>save({theme:{...t,...p}});
  const color=(label,key,def)=>{const i=el('input');i.type='color';i.value=t[key]||def;i.onchange=()=>{i.blur();set({[key]:i.value})};return field(label,i)};
  const keys=Object.keys(S).filter(k=>S[k].t&&!['home','file','panel'].includes(k));
  const move=(i,to)=>{const a=[...keys];[a[i],a[to]]=[a[to],a[i]];save({order:a});draw()};
  return [el('button','✏️ اسم البرنامج',()=>{const n=ask('اسم البرنامج (فاضي يرجع للأصلي)',t.title);set({title:n})}),
    color('اللون الأساسي','main','#0f2247'),color('لون التمييز','accent','#c9a45c'),el('button','↩️ رجّع الألوان الأصلية',()=>set({main:'',accent:''})),
    group('↕️ ترتيب الأقسام',keys.map((k,i)=>line(S[k].t,el('button','▲',()=>i&&move(i,i-1)),el('button','▼',()=>i<keys.length-1&&move(i,i+1)))))];
}

/* ---------- لوحة الأرقام ---------- */
function numbers(){
  const tasks=R('tasks'),done=tasks.filter(r=>statusOf('tasks',r)=='مكتملة').length;
  const late=tasks.filter(r=>{const d=val('tasks',r,'تاريخ التسليم');return d&&d<day(0)&&!['مكتملة','ملغاة'].includes(statusOf('tasks',r))}).length;
  const money=(...t)=>R('money').filter(r=>t.includes(val('money',r,'نوع العملية'))).reduce((a,r)=>a+(Number(val('money',r,'المبلغ'))||0),0);
  const rows=[...['clients','files','cases','sessions','visits','poa','docs'].map(k=>[S[k].t,R(k).length]),['المهام',tasks.length],['مهام مكتملة',done],['مهام متأخرة',late],
    ['استلمنا من العملاء',fm(money('محصل من العميل','رسوم أمانة'))],['أتعاب متفق عليها',fm(money('أتعاب متفق عليها'))],['عمليات الأتمتة',R('log').filter(l=>l.auto).length],
    ...mods().map(m=>[m.name,recs.filter(r=>r.mod==m.id&&!r.del).length]),...(window.staff?window.staff():[]).map(u=>['مهام '+u.name+' المكتملة',tasks.filter(r=>val('tasks',r,'الموظف')==u.name&&statusOf('tasks',r)=='مكتملة').length])];
  return [...rows.map(([l,v])=>line(l,el('b',String(v)))),el('button','تصدير Excel',()=>{const w=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([['البيان','العدد'],...rows]);w.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(w,ws,'أرقام');XLSX.writeFile(w,'أرقام-'+day(0)+'.xlsx')})];
}

const prev=draw;
draw=function(){
  const k0=hist.at(-1);
  if(window.CFG&&window.ME){register();order();listen()}
  if(k0.startsWith('c_')&&!S[k0])hist=['home'];
  prev();
  if(!window.ME)return;
  const k=hist.at(-1),a=$('a');theme();remember();
  if(k.startsWith('c_')){const m=mods().find(m=>'c_'+m.id==k);if(m)modulePage(a,m)}
  if(k=='home'){
    const alerts=admin()?R('log').filter(l=>l.auto=='alert'&&l.d>=day(-7)).slice(-10).reverse():[];
    const extra=[...alerts.map(l=>{const d=el('div','⚡ '+l.after[0]+' — '+l.at);d.className='c';return d}),...mods().filter(visible).map(m=>{const b=el('button',(m.icon||'📁')+' '+m.name,()=>go('c_'+m.id));b.className='p';return b})];
    const after=a.querySelector(':scope>.tl')||a.querySelector(':scope>header');after.after(...extra);
  }
  if(k=='file'&&client)for(const m of mods().filter(visible)){
    const rows=recs.filter(r=>r.mod==m.id&&!r.del&&m.fields.some(f=>f.t=='client'&&r.vals[f.id]==client));if(!rows.length)continue;
    const d=el('div');d.innerHTML='<h3>'+esc(m.name)+' ('+rows.length+')</h3>'+rows.map(r=>'<div class="c">'+cells(m,r)+'</div>').join('');a.insertBefore(d,a.querySelector(':scope>details.gr'));
  }
  if(k=='panel'&&admin()){
    a.querySelector(':scope>header b').textContent='🎛️ مركز التحكم — MASTER CONTROL CENTER';
    const links=el('div');links.className='tl';
    for(const [key,label] of [['users','🔐 المستخدمين والصلاحيات'],['settings','⚙️ الإعدادات والنسخ الاحتياطي'],['log','🕘 سجل العمليات'],['reports','📊 التقارير']])if(S[key])links.append(el('button',label,()=>go(key)));
    a.querySelector(':scope>header').after(links);
    const errs=errors();
    a.append(group('🧩 أقسام جديدة من عندك',moduleEditor()),group('⚡ الأتمتة',autoEditor()),group('🎨 شكل البرنامج وترتيب الأقسام',looks()),group('📈 لوحة الأرقام',numbers()),
      group('🛠️ أخطاء الجهاز ده ('+errs.length+')',[...errs.map(e=>el('div',e.at+' — '+e.m)),el('button','مسح السجل',()=>{try{localStorage.removeItem('ld-errors')}catch(e){}draw()})]));
  }
};
})();
