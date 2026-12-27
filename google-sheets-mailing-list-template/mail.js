(()=>{
'use strict'
const $=id=>document.getElementById(id)
const fields=['Name','Street','City','State','ZIP','Group','Send']
const capacity=()=>({'5160':30,'5161':20,'5162':14,'5167':80})[$('stock').value]
const chosen=()=>rows.filter(r=>r[6]==='Yes')
const batch=()=>chosen().slice(offset,offset+capacity())
const codes=new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI FM MH PW AA AE AP'.split(' '))
let rows=[],visible=[],editing=null,offset=0
function say(s){
 $('notice').textContent=s
 if(s&&/^(Nothing imported|Enter |Complete |Check |Remove formula|Use a single|The mailing list|A field|Could not|Browser storage)/.test(s))$('notice').scrollIntoView({block:'center'})
}
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
function validate(data){
 const a=data.map(v=>v.trim())
 a[3]=a[3].toUpperCase()
 a[5]=a[5]||'Other'
 a[6]=a[6].toLowerCase()==='yes'?'Yes':/^(no)?$/i.test(a[6])?'No':''
 if(!a[6])throw Error('Choose Yes or No in Send.')
  if(a.slice(0,5).some(v=>!v))throw Error('Complete Name, Street, City, State and ZIP.')
 if(!codes.has(a[3]))throw Error('Enter a two-letter US postal code such as MA.')
 if(!/^\d{5}(-\d{4})?$/.test(a[4]))throw Error('Enter five ZIP digits or ZIP+4, for example 02108 or 02108-1234.')
 for(let i=0;i<6;i++)a[i]=a[i].replace(/ {2,}/g,' ')
 if(a.some((v,i)=>v.length>[80,110,55,2,10,32,3][i]||/[\x00-\x1f]/.test(v)))throw Error('Use a single line per field and shorten long entries.')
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
 if(order.slice(0,5).includes(-1)||new Set(keys).size!==keys.length||keys.some((k,i)=>!order.includes(i)&&!['phone','email'].includes(k)))throw Error('Use Name, Street, City, State, ZIP and optional Group and Send headers. Address Book CSV also works.')
 if(!list.length)throw Error('Include at least one contact below the header.')
 if(list.length+rows.length>500)throw Error('Keep the combined list at 500 contacts or fewer.')
 return list.map((r,i)=>{
  try{
   if(r.length!==head.length)throw Error('Column count differs from the header.')
   return validate(order.map(j=>r[j]||''))
  }catch(e){throw Error('Record '+(i+1)+' — '+e.message)}
 })
}
function duplicates(){
 const seen=new Map(),matches=new Set()
 for(const r of rows){
  const keys=[JSON.stringify([...r.slice(1,3).map(v=>normalize(v.replace(/[.,]/g,''))),r[3],r[4].slice(0,5)])]
  for(const k of keys){
   if(seen.has(k)){matches.add(r);matches.add(seen.get(k))}
   seen.set(k,r)
  }
 }
 return matches
}
const node=(tag,s)=>{const n=document.createElement(tag);n.textContent=s;return n}
const lines=r=>[r[0],r[1],r[2]+', '+r[3]+' '+r[4]]
function render(){
 const current=$('filter').value
 $('filter').replaceChildren(new Option('All groups',''))
 for(const group of [...new Set(rows.map(r=>r[5]))].sort())$('filter').add(new Option(group,group))
 $('filter').value=current
 const dup=duplicates(),q=normalize($('queryBook').value),cat=$('filter').value
 visible=rows.filter(r=>(!cat||r[5]===cat)&&(!$('dups').checked||dup.has(r))&&normalize(r.join(' ')).includes(q))
 const list=$('contacts')
 list.replaceChildren()
 if(!visible.length)list.append(node('p',rows.length?'No matches. Clear your filters to see all contacts.':'Add a recipient, import a CSV or try the fictional example.'))
 for(const r of visible){
  const card=node('div',''),details=node('div',''),actions=node('div','')
  card.className='person';actions.className='buttons'
  const check=node('input',''),label=node('label','')
  check.type='checkbox';check.checked=r[6]==='Yes'
  check.onchange=()=>{
   r[6]=check.checked?'Yes':'No'
   if(editing===r)$('Send').value=r[6]
   offset=0;summary()
  }
  label.append(check,node('strong',' '+r[0]))
  details.append(label,node('small',r[5]))
  if(dup.has(r))details.append(node('mark','Shared address'))
  details.append(node('div',lines(r).slice(1).join(' · ')))
  for(const label of ['Edit','Remove']){
   const b=node('button',label)
   b.setAttribute('aria-label',label+' '+r[0])
   b.onclick=()=>{
    if(label==='Edit'){
     editing=r;fields.forEach((k,i)=>$(k).value=r[i]);$('saveContact').textContent='Save changes';$('cancel').hidden=false;$('Name').focus();say('Editing '+r[0])
    }else if(confirm('Remove '+r[0]+' from this list?')){
     offset=0;rows=rows.filter(a=>a!==r);if(editing===r)reset();render();say('Contact removed.')
    }
   }
   actions.append(b)
  }
  card.append(details,actions);list.append(card)
 }
 summary()
}
function summary(){
 const data=chosen(),n=data.length,cap=capacity()
 $('stats').textContent=visible.length+' of '+rows.length+' shown · '+n+' selected ('+data.filter(r=>!visible.includes(r)).length+' hidden) · '+duplicates().size+' rows share addresses'
 for(const id of ['csvOut','pdfOut','labelOut','send','batch','none'])$(id).disabled=!n
 for(const id of ['onlyShown','addShown'])$(id).disabled=!visible.length
 $('example').disabled=!!rows.length
 $('backup').disabled=$('clearBook').disabled=!rows.length
 if(offset>=n)offset=0
 $('batch').replaceChildren()
 for(let i=0;i<n;i+=cap)$('batch').add(new Option((i+1)+'–'+Math.min(i+cap,n),i))
 $('batch').value=String(offset)
 $('send').textContent='Open Avery '+$('stock').value+' Maker ↗'
 const preview=$('preview')
 preview.replaceChildren()
 if(!n)preview.append(node('p','Check a recipient to preview labels.'))
 const entries=batch()
 for(const r of entries){
  const el=node('div',lines(r).join('\n'))
  el.className='labelSample stock'+$('stock').value
  preview.append(el)
 }
 $('count').textContent=n?entries.length+' labels in this preview · Sheet '+(1+offset/cap)+' of '+Math.ceil(n/cap)+' · Approximate layout, not to scale.':''
}
function select(mode){
 for(const r of rows){
  if(mode==='addShown'&&!visible.includes(r))continue
  r[6]=mode!=='none'&&visible.includes(r)?'Yes':'No'
 }
 if(editing)$('Send').value=editing[6]
 offset=0;render()
}
for(const id of ['addShown','onlyShown','none'])$(id).onclick=()=>select(id)
$('stock').onchange=()=>{offset=0;summary()}
$('batch').onchange=()=>{offset=+$('batch').value;summary()}
$('loadPaste').onclick=()=>{
 const raw=$('paste').value
 try{
  if(raw.length>1048576)throw Error('Paste under 1 MB.')
  const added=parse(raw,raw.includes('\t')?'\t':',')
  rows.push(...added);$('paste').value='';clearFilters();say(added.length+' added. Check recipients to include them.')
 }catch(e){say('Nothing imported. '+e.message)}
}
function reset(){editing=null;$('entry').reset();$('cancel').hidden=true;$('saveContact').textContent='Add recipient'}
function clearFilters(){$('queryBook').value='';$('filter').value='';$('dups').checked=false;offset=0;render()}
$('entry').onsubmit=e=>{
 e.preventDefault()
 try{
  if(!editing&&rows.length>=500)throw Error('The mailing list holds up to 500 entries.')
  const r=validate(fields.map(k=>$(k).value))
  if(editing)rows[rows.indexOf(editing)]=r
  else rows.push(r)
  reset();clearFilters();say(r[0]+' saved in this tab.'+(duplicates().has(r)?' Shared address. Review both entries.':''))
 }catch(e){say(e.message)}
}
$('cancel').onclick=()=>{reset();say('Edit canceled.')}
$('clearBook').onclick=()=>{if(confirm('Clear all contacts? Download your CSV first if you need a copy.')){rows=[];reset();clearFilters();say('List cleared.')}}
$('example').onclick=()=>{
 rows=[['Maya Chen','18 Sample St, Apt 4B','Boston','MA','02108','Family','Yes'],['Alex Chen','18 Sample St, Apt 4B','Boston','MA','02108','Family','Yes'],['Noah Patel','PO Box 217','Portland','ME','04101','Clients','Yes'],['Cedar Studio','42 Example Ave','Austin','TX','78701','Clients','Yes']]
 clearFilters();say('Four fictional entries loaded. Clear the list before adding your own contacts.')
}
$('importBook').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 e.target.value=''
 try{
  if(f.size>1048576)throw Error('Use a UTF-8 CSV under 1 MB.')
  const added=parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()))
  rows.push(...added);clearFilters();say(added.length+' imported. Review flagged contacts before printing.')
 }catch(e){say('Nothing imported. '+e.message)}
}
for(const id of ['queryBook','filter','dups'])$(id).oninput=()=>{offset=0;render();say('')}
$('resetFilters').onclick=clearFilters
function save(file,blob){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function encode(data,n){
 return [fields,...data].map(r=>r.slice(0,n).map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')
}
function csv(data,file,n=7){
 save(file+'.csv',new Blob(['\uFEFF',encode(data,n)],{type:'text/csv;charset=utf-8'}))
 say('CSV prepared for '+data.length+' recipients.')
}
$('csvOut').onclick=()=>csv(chosen(),'mailing-selected')
$('backup').onclick=()=>csv(rows,'mailing-backup')
$('labelOut').onclick=()=>csv(batch(),'avery-'+$('stock').value+'-'+(offset+1),5)
$('send').onclick=()=>{
 const stock=$('stock').value,first=stock==='5160'
 const target=window.open('about:blank','_blank')
 try{
  target.opener=null
  const payload=first?{addresses:batch().map(lines),offset:0}:{csv:encode(batch(),5),stock}
  target.sessionStorage.setItem(first?'pb-sheets-v1':'pb-mail-v1',JSON.stringify({...payload,at:Date.now()}))
  target.location.replace('/avery-'+stock+'-canva-template/'+(first?'#sheets-import':'#mailing-import'))
 }catch{target?.close();say('Browser storage or pop-up blocked. Download the label CSV and import it in the maker.')}
}
$('pdfOut').onclick=async()=>{
 const data=chosen().map(r=>r.slice()),a4=$('paperBook').value==='A4'
 const [w,h]=a4?[595.276,841.89]:[612,792]
 $('pdfOut').disabled=true;say('Preparing a checklist for '+data.length+' contacts…')
 try{
  const doc=await window.PBCode.PDFDocument.create()
  const c=document.createElement('canvas');c.width=Math.round(w*2);c.height=Math.round(h*2)
  const g=c.getContext('2d');g.scale(2,2)
  function draw(text,x,y,max,size,bold=false){
   g.font=(bold?'bold ':'')+size+'px Arial'
   if(g.measureText(text).width>max*size/8)throw Error('A field is too long for the PDF. Shorten the entry for '+current+'.')
   g.fillText(text,x,y,max)
  }
  let current=''
  for(let start=0;start<data.length;start+=8){
   g.fillStyle='#fff';g.fillRect(0,0,w+1,h+1);g.fillStyle='#164535'
   draw('Mailing checklist',36,43,240,22,true);draw('Paper & Batch',w-127,42,95,11,true)
   data.slice(start,start+8).forEach((r,i)=>{
    const y=68+i*(h-109)/8;current=r[0]
    g.fillStyle='#e7f1e9';g.fillRect(36,y,w-72,21);g.fillStyle='#164535'
    draw(r[0],43,y+15,w-288,12,true);draw(r[5],w-235,y+15,195,10)
    g.fillStyle='#273a33';draw(r[1],43,y+36,w-120,11);draw(lines(r)[2],43,y+50,w-120,11)
    g.strokeStyle='#164535';g.strokeRect(w-62,y+28,13,13)
   })
   draw('Page '+(1+start/8)+' of '+Math.ceil(data.length/8),36,h-24,170,10)
   const blob=await new Promise(done=>c.toBlob(done,'image/png'))
   const image=await doc.embedPng(await blob.arrayBuffer())
   doc.addPage([w,h]).drawImage(image,{x:0,y:0,width:w,height:h})
  }
  save('mailing-checklist.pdf',new Blob([await doc.save()],{type:'application/pdf'}));say('PDF prepared for '+data.length+' contacts.')
 }catch(e){say(e.message.startsWith('A field')?e.message:'Could not create the PDF. Try a smaller group or reload the tool after saving a CSV.')}
 finally{$('pdfOut').disabled=!chosen().length}
}
render()
})()
