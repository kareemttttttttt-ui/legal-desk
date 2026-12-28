// المستحقات والتنبيهات والطباعة
S.money.f.push('تاريخ الاستحقاق:d','نوع المصروف');
S.docs.f.push('حالة الورقة');
/* كود العميل = أرقام ملفاته زي ما هي في الإكسل */
const ccode=id=>[...new Set(R('files').filter(f=>f.fno&&val('files',f,'العميل')==id).map(f=>f.fno))].sort((a,b)=>a-b).join('، ')||'لسه مفيش';
const stampDay=r=>{const d=new Date(r.id>1e14?r.id/1000:r.id);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const isLate=r=>{const d=val('tasks',r,'تاريخ التسليم');return !!d&&d<day(0)&&!['مكتملة','ملغاة'].includes(val('tasks',r,'الحالة'))};
function balance(cid){const rows=R('money').filter(r=>val('money',r,'العميل')==cid);
const sum=t=>rows.filter(r=>val('money',r,'نوع العملية')==t).reduce((a,r)=>a+Math.round(Number(val('money',r,'المبلغ'))*100),0)/100;
const b={fees:sum('أتعاب متفق عليها'),paid:sum('محصل من العميل'),gov:sum('مصروف حكومي'),adm:sum('مصروف إداري'),
amana:sum('رسوم أمانة'),used:sum('رسوم تحمل على العميل (من الأمانة)'),direct:sum('رسوم العميل مباشرة'),office:sum('رسوم المكتب'),rows};
b.trust=Math.round((b.amana-b.used)*100)/100;
b.due=Math.round((b.fees+b.gov+b.adm-b.paid+Math.max(0,-b.trust))*100)/100;
b.late=b.due>0&&rows.some(r=>{const d=val('money',r,'تاريخ الاستحقاق');return d&&d<day(0)});return b}
const balanceLines=(b,forClient)=>[['رسوم الأمانة المدفوعة',b.amana],['المصروف من الأمانة',b.used],[b.trust<0?'عجز الأمانة':'المتبقي في الأمانة',Math.abs(b.trust)],
['الأتعاب المتفق عليها',b.fees],['المحصل من العميل',b.paid],...(b.gov+b.adm?[['مصروفات سابقة على العميل',b.gov+b.adm]]:[]),['رسوم دفعها العميل مباشرة',b.direct],
...(forClient?[]:[['رسوم المكتب',b.office]]),[b.due<0?'رصيد للعميل':'المتبقي على العميل',Math.abs(b.due)]].map(([l,v])=>[l,fm(v)]);
function sessionAlerts(def){const out=[];for(const r of R('sessions')){const d=val('sessions',r,'تاريخ الجلسة');if(!d)continue;
const who=name(val('sessions',r,'العميل')),left=Math.round((Date.parse(d)-Date.parse(day(0)))/864e5);
if(left<0){if(!val('sessions',r,'القرار'))out.push('❗ جلسة '+d+' فاتت من غير قرار — '+who);continue}
const txt=val('sessions',r,'التنبيه قبلها بكام يوم (مثال 7،3،1)').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
const marks=(txt.match(/\d+/g)||[def]).map(Number).sort((a,b)=>a-b),hit=marks.find(m=>left<=m);
if(hit===undefined)continue;
out.push('📅 '+(left==0?'النهارده':'بعد '+left+' يوم')+': جلسة '+d+' — '+who+(val('sessions',r,'المحامي')?'':' ⚠️ بلا محامٍ'))}return out}
function printText(title,text){const p=document.createElement('div');p.id='print';const h=document.createElement('h3'),b=document.createElement('pre');h.textContent=title;b.textContent=text;p.append(h,b);
document.getElementById('print')?.remove();document.body.append(p);window.print()}
document.head.insertAdjacentHTML('beforeend','<style>#print{display:none}#print pre{white-space:pre-wrap;font:14px Tahoma,Arial}@media print{body>*{display:none!important}#print{display:block!important;background:#fff;color:#000;padding:16px}}</style>');
function printStatement(){const b=balance(client);printText('كشف حساب — '+name(client)+' ('+ccode(client)+')',
b.rows.filter(r=>val('money',r,'نوع العملية')!='رسوم المكتب').sort((x,y)=>val('money',x,'التاريخ').localeCompare(val('money',y,'التاريخ'))).map(r=>['التاريخ','نوع العملية','المبلغ','رقم الإيصال','ملاحظات'].map(l=>l=='المبلغ'?fm(val('money',r,l)):fmNotes(val('money',r,l))).filter(Boolean).join(' | ')).join('\n')+'\n\n'+balanceLines(b,true).map(([l,v])=>l+': '+v).join('\n'))}
function printAgenda(){const rows=[...document.querySelectorAll('#a .c[onclick]')].map(c=>c.innerText.trim());printText('أجندة الجلسات',rows.join('\n\n')||'لا توجد جلسات')}
(()=>{const prev=draw;draw=function(){prev();const k=hist.at(-1),a=$('a'),add=h=>a.insertAdjacentHTML('beforeend',h);
const line=(t,f)=>`<div class="c" ${f?`onclick="${f}"`:''}>${esc(t)}</div>`;
if(k=='home'){const clients=R('clients'),fill=(title,items)=>{const h=[...a.querySelectorAll('h3')].find(x=>x.textContent==title);if(!h)return;const e=h.nextElementSibling;e.insertAdjacentHTML('afterend',items.join('')||E('لا يوجد'));e.remove()};
fill('المستحقات المالية',clients.map(c=>[c,balance(c.id)]).filter(([,b])=>b.due>0).map(([c,b])=>line((b.late?'⚠️ متأخر — ':'')+c.v[0]+': '+fm(b.due),`openClient(${Number(c.id)})`)));
fill('المواعيد القادمة',R('cases').filter(r=>val('cases',r,'ميعاد قانوني')>=day(0)&&val('cases',r,'ميعاد قانوني')<=day(30)).sort((x,y)=>val('cases',x,'ميعاد قانوني').localeCompare(val('cases',y,'ميعاد قانوني'))).map(r=>line(val('cases',r,'ميعاد قانوني')+' — قضية '+r.v[0]+' — '+name(val('cases',r,'الموكل'))+' (المصدر: '+(val('cases',r,'مصدر الميعاد')||'غير مسجل')+')',`openRec('cases',${Number(r.id)})`)));
const busy=c=>R('tasks').some(r=>val('tasks',r,'العميل')==c.id&&!['مكتملة','ملغاة'].includes(val('tasks',r,'الحالة')))||R('sessions').some(r=>val('sessions',r,'العميل')==c.id&&val('sessions',r,'تاريخ الجلسة')>=day(0));
fill('عملاء يحتاجون متابعة',clients.filter(c=>!busy(c)).map(c=>line(c.v[0]+' — لا توجد مهمة مفتوحة ولا جلسة قادمة',`openClient(${Number(c.id)})`)));
fill('مستندات ناقصة',R('docs').filter(r=>val('docs',r,'حالة الورقة')=='ناقص').map(r=>line(r.v[0]+' — '+name(val('docs',r,'العميل')),`openRec('docs',${Number(r.id)})`)));
fill('آخر الأنشطة',R('log').slice(-5).reverse().map(l=>line(l.at+' — '+l.t)))}
if(k=='file'){const c=R('clients').find(r=>r.id==client);if(c){const top=a.querySelector('.c');top.insertAdjacentHTML('beforeend',`<br><b>كود الملف: ${esc(ccode(c.id))}</b>`);
top.insertAdjacentHTML('afterend',`<div class="c">${balanceLines(balance(c.id)).map(([l,v])=>`${l}: <b>${v}</b>`).join('<br>')}</div>`);
a.querySelector('.g')?.insertAdjacentHTML('beforeend',B('cases',S.cases.i,S.cases.t))}}
if(k=='money'&&client){const b=balance(client);a.querySelector('header').insertAdjacentHTML('afterend',`<div class="c"><b>${esc(name(client))}</b><br>${balanceLines(b).map(([l,v])=>`${l}: <b>${v}</b>`).join('<br>')}${b.late?'<br>⚠️ فيه مبلغ متأخر':''}</div>`);add('<button class="p" onclick="printStatement()">طباعة كشف الحساب</button>')}
if(k=='sessions')add('<button class="p" onclick="printAgenda()">طباعة القائمة المعروضة</button>');
if(k=='reports'){if(client&&!Q.c){Q.c=String(client);const s=a.querySelector('select');if(s)s.value=Q.c}
if(Q.text)add('<button class="p" onclick="printText(\'تقرير\',Q.text)">طباعة المسودة</button>');
const old=R('approved').slice().reverse();if(old.length)add('<h3>التقارير المعتمدة</h3>'+old.map(r=>`<div class="c" onclick="printApproved(${Number(r.id)})">${esc(r.at)}<br><small>${esc(r.text.split('\n')[0])} — اضغط للطباعة</small></div>`).join(''))}};
})();
function printApproved(id){const r=R('approved').find(x=>x.id==id);if(r)printText('تقرير معتمد '+r.at,r.text)}
const approveOld=approve;approve=function(){approveOld();draw()};
// البحث بكود العميل
const hitsOld=hits;hits=function(){const q=Q.sq.trim().toUpperCase();const c=R('clients').find(c=>ccode(c.id)==q);return c?card('clients',c):hitsOld()};
draw();
// أنواع الملفات
const BASE_TYPES=['قضية','تصالح','شهر عقاري','توكيل','عقد','استشارة قانونية','تنفيذ','ملف إداري'];
const fileTypes=()=>window.TYPES||BASE_TYPES;
function addType(){const t=$('nt').value.trim();if(!t)return;if(fileTypes().includes(t))return alert('النوع موجود');saveTypes([...fileTypes(),t])}
function removeType(i){if(confirm('حذف النوع من القائمة؟ الملفات القديمة هتفضل زي ما هي.'))saveTypes(fileTypes().filter((_,j)=>j!=i))}
// الخط الزمني للقضية
function timeline(r){const v=l=>val('cases',r,l),out=[];
if(v('تاريخ الرفع'))out.push([v('تاريخ الرفع'),'رفع الدعوى']);
if(v('ميعاد قانوني'))out.push([v('ميعاد قانوني'),'ميعاد قانوني (المصدر: '+(v('مصدر الميعاد')||'غير مسجل')+')']);
for(const s of R('sessions'))if(val('sessions',s,'العميل')==v('الموكل')&&val('sessions',s,'رقم القضية').trim()==r.v[0].trim()&&val('sessions',s,'تاريخ الجلسة'))
out.push([val('sessions',s,'تاريخ الجلسة'),['جلسة',val('sessions',s,'الموضوع'),val('sessions',s,'القرار')?'القرار: '+val('sessions',s,'القرار'):'لم يُسجل قرار'].filter(Boolean).join(' — ')]);
for(const e of r.ev||[])out.push([e.d,e.type+': '+e.text]);
return out.sort((a,b)=>a[0].localeCompare(b[0]))}
function addEvent(id){const r=R('cases').find(x=>x.id==id),d=$('ed').value,type=$('et').value,text=$('ex').value.trim();if(!d||!text)return alert('اكتب التاريخ والتفاصيل');
(r.ev||(r.ev=[])).push({d,type,text});R('log').push({at:new Date().toLocaleString('ar-EG'),t:'إضافة للخط الزمني',after:[r.v[0],type,text]});cloudSync();draw()}
function printTimeline(id){const r=R('cases').find(x=>x.id==id);printText('الخط الزمني — قضية '+r.v[0]+' لسنة '+val('cases',r,'السنة')+' — '+name(val('cases',r,'الموكل')),timeline(r).map(x=>x.join(' | ')).join('\n'))}
(()=>{const prev=draw;draw=function(){prev();const k=hist.at(-1),a=$('a'),add=h=>a.insertAdjacentHTML('beforeend',h);
if(k=='cases+'){const r=R('cases').find(x=>x.id==edit);if(!r)return;const id=Number(r.id);
add('<h3>الخط الزمني للقضية</h3>'+(timeline(r).map(([d,t])=>`<div class="c"><b>${esc(d)}</b><br>${esc(t)}</div>`).join('')||E('لا توجد إجراءات'))
+`<button class="p" onclick="printTimeline(${id})">طباعة الخط الزمني</button><h3>إضافة إجراء أو حكم</h3><label>التاريخ<input type="date" id="ed" value="${day(0)}"></label><label>النوع<select id="et"><option>إجراء</option><option>حكم</option><option>قرار</option></select></label><label>التفاصيل<textarea id="ex" rows="3"></textarea></label><button class="p" onclick="addEvent(${id})">إضافة</button>`)}
if(k=='settings'&&window.ME?.role=='admin')add('<h3>أنواع الملفات</h3>'+fileTypes().map((t,i)=>`<div class="c">${esc(t)} <button onclick="removeType(${i})">حذف</button></div>`).join('')+'<input id="nt" placeholder="نوع جديد"><button class="p" onclick="addType()">إضافة النوع</button>')};
})();
draw();
// الصلاحيات على الأزرار
const allowed=(s,p)=>window.ME?.role=='admin'||!!window.ME?.perms.includes(s+':'+p);
const section=()=>{const k=hist.at(-1).replace('+','');return k=='route'?'tasks':k=='file'?'money':LIVE.includes(k)||k=='reports'?k:'reports'};
const deny=()=>alert('ليس لديك صلاحية لهذا الإجراء');
const printOld=printText;printText=function(t,x){allowed(section(),'print')?printOld(t,x):deny()};
const excelOld=window.toExcel;window.toExcel=k=>allowed(k,'download')?excelOld(k):deny();
// المرفقات: عرض داخل البرنامج
S.visits.f.push('العميل');
let pending=null,folder='';
function attButtons(k,r,a){const i=(r.att||[]).indexOf(a);return `<button onclick="event.stopPropagation();viewAtt('${k}',${Number(r.id)},${i})">عرض</button> `+(allowed(k,'download')?`<a href="${esc(a.data)}" download="${esc(a.name)}" onclick="event.stopPropagation()">تحميل</a>`:'')}
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
const PDF='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/',MAMMOTH='https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';
async function viewAtt(k,id,i){const a=R(k).find(x=>x.id==id)?.att?.[i];if(!a||!String(a.data).startsWith('data:'))return;
const v=document.createElement('div');v.id='view';v.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:8;overflow:auto;padding:12px';v.innerHTML='<button class="p">إغلاق</button><div>جاري الفتح…</div>';v.firstChild.onclick=()=>v.remove();document.body.append(v);const box=v.lastChild;
try{if(/^data:image\//.test(a.data)){const m=new Image();m.src=a.data;m.style.width='100%';box.replaceChildren(m);return}
const bytes=Uint8Array.from(atob(a.data.split(',')[1]),c=>c.charCodeAt(0));
if(/\.pdf$/i.test(a.name)){if(!window.pdfjsLib)await script(PDF+'pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=PDF+'pdf.worker.min.js';
const d=await pdfjsLib.getDocument({data:bytes,isEvalSupported:false}).promise;box.textContent='';for(let n=1;n<=d.numPages;n++){const p=await d.getPage(n),vp=p.getViewport({scale:1.6}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;c.style.cssText='width:100%;background:#fff;margin-bottom:8px';box.append(c);await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}return}
let text;if(/\.docx$/i.test(a.name)){if(!window.mammoth)await script(MAMMOTH);text=(await mammoth.extractRawText({arrayBuffer:bytes.buffer})).value}
else if(/\.xlsx?$/i.test(a.name)){const w=XLSX.read(bytes,{type:'array'});text=w.SheetNames.map(n=>n+'\n'+XLSX.utils.sheet_to_csv(w.Sheets[n])).join('\n\n')}
else{box.textContent='النوع ده مش بيتعرض هنا. حمّل الملف.';return}
const pre=document.createElement('pre');pre.style.whiteSpace='pre-wrap';pre.textContent=text;box.replaceChildren(pre)}catch(e){box.textContent='تعذر عرض الملف. تأكد من الإنترنت أو حمّله.'}}
async function holdReceipt(input){pending=null;const f=input.files[0];if(!f)return;const data=await readFile(f);if(!data)return;if(data.length>800000){input.value='';return alert('الملف أكبر من المسموح (حوالي 600 كيلوبايت)')}pending={name:f.name,data,at:new Date().toLocaleString('ar-EG')}}
// التوزيع التلقائي: الاختصاص أولاً ثم الأقل شغلاً
function pickStaff(place){let list=(window.staff?.()||[]);if(!list.length)return'';const match=list.filter(u=>place&&(u.spec||'').split(/[,،]/).map(x=>x.trim()).filter(Boolean).some(x=>place.includes(x)));if(match.length)list=match;
const load=u=>R('tasks').filter(r=>val('tasks',r,'الموظف')==u.name&&!['مكتملة','ملغاة'].includes(val('tasks',r,'الحالة'))).length;return [...list].sort((a,b)=>load(a)-load(b))[0].name}
function addComment(id){const r=R('tasks').find(x=>x.id==id),t=$('cm').value.trim();if(!t)return;(r.cm||(r.cm=[])).push({by:window.ME.name,t,at:new Date().toLocaleString('ar-EG')});R('log').push({at:new Date().toLocaleString('ar-EG'),t:'تعليق على مهمة',after:[r.v[0],t]});cloudSync();draw()}
function visitTask(id){const v=R('visits').find(x=>x.id==id),todo=val('visits',v,'المطلوب بعدها');if(!todo)return alert('اكتب «المطلوب بعدها» واحفظ الزيارة أولاً');if(v.tasked&&!confirm('اتعملت مهمة من الزيارة دي قبل كده. تعمل تانية؟'))return;
const set={'المهمة':todo,'العميل':val('visits',v,'العميل'),'تاريخ التسليم':val('visits',v,'المتابعة القادمة'),'الحالة':'جديدة'};
if(!set['العميل'])return alert('اربط الزيارة بعميل الأول');const row=S.tasks.f.map(f=>set[f.split(':')[0]]||'');row[S.tasks.f.indexOf('الموظف')]=pickStaff('');
R('tasks').push({v:row});v.tasked=true;R('log').push({at:new Date().toLocaleString('ar-EG'),t:'مهمة من زيارة',after:[todo]});cloudSync();alert('تم إنشاء المهمة')}
// الدليل
S.help=P('❓','دليل الاستخدام');
const GUIDE=[['البداية','الأدمن يضيف المستخدمين من «المستخدمون»، وبعدين العملاء. من صفحة العميل يحدد مين يشوفه.'],['العميل','افتح العميل: منها الملفات والحسابات والمستندات والجلسات والمهام.'],['الجلسات','سجل الجلسة، وبعدها اكتب القرار وتاريخ الجلسة الجاية فتتعمل لوحدها. الفايتة في تبويب «سابقة».'],['الحسابات','الأتعاب والمحصل والمصروفات كل واحد بعملية. مفيش تعديل: الغلط بيتصحح بعملية بمبلغ سالب. صورة الإيصال تتضاف قبل الحفظ.'],['الزيارات','اختار العميل لو مسجل، أو اكتب اسم الزائر. من الزيارة المحفوظة تقدر تعمل مهمة.'],['المستندات','احفظ السجل الأول، وبعدين افتحه وارفع الملف أو صوّره. الحد حوالي 600 كيلوبايت للسجل.'],['النسخة الاحتياطية','الأدمن ينزلها من الإعدادات. اعملها كل أسبوع واحفظها في مكان آمن.']];
(()=>{const prev=draw;draw=function(){prev();const k=hist.at(-1),a=$('a'),add=h=>a.insertAdjacentHTML('beforeend',h),r=edit&&R(k.replace('+','')).find(x=>x.id==edit);
if(k=='help'){a.querySelector('.e')?.remove();add(GUIDE.map(([t,x])=>`<div class="c"><b>${t}</b><br>${x}</div>`).join(''))}
if(k=='money+'){pending=null;a.querySelector('button.p').insertAdjacentHTML('beforebegin','<label>صورة الإيصال<input type="file" accept="image/*,.pdf" onchange="holdReceipt(this)"></label>')}
if(k=='money')for(const x of R('money').filter(x=>x.att&&(!client||val('money',x,'العميل')==client)))add(`<div class="c">إيصال: ${esc(name(val('money',x,'العميل')))} — ${esc(fm(val('money',x,'المبلغ')))}<br>${attButtons('money',x,x.att[0])}</div>`);
if(k=='visits+'&&r)add(`<button class="p" onclick="visitTask(${Number(r.id)})">إنشاء مهمة من الزيارة</button>`);
if(k=='tasks+'&&r)add('<h3>التعليقات والمتابعات</h3>'+(r.cm||[]).map(c=>`<div class="c">${esc(c.t)}<br><small>${esc(c.by)} · ${esc(c.at)}</small></div>`).join('')+`<textarea id="cm" rows="2"></textarea><button class="p" onclick="addComment(${Number(r.id)})">إضافة تعليق</button>`);
if(k=='file')a.querySelector('.g')?.insertAdjacentHTML('beforeend',B('files',S.files.i,S.files.t));
if(k=='docs'){const all=[...new Set(R('docs').map(x=>val('docs',x,'المجلد')).filter(Boolean))];if(all.length){const s=document.createElement('select');s.id='folder';s.innerHTML='<option value="">كل المجلدات</option>'+all.map(f=>`<option ${f==folder?'selected':''}>${esc(f)}</option>`).join('');
const apply=()=>a.querySelectorAll('.c[onclick]').forEach(c=>{const x=R('docs').find(x=>c.getAttribute('onclick').includes(','+x.id+')'));c.hidden=!!folder&&val('docs',x,'المجلد')!=folder});s.onchange=()=>{folder=s.value;apply()};a.querySelector('header').after(s);if(!all.includes(folder))folder='';apply()}}
if(k=='log'){const cards=a.querySelectorAll('.c'),logs=R('log').slice().reverse();cards.forEach((c,i)=>{if(logs[i]?.dev){const s=document.createElement('small');s.style.display='block';s.textContent='الجهاز: '+logs[i].dev;c.append(s)}})}}
})();
// فلاتر البحث
Q.sec='';Q.f='';Q.t='';
const dateOf=(k,r)=>{const i=S[k].f.findIndex(f=>f.endsWith(':d'));return (i>=0&&r.v[i])||stampDay(r)};
hits=function(){const q=Q.sq.trim();const code=R('clients').find(c=>ccode(c.id)==q.toUpperCase());if(code)return card('clients',code);if(!q&&!Q.sec&&!Q.f&&!Q.t)return'';
return LIVE.filter(k=>!Q.sec||k==Q.sec).flatMap(k=>R(k).filter(r=>{const d=dateOf(k,r);return (!Q.f||d>=Q.f)&&(!Q.t||d<=Q.t)&&r.v.map((v,i)=>isC(S[k].f[i]||'')?name(v):v).join(' ');return arNorm(r.v.length?r.v.map((v,i)=>isC(S[k].f[i]||'')?name(v):v).join(' '):'').includes(arNorm(q))}).map(r=>`<small>${S[k].t}</small>${card(k,r)}`)).join('')||'<div class="c">لا توجد نتائج</div>'};
const setQ=(key,v)=>{Q[key]=v;draw()};
(()=>{const prev=draw;draw=function(){prev();if(hist.at(-1)!='search')return;$('a').querySelector('header').insertAdjacentHTML('afterend',`<label>القسم (منه نوع السجل)<select onchange="setQ('sec',this.value)"><option value="">كل الأقسام</option>${LIVE.map(k=>`<option value="${k}" ${k==Q.sec?'selected':''}>${S[k].t}</option>`).join('')}</select></label><label>من تاريخ<input type="date" value="${Q.f}" onchange="setQ('f',this.value)"></label><label>إلى تاريخ<input type="date" value="${Q.t}" onchange="setQ('t',this.value)"></label>`)}})();
draw();
