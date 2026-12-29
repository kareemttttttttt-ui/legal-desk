/* متابعة النهارده (جلسات وحي) + الخطوة الجاية لكل ملف + توزيع العملاء على الزملاء */
(()=>{
const at=(k,l)=>S[k].f.findIndex(f=>f.split(':')[0]==l),get=(k,r,l)=>r.v[at(k,l)]||'';
const may=(s,p)=>window.ME?.role=='admin'||!!window.ME?.perms?.includes(s+':'+p);
const archived=()=>new Set(R('clients').filter(c=>c.arch).map(c=>String(c.id)));
const cname=(k,r)=>{const id=get(k,r,'العميل');return id?name(id):''};
const stamp=(t,after)=>R('log').push({at:new Date().toLocaleString('ar-EG'),t,after});
/* اللي اتكتب ولسه ماتحفظش مايضيعش لو الصفحة اترسمت تاني */
const typed={},open={};
window.fwType=(k,v)=>{typed[k]=v};

window.fwDecide=id=>{
  const r=R('sessions').find(x=>x.id==id),d=(typed['d'+id]||'').trim(),n=typed['n'+id]||'';
  if(!r)return;if(!d)return alert('اكتب القرار');
  r.v[at('sessions','القرار')]=d;r.v[at('sessions','الجلسة القادمة')]=n;
  if(n){
    const keys=['العميل','رقم القضية','المحكمة والدائرة'],same=x=>keys.every(l=>get('sessions',x,l)==get('sessions',r,l))&&get('sessions',x,'تاريخ الجلسة')==n;
    if(!R('sessions').some(same))R('sessions').push({id:Date.now()*1000+1,fno:r.fno||'',v:S.sessions.f.map(f=>{const l=f.split(':')[0];return l=='تاريخ الجلسة'?n:[...keys,'المحامي','الموضوع'].includes(l)?get('sessions',r,l):''})});
  }
  stamp('قرار جلسة',[cname('sessions',r),d,n]);delete typed['d'+id];delete typed['n'+id];cloudSync();draw();
};

const session=(r,ask)=>{const id=Number(r.id);return `<div class="c"><b>${esc(get('sessions',r,'تاريخ الجلسة'))}</b> ${esc(cname('sessions',r)||get('sessions',r,'الموضوع'))}<br><small>${esc([get('sessions',r,'رقم القضية'),get('sessions',r,'المحكمة والدائرة')].filter(Boolean).join(' • '))}</small>`
  +(ask&&may('sessions','edit')?`<input placeholder="القرار" value="${esc(typed['d'+id]||'')}" oninput="fwType('d${id}',this.value)"><label>الجلسة الجاية (لو فيه)<input type="date" value="${esc(typed['n'+id]||'')}" onchange="fwType('n${id}',this.value)"></label><button class="p" onclick="fwDecide(${id})">حفظ القرار</button>`:`<br><button onclick="openRec('sessions',${id})">فتح</button>`)+'</div>'};
const file=r=>`<div class="c" onclick="openRec('files',${Number(r.id)})"><b>${esc(cname('files',r))}</b>${r.fno?' • ملف '+esc(r.fno):''}<br><small>${esc([get('files',r,'نوع الملف'),get('files',r,'الجهة أو الحي')].filter(Boolean).join(' • '))}</small>${r.nx?'<br>➡️ '+esc(r.nx):''}${r.due?'<br>📅 '+esc(r.due):''}</div>`;
const group=(key,title,items,render)=>{const d=document.createElement('details');d.className='gr';d.open=!!open[key];
  d.innerHTML=`<summary>${title} (${items.length})</summary>`+(items.slice(0,30).map(render).join('')||'<div class="c">مفيش.</div>')+(items.length>30?`<div class="c">وفيه ${items.length-30} كمان.</div>`:'');
  d.ontoggle=()=>{open[key]=d.open};return d};

function home(a){
  const gone=archived(),live=k=>R(k).filter(r=>!gone.has(String(get(k,r,'العميل'))));
  const box=document.createElement('div');box.innerHTML='<h3>📌 متابعة النهارده</h3>';
  if(may('sessions','view')){
    const s=live('sessions'),d=r=>get('sessions',r,'تاريخ الجلسة'),sort=(x,y)=>d(x).localeCompare(d(y));
    box.append(group('late','❗ جلسات من غير قرار',s.filter(r=>d(r)&&d(r)<=day(0)&&!get('sessions',r,'القرار')).sort(sort),r=>session(r,true)),
      group('soon','📅 جلسات الأسبوع الجاي',s.filter(r=>d(r)>day(0)&&d(r)<=day(7)).sort(sort),r=>session(r,false)));
  }
  if(may('files','view')){
    const f=live('files').filter(r=>get('files',r,'الحالة')!='محفوظ');
    box.append(group('due','🏛️ متابعات حان ميعادها',f.filter(r=>r.due&&r.due<=day(0)).sort((x,y)=>x.due.localeCompare(y.due)),file),
      group('none','❔ ملفات من غير ميعاد متابعة',f.filter(r=>!r.due),file));
  }
  const h=a.querySelector(':scope>header');h?h.after(box):a.prepend(box);
}

/* خانتين في صفحة الملف. متخزنين على السجل نفسه عشان مانغيرش ترتيب الخانات */
const oldSay=say;
say=function(){
  if(hist.at(-1)!='files+'||!$('fw_nx'))return oldSay();
  const nx=$('fw_nx').value.trim(),due=$('fw_due').value,id=edit,ids=new Set(R('files').map(r=>r.id));
  oldSay();
  if(hist.at(-1)=='files+')return;
  const r=R('files').find(x=>id?x.id==id:!ids.has(x.id));
  if(r&&((r.nx||'')!=nx||(r.due||'')!=due)){r.nx=nx;r.due=due;cloudSync();draw()}
};

/* توزيع العملاء: المدير يختار الزميل ويعلّم على عملائه */
let who='',find='',marks=null;
const has=(c,u)=>!!c.acl?.includes(u);
function access(a){
  const staff=window.staff?.()||[];
  const d=document.createElement('details');d.className='c';d.open=!!open.acc;d.ontoggle=()=>{open.acc=d.open};
  d.innerHTML='<summary>👥 مين يشوف أنهي عملاء</summary>'+(staff.length?`<select><option value="">اختار الزميل</option>${staff.map(u=>`<option value="${esc(u.uid)}" ${u.uid==who?'selected':''}>${esc(u.name)}</option>`).join('')}</select><div></div>`:'<div class="c">ضيف الزملاء من «المستخدمون» الأول.</div>');
  const sel=d.querySelector('select'),body=sel?.nextElementSibling;
  const list=()=>{
    if(!who){body.innerHTML='';return}
    const shown=R('clients').filter(c=>!c.arch&&arNorm(c.v[0]).includes(arNorm(find)));
    body.innerHTML=`<input placeholder="بحث بالاسم" value="${esc(find)}"><button data-all="1">علّم الظاهرين</button><button data-all="">شيل الظاهرين</button><p>معلّم على <b>${marks.size}</b> عميل</p>`
      +`<div style="max-height:320px;overflow:auto">${shown.map(c=>`<label><input type="checkbox" style="width:auto" value="${c.id}" ${marks.has(String(c.id))?'checked':''}> ${esc(c.v[0])}</label><br>`).join('')}</div><button class="p">حفظ</button>`;
    const q=body.querySelector('input');q.onchange=()=>{find=q.value;list()};
    body.querySelectorAll('[type=checkbox]').forEach(x=>x.onchange=()=>{x.checked?marks.add(x.value):marks.delete(x.value);body.querySelector('p b').textContent=marks.size});
    body.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{shown.forEach(c=>b.dataset.all?marks.add(String(c.id)):marks.delete(String(c.id)));list()});
    body.querySelector('.p').onclick=save;
  };
  const load=()=>{marks=new Set(R('clients').filter(c=>has(c,who)).map(c=>String(c.id)))};
  const save=()=>{
    const u=staff.find(x=>x.uid==who);let n=0;
    for(const c of R('clients')){
      if(c.arch)continue;
      const want=marks.has(String(c.id));if(want==has(c,who))continue;
      c.acl=want?[...new Set([...(c.acl||[]),who,u.manager].filter(Boolean))]:c.acl.filter(x=>x!=who);n++;
    }
    if(!n)return alert('مفيش تغيير');
    stamp('توزيع عملاء',[u.name,n+' عميل']);cloudSync();alert('اتغير الوصول لـ '+n+' عميل عند '+u.name);draw();
  };
  if(sel){sel.onchange=()=>{who=sel.value;find='';load();list()};if(who){marks||load();list()}}
  const h=a.querySelector(':scope>header');h?h.after(d):a.prepend(d);
}

const prev=draw;
draw=function(){
  prev();
  if(!window.ME)return;
  const k=hist.at(-1),a=$('a');
  if(k=='home')home(a);
  if(k=='clients'&&ME.role=='admin')access(a);
  if(k=='files+'&&!$('fw_nx')){
    const r=edit&&R('files').find(x=>x.id==edit),b=a.querySelector('button[onclick="say()"]');
    b?.insertAdjacentHTML('beforebegin',`<label>➡️ الخطوة الجاية<input id="fw_nx" value="${esc(r?.nx||'')}"></label><label>📅 ميعاد المتابعة<input id="fw_due" type="date" value="${esc(r?.due||'')}"></label>`);
  }
};
})();
