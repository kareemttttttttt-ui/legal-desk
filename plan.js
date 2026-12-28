/* خط الشغل: مقترح ← اعتماد المدير ← يومية كل زميل ← نتيجة وميعاد وأوراق ناقصة */
(()=>{
S.work=P('🧭','خط الشغل');
let D=day(0),plan=null,staff=[],stop=null,key='';
const admin=()=>window.ME?.role=='admin';
const ref=()=>firebase.firestore().collection('plans').doc(D.replace(/-/g,''));
const fail=()=>alert('لم يتم الحفظ: انشر قواعد Firebase الجديدة وتأكد من الإنترنت');
const ti=n=>S.tasks.f.findIndex(f=>f.split(':')[0]==n);
const put=(r,o)=>{for(const k in o)if(ti(k)>=0)r.v[ti(k)]=String(o[k])};
const addTask=(o,x)=>{const v=S.tasks.f.map(()=>''),r={id:Date.now()*1000+Math.floor(Math.random()*1000),v,...x};put(r,o);R('tasks').push(r)};
function listen(){
  const k=(firebase.auth().currentUser?.uid||'')+D;if(k==key)return;key=k;stop?.();plan=null;
  firebase.firestore().collection('settings').doc('staff').get().then(d=>{staff=d.data()?.list||[];redraw()}).catch(()=>{});
  stop=ref().onSnapshot(s=>{plan=s.data()||{rows:[],ok:false};redraw()},()=>{key='';fail()});
}
const redraw=()=>{if(hist.at(-1)=='work'&&!document.activeElement?.matches('input,textarea,select'))draw()};
const save=()=>ref().set(plan).catch(fail);
function page(a){
  const head=a.querySelector('header');head.querySelector('b').textContent='🧭 خط الشغل';
  [...a.children].forEach(e=>{if(e!=head)e.remove()});
  const box=document.createElement('div');a.append(box);
  const me=ME.name,open=plan&&(admin()||!plan.ok);
  const mine=R('tasks').filter(r=>val('tasks',r,'تاريخ التسليم')==D&&val('tasks',r,'الموظف')==me);
  const places=[...new Set((plan?.ok?plan.rows:[]).filter(x=>x.who==me).map(x=>x.place))];
  box.innerHTML=`<label>اليوم<input id="w_d" type="date" value="${D}"></label>
  <div class="c"><b>${plan?.ok?'✅ خط السير المعتمد':'📝 مقترح العمل (مستني اعتماد المدير)'}</b>
  ${(plan?.rows||[]).map((x,i)=>`<br>${esc(x.place)} — ${esc(x.who)} ${open?`<button data-rm="${i}">حذف</button>`:''}`).join('')}
  ${open?`<label>الجهة<input id="w_p"></label><label>الزميل<select id="w_w">${staff.map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></label><button id="w_add">+ إضافة</button>`:''}
  ${admin()&&plan&&!plan.ok&&plan.rows.length?'<button class="p" id="w_ok">اعتماد</button>':''}</div>
  ${places.length?`<h3>📝 يوميتي</h3><div class="c"><label>الجهة<select id="j_p">${places.map(p=>`<option>${esc(p)}</option>`).join('')}</select></label><label>العميل<input id="j_c" list="j_l"><datalist id="j_l">${R('clients').map(c=>`<option value="${esc(c.v[0])}">`).join('')}</datalist></label><label>هعمل إيه<textarea id="j_t" rows="2"></textarea></label><button class="p" id="j_add">إضافة</button></div>`:''}
  ${mine.map(r=>`<div class="c" data-t="${Number(r.id)}"><b>${esc(name(val('tasks',r,'العميل'))||'بدون عميل')}</b> — ${esc(val('tasks',r,'مكان العمل'))}<br>${esc(r.v[0])}
  <label>اللي تم<textarea class="res" rows="2">${esc(val('tasks',r,'ما تم'))}</textarea></label><label>أوراق ناقصة<input class="mis" value="${esc(r.miss||'')}"></label><label>ميعاد جاي<input class="nxt" type="date" value="${esc(r.next||'')}"></label>
  <button class="p" data-s="مكتملة">تم</button> <button data-s="جارية">لسه</button> <small>${esc(val('tasks',r,'الحالة'))}</small></div>`).join('')}`;
  const q=s=>box.querySelector(s);
  q('#w_d').onchange=e=>{D=e.target.value||day(0);e.target.blur();draw()};
  box.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{plan.rows.splice(b.dataset.rm,1);save()});
  if(q('#w_add'))q('#w_add').onclick=()=>{const place=q('#w_p').value.trim(),who=q('#w_w').value;if(!place||!who)return alert('اكتب الجهة واختار الزميل');plan.rows.push({place,who});document.activeElement.blur();save();draw()};
  if(q('#w_ok'))q('#w_ok').onclick=()=>{plan.ok=true;save();draw()};
  if(q('#j_add'))q('#j_add').onclick=()=>{
    const n=q('#j_c').value.trim(),t=q('#j_t').value.trim(),c=R('clients').find(c=>c.v[0]==n);
    if(!t)return alert('اكتب هتعمل إيه');if(n&&!c)return alert('اختار العميل من القايمة');
    addTask({'المهمة':t,'العميل':c?c.id:'','الموظف':me,'مكان العمل':q('#j_p').value,'تاريخ التسليم':D,'الحالة':'جديدة'});cloudSync();draw()};
  box.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{
    const d=b.closest('[data-t]'),r=R('tasks').find(r=>r.id==d.dataset.t),next=d.querySelector('.nxt').value;
    put(r,{'ما تم':d.querySelector('.res').value.trim(),'الحالة':b.dataset.s});r.miss=d.querySelector('.mis').value.trim();
    if(next&&next!=r.next)addTask({'المهمة':'ميعاد: '+r.v[0],'العميل':val('tasks',r,'العميل'),'الموظف':me,'مكان العمل':val('tasks',r,'مكان العمل'),'تاريخ التسليم':next,'الحالة':'جديدة'});
    r.next=next;cloudSync();draw()});
}
const prev=draw;
draw=function(){
  prev();if(!window.ME)return;
  const a=$('a');
  if(hist.at(-1)=='home')a.querySelector('header').insertAdjacentHTML('afterend','<button class="p" onclick="go(\'work\')">🧭 خط الشغل</button>');
  if(hist.at(-1)=='work'){listen();page(a)}
};
const rep=report;
report=fin=>{
  let out=rep(fin);if(fin)return out;
  const miss=R('tasks').filter(r=>r.miss&&val('tasks',r,'العميل')==Q.c).map(r=>'- '+r.miss);
  return miss.length?out+'\nأوراق ناقصة:\n'+miss.join('\n')+'\n':out;
};
})();
