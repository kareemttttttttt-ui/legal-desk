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
const ACT=['الاستعلام عن','تقديم','استلام','متابعة','حضور','استخراج','تسليم','أرشفة','معاينة','سداد'];
const RES=['','وتم بنجاح','ولم يتم الرد بعد','ولم يتم التحديد حتى الآن','وجاري انتظار الموافقة','وتمت الموافقة','وصدر الرفض'];
const opts=a=>a.map(x=>`<option>${x}</option>`).join('');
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
  ${own?`<div class="c"><label>الإجراء<select id="j_act">${opts(ACT)}</select></label><label>عن / ماذا<input id="j_about" placeholder="رسوم التحسين"></label><label>الجهة<input id="j_pl" list="j_pls"></label><datalist id="j_pls">${[...new Set(R('tasks').map(r=>val('tasks',r,'مكان العمل')).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><label>رقم الملف<input id="j_fn" inputmode="numeric"></label><button class="p" id="j_c">إضافة بالاختيارات</button></div>
  <div class="c"><small>أو اكتب بإيدك:</small><textarea id="j_t" rows="7" placeholder="حي النزهة:&#10;ملف 64 محمود مسلم تقديم تظلم">${esc(text)}</textarea><button class="p" id="j_a">إضافة لليومية</button></div>`:''}
  ${pending.length?'<h3>مستني تكتب اللي تم</h3>':''}${pending.map(r=>`<div class="c" data-t="${Number(r.id)}">${title(r)}
  <label>النتيجة<select class="st"><option value="">لسه</option><option value="مكتملة">تم</option><option value="جارية">ما تمش</option></select></label>
  <label>إيه اللي تم / ما تمش ليه<textarea class="res" rows="2"></textarea></label>${r.act?`<label>الموقف<select class="rs">${opts(RES)}</select></label>`:''}<label>أوراق ناقصة<input class="mis"></label><label>ميعاد جاي<input class="nxt" type="date"></label></div>`).join('')}
  ${pending.length&&own?'<button class="p" id="j_s">حفظ</button>':''}
  <h3>المحفوظ في ${esc(LD)}</h3>${saved.map(r=>`<div class="c">${title(r)}<br>${r.closed?(val('tasks',r,'الحالة')=='مكتملة'?'✅ تم':'❌ ما تمش')+' — '+esc(val('tasks',r,'ما تم')):'⏳ لسه'}</div>`).join('')||'<div class="c">مفيش.</div>'}`;
  const q=s=>box.querySelector(s);
  if(q('#j_w'))q('#j_w').onchange=e=>{who=e.target.value;draw()};
  q('#j_d').onchange=e=>{LD=e.target.value||day(0);draw()};
  if(q('#j_t'))q('#j_t').oninput=e=>text=e.target.value;
  if(q('#j_a'))q('#j_a').onclick=add;
  if(q('#j_c'))q('#j_c').onclick=()=>{
    const act=q('#j_act').value,about=q('#j_about').value.trim(),place=q('#j_pl').value.trim(),fno=latin(q('#j_fn').value.trim());
    if(!about)return alert('اكتب الإجراء عن إيه');
    const file=fno&&R('files').find(f=>f.fno==fno);if(!file)return alert('اكتب رقم ملف موجود');
    make({'المهمة':[act,about,place&&'لدى '+place].filter(Boolean).join(' '),'العميل':val('files',file,'العميل'),'الموظف':ME.name,'مكان العمل':place,'تاريخ التسليم':LD,'الحالة':'جديدة'},{fno,jr:1,act});cloudSync();draw();
  };
  if(q('#j_s'))q('#j_s').onclick=()=>{
    const cards=[...box.querySelectorAll('[data-t]')].filter(c=>c.querySelector('.st').value);
    if(!cards.length)return alert('اختار تم أو ما تمش');
    if(cards.some(c=>c.querySelector('.st').value=='جارية'&&!c.querySelector('.res').value.trim()))return alert('اكتب ما تمش ليه');
    for(const c of cards){
      const r=R('tasks').find(r=>r.id==c.dataset.t),next=c.querySelector('.nxt').value,st=c.querySelector('.st').value,res=c.querySelector('.res').value.trim();
      put(r,{'ما تم':res,'الحالة':st});if(st=='جارية')put(r,{'سبب التأخير':res});
      r.closed=1;r.res=c.querySelector('.rs')?.value||'';r.miss=c.querySelector('.mis').value.trim();
      if(next)make({'المهمة':r.v[0],'العميل':val('tasks',r,'العميل'),'الموظف':ME.name,'مكان العمل':val('tasks',r,'مكان العمل'),'تاريخ التسليم':next,'الحالة':'جديدة'},{fno:r.fno,jr:1,act:r.act});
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

/* التقرير الفني المختصر: التاريخ القديم من «المتابعة»، والجديد من اليومية */
(()=>{
const pick={};
const files=()=>R('files').filter(f=>val('files',f,'العميل')==Q.c);
const file=()=>files().find(f=>f.id==pick[Q.c])||files().at(-1);
const dmy=d=>String(d).split('-').map(Number).join('/');
const brief=()=>[...$('a').querySelectorAll('button')].some(b=>b.textContent=='✅ مختصر للعميل');
function history(f){
  const dump=String(f&&val('files',f,'المتابعة')||'');
  const text=dump.match(/المتابعة والإجراءات: ([\s\S]*?)(?=\n(?:حالة الملف|خانة \d+): |$)/)?.[1]||dump;
  const staff=[...new Set(R('tasks').map(r=>val('tasks',r,'الموظف').trim()).filter(Boolean))];
  return text.split(/\n(?=\s*\d{1,2}\s*[\/\-.)](?!\d))|(?=\b\d{1,2}\s*[\/\-]\s*بتاريخ)/).map(l=>l.replace(/^\s*\d+\s*[\/\-.)]\s*/,'').replace(/\(([^)]*)\)/g,(m,x)=>staff.some(s=>x.replace(/[أإ]/g,'ا').trim()==s.replace(/[أإ]/g,'ا'))?'':m).replace(/\s+/g,' ').trim()).filter(l=>/^(تم )?بتاريخ/.test(l));
}
window.fileHistory=history;
let mine=true;
const prevRep=report;
report=fin=>{
  if(fin||!mine)return prevRep(fin);
  const f=file(),d=r=>val('tasks',r,'تاريخ التسليم');
  const now=R('tasks').filter(r=>r.jr&&r.closed&&!r.x&&val('tasks',r,'العميل')==Q.c&&(!r.fno||r.fno==f?.fno)).sort((a,b)=>d(a).localeCompare(d(b))).map(r=>{
    const done=val('tasks',r,'الحالة')=='مكتملة',note=String(val('tasks',r,'ما تم')||'').trim(),job=r.v[0].replace(/ملف\s*(رقم\s*)?[0-9٠-٩]+/g,'').trim();
    return `بتاريخ ${dmy(d(r))} ${done?'تم':'جاري'} ${job}${r.res?'، '+r.res:''}${note?'، '+note:''}`;
  });
  const miss=R('tasks').filter(r=>r.miss&&val('tasks',r,'العميل')==Q.c).map(r=>'- '+r.miss);
  const info=(k,l)=>{const v=f&&val('files',f,l);let t=String(v||'').replace(/\s+/g,' ').replace(/^\s*العنوان\s*:\s*/,'').trim();if(k=='رقم المعاملة')t=t.match(/\d{9,}/g)?.join(' / ')||'';return t?[k+': '+t]:[]};
  return ['تقرير فني — '+(R('clients').find(c=>c.id==Q.c)?.v[0]||''),'رقم الملف: '+(f?.fno||'—'),
    ...info('رقم المعاملة','رقم المعاملة أو التظلم'),...info('الموضوع','عنوان الملف'),...info('العنوان','عنوان المخالفة'),
    'نود إحاطة سيادتكم بأنه قد تم اتخاذ الإجراءات التالية:',...[...history(f),...now].map((l,i)=>`${i+1}. ${l}`),...(miss.length?['المطلوب من سيادتكم:',...miss]:[])].join('\n');
};
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='reports'||!Q.c||tab==1)return;
  if(brief()!=mine){mine=brief();Q.text=report(false);return draw()}
  if(mine&&files().length>1){
    const l=document.createElement('label');l.innerHTML='الملف<select>'+files().map(f=>`<option value="${Number(f.id)}"${f==file()?' selected':''}>${esc((f.fno||'—')+' — '+val('files',f,'عنوان الملف'))}</option>`).join('')+'</select>';
    l.firstElementChild.onchange=e=>{pick[Q.c]=e.target.value;Q.text=report(false);draw()};
    $('a').querySelector('textarea')?.before(l);
  }
};
})();

/* المساعد الصوتي: من بيانات البرنامج بس */
(()=>{
const norm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const can=(k)=>typeof allowed!='function'||allowed(k,'view');
const card=t=>`<div class="c">${t}</div>`;
const base=window.ask;
window.ask=q=>{
  base(q);
  const t=norm(q),box=$('ans'),num=t.match(/ملف\D*(\d+)/);
  const emp=[...new Set(R('tasks').map(r=>val('tasks',r,'الموظف').trim()).filter(Boolean))].find(n=>t.split(' ').some(w=>w==norm(n)||w=='ل'+norm(n)));
  if(emp&&/شغل|عمل|يوميه|يوميات|بيعمل|عمل ايه/.test(t)&&can('tasks')){
    const d=day(t.includes('بكره')?1:t.includes('امبارح')?-1:0),rows=R('tasks').filter(r=>val('tasks',r,'الموظف').trim()==emp&&val('tasks',r,'تاريخ التسليم')==d);
    box.innerHTML=`<h3>شغل ${esc(emp)} يوم ${d} (${rows.length})</h3>`+rows.map(r=>card(esc(r.v[0])+' — '+esc(val('tasks',r,'الحالة')||'لسه'))).join('');
  }else if(num&&can('files')){
    const f=R('files').find(f=>f.fno==num[1]);
    if(!f)box.innerHTML=card('مفيش ملف رقم '+num[1]);
    else{
      const j=R('tasks').filter(r=>r.jr&&r.closed&&!r.x&&r.fno==f.fno).at(-1);
      const last=j?val('tasks',j,'تاريخ التسليم')+' — '+j.v[0]+' '+(j.res||''):window.fileHistory?.(f).at(-1);
      box.insertAdjacentHTML('afterbegin',card('<b>ملف '+esc(f.fno)+' — آخر حاجة:</b><br>'+esc(last||'مفيش متابعة مكتوبة')));
    }
  }
};
function speak(){
  const v=window.speechSynthesis?.getVoices().find(v=>v.lang.startsWith('ar'));if(!v)return;
  const u=new SpeechSynthesisUtterance($('ans').innerText.slice(0,250));u.voice=v;u.lang=v.lang;speechSynthesis.cancel();speechSynthesis.speak(u);
}
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='ai'||!$('q'))return;
  const Rec=window.SpeechRecognition||window.webkitSpeechRecognition,b=document.createElement('button');
  b.className='p';b.textContent='🎤 اسأل بصوتك';
  b.onclick=()=>{
    if(!Rec)return alert('المتصفح ده مش بيدعم الصوت، جرّب Chrome');
    const r=new Rec();r.lang='ar-EG';b.textContent='🔴 بسمعك…';
    r.onresult=e=>{window.ask(e.results[0][0].transcript);speak()};
    r.onerror=e=>alert(e.error=='not-allowed'?'اسمح للموقع يستخدم المايك':'مسمعتش، جرّب تاني');
    r.onend=()=>b.textContent='🎤 اسأل بصوتك';r.start();
  };
  $('q').before(b);
};
})();
