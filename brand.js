/* هوية Legal Desk: الدخول، لوحة التحكم، القائمة، الملف الشخصي */
(()=>{
const DEF={name:'سلطان عزت',title:'المستشار القانوني المحامي',office:'مؤسسة جي بي إس للاستشارات القانونية — إحدى مؤسسات المستشار / سلطان عزت',phone:'01030809384',email:'info@gps-lawyers.com',address:'8 ح برج دنيا، شارع طه حسين، النزهة الجديدة، هايكستب'};
const L={name:'اسم صاحب المكتب',title:'المسمى الوظيفي',office:'اسم المكتب',phone:'التليفون',email:'البريد',address:'العنوان'};
let P={...DEF},open=false;
const keep=()=>{try{localStorage.setItem('profile',JSON.stringify(P));if(!localStorage.getItem('office'))localStorage.setItem('office',P.office);if(!localStorage.getItem('officeInfo'))localStorage.setItem('officeInfo',P.address+' — '+P.phone)}catch(e){}};
try{P={...DEF,...JSON.parse(localStorage.getItem('profile')||'{}')}}catch(e){}
const OLD_OFFICE='مؤسسة جي بي إس للاستشارات القانونية وأعمال المحاماة';if(P.office==OLD_OFFICE)P.office=DEF.office;try{const o=localStorage.getItem('office');if(o==OLD_OFFICE||o=='مؤسسة GPS للاستشارات القانونية')localStorage.removeItem('office')}catch(e){}
const OLD_ADDR='8 ح طه حسين، النزهة الجديدة، مول بيزنس بلس، التسعين الشمالي، القاهرة الجديدة';if(P.address==OLD_ADDR)P.address=DEF.address;try{if((localStorage.getItem('officeInfo')||'').startsWith(OLD_ADDR))localStorage.removeItem('officeInfo')}catch(e){}
keep();
const css=document.createElement('style');css.textContent=`
:root{--bg:#F7F5F0;--card:#fff;--tx:#101B2D;--mu:#687386;--line:#e6e1d6;--nav:#101B2D;--gold:#B99A5B}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#101B2D;--card:#172842;--tx:#F7F5F0;--mu:#a5afc0;--line:#2a3b59}}
:root[data-theme=dark]{--bg:#101B2D;--card:#172842;--tx:#F7F5F0;--mu:#a5afc0;--line:#2a3b59}
body{font-family:"Segoe UI",Tahoma,sans-serif;line-height:1.6}
.c{border-radius:14px;padding:16px}button,input,select,textarea{transition:border-color .2s,background .2s}
input:focus,select:focus,textarea:focus,button:focus-visible{outline:2px solid #B99A5B;outline-offset:1px}
button:hover{border-color:#B99A5B}.p{background:#172842}h3{border-right:3px solid #B99A5B;padding-right:8px}
.av{width:72px;height:90px;object-fit:cover;object-position:top;border-radius:12px;border:2px solid #B99A5B;padding:2px;cursor:pointer}
.hero{display:flex;gap:16px;align-items:center;background:linear-gradient(120deg,#101B2D,#172842);color:#fff;border-radius:18px;padding:18px;margin-bottom:12px}
.hero b{font-size:20px}.hero small{color:#D2B77C;display:block}
.k{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:12px}.k .c{margin:0;text-align:center}.k b{display:block;font-size:26px}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center}.cal span{padding:6px 0;border-radius:8px}.cal .ev{background:#B99A5B;color:#101B2D;font-weight:bold}.cal .td{outline:2px solid #B99A5B}
.sb{display:none}
@media screen and (min-width:900px){body{padding-right:230px}nav{width:230px;background:#101B2D;border:0;overflow-y:auto}nav button{background:none;color:#F7F5F0;padding:8px 10px}nav button:hover{background:#172842}
.sb{display:block;color:#F7F5F0;text-align:center;font-size:13px}.sb .av{display:block;margin:8px auto}.sb button{width:100%;justify-content:flex-start}
body.nsm{padding-right:64px}body.nsm nav{width:64px}body.nsm .sb{display:none}}
.lg{background:#101B2D!important;color:#F7F5F0;display:flex;flex-wrap:wrap;gap:40px;justify-content:center;align-content:center}
.lg[hidden]{display:none}
.lg .side{text-align:center;max-width:340px}.lg .side .av{width:200px;height:250px;cursor:default}.lg .form{width:min(360px,100%)}.lg .form button{width:100%;margin-bottom:8px;background:#172842;color:#F7F5F0}.lg .form #go{background:#B99A5B;color:#101B2D;border:0;font-weight:bold}.lg h3{border:0;text-align:center;color:#D2B77C}`;
document.head.append(css);
const logo='<img src="logo.svg" alt="LEGAL DESK" width="56" height="56">';
function login(){const go=document.getElementById('go');if(!go)return;const box=go.parentElement;if(box.classList.contains('form'))return;
const f=document.createElement('div');f.className='form';f.append(...box.childNodes);box.classList.add('lg');
box.innerHTML=`<div class="side">${logo}<h3>LEGAL DESK</h3><img class="av" src="owner.jpg" alt=""><p><b>${esc(P.office).replace(' — ','<br>')}</b><br>${esc(P.name)} — ${esc(P.title)}</p><p>أهلاً بك، نظّم عمل مكتبك بثقة.</p></div>`;box.append(f)}
new MutationObserver(login).observe(document.body,{childList:true,subtree:true});login();
const ref=()=>window.ME&&window.firebase?.apps?.length?firebase.firestore().collection('settings').doc('profile'):null;
let sub=false;
function sync(){const r=ref();if(!r||sub)return;sub=true;r.onSnapshot(s=>{if(s.exists){P={...DEF,...s.data()};keep()}},()=>{sub=false})}
window.profileOpen=()=>{open=!open;if(hist.at(-1)!='home'){open=true;go('home')}else draw()};
window.profileSave=()=>{for(const k in L)P[k]=$('pf_'+k).value.trim();keep();try{localStorage.setItem('office',P.office);localStorage.setItem('officeInfo',P.address+' — '+P.phone)}catch(e){}
const r=ref();if(r&&window.ME.role=='admin')r.set(P).catch(()=>alert('لم يتم الحفظ على السيرفر'));open=false;draw()};
function calendar(){const t=day(0),ym=t.slice(0,8),d1=new Date(ym+'01T12:00'),n=new Date(d1.getFullYear(),d1.getMonth()+1,0).getDate(),ev=new Set(R('sessions').map(r=>val('sessions',r,'تاريخ الجلسة')));
let h=['ح','ن','ث','ر','خ','ج','س'].map(x=>`<small>${x}</small>`).join('')+'<span></span>'.repeat(d1.getDay());
for(let i=1;i<=n;i++){const d=ym+String(i).padStart(2,'0');h+=`<span class="${ev.has(d)?'ev':''} ${d==t?'td':''}">${i}</span>`}return `<h3>تقويم المكتب</h3><div class="c cal">${h}</div>`}
const prev=draw;draw=function(){prev();sync();const a=$('a'),nav=document.querySelector('nav');
if(nav){nav.querySelector('.sb.top')?.remove();nav.querySelector('.sb.all')?.remove();
nav.insertAdjacentHTML('afterbegin',`<div class="sb top">${logo}<div>LEGAL DESK</div><img class="av" src="owner.jpg" alt="" onclick="profileOpen()"><b>${esc(P.name)}</b><div>${esc(P.title)}</div></div>`);
nav.insertAdjacentHTML('beforeend',`<div class="sb all">${Object.keys(S).filter(k=>S[k].t&&!['home','file','users'].includes(k)&&!nav.querySelector(`[onclick*="'${k}'"]`)).map(k=>`<button onclick="go('${k}')">${esc(S[k].t)}</button>`).join('')}</div>`)}
if(hist.at(-1)!='home')return;
const late=R('tasks').filter(r=>{const d=val('tasks',r,'تاريخ التسليم');return d&&d<day(0)&&!['مكتملة','ملغاة'].includes(val('tasks',r,'الحالة'))}).length;
const k=[['القضايا النشطة',R('cases').filter(r=>!/منتهي|مغلق|محفوظ/.test(val('cases',r,'الحالة')||'')).length],['جلسات اليوم',R('sessions').filter(r=>val('sessions',r,'تاريخ الجلسة')==day(0)).length],['مهام متأخرة',late]];
const acts=R('tasks').flatMap(r=>(r.follow||[]).map(f=>`${f.d} — ${f.by}: ${f.type} (${r.v[0]})`)).sort().reverse().slice(0,5);
a.querySelector('header').insertAdjacentHTML('afterend',`<div class="hero"><img class="av" src="owner.jpg" alt="" onclick="profileOpen()"><div><small>مرحبًا بك</small><b>${esc(P.name)}</b><small>${esc(P.title)}</small>${esc(P.office).replace(' — ','<br>')}</div></div>`+
(open?`<div class="c">${Object.entries(L).map(([x,l])=>`<label>${l}<input id="pf_${x}" value="${esc(P[x])}" ${window.ME?.role=='admin'?'':'disabled'}></label>`).join('')}<button class="p" onclick="profileSave()">حفظ الملف الشخصي</button></div>`:'')+
`<div class="k">${k.map(([l,v])=>`<div class="c"><b>${v}</b>${l}</div>`).join('')}</div>`);
a.insertAdjacentHTML('beforeend',calendar()+`<h3>آخر الأنشطة</h3><div class="c">${acts.map(esc).join('<br>')||'لا يوجد نشاط بعد'}</div>`)};
draw();
})();
