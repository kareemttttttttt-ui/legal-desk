/* يومياتي: الزميل يكتب يومه كله مرة واحدة، والبرنامج يوزعه على مهامه. اللي ماتمش يرجع للمدير بالسبب */
(()=>{
const admin=()=>window.ME?.role=='admin';
const may=(s,p)=>admin()||!!window.ME?.perms?.includes(s+':'+p);
const tv=(r,l)=>val('tasks',r,l);
const set=(r,l,v)=>{const i=S.tasks.f.findIndex(f=>f.split(':')[0]==l);if(i>=0)r.v[i]=String(v)};
const newId=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const clientName=r=>tv(r,'العميل')?name(tv(r,'العميل')):r.cl||'';
const NOT=/ما ?تمش|متمش|ماتمتش|لم يتم|لم تتم|معرفتش|ماعرفتش|مانزلتش|ماروحتش|مقدرتش/;
const OFFICE='أعمال مكتبية';
let text='',office='',review=null;
const lines=t=>t.split('\n').map(x=>x.trim()).filter(Boolean);
const mine=()=>R('tasks').filter(r=>r.jr&&tv(r,'الموظف')==ME.name&&!r.closed&&!['مكتملة','ملغاة'].includes(tv(r,'الحالة'))&&tv(r,'تاريخ التسليم')<=day(0));

/* السطر تبع أنهي مهمة؟ برقم الملف، أو باسم العميل (أول اسمين). لو ينفع لأكتر من مهمة، المكان يفصل */
function match(line,tasks){
  const n=' '+arNorm(line)+' ',no=(n.match(/ملف\s*(?:رقم)?\s*(\d+)/)||[])[1];
  let hit=no?tasks.filter(r=>r.fno==no):[];
  if(!hit.length)hit=tasks.filter(r=>{const w=arNorm(clientName(r)).split(' ').filter(Boolean);return w.length&&n.includes(w.slice(0,2).join(' '))});
  if(hit.length>1){const p=hit.filter(r=>tv(r,'مكان العمل')&&n.includes(arNorm(tv(r,'مكان العمل'))));if(p.length)hit=p}
  return hit.length==1?hit[0]:null;
}
function split(){
  const tasks=mine(),got=new Map(),extra=[];
  for(const l of lines(text)){const r=match(l,tasks);if(r)got.set(r.id,[...(got.get(r.id)||[]),l]);else extra.push(l)}
  if(!tasks.length&&!extra.length&&!lines(office).length)return alert('اكتب يومك الأول');
  review={items:tasks.map(r=>{const t=(got.get(r.id)||[]).join(' — ');return {id:r.id,text:t,st:t?(NOT.test(t)?'no':'yes'):'',next:'',miss:''}}),extra};
  draw();
}
function save(){
  if(review.items.some(x=>!x.st))return alert('فيه مهمة لسه مااخترتش فيها «تم» أو «ماتمش»');
  if(review.items.some(x=>x.st=='no'&&!x.text.trim()))return alert('اكتب سبب اللي ماتمش');
  const entries=[];
  for(const x of review.items){
    const r=R('tasks').find(t=>t.id==x.id);if(!r)continue;
    const ok=x.st=='yes',cid=String(tv(r,'العميل')||''),note=x.text.trim();
    set(r,'ما تم',note||'تم');set(r,'الحالة',ok?'مكتملة':'بانتظار');
    r.closed=1;r.doneAt=day(0);r.wait=ok?0:1;r.miss=x.miss.trim();if(!ok)set(r,'سبب التأخير',note);
    entries.push({sec:ok?'تم':'ماتمش',text:r.v[0]+(note?' — '+note:''),cid,file:r.fno||''});
    if(ok&&x.next){
      const c={id:newId(),jr:1,fno:r.fno||'',cl:r.cl||'',v:[...r.v]};set(c,'تاريخ التسليم',x.next);set(c,'الحالة','جديدة');set(c,'ما تم','');set(c,'سبب التأخير','');R('tasks').push(c);
    }
    /* المهمة كانت متابعة ملف: ميعاد المتابعة يتحرك */
    const f=ok&&may('files','edit')&&R('files').find(f=>f.due&&String(val('files',f,'العميل'))==cid&&(r.v[0]==f.nx||r.v[0]=='متابعة ملف '+(f.fno||'')));
    if(f)f.due=x.next;
  }
  for(const t of review.extra)entries.push({sec:'شغل زيادة',text:t,cid:'',file:''});
  for(const t of lines(office))entries.push({sec:OFFICE,text:t,cid:'0',file:''});
  if(entries.length&&may('daily','add'))R('daily').push({v:S.daily.f.map((f,i)=>i?'':entries.map(e=>e.text).join('\n')),by:ME.name,d:day(0),entries});
  text=office='';review=null;cloudSync();alert('اتحفظت اليومية');draw();
}
function journal(a){
  const head=a.querySelector(':scope>header');head.querySelector('b').textContent='📒 يومياتي';
  [...a.children].forEach(e=>{if(e!=head)e.remove()});
  const box=document.createElement('div');a.append(box);
  const tasks=mine(),byId=id=>R('tasks').find(r=>r.id==id);
  const title=r=>`<b>${esc(clientName(r))}</b>${r.fno?' • ملف '+esc(r.fno):''}<br>${esc(r.v[0])}<br><small>${esc([tv(r,'مكان العمل'),tv(r,'تاريخ التسليم')].filter(Boolean).join(' • '))}</small>`;
  if(!review){
    box.innerHTML=`<h3>مهامك (${tasks.length})</h3>${tasks.map(r=>`<div class="c">${title(r)}</div>`).join('')||'<div class="c">مفيش مهام مستنياك.</div>'}
      <label>اكتب يومك كله مرة واحدة (كل شغلانة في سطر، وفيه اسم العميل أو رقم الملف)<textarea id="dy_t" rows="9" placeholder="محمود مسلم ملف 64 اتقدم التظلم برقم 152&#10;هاني شاكر ماتمش عشان الموظف أجازة">${esc(text)}</textarea></label>
      <label>🗂️ أعمال مكتبية<textarea id="dy_o" rows="3">${esc(office)}</textarea></label><button class="p" id="dy_go">راجع قبل الحفظ</button>`;
    box.querySelector('#dy_t').oninput=e=>text=e.target.value;
    box.querySelector('#dy_o').oninput=e=>office=e.target.value;
    box.querySelector('#dy_go').onclick=split;return;
  }
  box.innerHTML='<h3>راجع قبل الحفظ</h3>'+review.items.map((x,i)=>{const r=byId(x.id);return r?`<div class="c" data-i="${i}">${title(r)}
      <label>النتيجة<select data-k="st">${[['','— اختار —'],['yes','✅ تم'],['no','❌ ماتمش']].map(([v,l])=>`<option value="${v}" ${x.st==v?'selected':''}>${l}</option>`).join('')}</select></label>
      <label>اللي حصل، أو سبب إنه ماتمش<textarea data-k="text" rows="2">${esc(x.text)}</textarea></label>
      <label>ميعاد جاي (لو فيه)<input type="date" data-k="next" value="${esc(x.next)}"></label><label>أوراق ناقصة<input data-k="miss" value="${esc(x.miss)}"></label></div>`:''}).join('')
    +(review.extra.length?`<div class="c"><b>شغل زيادة مش في المهام</b><br>${review.extra.map(esc).join('<br>')}</div>`:'')
    +(lines(office).length?`<div class="c"><b>${OFFICE}</b><br>${lines(office).map(esc).join('<br>')}</div>`:'')
    +'<button class="p" id="dy_s">حفظ اليومية</button><button id="dy_b">رجوع للكتابة</button>';
  box.querySelectorAll('[data-k]').forEach(e=>e.oninput=e.onchange=()=>{review.items[e.closest('[data-i]').dataset.i][e.dataset.k]=e.value});
  box.querySelector('#dy_s').onclick=save;box.querySelector('#dy_b').onclick=()=>{review=null;draw()};
}

/* للمدير: اللي ماتمش، وملخص اليوم */
let openW=false,openS=false;
window.dyResend=id=>{
  const r=R('tasks').find(t=>t.id==id),who=$('dyw'+id).value,d=$('dyd'+id).value;
  if(!r||!who||!d)return alert('اختار الزميل والميعاد');
  set(r,'الموظف',who);set(r,'تاريخ التسليم',d);set(r,'الحالة','جديدة');set(r,'ما تم','');r.jr=1;r.wait=0;r.closed=0;cloudSync();draw();
};
window.dyCancel=id=>{const r=R('tasks').find(t=>t.id==id);if(!r||!confirm('تلغي المهمة دي؟'))return;set(r,'الحالة','ملغاة');r.wait=0;cloudSync();draw()};
const group=(title,html,isOpen,toggle)=>{const d=document.createElement('details');d.className='gr';d.open=isOpen;d.innerHTML=`<summary>${title}</summary>${html}`;d.ontoggle=()=>toggle(d.open);return d};
function boss(a){
  const staff=[...new Set([...(window.staff?.()||[]).map(u=>u.name),...R('tasks').filter(r=>r.jr).map(r=>tv(r,'الموظف'))])].filter(Boolean);
  const wait=R('tasks').filter(r=>r.wait&&tv(r,'الحالة')!='ملغاة');
  const w=group(`⏳ مستني قرارك (${wait.length})`,wait.map(r=>{const id=Number(r.id);return `<div class="c"><b>${esc(clientName(r))}</b> — ${esc(r.v[0])}<br><small>${esc(tv(r,'الموظف'))} • ${esc(tv(r,'تاريخ التسليم'))}</small><br>❌ السبب: ${esc(tv(r,'سبب التأخير'))}
    <label>الزميل<select id="dyw${id}">${staff.map(n=>`<option ${n==tv(r,'الموظف')?'selected':''}>${esc(n)}</option>`).join('')}</select></label><label>الميعاد الجديد<input type="date" id="dyd${id}" value="${day(1)}"></label><button class="p" onclick="dyResend(${id})">ابعتها تاني</button><button onclick="dyCancel(${id})">الغيها</button></div>`}).join('')||'<div class="c">مفيش.</div>',openW,v=>openW=v);
  const today=R('tasks').filter(r=>r.jr&&tv(r,'الحالة')!='ملغاة'&&(r.doneAt==day(0)||!r.closed&&tv(r,'تاريخ التسليم')<=day(0)&&tv(r,'الحالة')!='مكتملة'));
  const who=[...new Set(today.map(r=>tv(r,'الموظف')))];
  const s=group(`📋 ملخص النهارده (${who.length} زميل)`,who.map(n=>{const m=today.filter(r=>tv(r,'الموظف')==n),ok=m.filter(r=>r.closed&&!r.wait),no=m.filter(r=>r.wait),left=m.filter(r=>!r.closed);
    return `<div class="c"><b>${esc(n)}</b><br>✅ خلص ${ok.length} • ❌ ماتمش ${no.length} • ⏳ لسه ${left.length}${[...no,...left].map(r=>`<br><small>${r.wait?'❌':'⏳'} ${esc(clientName(r))} — ${esc(r.v[0])}${r.wait?' ('+esc(tv(r,'سبب التأخير'))+')':''}</small>`).join('')}</div>`}).join('')||'<div class="c">لسه مفيش مهام للنهارده.</div>',openS,v=>openS=v);
  const h=a.querySelector(':scope>header');h.after(w,s);
}

const prev=draw;
draw=function(){
  prev();if(!window.ME)return;
  const k=hist.at(-1),a=$('a');
  if(k=='mylog')journal(a);
  if(k=='home'){
    /* "مقترح العمل" النصي اتدمج في "توزيع العمل" */
    const old=a.querySelector('button[onclick="go(\'work\')"]');
    if(old){if(a.querySelector('button[onclick="go(\'dist\')"]'))old.remove();else{old.textContent='🗂️ توزيع العمل';old.setAttribute('onclick',"go('dist')")}}
    if(admin())boss(a);
  }
};
})();
