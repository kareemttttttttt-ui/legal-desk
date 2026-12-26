(()=>{const box=document.createElement('div');box.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:9;padding:40px 16px;overflow:auto';document.body.append(box);
const login=t=>{box.hidden=false;box.innerHTML=`<h3>⚖️ Legal Desk</h3><input id="em" type="email" placeholder="البريد الإلكتروني"><input id="pw" type="password" placeholder="كلمة المرور"><button class="p" id="go">دخول</button><button id="rs">نسيت كلمة المرور؟</button><p>${t||''}</p>`;
box.querySelector('#go').onclick=()=>firebase.auth().signInWithEmailAndPassword(box.querySelector('#em').value,box.querySelector('#pw').value).catch(()=>login('بيانات الدخول غير صحيحة'))
box.querySelector('#rs').onclick=()=>{const m=box.querySelector('#em').value.trim();if(!m)return alert('اكتب البريد الإلكتروني الأول');firebase.auth().sendPasswordResetEmail(m).then(()=>alert('لو البريد مسجل هتوصلك رسالة لتغيير كلمة المرور')).catch(()=>alert('تعذر الإرسال، راجع البريد والإنترنت'))};};
if(!window.firebase||!window.FIREBASE_CONFIG?.apiKey){box.innerHTML='<p>أكمل ملف firebase-config.js حسب README.</p>';return}
firebase.initializeApp(FIREBASE_CONFIG);const F=firebase.firestore();let me,uid,shadow={},stops=[],users=[];
const stable=o=>JSON.stringify(o,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v);
const COLS=[...LIVE,'log','approved'];
const can=(k,a)=>me.role=='admin'||me.perms.includes(k+':'+a);
const work=['clients','files','cases','sessions','tasks','daily','visits','docs'];
const ROLES={'مدير مكتب':()=>true,'محامي':(s,p)=>[...work,'poa','orig','reports'].includes(s)&&!['delete','approve'].includes(p),'محامي مساعد':(s,p)=>work.includes(s)&&['view','add','edit'].includes(p),'محاسب':(s,p)=>s=='money'||s=='reports'||s=='daily'||(s=='clients'&&p=='view'),'سكرتير':(s,p)=>['clients','files','sessions','tasks','daily','visits'].includes(s)&&['view','add','edit','print'].includes(p),'مسؤول أرشيف':(s,p)=>['docs','orig','poa','daily'].includes(s)&&p!='delete'||(['clients','files'].includes(s)&&p=='view')};
const uniq=a=>[...new Set(a.filter(Boolean))];
const withBoss=ids=>uniq(ids.flatMap(i=>[i,users.find(u=>u.uid==i)?.manager]));
const cidOf=(k,r)=>{if(k=='clients')return r.id;if(k=='approved')return r.cid??(+Q.c||0);const i=S[k].f.findIndex(isC);return i<0?0:+r.v[i]||0};
const access=(k,r)=>{r.cid=cidOf(k,r);const c=k!='clients'&&R('clients').find(x=>x.id==r.cid);
if(me.role=='admin'){let a=c?c.acl||[uid]:r.acl||[uid];if(k=='tasks'){const w=users.find(u=>u.name==val(k,r,'الموظف'));if(w)a=uniq([...a,...withBoss([w.uid])])}r.acl=a}
else if(!r.acl)r.acl=c?[...c.acl]:uniq([uid,me.manager])};
window.cloudSync=()=>{const w=[];for(const k of COLS)for(const r of R(k)){if(!r.id){r.id=Date.now()*1000+Math.floor(Math.random()*1000);if(k=='log')r.dev=navigator.userAgent.slice(0,160)}if(!r.by)r.by=uid;if(k!='log')access(k,r);const j=stable(r);
if(shadow[k+r.id]!==j){shadow[k+r.id]=j;w.push([F.collection(k).doc(String(r.id)),JSON.parse(j)])}}
const fail=()=>alert('لم يتم الحفظ: تأكد من الصلاحية والإنترنت');
/* الكميات الكبيرة (الاستيراد) بتتحفظ على دفعات عشان الصفحة ماتهنجش */
if(w.length<20)w.forEach(([d,x])=>d.set(x).catch(fail));
else{let i=0,bad=0;const next=()=>{if(i>=w.length){alert(bad?'فيه '+bad+' سجل ماتحفظوش، حدّث الصفحة وأعد الاستيراد':'تم حفظ '+w.length+' سجل ✅');return}
const part=w.slice(i,i+=200),b=F.batch();part.forEach(([d,x])=>b.set(d,x));b.commit().catch(()=>{bad+=part.length}).finally(()=>setTimeout(next,300))};next()}};
const refresh=()=>{const k=hist.at(-1);if(!k.endsWith('+')&&!$('sig')&&!['reports','search','users'].includes(k))draw()};
firebase.auth().onAuthStateChanged(async u=>{stops.forEach(f=>f());stops=[];DB={};shadow={};window.TRASH={};window.ME=null;if(!u)return login();uid=u.uid;
try{me=(await F.collection('users').doc(uid).get()).data()}catch(e){me=null}
if(!me?.active){await firebase.auth().signOut();return setTimeout(()=>login('الحساب غير مفعّل'),300)}
for(const k of COLS){if(k=='log'?me.role!='admin':k!='approved'&&!can(k,'view'))continue;if(k=='approved'&&!can('reports','view'))continue;
const src=me.role=='admin'||k=='log'||k=='daily'?F.collection(k):F.collection(k).where('acl','array-contains',uid);
stops.push(src.onSnapshot(s=>{const all=s.docs.map(d=>d.data()).sort((a,b)=>a.id-b.id);DB[k]=all.filter(r=>!r.del);(window.TRASH||(window.TRASH={}))[k]=all.filter(r=>r.del);DB[k].forEach(r=>shadow[k+r.id]=stable(r));refresh()},()=>{}))}
if(me.role=='admin')stops.push(F.collection('users').onSnapshot(s=>{users=s.docs.map(d=>({uid:d.id,...d.data()}));if(hist.at(-1)=='users')draw()}));
stops.push(F.collection('settings').onSnapshot(s=>{window.TYPES=s.docs.map(d=>d.data()).find(d=>d.list)?.list;refresh()},()=>{}));
stops.push(F.collection('settings').doc('hidden').onSnapshot(s=>{window.HIDDEN=s.data()?.hidden||[];refresh()},()=>{}));
window.saveHidden=hidden=>F.collection('settings').doc('hidden').set({hidden}).catch(()=>alert('لم يتم الحفظ'));
window.saveTypes=list=>F.collection('settings').doc('types').set({list}).then(()=>{window.TYPES=list;draw()}).catch(()=>alert('لم يتم الحفظ: انشر قواعد Firestore الجديدة وتأكد من الإنترنت'));
const since=(await u.getIdTokenResult()).claims.auth_time;
stops.push(F.collection('users').doc(uid).onSnapshot(s=>{const d=s.data();if(d&&(!d.active||(d.validFrom||0)>since))firebase.auth().signOut();else if(d){Object.assign(me,d)}},()=>firebase.auth().signOut()));
window.ME=me;box.hidden=true;hist=['home'];draw()});
window.saveUser=()=>{const g=i=>$(i).value.trim();if(!g('uid')||!g('un'))return alert('اكتب UID والاسم');
if(g('uid')==uid)return alert('لا يمكن تعديل حسابك من هنا');
const old=users.find(x=>x.uid==g('uid'));
F.collection('users').doc(g('uid')).set({spec:g('us'),validFrom:old?.validFrom||0,name:g('un'),role:g('ur'),manager:$('um').value,active:g('ua')=='1',perms:[...document.querySelectorAll('.pm:checked')].map(x=>x.value)}).then(()=>{R('log').push({at:new Date().toLocaleString('ar-EG'),t:'تغيير صلاحيات مستخدم',before:old?[old.role,old.active?'مفعّل':'معطّل',...old.perms]:[],after:[g('un'),g('ur'),g('ua')=='1'?'مفعّل':'معطّل',...[...document.querySelectorAll('.pm:checked')].map(x=>x.value)]});cloudSync();alert('تم الحفظ')}).catch(()=>alert('لا توجد صلاحية'))};
window.logoutAll=i=>{const x=users[i];if(x.uid==uid)return alert('لحسابك: غيّر كلمة المرور من Firebase');if(!confirm('خروج '+x.name+' من كل الأجهزة؟'))return;
F.collection('users').doc(x.uid).set({...Object.fromEntries(Object.entries(x).filter(([k])=>k!='uid')),validFrom:Math.floor(Date.now()/1000)}).then(()=>{R('log').push({at:new Date().toLocaleString('ar-EG'),t:'تسجيل خروج من كل الأجهزة',after:[x.name]});cloudSync();alert('تم')}).catch(()=>alert('لا توجد صلاحية'))};
window.staff=()=>users.filter(u=>u.active&&u.role!='admin');
window.saveAccess=()=>{const c=R('clients').find(x=>x.id==client);c.acl=uniq([uid,...withBoss([...document.querySelectorAll('.ac:checked')].map(x=>x.value))]);cloudSync();alert('تم تحديث الوصول')};
window.preset=n=>{if(!ROLES[n])return;document.querySelectorAll('.pm').forEach(x=>{const [s,p]=x.value.split(':');x.checked=ROLES[n](s,p)})};
window.pick=i=>{const x=users[i];$('uid').value=x.uid;$('un').value=x.name;$('ur').value=x.role;$('um').value=x.manager||'';$('us').value=x.spec||'';$('ua').value=x.active?'1':'0';document.querySelectorAll('.pm').forEach(c=>c.checked=x.perms.includes(c.value))};
const prev=draw;draw=function(){prev();const k=hist.at(-1),a=$('a');
if(k=='home'&&me){a.insertAdjacentHTML('beforeend','<button class="p" onclick="firebase.auth().signOut()">تسجيل الخروج</button>')}
if(k=='file'&&me?.role=='admin'){const c=R('clients').find(x=>x.id==client);if(c)a.insertAdjacentHTML('beforeend','<h3>من يرى هذا العميل؟</h3>'+users.filter(u=>u.role!='admin').map(u=>`<label><input type="checkbox" class="ac" value="${esc(u.uid)}" ${c.acl?.includes(u.uid)?'checked':''} style="width:auto"> ${esc(u.name)}</label><br>`).join('')+'<button class="p" onclick="saveAccess()">حفظ الوصول</button>')}
if(k!='users')return;const h=a.querySelector('header').outerHTML;if(me?.role!='admin'){a.innerHTML=h+'<div class="c">للمدير العام فقط</div>';return}
a.innerHTML=h+`<label>UID من Firebase<input id="uid"></label><label>الاسم<input id="un"></label><label>الدور<select id="ur"><option value="employee">موظف / محامٍ</option><option value="manager">مدير</option><option value="admin">Super Admin</option></select></label><label>قالب صلاحيات<select onchange="preset(this.value)"><option value="">— اختياري —</option>${Object.keys(ROLES).map(n=>`<option>${n}</option>`).join('')}</select></label><label>المدير المباشر<select id="um"><option value="">—</option>${users.filter(x=>x.role=='manager').map(x=>`<option value="${esc(x.uid)}">${esc(x.name)}</option>`).join('')}</select></label><label>الحالة<select id="ua"><option value="1">مفعّل</option><option value="0">معطّل</option></select></label><label>الاختصاص (أماكن العمل، مثال: محكمة الجيزة، حي الدقي)<input id="us"></label>`
+[...LIVE,'reports'].map(s=>`<div class="c">${S[s].t}: `+[['view','عرض'],['add','إضافة'],['edit','تعديل'],...(s=='reports'?[['approve','اعتماد']]:['money','orig'].includes(s)?[]:[['delete','حذف']]),['print','طباعة'],['download','تحميل']].map(([p,l])=>`<label><input type="checkbox" class="pm" value="${s}:${p}" style="width:auto"> ${l} </label>`).join('')+'</div>').join('')
+'<button class="p" onclick="saveUser()">حفظ المستخدم</button>'+users.map((x,i)=>`<div class="c" onclick="pick(${i});scrollTo(0,0)">${esc(x.name)} — ${x.active?'مفعّل':'معطّل'} <button onclick="event.stopPropagation();logoutAll(${i})">خروج من كل الأجهزة</button></div>`).join('')};
})();
