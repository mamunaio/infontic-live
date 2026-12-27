(()=>{
'use strict'
const $=id=>document.getElementById(id)
const headers=['Name','Company','Email','Phone','Status','Last contact','Follow-up','Next action']
const fields=['name','company','email','phone','status','last','next','action']
const statuses=['Lead','Active','Inactive','Do not contact']
const normalize=s=>s.trim().toLowerCase()
const today=()=>{const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)}
const phone=s=>s.replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'')
const keys=r=>[normalize(r[2]),phone(r[3])].filter(Boolean)
const node=(tag,t)=>{const el=document.createElement(tag);el.textContent=t;return el}
let rows=[],shown=[],editing=null
function validate(input){
 const r=input.map(v=>v.trim())
 if(!r[0]||(!r[2]&&!r[3]))throw Error('Include a name and either an email or phone.')
 if(r.some((v,i)=>v.length>[80,90,150,35,20,10,10,180][i]||/[\x00-\x1f]/.test(v)))throw Error('Use a single line in each field and shorten long entries.')
 if(r[2]&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(r[2]))throw Error('Check the email format.')
 if(r[3]&&(!/^\+?[\d ()\-\.]+$/.test(r[3])||!/^\d{7,15}$/.test(r[3].replace(/\D/g,''))))throw Error('Use a phone with 7–15 digits, without an extension.')
 if(r.some((v,i)=>i!==3&&/^[=+@-]/.test(v)))throw Error('Remove formula prefixes from text fields.')
 r[4]=statuses.find(s=>normalize(s)===normalize(r[4]))
 if(!r[4])throw Error('Choose Lead, Active, Inactive or Do not contact.')
 for(const d of r.slice(5,7)){
  if(!d)continue
  const dt=new Date(d+'T00:00:00Z')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(+dt)||dt.toISOString().slice(0,10)!==d)throw Error('Use a real date in YYYY-MM-DD format.')
 }
 if(r[5]&&r[6]&&r[6]<r[5])throw Error('Follow-up cannot precede last contact.')
 return r
}
function parse(raw,sep=','){
 const list=[],s=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
 let row=[],v='',quoted=false,end=false
 for(let i=0;i<s.length;i++){
  const ch=s[i]
  if(quoted){
   if(ch!=='"')v+=ch
   else if(s[i+1]==='"'){v+='"';i++}
   else{quoted=false;end=true}
  }else if(ch===sep||ch==='\n'){
   row.push(v.trim());v='';end=false
   if(row.length>8)throw Error('Too many columns. Put a field with a comma in double quotes.')
   if(ch==='\n'){if(row.some(Boolean))list.push(row);row=[]}
  }else if(ch==='"'&&!v&&!end)quoted=true
  else if(end||ch==='"')throw Error('Check CSV quotation marks.')
  else v+=ch
 }
 if(quoted)throw Error('Missing closing quote.')
 const head=(list.shift()||[]).map(normalize)
 const order=headers.map(h=>head.indexOf(normalize(h)))
 if(head.length!==headers.length||order.includes(-1))throw Error('Keep all eight template headers, one of each.')
 if(!list.length||rows.length+list.length>500)throw Error('Add at least one contact and keep the combined list at 500 or fewer.')
 return list.map((r,i)=>{
  try{
   if(r.length!==head.length)throw Error('Column count differs from the header.')
   return validate(order.map(j=>r[j]))
  }catch(e){throw Error('Record '+(i+1)+' — '+e.message)}
 })
}

