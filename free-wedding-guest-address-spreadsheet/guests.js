(()=>{
'use strict'
const $=id=>document.getElementById(id)
const fields=['Name','Street','City','State','ZIP','Group','Invited','Attending','Sent']
let rows=[],shown=[],pending=[],editing=null
const codes=new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI FM MH PW AA AE AP'.split(' '))
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
function validate(data){
 const a=data.map(v=>v.trim())
 a[3]=a[3].toUpperCase()
 a[5]=a[5]||'Other'
 if(!a[0])throw Error('Enter an envelope name.')
 if(!/^[1-9]\d?$/.test(a[6]))throw Error('Enter 1 to 99 invited guests.')
 if(a[7]!==''&&(!/^(0|[1-9]\d?)$/.test(a[7])||+a[7]>+a[6]))throw Error('Attending must be blank or a whole number from 0 to the invited count.')
 a[8]=normalize(a[8]||'no')
 if(!['yes','no'].includes(a[8]))throw Error('Use Yes or No for Sent.')
 a[8]=a[8]==='yes'?'Yes':'No'
 if(a[3]&&!codes.has(a[3]))throw Error('Enter a two-letter US postal code such as MA.')
 if(a[4]&&!/^\d{5}(-\d{4})?$/.test(a[4]))throw Error('Enter five ZIP digits or ZIP+4, for example 02108 or 02108-1234.')
 for(let i=0;i<6;i++)a[i]=a[i].replace(/ {2,}/g,' ')
 if(a.some((v,i)=>v.length>[80,110,55,2,10,32,2,2,3][i]||/[\x00-\x1f]/.test(v)))throw Error('Use a single line per field and shorten long entries.')
 if(a.some((v,i)=>/^[=+\-@]/.test(v)))throw Error('Remove formula prefixes from mailing fields.')
 return a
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
   if(row.length>10)throw Error('Too many columns. Put a street with a comma in double quotes.')
   if(ch==='\n'){if(row.some(Boolean))list.push(row);row=[]}
  }else if(ch==='"'&&!v&&!end)quoted=true
  else if(end||ch==='"')throw Error('Check CSV quotation marks.')
  else v+=ch
 }
 if(quoted)throw Error('Missing closing quote.')
 const head=(list.shift()||[]).map(normalize)
 const keys=head.map(h=>h==='category'?'group':h)
 const order=fields.map(k=>keys.indexOf(normalize(k)))
 if(order.slice(0,5).includes(-1)||new Set(keys).size!==keys.length||keys.some((k,i)=>!order.includes(i)&&!['phone','email'].includes(k)))throw Error('Use Name, Street, City, State, ZIP and optional Group, Invited, Attending and Sent headers. Address Book CSV also works.')
 if(!list.length)throw Error('Include at least one contact below the header.')
 if(list.length+rows.length>500)throw Error('Keep the combined list at 500 contacts or fewer.')
 return list.map((r,i)=>{
  try{
   if(r.length!==head.length)throw Error('Column count differs from the header.')
   const row=order.map(j=>r[j]||'')
   if(order[6]===-1)row[6]='1'
   return validate(row)
  }catch(e){throw Error('Record '+(i+1)+' — '+e.message)}
 })
}
function duplicates(){
 const seen=new Map(),matches=new Set()
 for(const r of rows){
  if(r.slice(1,5).some(v=>!v))continue
  const keys=[JSON.stringify([...r.slice(1,3).map(v=>normalize(v.replace(/[.,]/g,''))),r[3],r[4].slice(0,5)])]
  for(const k of keys){
   if(seen.has(k)){matches.add(r);matches.add(seen.get(k))}
   seen.set(k,r)
  }
 }
 return matches
}
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
const lines=r=>[r[0],r[1],[r[2],r[3]].filter(Boolean).join(', ')+(r[4]?' '+r[4]:'')]
const missing=r=>r.slice(1,5).some(v=>!v)
const ready=r=>!missing(r)&&r[8]==='No'&&r[7]!=='0'
const result=r=>r[7]===''?'Awaiting reply':r[7]==='0'?'Declined':'Attending'
const count=r=>(r[7]===''?'Awaiting reply for '+r[6]:r[7]+' of '+r[6]+' attending')+' · '+(r[8]==='Yes'?'Sent':'Unsent')
function proof(){
 const data=pending.slice(+$('batch').value,+$('batch').value+30)
 $('labelPreview').textContent=data.length?lines(data[0]).join('\n'):'No eligible addresses in this view.'
 return data
}
$('batch').onchange=proof
function render(){
 const current=$('filter').value
 $('filter').replaceChildren(new Option('All groups',''))
 for(const group of [...new Set(rows.map(r=>r[5]))].sort())$('filter').add(new Option(group,group))
 $('filter').value=current
 if($('filter').selectedIndex<0)$('filter').selectedIndex=0
 const invited=rows.reduce((n,r)=>n+Number(r[6]),0)
 const attending=rows.reduce((n,r)=>n+Number(r[7]),0)
 const waiting=rows.reduce((n,r)=>n+(r[7]===''?Number(r[6]):0),0)
 const sent=rows.filter(r=>r[8]==='Yes').length
 $('tallies').replaceChildren(...[invited+' invited',attending+' attending',waiting+' pending',(invited-attending-waiting)+' declined'].map(t=>node('strong',t)))
 $('bar').max=invited||1;$('bar').value=invited-waiting
 $('totals').textContent=sent+' of '+rows.length+' invitations sent · '+rows.filter(missing).length+(rows.filter(missing).length===1?' missing address · ':' missing addresses · ')+(attending+waiting)+' maximum attending'
 const dup=duplicates(),group=$('filter').value,stage=$('stage').value,q=normalize($('queryBook').value)
 function matches(r){
  if(stage==='Missing address')return missing(r)
  if(stage==='Shared address')return dup.has(r)
  if(stage==='Ready to mail')return ready(r)
  if(stage==='Sent')return r[8]==='Yes'
  return !stage||stage===result(r)
 }
 shown=rows.filter(r=>(!group||r[5]===group)&&matches(r)&&normalize(r.join(' ')).includes(q))
 pending=shown.filter(ready)
 $('stats').textContent=shown.length+' of '+rows.length+' invitations shown · '+pending.length+(pending.length===1?' eligible label':' eligible labels')
 const list=$('contacts')
 list.replaceChildren()
 if(!shown.length)list.append(node('p',rows.length?'No matches. Try Reset filters.':'Add an invitation or try the sample.'))
 shown.forEach(r=>{
  const card=node('div',''),actions=node('div','')
  card.className='person';actions.className='buttons'
  card.append(node('strong',r[0]),node('small',r[5]))
  if(dup.has(r))card.append(node('mark','Shared address'))
  card.append(node('div',lines(r).slice(1).filter(Boolean).join(' · ')||'Address needed'))
  if(missing(r))card.append(node('mark','Missing address'))
  card.append(node('div',count(r)))
  const toggle=node('button',r[8]==='Yes'?'Mark unsent':'Mark sent')
  toggle.setAttribute('aria-label',toggle.textContent+' '+r[0])
  toggle.onclick=()=>{
   r[8]=r[8]==='Yes'?'No':'Yes'
   if(editing===r)$('Sent').value=r[8]
   render()
  }
  actions.append(toggle)
  for(const t of ['Edit','Remove']){
   const b=node('button',t)
   b.setAttribute('aria-label',t+' '+r[0])
   b.onclick=()=>{
    if(t==='Edit')edit(r)
    else if(confirm('Remove '+r[0]+' from this list?')){
     rows=rows.filter(x=>x!==r);if(editing===r)reset();render()
    }
   }
   actions.append(b)
  }
  card.append(actions);list.append(card)
 })
 $('example').disabled=!!rows.length
 $('clear').disabled=$('backup').disabled=!rows.length
 $('print').disabled=!shown.length
 $('batch').replaceChildren()
 for(let i=0;i<pending.length;i+=30)$('batch').add(new Option((i+1)+'–'+Math.min(i+30,pending.length),i))
 $('batch').disabled=$('send').disabled=$('export').disabled=!pending.length
 $('warning').textContent=pending.some(r=>dup.has(r))?'Check shared addresses before printing. Each eligible row creates one label.':''
 proof()
}
function edit(r){
 editing=r;fields.forEach((k,i)=>$(k).value=r[i]);$('cancel').hidden=false;$('add').textContent='Save changes';$('Name').focus()
}
function reset(){
 editing=null;$('entry').reset();$('cancel').hidden=true;$('add').textContent='Add invitation';$('notice').textContent=''
}
function all(){
 for(const id of ['queryBook','filter','stage'])$(id).value=''
 render()
}
for(const id of ['queryBook','filter','stage'])$(id).oninput=render
$('reset').onclick=all
$('cancel').onclick=reset
$('entry').onsubmit=e=>{
 e.preventDefault()
 try{
  if(!editing&&rows.length>=500)throw Error('Keep at most 500 rows.')
  const r=validate(fields.map(k=>$(k).value))
  if(editing)rows[rows.indexOf(editing)]=r
  else rows.push(r)
  reset();all();$('notice').textContent=r[0]+' saved in this tab.'
 }catch(err){$('notice').textContent=err.message;$('notice').scrollIntoView({block:'center'})}
}
$('example').onclick=()=>{
 rows=[['Priya & Sam Patel','10 Sample St','Boston','MA','02108','Family','4','2','Yes'],['Jules & Kit Lee','PO Box 127','Portland','ME','04101','Friends','2','2','Yes'],['Kim West','7 Example Dr','Austin','TX','78701','Friends','1','0','Yes'],['Alex Bell & Guest','18 Sample St, Apt 4B','Boston','MA','02108','Friends','2','','No'],['Ari Stone','18 Sample St, Apt 4B','Boston','MA','02108','Friends','1','','No']]
 all()
}
$('clear').onclick=()=>{if(confirm('Clear all rows? Save a full CSV first to keep your work.')){rows=[];reset();all()}}
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
  if(file.size>1048576)throw Error('Choose a CSV up to 1 MB.')
  const added=parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))
  rows.push(...added);all();$('notice').textContent=added.length+' rows added.'
 }catch(err){$('notice').textContent='Nothing imported. '+err.message}
}
function save(name,table){
 const csv=table.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download=name+'.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('backup').onclick=()=>save('wedding-guests',[fields,...rows])
$('export').onclick=()=>save('invitation-addresses',[fields.slice(0,5),...pending.map(r=>r.slice(0,5))])
$('send').onclick=()=>{
 const target=window.open('about:blank','_blank')
 try{
  target.opener=null
  target.sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses:proof().map(lines),offset:0}))
  target.location.replace('/avery-5160-canva-template/#sheets-import')
 }catch{target?.close();$('warning').textContent='Could not open the maker. Export the eligible addresses CSV and use the Mailing List Generator.'}
}
function printList(){
 $('printList').replaceChildren(node('h2','Wedding guest checklist'),node('p',shown.length+' rows · '+pending.length+(pending.length===1?' eligible label':' eligible labels')))
 for(const r of shown)$('printList').append(node('div','□  '+lines(r).filter(Boolean).join(' · ')+' — '+count(r)))
}
window.addEventListener('beforeprint',printList)
window.addEventListener('afterprint',()=>$('printList').replaceChildren())
$('print').onclick=()=>{printList();window.print()}
render()
})()
