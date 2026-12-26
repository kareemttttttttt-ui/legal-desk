/* قسم "مصروفات الملفات": نفس خانات الإكسل (المدير فقط). بيعدّل نفس سجلات الحسابات، فحساب العميل بيتحدث لوحده */
(()=>{
const COL=['م','التاريخ','كود الملف','العميل','نوع المصروف','البيان','المبلغ (ج.م)','طريقة الدفع','مصدر السداد','مين المتحمل','مغطى بأمانة','مستحق على العميل','الفرع','ملاحظات'];
const SRC=['من فلوس المكتب وتكلفة عليه','من فلوس المكتب ومستحق على العميل','سداد مباشر من العميل','أمانة'];
const AUTO=['م','مين المتحمل','مغطى بأمانة','مستحق على العميل'];
const fi=(k,l)=>S[k].f.findIndex(f=>f.split(':')[0]==l), ci=k=>S[k].f.findIndex(f=>isC(f.split(':')[0]));
const rows=()=>R('money').filter(r=>r.x&&r.x.row&&!r.del);
const make=k=>S[k].f.map(()=>'');
const newId=()=>Date.now()*1000+Math.floor(Math.random()*1000);
const fileOf=c=>R('files').find(f=>String(f.fno)==String(c));
function clientId(code,nm){
  let f=fileOf(code),cid=f?+val('files',f,'العميل'):0;
  if(cid)return cid;
  let c=R('clients').find(x=>x.v[0]==nm);
  if(!c){c={id:newId(),v:make('clients')};c.v[0]=nm;R('clients').push(c)}
  if(!f){f={id:newId(),fno:code,v:make('files')};R('files').push(f)}
  f.v[ci('files')]=String(c.id);return c.id;
}
function put(row,rec){
  const amt=Number(row['المبلغ (ج.م)']);
  row['مين المتحمل']=row['مصدر السداد'];
  row['مغطى بأمانة']=row['مصدر السداد']=='أمانة'?amt:0;
  row['مستحق على العميل']=row['مصدر السداد']==SRC[1]?amt:0;
  if(!rec){
    row['م']=1+Math.max(0,...rows().map(r=>Number(r.x.row['م'])||0));
    rec={id:newId(),v:make('money'),x:{k:[row['التاريخ'],row['كود الملف'],row['البيان'],amt].join('|')}};
    R('money').push(rec);
  }else(rec.x.log||(rec.x.log=[])).push({at:Date.now(),old:rec.x.row});
  rec.x.row=row;rec.fno=String(row['كود الملف']);
  const set=(i,x)=>{if(i>=0)rec.v[i]=String(x)};
  set(ci('money'),clientId(rec.fno,row['العميل']));
  set(fi('money','نوع العملية'),window.__imp.type(row));
  set(fi('money','المبلغ'),amt);
  for(const n of ['التاريخ','طريقة الدفع','نوع المصروف'])set(fi('money',n),row[n]||'');
  set(fi('money','ملاحظات'),COL.filter(n=>row[n]!==''&&row[n]!=null).map(n=>n+': '+row[n]).join(' | '));
  cloudSync();
}
let box,q='',page=0;
const money=n=>(Math.round(n*100)/100).toLocaleString('en');
const found=()=>rows().filter(r=>!q||COL.some(n=>String(r.x.row[n]??'').includes(q))).sort((a,b)=>String(b.x.row['التاريخ']).localeCompare(a.x.row['التاريخ'])||b.id-a.id);
function list(){
  const all=found(),part=all.slice(page*50,page*50+50);
  box.innerHTML=`<button id="lx">✕ رجوع</button> <button class="p" id="la">+ بند جديد</button> <button id="le">تصدير Excel</button>
  <h3>📒 مصروفات الملفات</h3><input id="lq" placeholder="ابحث بالكود أو العميل أو البيان ثم Enter" value="${esc(q)}">
  <p><b>${all.length}</b> بند — الإجمالي <b>${money(all.reduce((t,r)=>t+Number(r.x.row['المبلغ (ج.م)'])||t,0))}</b> ج</p>
  <div style="overflow:auto"><table style="border-collapse:collapse;white-space:nowrap;font-size:13px"><tr>${COL.map(n=>`<th style="border:1px solid #8886;padding:4px">${n}</th>`).join('')}</tr>
  ${part.map((r,i)=>`<tr data-r="${i}" style="cursor:pointer">${COL.map(n=>`<td style="border:1px solid #8886;padding:4px">${esc(String((['المبلغ (ج.م)','مغطى بأمانة','مستحق على العميل'].includes(n)?fm(r.x.row[n]):r.x.row[n])??''))}</td>`).join('')}</tr>`).join('')}</table></div>
  <button id="lp">السابق</button> صفحة ${page+1} من ${Math.max(1,Math.ceil(all.length/50))} <button id="ln">التالي</button>`;
  const on=(i,f)=>box.querySelector(i).onclick=f;
  window.BULK?.mount(box,'ledger',list);on('#lx',()=>{box.remove();box=null;draw()});on('#la',()=>form());
  on('#lp',()=>{if(page){page--;list()}});on('#ln',()=>{if((page+1)*50<all.length){page++;list()}});
  on('#le',()=>{const w=XLSX.utils.book_new();XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(all.map(r=>r.x.row),{header:COL}),'مصروفات الملفات');XLSX.writeFile(w,'مصروفات-الملفات.xlsx')});
  box.querySelector('#lq').onchange=e=>{q=e.target.value.trim();page=0;list()};
  box.querySelectorAll('[data-r]').forEach(t=>t.onclick=()=>form(part[t.dataset.r]));
}
function form(rec){
  const old=rec?rec.x.row:{'التاريخ':day(0),'طريقة الدفع':'نقدي','مصدر السداد':SRC[0]};
  box.innerHTML=`<h3>${rec?'تعديل بند':'بند جديد'}</h3>${COL.filter(n=>!AUTO.includes(n)).map(n=>`<label>${n}${n=='مصدر السداد'?`<select data-n="${n}">${SRC.map(o=>`<option ${o==old[n]?'selected':''}>${o}</option>`).join('')}</select>`:`<input data-n="${n}" type="${n=='التاريخ'?'date':n=='المبلغ (ج.م)'?'number':'text'}" step="any" value="${esc(String(old[n]??''))}">`}</label>`).join('')}
  <button class="p" id="ls">حفظ</button> <button id="lc">إلغاء</button> ${rec?'<button id="ld">🗑 مسح</button>':''}`;
  const get=n=>box.querySelector(`[data-n="${n}"]`);
  get('كود الملف').onchange=e=>{const f=fileOf(e.target.value.trim()),c=f&&R('clients').find(x=>x.id==val('files',f,'العميل'));if(c)get('العميل').value=c.v[0]};
  box.querySelector('#ls').onclick=()=>{
    const row={...old};box.querySelectorAll('[data-n]').forEach(e=>row[e.dataset.n]=e.value.trim());
    row['المبلغ (ج.م)']=Number(row['المبلغ (ج.م)']);
    if(!row['التاريخ']||!row['كود الملف']||!row['العميل']||!row['المبلغ (ج.م)'])return alert('اكتب التاريخ وكود الملف والعميل والمبلغ');
    put(row,rec);list();
  };
  box.querySelector('#lc').onclick=list;
  if(rec)box.querySelector('#ld').onclick=e=>{
    if(e.target.dataset.sure){rec.del=Date.now();cloudSync();R('money').splice(R('money').indexOf(rec),1);list()}
    else{e.target.dataset.sure=1;e.target.textContent='دوس تاني لتأكيد المسح'}
  };
}
function open(){box=document.createElement('div');box.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:50;overflow:auto;padding:16px';document.body.append(box);q='';page=0;list()}
const prev=draw;
draw=function(){
  prev();
  if(!['home','money'].includes(hist.at(-1))||!window.ME||ME.role!='admin')return;
  const b=document.createElement('button');b.className='p';b.textContent='📒 مصروفات الملفات';b.onclick=open;$('a').prepend(b);
};
window.__led={put};
})();
