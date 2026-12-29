/* توزيع العمل: المحامي يكتب المقترح، المدير يعتمد، وكل سطر يبقى مهمة في «يومياتي» */
(()=>{
let D=day(1),plan=null,key='',stop=null,q='',staff=[];
const admin=()=>window.ME?.role=='admin';
const ref=()=>firebase.firestore().collection('plans').doc(D.replace(/-/g,'')+'-dist');
const COLS=[['c','العميل','d_c'],['need','المطلوب',''],['place','مكان العمل','d_p'],['emp','المحامي','d_e']];
const blank=()=>({c:'',need:'',place:'',emp:''});
const norm=s=>String(s||'').trim().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
const fail=()=>alert('لم يتم الحفظ: تأكد من الإنترنت، ولو المقترح اتعتمد فالتعديل للمدير بس');
function listen(){
  const k=(firebase.auth().currentUser?.uid||'')+D;if(k==key)return;key=k;stop?.();plan=null;
  firebase.firestore().collection('settings').doc('staff').get().then(s=>{staff=(s.data()?.list||[]).map(x=>x.name)}).catch(()=>{});
  stop=ref().onSnapshot(s=>{plan=s.data()||{rows:[blank()],ok:false,by:''};
    if(hist.at(-1)=='dist'&&!document.activeElement?.matches('input,textarea'))draw()},()=>{key='';fail()});
}
const list=(id,a)=>`<datalist id="${id}">${[...new Set(a.filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
const tv=(r,l)=>val('tasks',r,l);
const week=d=>['الأول','الثاني','الثالث','الرابع','الخامس'][Math.floor((+d.slice(8)-1)/7)]||'';
function archive(){
  const rows=R('tasks').filter(r=>r.dist&&norm([r.cl,tv(r,'الموظف'),r.v[0],tv(r,'تاريخ التسليم')].join(' ')).includes(norm(q)))
    .sort((a,b)=>tv(b,'تاريخ التسليم').localeCompare(tv(a,'تاريخ التسليم'))).slice(0,50);
  return rows.map(r=>{const d=tv(r,'تاريخ التسليم');return `<div class="c"><b>${esc(r.cl||'')}</b> — ${esc(r.v[0])}<br><small>${esc(d)} • الأسبوع ${week(d)} • شهر ${+d.slice(5,7)} • ${esc(tv(r,'الموظف'))} • ${esc(tv(r,'مكان العمل'))}</small><br>${tv(r,'ما تم')?'ما تم: '+esc(tv(r,'ما تم')):'⏳ لسه'}</div>`}).join('')||'<div class="c">مفيش نتايج.</div>';
}
function approve(){
  const rows=plan.rows;
  for(const [i,x] of rows.entries()){
    const c=R('clients').find(c=>norm(c.v[0])==norm(x.c));
    const o={'المهمة':x.need,'العميل':c?c.id:'','الموظف':x.emp,'مكان العمل':x.place,'تاريخ التسليم':D,'الحالة':'جديدة'};
    const id=Number(D.replace(/-/g,''))*1000+i;
    if(!R('tasks').some(r=>r.id==id))R('tasks').push({id,jr:1,dist:1,cl:x.c,v:S.tasks.f.map(f=>String(o[f.split(':')[0]]??''))});
  }
  cloudSync();
}
function save(ok){
  const rows=plan.rows.filter(x=>x.c.trim()||x.need.trim());
  if(!rows.length||rows.some(x=>!x.need.trim()||!x.emp.trim()))return alert('كل سطر لازم فيه المطلوب والمحامي');
  if(ok){const bad=rows.filter(x=>staff.length&&!staff.includes(x.emp.trim()));
    if(bad.length)return alert('الاسم ده مش مطابق لحساب: '+bad[0].emp)}
  const next={rows:rows.map(x=>({...x,emp:x.emp.trim()})),ok,by:plan.by||ME.name,took:plan.took||[]};
  ref().set(next).then(()=>{plan=next;if(ok)approve();alert(ok?'تم الاعتماد ونزلت المهام':'اتحفظ ومستني اعتماد المدير');draw()}).catch(fail);
}
/* المقترح الأسبوعي: أميرة تكتبه السبت، وبعد الاعتماد كل سطر ينزل في يومه */
const DAYS=['السبت','الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس'];
const iso=t=>t.toISOString().slice(0,10),shift=(d,n)=>{const t=new Date(d+'T12:00Z');t.setUTCDate(t.getUTCDate()+n);return iso(t)};
const satOf=d=>shift(d,-((new Date(d+'T12:00Z').getUTCDay()+1)%7));
const thisWeek=()=>new Date(day(0)+'T12:00Z').getUTCDay()==5?shift(day(0),1):satOf(day(0));
let view='day',W=thisWeek(),wplan=null,wkey='',wstop=null;
const wref=w=>firebase.firestore().collection('plans').doc(w.replace(/-/g,'')+'-week');
function listenWeek(w){
  const k=(firebase.auth().currentUser?.uid||'')+w;if(k==wkey)return;wkey=k;wstop?.();wplan=null;
  wstop=wref(w).onSnapshot(s=>{wplan=s.data()||{rows:[{...blank(),day:'',id:newId()}],ok:false,by:''};
    if(hist.at(-1)=='dist'&&!document.activeElement?.matches('input,textarea,select'))draw()},()=>{wkey='';fail()});
}
const newId=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const dateOf=(w,x)=>shift(w,DAYS.indexOf(x.day));
/* سطور الأسبوع اللي يومها هو يوم المقترح ولسه ما نزلتش. اللي المدير يمسحه من اليومي مايرجعش */
function merge(){
  if(!plan||plan.ok||!wplan?.ok||D<=day(0))return;
  const took=plan.took||[],add=wplan.rows.filter(x=>dateOf(satOf(D),x)==D&&!took.includes(x.id));
  if(!add.length)return;
  plan.rows=[...plan.rows.filter(x=>x.c.trim()||x.need.trim()),...add.map(x=>({c:x.c,need:x.need,place:x.place,emp:x.emp,week:1}))];
  plan.took=[...took,...add.map(x=>x.id)];
}
function task(x,date,id){
  if(R('tasks').some(r=>r.id==id))return;
  const c=R('clients').find(c=>norm(c.v[0])==norm(x.c));
  const o={'المهمة':x.need,'العميل':c?c.id:'','الموظف':x.emp,'مكان العمل':x.place,'تاريخ التسليم':date,'الحالة':'جديدة'};
  R('tasks').push({id,jr:1,dist:1,cl:x.c,v:S.tasks.f.map(f=>String(o[f.split(':')[0]]??''))});
}
function saveWeek(ok){
  const rows=wplan.rows.filter(x=>x.c.trim()||x.need.trim()).map(x=>({...x,emp:x.emp.trim()}));
  if(!rows.length||rows.some(x=>!x.need.trim()||!x.emp||!x.day))return alert('كل سطر لازم فيه المطلوب والمحامي واليوم');
  if(ok){const bad=rows.find(x=>staff.length&&!staff.includes(x.emp));if(bad)return alert('الاسم ده مش مطابق لحساب: '+bad.emp)}
  const next={rows,ok,by:wplan.by||ME.name},w=W;
  wref(w).set(next).then(()=>{
    wplan=next;
    /* يوم النهارده أو اللي فات مالوش مقترح يومي مستني، فينزل مهام على طول */
    if(ok){rows.forEach(x=>{if(dateOf(w,x)<=day(0))task(x,dateOf(w,x),x.id)});cloudSync()}
    alert(ok?'تم اعتماد الأسبوع':'اتحفظ ومستني اعتماد المدير');draw();
  }).catch(fail);
}
function weekPage(box){
  listenWeek(W);
  const open=wplan&&(admin()||!wplan.ok);
  box.innerHTML=`<label>أسبوع يبدأ السبت<input id="k_d" type="date" value="${W}"></label>
  <div class="c"><b>${!wplan?'جاري التحميل…':wplan.ok?'✅ معتمد':'⏳ مقترح لسه ما اتعتمدش'}</b>${wplan?.by?`<br><small>كتبه ${esc(wplan.by)}</small>`:''}</div>`+
  (wplan?.rows||[]).map((x,i)=>`<div class="c"><b>${i+1}</b>${open?`<label>اليوم<select data-i="${i}" data-k="day"><option value="">اختار</option>${DAYS.map((n,j)=>`<option value="${n}" ${x.day==n?'selected':''}>${n} ${shift(W,j)}</option>`).join('')}</select></label>`+COLS.map(([k,l,dl])=>`<label>${l}<input data-i="${i}" data-k="${k}" list="${dl}" value="${esc(x[k])}"></label>`).join('')+`<button data-x="${i}">حذف السطر</button>`
    :`. <b>${esc(x.day)}</b> — ${esc(x.c)} — ${esc(x.need)}<br><small>${esc(x.place)} • ${esc(x.emp)}</small>`}</div>`).join('')+
  (open?`<button id="k_add">+ سطر</button> <button class="p" id="k_s">${wplan.ok?'حفظ التعديل':'حفظ المقترح'}</button>${admin()&&!wplan.ok?' <button class="p" id="k_ok">اعتماد الأسبوع</button>':''}`:'')+
  list('d_c',R('clients').map(c=>c.v[0]))+list('d_p',R('tasks').map(r=>tv(r,'مكان العمل')))+list('d_e',staff);
  const $q=s=>box.querySelector(s);
  $q('#k_d').onchange=e=>{W=e.target.value?satOf(e.target.value):thisWeek();e.target.blur();draw()};
  box.querySelectorAll('[data-k]').forEach(e=>e.oninput=e.onchange=()=>wplan.rows[e.dataset.i][e.dataset.k]=e.value);
  box.querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>{wplan.rows.splice(e.dataset.x,1);draw()});
  if(!open)return;
  $q('#k_add').onclick=()=>{wplan.rows.push({...blank(),day:'',id:newId()});draw()};
  $q('#k_s').onclick=()=>saveWeek(wplan.ok);
  if($q('#k_ok'))$q('#k_ok').onclick=()=>saveWeek(true);
}
function page(a){
  const h=a.querySelector('header');h.querySelector('b').textContent='🗂️ توزيع العمل';
  [...a.children].forEach(e=>{if(e!=h)e.remove()});
  const tabs=document.createElement('div');tabs.className='t';a.append(tabs);
  for(const[k,l]of [['day','يومي'],['week','أسبوعي']]){const b=document.createElement('button');b.textContent=l;if(view==k)b.className='on';b.onclick=()=>{view=k;draw()};tabs.append(b)}
  const box=document.createElement('div');a.append(box);
  if(view=='week')return weekPage(box);
  listenWeek(satOf(D));merge();
  const open=plan&&!plan.ok;
  box.innerHTML=`<label>اليوم<input id="d_d" type="date" value="${D}"></label>
  <div class="c"><b>${!plan?'جاري التحميل…':plan.ok?'✅ معتمد':'⏳ مقترح لسه ما اتعتمدش'}</b>${plan?.by?`<br><small>كتبه ${esc(plan.by)}</small>`:''}</div>`+
  (plan?.rows||[]).map((x,i)=>`<div class="c"><b>${i+1}</b>${open?COLS.map(([k,l,dl])=>`<label>${l}<input data-i="${i}" data-k="${k}" list="${dl}" value="${esc(x[k])}"></label>`).join('')+`<button data-x="${i}">حذف السطر</button>`
    :`. <b>${esc(x.c)}</b> — ${esc(x.need)}<br><small>${esc(x.place)} • ${esc(x.emp)}</small>`}${x.week?'<br><small>📆 من خطة الأسبوع</small>':''}</div>`).join('')+
  (open?`<button id="d_pull">📥 هات جلسات ومتابعات اليوم ده</button><button id="d_add">+ سطر</button> <button class="p" id="d_s">حفظ المقترح</button>${admin()?' <button class="p" id="d_ok">اعتماد</button>':''}`:'')+
  list('d_c',R('clients').map(c=>c.v[0]))+list('d_p',R('tasks').map(r=>tv(r,'مكان العمل')))+list('d_e',staff)+
  `<h3>🗂️ الأرشيف</h3><input id="d_q" placeholder="بحث بالعميل أو المحامي أو التاريخ" value="${esc(q)}"><div id="d_a">${archive()}</div>`;
  const $q=s=>box.querySelector(s);
  $q('#d_d').onchange=e=>{D=e.target.value||day(1);e.target.blur();draw()};
  $q('#d_q').oninput=e=>{q=e.target.value;$q('#d_a').innerHTML=archive()};
  box.querySelectorAll('[data-k]').forEach(e=>e.oninput=()=>plan.rows[e.dataset.i][e.dataset.k]=e.value);
  box.querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>{plan.rows.splice(e.dataset.x,1);draw()});
  if(open){$q('#d_pull').onclick=pull;$q('#d_add').onclick=()=>{plan.rows.push(blank());draw()};$q('#d_s').onclick=()=>save(false);if($q('#d_ok'))$q('#d_ok').onclick=()=>save(true)}
}
/* جلسات اليوم المختار ومتابعات الحي اللي ميعادها جه، سطور جاهزة وأميرة تختار المحامي */
function pull(){
  const got=[],cn=id=>id?name(id):'';
  const gone=new Set(R('clients').filter(c=>c.arch).map(c=>String(c.id)));
  for(const r of R('sessions'))if(val('sessions',r,'تاريخ الجلسة')==D&&!gone.has(String(val('sessions',r,'العميل'))))
    got.push({c:cn(val('sessions',r,'العميل'))||val('sessions',r,'الموضوع').replace(/\s+/g,' '),need:['حضور جلسة',val('sessions',r,'رقم القضية')].filter(Boolean).join(' '),place:val('sessions',r,'المحكمة والدائرة'),emp:val('sessions',r,'المحامي')});
  for(const f of R('files'))if(f.due&&f.due<=D&&val('files',f,'الحالة')!='محفوظ'&&!gone.has(String(val('files',f,'العميل'))))
    got.push({c:cn(val('files',f,'العميل')),need:f.nx||'متابعة ملف '+(f.fno||''),place:val('files',f,'الجهة أو الحي'),emp:''});
  const have=new Set(plan.rows.map(x=>norm(x.c+'|'+x.need))),add=got.filter(x=>!have.has(norm(x.c+'|'+x.need)));
  if(!add.length)return alert('مفيش جلسات أو متابعات جديدة لليوم ده');
  plan.rows=[...plan.rows.filter(x=>x.c.trim()||x.need.trim()),...add];draw();
}
const prev=draw;draw=function(){prev();if(!window.ME||hist.at(-1)!='dist')return;listen();page($('a'))};
})();
