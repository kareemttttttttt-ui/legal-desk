(()=>{const ATT=['docs','poa','orig','tasks'],MAX=900000;
const open=r=>!['مكتملة','ملغاة'].includes(val('tasks',r,'الحالة'));
const late=()=>R('tasks').filter(r=>open(r)&&val('tasks',r,'تاريخ التسليم')&&val('tasks',r,'تاريخ التسليم')<day(0));
const review=()=>R('poa').filter(r=>val('poa',r,'الحالة')=='يحتاج مراجعة'&&!r.x?.k/* المستورد من الشيت مايعملش تنبيه */||(val('poa',r,'الانتهاء')&&val('poa',r,'الانتهاء')<=day(30)));
const soon=n=>R('sessions').filter(r=>{const d=val('sessions',r,'تاريخ الجلسة');return d>=day(0)&&d<=day(n)});
let ahead=3;try{ahead=+localStorage.getItem('ld-ahead')||3}catch(e){}
window.readFile=async f=>{let data;
const read=b=>new Promise((ok,no)=>{const x=new FileReader();x.onload=()=>ok(x.result);x.onerror=no;x.readAsDataURL(b)});
try{if(/^image\//.test(f.type)){const i=await createImageBitmap(f),s=Math.min(1,1400/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;c.getContext('2d').drawImage(i,0,0,c.width,c.height);data=c.toDataURL('image/jpeg',.7)}else data=await read(f)}catch(e){alert('تعذر قراءة الملف');return}return data};
window.addFile=async(k,id,input)=>{const f=input.files[0],r=R(k).find(x=>x.id==id);if(!f||!r)return;const data=await readFile(f);if(!data)return;
if(JSON.stringify(r.att||[]).length+data.length>MAX)return alert('الحجم أكبر من المسموح (حوالي 600 كيلوبايت للسجل)');
(r.att||(r.att=[])).push({name:f.name,data,at:new Date().toLocaleString('ar-EG')});R('log').push({at:new Date().toLocaleString('ar-EG'),t:'رفع مرفق',after:[f.name]});cloudSync();k=='orig'?openRec(k,id):draw()};
const attHtml=(k,r)=>`<h3>المرفقات</h3><input type="file" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" onchange="addFile('${k}',${Number(r.id)},this)">`+(r.att||[]).filter(a=>String(a.data).startsWith('data:')).map(a=>`<div class="c">${/^data:image\/(jpeg|png)/.test(a.data)?`<img src="${esc(a.data)}" alt="" style="max-width:100%"><br>`:''}<b>${esc(a.name)}</b><br>${attButtons(k,r,a)}</div>`).join('');
const oldOpen=openRec;openRec=(k,id)=>{oldOpen(k,id);if(k=='orig')$('a').insertAdjacentHTML('beforeend',attHtml(k,R(k).find(x=>x.id==id)))};
const get=l=>{const i=S[hist.at(-1).replace('+','')].f.findIndex(f=>f.split(':')[0]==l);return document.querySelector(`[data-i="${i}"]`)};
window.suggest=()=>{const names=[...new Set(R('tasks').map(r=>val('tasks',r,'الموظف')).filter(Boolean))];if(!names.length)return alert('اكتب الموظفين في مهام أولاً');
const load=n=>R('tasks').filter(r=>open(r)&&val('tasks',r,'الموظف')==n).length;get('الموظف').value=names.sort((a,b)=>load(a)-load(b))[0]};
window.extract=()=>{const t=document.querySelector('[data-i="0"]').value,c=R('clients').find(c=>t.includes(c.v[0]))||R('clients').find(c=>t.includes(c.v[0].split(' ')[0])),todo=(t.match(/(?:المطلوب|مطلوب)\s*(.+)/)||[])[1];
if(!c||!todo)return alert('اذكر اسم العميل وكلمة «المطلوب» ثم المهمة.');if(!confirm('العميل: '+c.v[0]+'\nالمهمة: '+todo+'\nإنشاء المهمة؟'))return;
R('tasks').push({v:S.tasks.f.map(f=>({'المهمة':todo,'العميل':String(c.id),'الحالة':'جديدة'})[f.split(':')[0]]||'')});cloudSync();alert('تم إنشاء المهمة. حدد الموظف والموعد.')};
function answer(q){const has=(...w)=>w.some(x=>q.includes(x)),c=R('clients').find(c=>q.includes(c.v[0]));const list=(k,a)=>a.map(r=>card(k,r)).join('')||'<div class="c">لا يوجد</div>';
const mine=k=>R(k).filter(r=>!c||S[k].f.some((f,i)=>isC(f)&&r.v[i]==c.id));
if(has('جلسات','جلسة'))return list('sessions',soon(7).filter(r=>!c||val('sessions',r,'العميل')==c.id));
if(has('متأخر'))return list('tasks',late());if(has('توكيل'))return list('poa',review());
if(has('أصل','اصل'))return list('orig',mine('orig'));if(has('مستحق','مبلغ','فلوس','حساب'))return c?list('money',mine('money')):'<div class="c">اكتب اسم العميل كاملاً.</div>';
if(has('مسؤول'))return list('cases',mine('cases'));
if(has('محدش','تابع'))return list('clients',R('clients').filter(c=>!R('tasks').some(r=>open(r)&&val('tasks',r,'العميل')==c.id)));
if(c)return ['cases','sessions','tasks','money','orig'].map(k=>`<h3>${S[k].t}</h3>`+list(k,mine(k))).join('');
return '<div class="c">أجيب عن: الجلسات، المتأخرات، التوكيلات، الأصول، المستحقات، المسؤول، وموقف عميل باسمه.</div>'}
const oldSay=say;say=()=>{if(hist.at(-1)=='ai'){$('msg').innerHTML=answer(document.querySelector('[data-i="0"]').value)}else oldSay()};
window.backup=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(DB)],{type:'application/json'}));a.download='legaldesk-'+day(0)+'.json';a.click()};
window.setAhead=v=>{ahead=+v||3;try{localStorage.setItem('ld-ahead',ahead)}catch(e){}};
S.ai.extra='مساعد محلي بالكلمات المفتاحية؛ لا يرسل بيانات لأي خدمة ذكاء اصطناعي';
const prev=draw;draw=()=>{prev();const k=hist.at(-1),a=$('a'),add=h=>a.insertAdjacentHTML('beforeend',h);
if(k=='home'){const n=[...sessionAlerts(ahead),...late().map(r=>'⏰ متأخرة: '+r.v[0]),...review().map(r=>'📜 توكيل للمراجعة: '+r.v[0])];a.querySelector('header').insertAdjacentHTML('afterend',n.map(x=>`<div class="c">${esc(x)}</div>`).join(''))}
if(k=='tasks+')add('<button class="p" onclick="suggest()">اقترح الموظف الأقل شغلاً</button>');
if(k=='daily+')add('<button class="p" onclick="extract()">استخرج المهمة من اليومية</button>');
const s=k.replace('+','');if(k.endsWith('+')&&ATT.includes(s)){const r=R(s).find(x=>x.id==edit);add(r?attHtml(s,r):'<div class="c">احفظ أولاً ثم افتح السجل لرفع المرفق.</div>')}
if(k=='settings')a.innerHTML=a.querySelector('header').outerHTML+`<label>التنبيه قبل الجلسة بكام يوم<input type="number" value="${ahead}" onchange="setAhead(this.value)"></label><button class="p" onclick="backup()">تنزيل نسخة احتياطية</button>`};
})();
(()=>{const admin=()=>window.ME?.role=='admin',stamp=t=>R('log').push({at:new Date().toLocaleString('ar-EG'),t,after:[]});
window.toExcel=k=>{const f=S[k].f.map(x=>x.split(':')[0]),rows=R(k).filter(r=>!client||f.some((l,i)=>(l=='العميل'||l=='الموكل')&&r.v[i]==client)).map(r=>r.v.map((v,i)=>f[i]=='العميل'||f[i]=='الموكل'?name(v):v));
const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([f,...rows]);wb.Workbook={Views:[{RTL:true}]};XLSX.utils.book_append_sheet(wb,ws,'بيانات');XLSX.writeFile(wb,k+'-'+day(0)+'.xlsx')};
window.trash=(k,id)=>{const r=R(k).find(x=>x.id==id);if(k=='clients'&&LIVE.some(s=>s!='clients'&&R(s).some(x=>x.cid==id)))return alert('لا يمكن حذف عميل له سجلات. استخدم التعديل والأرشفة.');
if(!confirm('نقل إلى سلة المحذوفات؟'))return;r.del=new Date().toLocaleString('ar-EG');stamp('حذف إلى السلة: '+S[k].t);cloudSync();DB[k]=R(k).filter(x=>x!=r);edit=0;if(hist.at(-1).endsWith('+'))back();else draw()};
window.untrash=(k,i)=>{const r=TRASH[k].splice(i,1)[0];delete r.del;R(k).push(r);stamp('استرجاع من السلة: '+S[k].t);cloudSync();draw()};
window.restore=async input=>{let data;try{data=JSON.parse(await input.files[0].text())}catch(e){return alert('ملف غير صالح')}
const add=[];for(const k of LIVE)for(const r of Array.isArray(data[k])?data[k]:[])if(Number.isInteger(r?.id)&&Array.isArray(r.v)&&![...R(k),...(window.TRASH?.[k]||[])].some(x=>x.id==r.id))add.push([k,r]);
if(!add.length||!confirm('إضافة '+add.length+' سجل غير موجود؟ لن يُستبدل أي سجل حالي.'))return;add.forEach(([k,r])=>R(k).push(r));stamp('استعادة نسخة احتياطية');cloudSync();draw()};
const prev=draw;draw=()=>{prev();const k=hist.at(-1),a=$('a'),add=h=>a.insertAdjacentHTML('beforeend',h),s=k.replace('+','');
if(LIVE.includes(k))add(`<button class="p" onclick="toExcel('${k}')">تصدير Excel</button>`);
if(k.endsWith('+')&&edit&&LIVE.includes(s)&&s!='money'&&s!='orig'&&allowed(s,'delete'))add(`<button class="p" onclick="trash('${s}',${Number(edit)})">حذف (إلى السلة)</button>`);
if(k=='settings'&&admin())add('<label>استعادة نسخة احتياطية<input type="file" accept=".json" onchange="restore(this)"></label><h3>سلة المحذوفات</h3>'+(LIVE.flatMap(s=>(window.TRASH?.[s]||[]).map((r,i)=>`<div class="c">${esc(S[s].t)}: ${esc(r.v[0])}<br><small>${esc(r.del)}</small> <button onclick="untrash('${s}',${i})">استرجاع</button></div>`)).join('')||'<div class="c e">فارغة</div>'))};
})();
