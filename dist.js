/* توزيع العمل: المحامي يكتب المقترح، المدير يعتمد، وكل سطر يبقى مهمة في «يومياتي» */
(()=>{
let D=day(0),plan=null,key='',stop=null,q='',staff=[];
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
  const next={rows:rows.map(x=>({...x,emp:x.emp.trim()})),ok,by:plan.by||ME.name};
  ref().set(next).then(()=>{plan=next;if(ok)approve();alert(ok?'تم الاعتماد ونزلت المهام':'اتحفظ ومستني اعتماد المدير');draw()}).catch(fail);
}
function page(a){
  const h=a.querySelector('header');h.querySelector('b').textContent='🗂️ توزيع العمل';
  [...a.children].forEach(e=>{if(e!=h)e.remove()});
  const box=document.createElement('div');a.append(box);
  const open=plan&&!plan.ok;
  box.innerHTML=`<label>اليوم<input id="d_d" type="date" value="${D}"></label>
  <div class="c"><b>${!plan?'جاري التحميل…':plan.ok?'✅ معتمد':'⏳ مقترح لسه ما اتعتمدش'}</b>${plan?.by?`<br><small>كتبه ${esc(plan.by)}</small>`:''}</div>`+
  (plan?.rows||[]).map((x,i)=>`<div class="c"><b>${i+1}</b>${open?COLS.map(([k,l,dl])=>`<label>${l}<input data-i="${i}" data-k="${k}" list="${dl}" value="${esc(x[k])}"></label>`).join('')+`<button data-x="${i}">حذف السطر</button>`
    :`. <b>${esc(x.c)}</b> — ${esc(x.need)}<br><small>${esc(x.place)} • ${esc(x.emp)}</small>`}</div>`).join('')+
  (open?`<button id="d_add">+ سطر</button> <button class="p" id="d_s">حفظ المقترح</button>${admin()?' <button class="p" id="d_ok">اعتماد</button>':''}`:'')+
  list('d_c',R('clients').map(c=>c.v[0]))+list('d_p',R('tasks').map(r=>tv(r,'مكان العمل')))+list('d_e',staff)+
  `<h3>🗂️ الأرشيف</h3><input id="d_q" placeholder="بحث بالعميل أو المحامي أو التاريخ" value="${esc(q)}"><div id="d_a">${archive()}</div>`;
  const $q=s=>box.querySelector(s);
  $q('#d_d').onchange=e=>{D=e.target.value||day(0);e.target.blur();draw()};
  $q('#d_q').oninput=e=>{q=e.target.value;$q('#d_a').innerHTML=archive()};
  box.querySelectorAll('[data-k]').forEach(e=>e.oninput=()=>plan.rows[e.dataset.i][e.dataset.k]=e.value);
  box.querySelectorAll('[data-x]').forEach(e=>e.onclick=()=>{plan.rows.splice(e.dataset.x,1);draw()});
  if(open){$q('#d_add').onclick=()=>{plan.rows.push(blank());draw()};$q('#d_s').onclick=()=>save(false);if($q('#d_ok'))$q('#d_ok').onclick=()=>save(true)}
}
const prev=draw;draw=function(){prev();if(!window.ME||hist.at(-1)!='dist')return;listen();page($('a'))};
})();
