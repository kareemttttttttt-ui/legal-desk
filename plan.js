/* مقترح العمل (يكتبه زميل ويعتمده المدير) ، ويومياتي (منفصلة) */
(()=>{
S.work=P('📝','مقترح العمل');S.mylog=P('📒','يومياتي');
let D=day(0),plan=null,key='',stop=null,draft=null,text='',LD=day(0),who=null;
const admin=()=>window.ME?.role=='admin';
const ref=()=>firebase.firestore().collection('plans').doc(D.replace(/-/g,''));
const fail=()=>alert('لم يتم الحفظ: انشر قواعد Firebase الجديدة وتأكد من الإنترنت');
function listen(){
  const k=(firebase.auth().currentUser?.uid||'')+D;if(k==key)return;key=k;stop?.();plan=null;draft=null;
  stop=ref().onSnapshot(s=>{plan=s.data()||{text:'',ok:false};
    if(hist.at(-1)=='work'&&!document.activeElement?.matches('input,textarea'))draw()},()=>{key='';fail()});
}
function frame(a,title){const h=a.querySelector('header');h.querySelector('b').textContent=title;[...a.children].forEach(e=>{if(e!=h)e.remove()});const b=document.createElement('div');a.append(b);return b}
function proposal(a){
  const box=frame(a,'📝 مقترح العمل'),open=plan&&(admin()||!plan.ok),t=draft??plan?.text??'';
  box.innerHTML=`<label>اليوم<input id="w_d" type="date" value="${D}"></label><div class="c">
  <b>${!plan?'جاري التحميل…':plan.ok?'✅ معتمد':'⏳ مستني اعتماد المدير'}</b>${plan?.by?`<br><small>كتبه ${esc(plan.by)}</small>`:''}
  ${open?`<textarea id="w_t" rows="10" placeholder="كل سطر: الزميل - الجهة">${esc(t)}</textarea><button class="p" id="w_s">حفظ المقترح</button>${admin()?' <button class="p" id="w_ok">اعتماد</button>':''}`:`<div style="white-space:pre-wrap">${esc(plan?.text||'')}</div>`}</div>`;
  const q=s=>box.querySelector(s);
  q('#w_d').onchange=e=>{D=e.target.value||day(0);e.target.blur();draw()};
  if(!open)return;
  q('#w_t').oninput=e=>draft=e.target.value;
  const send=ok=>{const v=q('#w_t').value.trim();if(!v)return alert('اكتب المقترح');plan={text:v,by:plan.by||ME.name,ok};draft=null;ref().set(plan).then(()=>alert(ok?'تم الاعتماد':'تم الحفظ')).catch(fail);draw()};
  q('#w_s').onclick=()=>send(plan.ok);
  if(q('#w_ok'))q('#w_ok').onclick=()=>send(true);
}
const ti=n=>S.tasks.f.findIndex(f=>f.split(':')[0]==n);
const put=(r,o)=>{for(const k in o)if(ti(k)>=0)r.v[ti(k)]=String(o[k])};
const make=(o,x)=>{const r={id:Date.now()*1000+Math.floor(Math.random()*1000),v:S.tasks.f.map(()=>''),...x};put(r,o);R('tasks').push(r)};
const latin=s=>s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const norm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
function add(){
  let place='',n=0;
  for(let line of text.split('\n').map(x=>x.trim()).filter(Boolean)){
    if(line.endsWith(':')){place=line.slice(0,-1);continue}
    line=line.replace(/^[0-9٠-٩]+\s*[\/\-.)]\s*/,'');
    const fno=latin(line.match(/ملف\s*(?:رقم\s*)?([0-9٠-٩]+)/)?.[1]||'');
    const file=fno&&R('files').find(f=>f.fno==fno);
    const hits=R('clients').filter(c=>norm(line).includes(norm(c.v[0])));
    const cid=file?val('files',file,'العميل'):hits.length==1?hits[0].id:'';
    make({'المهمة':line,'العميل':cid,'الموظف':ME.name,'مكان العمل':place,'تاريخ التسليم':LD,'الحالة':'جديدة'},{fno,jr:1});n++;
  }
  if(!n)return alert('اكتب سطر على الأقل');
  text='';cloudSync();draw();
}
function journal(a){
  const box=frame(a,'📒 يومياتي'),me=who||ME.name,own=me==ME.name;
  const all=R('tasks').filter(r=>r.jr&&val('tasks',r,'الموظف')==me).sort((x,y)=>(Number(x.fno)||1e9)-(Number(y.fno)||1e9));
  const d=r=>val('tasks',r,'تاريخ التسليم');
  const pending=all.filter(r=>!r.closed&&d(r)<=day(0)),saved=all.filter(r=>d(r)==LD&&!pending.includes(r));
  const title=r=>`<b>${r.fno?'ملف '+esc(r.fno)+' — ':''}${val('tasks',r,'العميل')?esc(name(val('tasks',r,'العميل'))):''}</b><br><small>${esc(d(r))} ${esc(val('tasks',r,'مكان العمل'))}</small><br>${esc(r.v[0])}`;
  const names=[...new Set(R('tasks').filter(r=>r.jr).map(r=>val('tasks',r,'الموظف')))];
  box.innerHTML=`${admin()?`<label>الزميل<select id="j_w">${[...new Set([ME.name,...names])].map(n=>`<option${n==me?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}
  <label>التاريخ<input id="j_d" type="date" value="${LD}"></label>
  ${own?`<div class="c"><textarea id="j_t" rows="7" placeholder="حي النزهة:&#10;ملف 64 محمود مسلم تقديم تظلم">${esc(text)}</textarea><button class="p" id="j_a">إضافة لليومية</button></div>`:''}
  ${pending.length?'<h3>مستني تكتب اللي تم</h3>':''}${pending.map(r=>`<div class="c" data-t="${Number(r.id)}">${title(r)}
  <label>النتيجة<select class="st"><option value="">لسه</option><option value="مكتملة">تم</option><option value="جارية">ما تمش</option></select></label>
  <label>إيه اللي تم / ما تمش ليه<textarea class="res" rows="2"></textarea></label><label>أوراق ناقصة<input class="mis"></label><label>ميعاد جاي<input class="nxt" type="date"></label></div>`).join('')}
  ${pending.length&&own?'<button class="p" id="j_s">حفظ</button>':''}
  <h3>المحفوظ في ${esc(LD)}</h3>${saved.map(r=>`<div class="c">${title(r)}<br>${r.closed?(val('tasks',r,'الحالة')=='مكتملة'?'✅ تم':'❌ ما تمش')+' — '+esc(val('tasks',r,'ما تم')):'⏳ لسه'}</div>`).join('')||'<div class="c">مفيش.</div>'}`;
  const q=s=>box.querySelector(s);
  if(q('#j_w'))q('#j_w').onchange=e=>{who=e.target.value;draw()};
  q('#j_d').onchange=e=>{LD=e.target.value||day(0);draw()};
  if(q('#j_t'))q('#j_t').oninput=e=>text=e.target.value;
  if(q('#j_a'))q('#j_a').onclick=add;
  if(q('#j_s'))q('#j_s').onclick=()=>{
    const cards=[...box.querySelectorAll('[data-t]')].filter(c=>c.querySelector('.st').value);
    if(!cards.length)return alert('اختار تم أو ما تمش');
    if(cards.some(c=>c.querySelector('.st').value=='جارية'&&!c.querySelector('.res').value.trim()))return alert('اكتب ما تمش ليه');
    for(const c of cards){
      const r=R('tasks').find(r=>r.id==c.dataset.t),next=c.querySelector('.nxt').value,st=c.querySelector('.st').value,res=c.querySelector('.res').value.trim();
      put(r,{'ما تم':res,'الحالة':st});if(st=='جارية')put(r,{'سبب التأخير':res});
      r.closed=1;r.miss=c.querySelector('.mis').value.trim();
      if(next)make({'المهمة':r.v[0],'العميل':val('tasks',r,'العميل'),'الموظف':ME.name,'مكان العمل':val('tasks',r,'مكان العمل'),'تاريخ التسليم':next,'الحالة':'جديدة'},{fno:r.fno,jr:1});
    }
    cloudSync();alert('تم حفظ اليومية');draw();
  };
}
const prev=draw;
draw=function(){
  prev();if(!window.ME)return;
  const a=$('a'),k=hist.at(-1);
  if(k=='home')a.querySelector('header').insertAdjacentHTML('afterend','<button class="p" onclick="go(\'work\')">📝 مقترح العمل</button><button class="p" onclick="go(\'mylog\')">📒 يومياتي</button>');
  if(k=='work'){listen();proposal(a)}
  if(k=='mylog')journal(a);
};
const rep=report;
report=fin=>{
  let out=rep(fin);if(fin)return out;
  const miss=R('tasks').filter(r=>r.miss&&val('tasks',r,'العميل')==Q.c).map(r=>'- '+r.miss);
  return miss.length?out+'\nأوراق ناقصة:\n'+miss.join('\n')+'\n':out;
};
})();
