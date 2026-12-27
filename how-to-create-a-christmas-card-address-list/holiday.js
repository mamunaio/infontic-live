(()=>{
'use strict'
const $=id=>document.getElementById(id)
const fields=['Name','Street','City','State','ZIP','Group','Status']
const stages=['Planned','Written','Mailed','Hold']
let rows=[],shown=[],pending=[],editing=null
const codes=new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI FM MH PW AA AE AP'.split(' '))
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
function validate(data){
 const a=data.map(v=>v.trim())
 a[3]=a[3].toUpperCase()
 a[5]=a[5]||'Other'
 a[6]=stages.find(s=>normalize(s)===normalize(a[6]||'Planned'))
 if(!a[6])throw Error('Choose Planned, Written, Mailed or Hold.')
  if(!a[0] || (a[6]!=='Hold' && a.slice(1,5).some(v=>!v)))throw Error('Enter a name. Complete the address or choose Hold.')
 if(a[3]&&!codes.has(a[3]))throw Error('Enter a two-letter US postal code such as MA.')
 if(a[4]&&!/^\d{5}(-\d{4})?$/.test(a[4]))throw Error('Enter five ZIP digits or ZIP+4, for example 02108 or 02108-1234.')
 for(let i=0;i<6;i++)a[i]=a[i].replace(/ {2,}/g,' ')
 if(a.some((v,i)=>v.length>[80,110,55,2,10,32,7][i]||/[\x00-\x1f]/.test(v)))throw Error('Use a single line per field and shorten long entries.')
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
 if(order.slice(0,5).includes(-1)||new Set(keys).size!==keys.length||keys.some((k,i)=>!order.includes(i)&&!['phone','email','send'].includes(k)))throw Error('Use Name, Street, City, State, ZIP and optional Group and Status headers. Address Book CSV also works.')
 if(!list.length)throw Error('Include at least one contact below the header.')
 if(list.length+rows.length>500)throw Error('Keep the combined list at 500 contacts or fewer.')
 return list.map((r,i)=>{
  try{
   if(r.length!==head.length)throw Error('Column count differs from the header.')
   const row=order.map(j=>r[j]||'')
   if(keys.includes('send')){
    if(keys.includes('status'))throw Error('Use either Status or Send.')
    row[6]=normalize(r[keys.indexOf('send')])==='yes'?'Planned':'Hold'
   }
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
const openCard=r=>['Written','Planned'].includes(r[6])
function budget(){
 const active=rows.filter(r=>r[6]!=='Hold').length,left=rows.filter(openCard).length
 const rates=[$('unit'),$('stamp')]
 const sum=rates.reduce((s,e)=>s+Math.round(e.valueAsNumber*100),0)
 $('budget').textContent=rates.some(e=>!e.value||!e.validity.valid)?'Enter both prices from $0 to $9,999, using up to two decimals.':'Total $'+(active*sum/100).toFixed(2)+' · Unmailed $'+(left*sum/100).toFixed(2)
}
function countdown(){
 const now=new Date(),days=($('deadline').valueAsNumber-Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()))/86400000
 $('time').textContent=!Number.isFinite(days)?'Set a target to see days left.':days===0?'Mail today':Math.abs(days)+(Math.abs(days)===1?' day':' days')+(days<0?' past target':' left')
}
for(const id of ['unit','stamp'])$(id).oninput=budget
$('deadline').oninput=countdown
function proof(){
 const data=pending.slice(+$('batch').value,+$('batch').value+30)
 $('labelPreview').textContent=data.length?lines(data[0]).join('\n'):'No unmailed cards in this view.'
 return data
}
$('batch').onchange=proof
function render(){
 const current=$('filter').value
 $('filter').replaceChildren(new Option('All groups',''))
 for(const group of [...new Set(rows.map(r=>r[5]))].sort())$('filter').add(new Option(group,group))
 $('filter').value=current
 if($('filter').selectedIndex<0)$('filter').selectedIndex=0
 const [planned,written,mailed,hold]=stages.map(s=>rows.filter(r=>r[6]===s).length)
 const active=rows.length-hold
 $('tallies').replaceChildren(...[planned+' to write',written+' written',mailed+' of '+active+' mailed',hold+' on hold'].map(t=>node('strong',t)))
 $('bar').max=active||1;$('bar').value=mailed
 budget();countdown()
 const dup=duplicates(),group=$('filter').value,stage=$('stage').value,q=normalize($('queryBook').value)
 shown=rows.filter(r=>(!group||r[5]===group)&&(!stage||(stage==='Unmailed'?openCard(r):r[6]===stage))&&(!$('dups').checked||dup.has(r))&&normalize(r.join(' ')).includes(q))
 pending=shown.filter(openCard)
 $('stats').textContent=shown.length+' of '+rows.length+' shown · '+pending.length+' for labels · '+dup.size+' rows share addresses across the list'
 const list=$('contacts')
 list.replaceChildren()
 if(!shown.length)list.append(node('p',rows.length?'No matches. Try Reset filters.':'Add a household or try the sample.'))
 shown.forEach(r=>{
  const card=node('div',''),actions=node('div',''),stage=node('select','')
  card.className='person';actions.className='buttons'
  card.append(node('strong',r[0]),node('small',r[5]))
  if(dup.has(r))card.append(node('mark','Shared address'))
  card.append(node('div',lines(r).slice(1).filter(Boolean).join(' · ')||'Address needed'))
  stage.setAttribute('aria-label','Status for '+r[0])
  stages.forEach(s=>stage.add(new Option(s,s)))
  stage.value=r[6]
  stage.onchange=()=>{
   try{
    validate([...r.slice(0,6),stage.value])
    r[6]=stage.value
    if(editing===r)$('Status').value=r[6]
    render();$('notice').textContent=''
   }catch{stage.value=r[6];edit(r);$('notice').textContent='Complete the address before moving this card off Hold.'}
  }
  actions.append(stage)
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
 editing=null;$('entry').reset();$('cancel').hidden=true;$('add').textContent='Add household';$('notice').textContent=''
}
function all(){
 for(const id of ['queryBook','filter','stage'])$(id).value=''
 $('dups').checked=false;render()
}
for(const id of ['queryBook','filter','stage','dups'])$(id).oninput=render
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
 rows=[['Maya Chen','18 Sample St, Apt 4B','Boston','MA','02108','Family','Planned'],['Alex Chen','18 Sample St, Apt 4B','Boston','MA','02108','Family','Planned'],['Jo Bell','18 Sample St, Apt 4C','Boston','MA','02108','Neighbors','Written'],['Sam West','PO Box 217','Portland','ME','04101','Friends','Mailed'],['Lee Park','','','','','Friends','Hold']]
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
$('backup').onclick=()=>save('holiday-cards',[fields,...rows])
$('export').onclick=()=>save('holiday-unmailed',[[...fields.slice(0,6),'Send'],...pending.map(r=>[...r.slice(0,6),'Yes'])])
$('send').onclick=()=>{
 const target=window.open('about:blank','_blank')
 try{
  target.opener=null
  target.sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses:proof().map(lines),offset:0}))
  target.location.replace('/avery-5160-canva-template/#sheets-import')
 }catch{target?.close();$('warning').textContent='Could not open the maker. Export the unmailed CSV and use the Mailing List Generator.'}
}
function printList(){
 $('printList').replaceChildren(node('h2','Christmas card checklist'),node('p',shown.length+' rows · '+pending.length+' left to mail'))
 for(const r of shown)$('printList').append(node('div','□  '+lines(r).filter(Boolean).join(' · ')+' — '+r[6]))
}
window.addEventListener('beforeprint',printList)
window.addEventListener('afterprint',()=>$('printList').replaceChildren())
$('print').onclick=()=>{printList();window.print()}
render()
})()
