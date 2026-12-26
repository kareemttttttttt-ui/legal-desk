/* هوية Legal Desk: الدخول، لوحة التحكم، القائمة، الملف الشخصي */
(()=>{
const DEF={name:'سلطان عزت',title:'المستشار القانوني لمؤسسة GBS للاستشارات القانونية',office:'مؤسسة جي بي إس للاستشارات القانونية — إحدى المؤسسات القانونية التابعة للمستشار / سلطان عزت',phone:'01030809384',email:'info@gps-lawyers.com',address:'8 ح برج دنيا، شارع طه حسين، النزهة الجديدة، هايكستب'};
const L={name:'اسم صاحب المكتب',title:'المسمى الوظيفي',office:'اسم المكتب',phone:'التليفون',email:'البريد',address:'العنوان'};
let P={...DEF},open=false;
const keep=()=>{try{localStorage.setItem('profile',JSON.stringify(P));if(!localStorage.getItem('office'))localStorage.setItem('office',P.office);if(!localStorage.getItem('officeInfo'))localStorage.setItem('officeInfo',P.address+' — '+P.phone)}catch(e){}};
try{P={...DEF,...JSON.parse(localStorage.getItem('profile')||'{}')}}catch(e){}
/* الأجهزة والإعدادات المحفوظة قبل كده فيها الصيغ القديمة */
const OLD_OFFICE=['مؤسسة جي بي إس للاستشارات القانونية وأعمال المحاماة','مؤسسة جي بي إس للاستشارات القانونية — إحدى مؤسسات المستشار / سلطان عزت','مؤسسة GPS للاستشارات القانونية'];
const fresh=()=>{if(OLD_OFFICE.includes(P.office))P.office=DEF.office;if(P.title=='المستشار القانوني المحامي')P.title=DEF.title};
fresh();try{if(OLD_OFFICE.includes(localStorage.getItem('office')))localStorage.removeItem('office')}catch(e){}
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
.lg .side{text-align:center;max-width:340px}.lg .side .av{width:200px;height:250px;cursor:default}.lg .form{width:min(360px,100%)}.lg .form button{width:100%;margin-bottom:8px;background:#172842;color:#F7F5F0}.lg .form #go{background:#B99A5B;color:#101B2D;border:0;font-weight:bold}.lg h3{border:0;text-align:center;color:#D2B77C}
:root{--bg:#FBF7EF;--card:#FFFDF8;--line:#eadfc4;--nav:#0B1A36}
body,button,input,select,textarea{font-family:Cairo,"Segoe UI",Tahoma,sans-serif}
header{background:linear-gradient(105deg,#081328,#0F2247 60%,#0B1A36);border-bottom:3px solid #C9A45C;align-items:center;gap:10px;position:relative;overflow:hidden;flex-wrap:wrap}
header>*{position:relative}header button{background:#FFFDF8;color:#0B1A36;border:1px solid #C9A45C;border-radius:12px;min-width:44px;min-height:44px;padding:8px 10px}
h3{font-size:17px;border-right-color:#C9A45C}
.c,.g button{box-shadow:0 3px 12px rgba(11,26,54,.07);border-color:var(--line)}
button{transition:transform .15s,box-shadow .15s,border-color .2s,background .2s}button:active{transform:scale(.97)}
.p{background:linear-gradient(120deg,#0B1A36,#17305c);color:#fff;border:1px solid #C9A45C}.p:hover{box-shadow:0 6px 18px rgba(11,26,54,.25)}
input,select,textarea{border-radius:12px}
.em{width:64px;height:64px;flex:none}
.ni{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:middle}
header.home{display:grid;grid-template-columns:1fr auto;grid-template-areas:"app tools" "org org";padding:12px 14px}
header.home>b{display:none}
header.home::after{content:"";position:absolute;width:260px;height:260px;left:-90px;top:-232px;border-radius:50%;border-bottom:9px solid #C9A45C;transform:rotate(-24deg);opacity:.55;pointer-events:none}
.tools{grid-area:tools;display:flex;gap:8px;justify-content:flex-end;align-items:center}
.appn{grid-area:app;display:flex;gap:6px;align-items:center;font-weight:800;color:#fff;direction:ltr;justify-content:flex-end}.appn .ni{color:#E3C888}
.org{grid-area:org;display:flex;align-items:center;justify-content:center;gap:12px;z-index:1;text-align:center}
.org .gbs{display:flex;align-items:center;gap:6px;direction:ltr}.org .gbs strong{font:800 30px/1 Georgia,serif;color:#E3C888;letter-spacing:1px}
.org .nm{border-right:2px solid #C9A45C;padding-right:12px;min-width:0}.org .nm b{display:block;font-size:14px;color:#fff}.org .nm span{display:block;font-size:11px;color:#E3C888}.org .nm i{display:block;font:600 10px/1.8 Georgia,serif;letter-spacing:3px;color:#fff;direction:ltr}
.bell{position:relative}.bell em{position:absolute;top:-6px;right:-6px;background:#c62828;color:#fff;font:700 11px/19px Cairo,Tahoma;min-width:19px;border-radius:10px;font-style:normal}
.hero{position:relative;overflow:hidden;display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center;border:1px solid #C9A45C;background:linear-gradient(115deg,#060f22,#0F2247 55%,#132a55);box-shadow:0 10px 28px rgba(11,26,54,.28)}
.hero .av{width:104px;height:130px;border:3px solid #C9A45C;border-radius:16px;background:#C9A45C;box-shadow:0 0 0 4px rgba(201,164,92,.18)}
.hero .tx{min-width:0;z-index:1}.hero .tx small{font-size:14px;color:#fff}.hero .tx b{display:block;font-size:25px;font-weight:800;color:#E3C888;line-height:1.5}.hero .tx p{margin:2px 0;font-size:13px;font-weight:600}.hero .tx .sl{color:#E3C888}
.art{display:none}
.k{grid-template-columns:repeat(3,1fr)}
.k .c{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;gap:4px;margin:0;padding:12px 6px 18px;background:linear-gradient(160deg,#FFFDF8,#F8F0DF);border:1px solid #D9C28D;color:#0B1A36;font-weight:600;font-size:13px;cursor:pointer;transition:transform .2s,box-shadow .2s}
.k .c:hover{transform:translateY(-3px);box-shadow:0 10px 22px rgba(11,26,54,.16)}
.k .ic{width:52px;height:52px;border-radius:50%;border:2px solid #C9A45C;display:grid;place-items:center}.k .ic .ni{width:28px;height:28px}
.k b{font-size:30px;line-height:1.2}
.k .c::after{content:"";position:absolute;bottom:-34px;left:-10%;width:120%;height:42px;border-radius:50%;border-top:3px solid #C9A45C;transform:rotate(-4deg)}
nav{background:#0B1A36;border-top:3px solid #C9A45C}
nav button{background:none;color:#F7F0DF;border:0;border-radius:12px;min-height:48px}nav button{line-height:1.5;padding:6px 2px}nav button br{display:none}nav button span{display:block}
nav button.on{background:linear-gradient(120deg,#E3C888,#C9A45C);color:#0B1A36;font-weight:800}
.sb .em{width:80px;height:80px;margin:auto}.sb .gbs{font:800 30px/1.1 Georgia,serif;color:#E3C888}.sb .lc{font:600 13px Georgia,serif;color:#E3C888;border-bottom:2px solid #C9A45C;padding-bottom:10px;margin-bottom:8px}
.lg .side .em{width:96px;height:96px}
@media screen and (max-width:599px){.hero{padding:14px;gap:12px}.hero .av{width:88px;height:112px}.hero .tx b{font-size:20px}.hero .tx p{font-size:12px}.org .nm b{font-size:12.5px}.org .nm span{font-size:10px}.org .nm i{letter-spacing:2px}.org .gbs strong{font-size:24px}.org .gbs .em{width:52px;height:52px}}
@media screen and (min-width:600px){.hero{grid-template-columns:auto 1fr 240px;padding:22px 26px}.art{display:block;width:100%}.hero .av{width:140px;height:176px}.hero .tx b{font-size:34px}.hero .tx p{font-size:16px}.k .c{flex-direction:row;justify-content:space-evenly;flex-wrap:wrap}.k .lb{text-align:center}}
@media screen and (min-width:900px){
body{padding-right:230px}.w{max-width:none}nav{border-top:0;border-left:3px solid #C9A45C;gap:2px}
nav button{color:#F7F0DF;justify-content:flex-start;padding:9px 12px;min-height:42px;width:100%;font-size:14px}nav button br{display:none}nav button span{display:inline-flex}
nav button:hover{background:#17305c}nav button.on:hover{background:#D9B86C}
.sb button{display:flex;align-items:center;gap:10px}
header.home{display:flex;flex-wrap:nowrap;justify-content:space-between;padding:14px 22px}header.home .appn{order:1;border-left:2px solid #C9A45C;padding-left:14px}header.home .org{order:2;flex-direction:row;gap:18px}header.home .tools{order:3}
.org{flex-direction:row-reverse}.org .nm{border:0;border-left:2px solid #C9A45C;padding:0 0 0 18px}.org .nm b{font-size:20px}.org .nm span{font-size:13px}.org .gbs strong{font-size:44px}.org .gbs .em{width:80px;height:80px}
body.nsm{padding-right:64px}body.nsm nav button{justify-content:center;padding:9px 0}body.nsm nav button span{font-size:0}body.nsm nav button span .ni{width:24px;height:24px}}
@media screen and (min-width:900px) and (max-width:1150px){.org .gbs strong{display:none}.org .nm b{font-size:16px}.org .nm span{font-size:11px}.hero{grid-template-columns:auto 1fr 180px}}`;
document.head.append(css);
const leaves=[-1,1].map(d=>[...Array(8)].map((_,i)=>{const t=(25+i*18)*Math.PI/180,x=50+d*43*Math.sin(t),y=50+43*Math.cos(t),r=d*-(25+i*18)+90;return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="7" ry="3" transform="rotate(${r+d*28} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}).join('')).join('');
const logo=`<svg class="em" viewBox="0 0 100 100" role="img" aria-label="GBS"><g fill="#C9A45C">${leaves}</g><g stroke="#E3C888" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 22v52M37 76h26M27 33h46M27 33l-10 20M27 33l10 20M73 33l-10 20M73 33l10 20"/><path d="M16 53q11 12 22 0zM62 53q11 12 22 0z" fill="#C9A45C"/><circle cx="50" cy="20" r="4" fill="#C9A45C"/></g></svg>`;
const art=`<svg class="art" viewBox="0 0 260 180" aria-hidden="true"><g opacity=".35">${[...Array(16)].map((_,i)=>`<rect x="${6+i*16}" y="${18+(i*7)%23}" width="12" height="${120-(i*7)%23}" rx="2" fill="${['#2b3f63','#4a3b2a','#1f3050'][i%3]}"/><rect x="${6+i*16}" y="${42+(i*5)%17}" width="12" height="3" fill="#C9A45C"/>`).join('')}</g><rect y="160" width="260" height="6" fill="#4a3522"/>${[[150,'#132440'],[132,'#4a2e22'],[114,'#1b2c4a']].map(([y,c],i)=>`<g><rect x="${136+i*8}" y="${y}" width="${112-i*12}" height="17" rx="3" fill="${c}"/><path d="M${150+i*8} ${y}v17M${230-i*4} ${y}v17" stroke="#C9A45C" stroke-width="3"/></g>`).join('')}<g stroke="#D9B86C" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M82 30v124M30 46q52-14 104 0"/><path d="M30 46L10 96M30 46l20 50M134 46l-20 50M134 46l20 50" stroke-width="1.5"/></g><g fill="#D9B86C"><path d="M8 96q22 24 44 0zM112 96q22 24 44 0z"/><ellipse cx="82" cy="157" rx="34" ry="6"/><ellipse cx="82" cy="149" rx="20" ry="5"/><circle cx="82" cy="27" r="8"/><circle cx="82" cy="42" r="6"/></g></svg>`;
const PATHS={home:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',clients:'M9 11a4 4 0 100-8 4 4 0 000 8M2 21v-1a6 6 0 0114 0v1M16 4a4 4 0 010 7M18 14a6 6 0 014 6v1',sessions:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 18h2',tasks:'M4 4h16v16H4zM8 12l3 3 5-6',more:'M4 6h16M4 12h16M4 18h16',cases:'M12 3v18M6 21h12M4 7h16M4 7l-3 7a3 3 0 006 0zM20 7l-3 7a3 3 0 006 0z',files:'M3 6h6l2 3h10v11H3z',daily:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',visits:'M13 3H5v18h8M10 12h11M17 8l4 4-4 4',poa:'M6 3h12v12H6zM9 7h6M9 11h6M9 15l-2 6 5-3 5 3-2-6',orig:'M3 4h18v5H3zM5 9v11h14V9M9 13h6',docs:'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7',money:'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6',reports:'M4 20V10M10 20V4M16 20v-7M2 21h20',search:'M11 18a7 7 0 100-14 7 7 0 000 14M16 16l5 5',ai:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 17v4M17 19h4',users:'M12 12a4 4 0 100-8 4 4 0 000 8M5 21a7 7 0 0114 0',log:'M12 21a9 9 0 100-18 9 9 0 000 18M12 7v5l4 2',settings:'M12 15a3 3 0 100-6 3 3 0 000 6M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',route:'M6 20a2 2 0 100-4 2 2 0 000 4M18 8a2 2 0 100-4 2 2 0 000 4M8 18h7a3 3 0 000-6H9a3 3 0 010-6h7',help:'M12 21a9 9 0 100-18 9 9 0 000 18M9 9a3 3 0 115 2c-1 1-2 1-2 3M12 17v.5',attend:'M12 22a9 9 0 100-18 9 9 0 000 18M12 8v5l3 3M9 2h6',bell:'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4',out:'M10 4H4v16h6M9 12h12M17 8l4 4-4 4'};
const ico=k=>`<svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[k]||PATHS.docs}"/></svg>`;
const keyOf=b=>(b.getAttribute('onclick')||'').match(/go\('(\w+)'\)/)?.[1];
window.bellTap=()=>{if(hist.at(-1)!='home')return go('home');const x=document.querySelector('.alert');if(x)x.scrollIntoView({behavior:'smooth',block:'center'});else alert('مفيش تنبيهات دلوقتي')};
window.outApp=()=>{if(confirm('تسجيل الخروج؟'))firebase.auth().signOut()};
document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;800&display=swap">');
function login(){const go=document.getElementById('go');if(!go)return;const box=go.parentElement;if(box.classList.contains('form'))return;
const f=document.createElement('div');f.className='form';f.append(...box.childNodes);box.classList.add('lg');
box.innerHTML=`<div class="side">${logo}<h3>LEGAL DESK</h3><img class="av" src="owner.jpg" alt=""><p><b>${esc(P.office).replace(' — ','<br>')}</b><br>${esc(P.name)} — ${esc(P.title)}</p><p>أهلاً بك، نظّم عمل مكتبك بثقة.</p></div>`;box.append(f)}
new MutationObserver(login).observe(document.body,{childList:true,subtree:true});login();
const ref=()=>window.ME&&window.firebase?.apps?.length?firebase.firestore().collection('settings').doc('profile'):null;
let sub=false;
function sync(){const r=ref();if(!r||sub)return;sub=true;r.onSnapshot(s=>{if(s.exists){P={...DEF,...s.data()};fresh();keep()}},()=>{sub=false})}
window.profileOpen=()=>{open=!open;if(hist.at(-1)!='home'){open=true;go('home')}else draw()};
window.profileSave=()=>{for(const k in L)P[k]=$('pf_'+k).value.trim();keep();try{localStorage.setItem('office',P.office);localStorage.setItem('officeInfo',P.address+' — '+P.phone)}catch(e){}
const r=ref();if(r&&window.ME.role=='admin')r.set(P).catch(()=>alert('لم يتم الحفظ على السيرفر'));open=false;draw()};
function calendar(){const t=day(0),ym=t.slice(0,8),d1=new Date(ym+'01T12:00'),n=new Date(d1.getFullYear(),d1.getMonth()+1,0).getDate(),ev=new Set(R('sessions').map(r=>val('sessions',r,'تاريخ الجلسة')));
let h=['ح','ن','ث','ر','خ','ج','س'].map(x=>`<small>${x}</small>`).join('')+'<span></span>'.repeat(d1.getDay());
for(let i=1;i<=n;i++){const d=ym+String(i).padStart(2,'0');h+=`<span class="${ev.has(d)?'ev':''} ${d==t?'td':''}">${i}</span>`}return `<h3>تقويم المكتب</h3><div class="c cal">${h}</div>`}
const prev=draw;draw=function(){prev();sync();const a=$('a'),nav=document.querySelector('nav');
if(nav){nav.querySelector('.sb.top')?.remove();nav.querySelector('.sb.all')?.remove();
nav.insertAdjacentHTML('afterbegin',`<div class="sb top">${logo}<div class="gbs">GBS</div><div class="lc">Legal Consultancy</div></div>`);
nav.insertAdjacentHTML('beforeend',`<div class="sb all">${Object.keys(S).filter(k=>S[k].t&&!['home','file','users'].includes(k)&&!nav.querySelector(`[onclick*="'${k}'"]`)).map(k=>`<button onclick="go('${k}')">${esc(S[k].t)}</button>`).join('')}</div>`);
const now=hist.at(-1).replace('+','');
nav.querySelector('.sb.out')?.remove();
if(window.firebase?.apps?.length&&window.ME)nav.insertAdjacentHTML('beforeend',`<div class="sb out"><button onclick="outApp()">${ico('out')} تسجيل الخروج</button></div>`);
nav.querySelectorAll('button[onclick^="go("]').forEach(b=>{const k=keyOf(b);if(!k)return;b.classList.toggle('on',k==now);if(b.querySelector('.ni'))return;
const label=(b.querySelector('span')?b.textContent.replace(b.querySelector('span').textContent,''):b.textContent).trim();b.innerHTML=`<span>${ico(k)}</span><br>${esc(label)}`;b.title=label})}
const head=a.querySelector('header');
if(hist.at(-1)!='home')return;
const bells=[...a.children].filter(e=>e.classList.contains('c')&&/^(📅|❗|⏰|📜)/.test(e.textContent.trim()));bells.forEach(e=>e.classList.add('alert'));
head.classList.add('home');
const tools=document.createElement('div');tools.className='tools';tools.innerHTML=`<button class="bell" title="التنبيهات" onclick="bellTap()">${ico('bell')}${bells.length?`<em>${bells.length}</em>`:''}</button>`;
head.querySelectorAll('button:not(.bell)').forEach(b=>tools.append(b));
const [org,sub]=P.office.split(' — ');
head.insertAdjacentHTML('beforeend',`<div class="appn">${ico('cases')} Legal Desk</div><div class="org"><div class="gbs">${logo}<strong>GBS</strong></div><div class="nm"><b>${esc(org)}</b>${sub?`<span>${esc(sub).replace('/ سلطان عزت','/\u00a0سلطان\u00a0عزت')}</span>`:''}<i>LEGAL CONSULTANCY</i></div></div>`);
head.append(tools);
const late=R('tasks').filter(r=>{const d=val('tasks',r,'تاريخ التسليم');return d&&d<day(0)&&!['مكتملة','ملغاة'].includes(val('tasks',r,'الحالة'))}).length;
const k=[['القضايا النشطة',R('cases').filter(r=>!/منتهي|مغلق|محفوظ/.test(val('cases',r,'الحالة')||'')).length],['جلسات اليوم',R('sessions').filter(r=>val('sessions',r,'تاريخ الجلسة')==day(0)).length],['مهام متأخرة',late]];
const acts=R('tasks').flatMap(r=>(r.follow||[]).map(f=>`${f.d} — ${f.by}: ${f.type} (${r.v[0]})`)).sort().reverse().slice(0,5);
a.querySelector('header').insertAdjacentHTML('afterend',`<div class="hero"><img class="av" src="owner.jpg" alt="" onclick="profileOpen()"><div class="tx"><small>مرحبًا بك</small><b>${/^المستشار/.test(P.name)?'':'المستشار '}${esc(P.name)}</b><p>${esc(P.title)}</p><p class="sl">معًا نحو نظام قانوني أكثر كفاءة</p></div>${art}</div>`+
(open?`<div class="c">${Object.entries(L).map(([x,l])=>`<label>${l}<input id="pf_${x}" value="${esc(P[x])}" ${window.ME?.role=='admin'?'':'disabled'}></label>`).join('')}<button class="p" onclick="profileSave()">حفظ الملف الشخصي</button></div>`:'')+
`<div class="k">${k.map(([l,v],i)=>`<div class="c" role="button" tabindex="0" onclick="go('${['cases','sessions','tasks'][i]}')"><span class="ic">${ico(['cases','clients','sessions'][i])}</span><span class="lb"><b>${v}</b><br>${l}</span></div>`).join('')}</div>`);
a.insertAdjacentHTML('beforeend',calendar()+`<h3>آخر الأنشطة</h3><div class="c">${acts.map(esc).join('<br>')||'لا يوجد نشاط بعد'}</div>`)};
draw();
})();
