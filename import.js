/* استيراد "مصروفات الملفات" من إكسل (المدير فقط). الملف بيتقري من الجهاز ومابيترفعش على GitHub */
(()=>{
const fi=(k,l)=>S[k].f.findIndex(f=>f.split(':')[0]==l), ci=k=>S[k].f.findIndex(f=>isC(f.split(':')[0]));
const make=(k,o)=>{const v=S[k].f.map(()=>'');for(const[i,x]of o)if(i>=0)v[i]=String(x);return v};
const day=n=>typeof n=='number'?new Date(Math.round((n-25569)*864e5)).toISOString().slice(0,10):String(n||'').slice(0,10);
const sum=a=>(a.reduce((t,r)=>t+Math.round(r.amt*100),0)/100).toLocaleString('en');
let plan=null;
function read(rows){
  const h=rows.findIndex(r=>r.includes('كود الملف')&&r.includes('المبلغ (ج.م)'));
  if(h<0)throw Error('ده مش شيت مصروفات الملفات');
  const head=rows[h],all=[],dup=[],old=[],seen=new Set(),saved=new Set(R('money').concat(window.TRASH?.money||[]).map(r=>r.x&&r.x.k));
  for(const row of rows.slice(h+1)){
    const o={};head.forEach((n,i)=>o[n]=row[i]??'');
    if(!(Number(o['م'])>0))continue;
    o['التاريخ']=day(o['التاريخ']);
    const key=[o['التاريخ'],o['كود الملف'],o['البيان'],o['المبلغ (ج.م)']].join('|');
    const r={o,key,amt:Number(o['المبلغ (ج.م)'])||0};
    if(seen.has(key))dup.push(r);else{seen.add(key);(saved.has(key)?old:all).push(r)}
  }
  return {head,all,dup,old};
}
function type(o){
  const s=o['مصدر السداد'];
  if(s=='أمانة')return 'رسوم تحمل على العميل (من الأمانة)';
  if(s=='سداد مباشر من العميل')return 'رسوم العميل مباشرة';
  if(String(s).includes('مستحق على العميل'))return String(o['نوع المصروف']).includes('رسوم')&&o['نوع المصروف']!='رسوم عامة'?'مصروف حكومي':'مصروف إداري';
  return 'رسوم المكتب';
}
function save(){
  let n=Date.now()*1000;
  for(const{o,key,amt}of plan.all){
    const code=String(o['كود الملف']),nm=String(o['العميل']);
    let f=R('files').find(x=>String(x.fno)==code),cid=f?+val('files',f,'العميل'):0;
    if(!cid){
      let c=R('clients').find(x=>x.v[0]==nm);
      if(!c){c={id:++n,v:make('clients',[[0,nm]])};R('clients').push(c)}
      cid=c.id;
      if(!f){f={id:++n,fno:code,v:make('files',[[ci('files'),cid]])};R('files').push(f)}
      else f.v[ci('files')]=String(cid);
    }
    const notes=plan.head.filter(h=>h&&o[h]!=='').map(h=>h+': '+o[h]).join(' | ');
    R('money').push({id:++n,fno:code,x:{k:key,row:o},v:make('money',[[ci('money'),cid],[fi('money','نوع العملية'),type(o)],[fi('money','المبلغ'),amt],
      [fi('money','التاريخ'),o['التاريخ']],[fi('money','طريقة الدفع'),o['طريقة الدفع']],[fi('money','نوع المصروف'),o['نوع المصروف']],[fi('money','ملاحظات'),notes]])});
  }
  const count=plan.all.length;plan=null;cloudSync();draw();
  alert('اتبعت '+count+' بند للحفظ. سيب الصفحة مفتوحة دقيقتين.');
}
const prev=draw;
draw=function(){
  prev();
  if(hist.at(-1)!='money'||!window.ME||ME.role!='admin')return;
  const box=document.createElement('div');box.className='c';
  box.innerHTML='<label>📥 استيراد مصروفات من إكسل<input type="file" accept=".xlsx"></label><div></div>';
  const out=box.lastChild;
  const show=()=>{
    if(!plan)return;
    const flag=plan.all.filter(r=>String(r.o['ملاحظات']).includes('⚠')).length;
    out.innerHTML=`<p>هيتسجل: <b>${plan.all.length}</b> بند — <b>${sum(plan.all)}</b> ج<br>متكرر واتشال: ${plan.dup.length} (${sum(plan.dup)} ج)<br>متسجل قبل كده: ${plan.old.length}<br>عليه ⚠: ${flag}</p><p>الحسابات مفيهاش مسح، راجع الأرقام قبل الحفظ.</p><button class="p">حفظ في البرنامج</button>`;
    out.querySelector('button').onclick=save;
  };
  box.querySelector('input').onchange=async e=>{
    try{
      const w=XLSX.read(await e.target.files[0].arrayBuffer(),{type:'array'});
      plan=read(XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]],{header:1,raw:true,defval:''}));show();
    }catch(x){out.textContent=x.message}
  };
  $('a').prepend(box);show();
};
window.__imp={read,type};
})();
