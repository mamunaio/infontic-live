(()=>{
'use strict'
const $=id=>document.getElementById(id)
const fields=['Name','Street','City','State','ZIP','Phone','Email','Category']
const groups=['Family','Friends','Business','Other']
const codes=new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI FM MH PW AA AE AP'.split(' '))
let rows=[],visible=[],editing=null,offset=0
function say(s){
 $('notice').textContent=s
 if(s&&/^(Nothing imported|Enter |Complete |Check |Remove formula|Use a single|The address book|A field|Could not|Browser storage)/.test(s))$('notice').scrollIntoView({block:'center'})
}
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
function validate(data){
 const a=data.map(v=>v.trim())
 a[3]=a[3].toUpperCase()
 a[7]=groups.find(g=>g.toLowerCase()===normalize(a[7]||'Other'))
 if(a.slice(0,5).some(v=>!v))throw Error('Complete Name, Street, City, State and ZIP.')
 if(!codes.has(a[3]))throw Error('Enter a two-letter US postal code such as MA.')
 if(!/^\d{5}(-\d{4})?$/.test(a[4]))throw Error('Enter five ZIP digits or ZIP+4, for example 02108 or 02108-1234.')
 if(!a[7])throw Error('Choose Family, Friends, Business or Other.')
 if(a[6]&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a[6]))throw Error('Check the email address.')
 if(a.some((v,i)=>v.length>[80,110,55,2,10,40,120,10][i]||/[\x00-\x1f]/.test(v)))throw Error('Use a single line per field and shorten long entries.')
 if(a.some((v,i)=>/^[=+\-@]/.test(v)&&!(i===5&&/^\+[\d ().-]+$/.test(v))))throw Error('Remove formula prefixes from contact fields.')
 return a
}
function parse(raw){
 const list=[],s=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
 let row=[],v='',quoted=false,end=false
 for(let i=0;i<s.length;i++){
  const ch=s[i]
  if(quoted){
   if(ch!=='"')v+=ch
   else if(s[i+1]==='"'){v+='"';i++}
   else{quoted=false;end=true}
  }else if(ch===','||ch==='\n'){
   row.push(v.trim());v='';end=false
   if(row.length>8)throw Error('Too many columns. Put a street with a comma in double quotes.')
   if(ch==='\n'){if(row.some(Boolean))list.push(row);row=[]}
  }else if(ch==='"'&&!v&&!end)quoted=true
  else if(end||ch==='"')throw Error('Check CSV quotation marks.')
  else v+=ch
 }
 if(quoted)throw Error('Missing closing quote.')
 const head=(list.shift()||[]).map(normalize)
 const order=fields.map(k=>head.indexOf(normalize(k)))
 if(order.slice(0,5).includes(-1)||head.some((_,i)=>!order.includes(i)))throw Error('Use the template headers without extra or repeated columns.')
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
  const keys=['a'+JSON.stringify(r.slice(0,5).map(normalize))]
  if(r[6])keys.push('e'+normalize(r[6]))
  const phone=r[5].replace(/\D/g,'').replace(/^1(?=\d{10}$)/,'')
  if(phone.length>=7)keys.push('p'+phone)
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
 const dup=duplicates(),q=normalize($('queryBook').value),cat=$('filter').value
 visible=rows.filter(r=>(!cat||r[7]===cat)&&(!$('dups').checked||dup.has(r))&&normalize(r.join(' ')).includes(q))
 $('stats').textContent=visible.length+' of '+rows.length+' shown · '+dup.size+' contacts flagged in the full list'
 const list=$('contacts')
 list.replaceChildren()
 if(!visible.length)list.append(node('p',rows.length?'No matches. Clear your filters to see all contacts.':'Add a contact, import a CSV or try the fictional example.'))
 for(const r of visible){
  const card=node('div',''),details=node('div',''),actions=node('div','')
  card.className='person';actions.className='buttons'
  details.append(node('strong',r[0]),node('small',r[7]))
  if(dup.has(r))details.append(node('mark','Possible duplicate'))
  details.append(node('div',lines(r).slice(1).join(' · ')),node('div',r.slice(5,7).filter(Boolean).join(' · ')))
  for(const label of ['Edit','Remove']){
   const b=node('button',label)
   b.setAttribute('aria-label',label+' '+r[0])
   b.onclick=()=>{
    if(label==='Edit'){
     editing=r;fields.forEach((k,i)=>$(k).value=r[i]);$('saveContact').textContent='Save changes';$('cancel').hidden=false;$('Name').focus();say('Editing '+r[0])
    }else if(confirm('Remove '+r[0]+' from this list?')){
     rows=rows.filter(a=>a!==r);if(editing===r)reset();render();say('Contact removed.')
    }
   }
   actions.append(b)
  }
  card.append(details,actions);list.append(card)
 }
 for(const id of ['csvOut','pdfOut','labelOut','send','batch'])$(id).disabled=!visible.length
 $('example').disabled=!!rows.length
 $('clearBook').disabled=!rows.length
 $('batch').replaceChildren()
 for(let i=0;i<visible.length;i+=30){
  const op=node('option',(i+1)+'–'+Math.min(i+30,visible.length));op.value=i;$('batch').append(op)
 }
 $('batch').value=String(offset<visible.length?offset:0)
}
function reset(){editing=null;$('entry').reset();$('cancel').hidden=true;$('saveContact').textContent='Add contact'}
function clearFilters(){$('queryBook').value='';$('filter').value='';$('dups').checked=false;offset=0;render()}
$('entry').onsubmit=e=>{
 e.preventDefault()
 try{
  if(!editing&&rows.length>=500)throw Error('The address book holds up to 500 entries.')
  const r=validate(fields.map(k=>$(k).value))
  if(editing)rows[rows.indexOf(editing)]=r
  else rows.push(r)
  reset();clearFilters();say(r[0]+' saved in this tab.'+(duplicates().has(r)?' Possible duplicate. Review both entries.':''))
 }catch(e){say(e.message)}
}
$('cancel').onclick=()=>{reset();say('Edit canceled.')}
$('clearBook').onclick=()=>{if(confirm('Clear all contacts? Download your CSV first if you need a copy.')){rows=[];reset();clearFilters();say('List cleared.')}}
$('example').onclick=()=>{
 rows=[['Maya Chen','18 Sample St, Apt 4B','Boston','MA','02108','617-555-0102','maya@example.com','Family'],['Alex Chen','18 Sample St, Apt 4B','Boston','MA','02108','','alex@example.com','Family'],['Noah Patel','PO Box 217','Portland','ME','04101','','noah@example.com','Friends'],['Cedar Studio','42 Example Ave','Austin','TX','78701','','studio@example.com','Business']]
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
$('batch').onchange=()=>{offset=+$('batch').value}
const batch=()=>visible.slice(+$('batch').value,+$('batch').value+30)
function save(file,blob){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function csv(labels){
 const data=labels?batch():visible,n=labels?5:8
 const str=[fields,...data].map(r=>r.slice(0,n).map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')
 save(labels?'avery-5160.csv':'address-book.csv',new Blob(['\uFEFF',str],{type:'text/csv;charset=utf-8'}))
 say('CSV prepared for '+data.length+' contacts.')
}
$('csvOut').onclick=()=>csv(false)
$('labelOut').onclick=()=>csv(true)
$('send').onclick=()=>{
 try{
  sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses:batch().map(lines),offset:0}))
  location.assign('/avery-5160-canva-template/#sheets-import')
 }catch{say('Browser storage unavailable. Download the label CSV and import it in the maker.')}
}
$('pdfOut').onclick=async()=>{
 const data=visible.slice(),a4=$('paperBook').value==='A4',include=$('include').checked
 const [w,h]=a4?[595.276,841.89]:[612,792]
 $('pdfOut').disabled=true;say('Preparing a directory for '+data.length+' contacts…')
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
   draw('Address book',36,43,240,22,true);draw('Paper & Batch',w-127,42,95,11,true)
   data.slice(start,start+8).forEach((r,i)=>{
    const y=68+i*(h-109)/8;current=r[0]
    g.fillStyle='#e7f1e9';g.fillRect(36,y,w-72,21);g.fillStyle='#164535'
    draw(r[0],43,y+15,w-180,12,true);draw(r[7],w-112,y+15,72,10)
    g.fillStyle='#273a33';draw(r[1],43,y+36,w-86,11);draw(lines(r)[2],43,y+50,w-86,11)
    if(include)draw(r.slice(5,7).filter(Boolean).join('    /    '),43,y+65,w-86,10)
   })
   draw('Page '+(1+start/8)+' of '+Math.ceil(data.length/8),36,h-24,170,10)
   const blob=await new Promise(done=>c.toBlob(done,'image/png'))
   const image=await doc.embedPng(await blob.arrayBuffer())
   doc.addPage([w,h]).drawImage(image,{x:0,y:0,width:w,height:h})
  }
  save('address-book.pdf',new Blob([await doc.save()],{type:'application/pdf'}));say('PDF prepared for '+data.length+' contacts.')
 }catch(e){say(e.message.startsWith('A field')?e.message:'Could not create the PDF. Try a smaller group or reload the tool after saving a CSV.')}
 finally{$('pdfOut').disabled=!visible.length}
}
render()
})()