function render(){
 const map=new Map(),blocked=new Set()
 for(const r of rows)for(const k of keys(r)){
  map.set(k,(map.get(k)||0)+1)
  if(r[4]==='Do not contact')blocked.add(k)
 }
 const dup=r=>keys(r).some(k=>map.get(k)>1)
 const day=$('day').value||today()
 const state=r=>!['Lead','Active'].includes(r[4])||keys(r).some(k=>blocked.has(k))?'Paused':!r[6]?'Unscheduled':r[6]<day?'Overdue':r[6]===day?'Due today':'Upcoming'
 const due=r=>['Overdue','Due today'].includes(state(r))
 const count=fn=>rows.filter(fn).length
 $('counts').replaceChildren(...[rows.length+(rows.length===1?' contact':' contacts'),count(r=>r[4]==='Lead')+(count(r=>r[4]==='Lead')===1?' lead':' leads'),count(r=>state(r)==='Overdue')+' overdue',count(r=>state(r)==='Due today')+' due today',count(dup)+' flagged rows'].map(t=>node('strong',t)))
 const q=normalize($('search').value),s=$('filter').value,w=$('when').value
 shown=rows.filter(r=>(!s||r[4]===s)&&(!w||(w==='Due or overdue'?due(r):state(r)===w))&&(!$('dups').checked||dup(r))&&(normalize(r.join(' ')).includes(q)||(/^\d+$/.test(q)&&phone(r[3]).includes(q))))
 shown.sort((a,b)=>Number(state(a)==='Paused')-Number(state(b)==='Paused')||(a[6]||'z').localeCompare(b[6]||'z'))
 $('stats').textContent=shown.length+' of '+rows.length+' shown · Review date '+day
 const list=$('contacts')
 list.replaceChildren()
 if(!shown.length)list.append(node('p',rows.length?'No results. Try Reset filters.':'Add a contact, import a CSV or try the example.'))
 for(const r of shown){
  const card=node('div',''),actions=node('div',''),task=node('div',[state(r),r[6],r[7]].filter(Boolean).join(' · '))
  card.className='person';actions.className='buttons';task.className='task'
  card.append(node('strong',r[0]),node('small',r[4]))
  if(dup(r))card.append(node('mark','Possible duplicate'))
  if(r[4]!=='Do not contact'&&keys(r).some(k=>blocked.has(k)))card.append(node('mark','Matches a Do not contact record'))
  card.append(node('div',r.slice(1,4).filter(Boolean).join(' · ')),task)
  if(r[5])card.append(node('div','Last contact '+r[5]))
  for(const t of ['Edit','Remove']){
   const b=node('button',t)
   b.setAttribute('aria-label',t+' '+r[0])
   b.onclick=()=>{
    if(t==='Edit'){
     editing=r;fields.forEach((k,i)=>$(k).value=r[i]);$('cancel').hidden=false;$('add').textContent='Save changes';$('name').focus();$('notice').textContent='Editing '+r[0]
    }else if(confirm('Remove '+r[0]+' from this list?')){
     rows=rows.filter(v=>v!==r);if(editing===r)reset();render()
    }
   }
   actions.append(b)
  }
  card.append(actions);list.append(card)
 }
 $('backup').disabled=$('clear').disabled=!rows.length
 $('sample').disabled=!!rows.length
 $('print').disabled=$('save').disabled=!shown.length
}
function reset(){
 editing=null;$('entry').reset();$('cancel').hidden=true;$('add').textContent='Add customer';$('notice').textContent=''
}
function all(w=''){
 $('filter').value=$('search').value='';$('when').value=w;$('dups').checked=false;render()
}
$('day').value=today()
for(const id of ['day','filter','search','when','dups'])$(id).oninput=render
$('reset').onclick=()=>all()
$('due').onclick=()=>all('Due or overdue')
$('cancel').onclick=reset
$('entry').onsubmit=e=>{
 e.preventDefault()
 try{
  if(!editing&&rows.length>=500)throw Error('Keep at most 500 contacts.')
  const r=validate(fields.map(k=>$(k).value))
  if(editing)rows[rows.indexOf(editing)]=r
  else rows.push(r)
  reset();all();$('notice').textContent=r[0]+' saved in this tab.'
 }catch(err){$('notice').textContent=err.message;$('notice').scrollIntoView({block:'center'})}
}
$('sample').onclick=()=>{
 rows=[
 ['Maya Chen','Cedar Studio','maya@example.com','617-555-0102','Lead','2027-01-05','2027-01-08','Confirm jar label proof'],
 ['Noah Bell','Maple Press','noah@example.com','','Active','2027-01-04','2027-01-07','Check carton dimensions'],
 ['Jo Park','Cedar Studio','jo@example.com','+1 617 555 0102','Active','','2027-01-12','Review invoice'],
 ['Lee West','','lee@example.com','','Do not contact','','',''],
 ['Alex Cole','','alex@example.com','','Inactive','','','']]
 $('day').value='2027-01-08';all()
 $('notice').textContent='Sample review date set to January 8, 2027. Clear the list before using real contacts.'
}
$('clear').onclick=()=>{if(confirm('Clear all contacts? Save a full CSV first to keep your work.')){rows=[];$('day').value=today();reset();all()}}
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 try{
  if(f.size>1048576)throw Error('Use a CSV up to 1 MB.')
  const added=parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()))
  rows.push(...added);all();$('notice').textContent=added.length+' imported. Check your review date.'
 }catch(err){$('notice').textContent='Nothing imported. '+err.message}
}
function save(name,data){
 const csv=[headers,...data].map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}))
 a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('backup').onclick=()=>save('customers',rows)
$('save').onclick=()=>save('customers-shown',shown)
function printList(){
 $('printList').replaceChildren(node('h2','Customer list'),node('p',$('stats').textContent))
 for(const card of $('contacts').querySelectorAll('.person')){
  $('printList').append(node('div',[...card.children].filter(el=>!el.classList.contains('buttons')).map(el=>el.textContent).join(' · ')))
 }
}
window.addEventListener('beforeprint',printList)
window.addEventListener('afterprint',()=>$('printList').replaceChildren())
$('print').onclick=()=>{printList();window.print()}
render()
})()
