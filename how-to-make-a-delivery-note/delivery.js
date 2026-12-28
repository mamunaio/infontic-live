(()=>{
'use strict'
const $=id=>document.getElementById(id),v=id=>$(id).value.trim()
const preview=$('preview')
let logo=null,revision=0,busy=false,loading=false

let target=null,fieldNumber=0
const fmt=n=>n.toLocaleString('en-US')
const check=(test,msg)=>{if(!test)throw Error(msg)}
function clearFeedback(){
 target=null
 for(const note of $('generator').querySelectorAll('.invoice-feedback')){
  const input=note.previousElementSibling
  input.removeAttribute('aria-invalid')
  input.removeAttribute('aria-describedby')
  note.remove()
 }
}
function feedback(input,text){
 if(!input||input.getAttribute('aria-invalid'))return
 const note=document.createElement('span')
 note.className='invoice-feedback'
 note.id='invoice-warning-'+(++fieldNumber)
 note.textContent=text
 input.after(note)
 input.setAttribute('aria-invalid','true')
 input.setAttribute('aria-describedby',note.id)
}
function required(input,msg){
 if(input.value.trim())return
 if(input.dataset.review)feedback(input,msg)
 return msg
}
function add(data=['','','Each',1,0,1]){
 const row=document.createElement('div')
 row.className='item'
 row.innerHTML='<div class="row"><strong></strong><button>Remove</button></div><label>Product description<input maxlength="72"></label><div class="pair"><label>SKU<input maxlength="22"></label><label>Unit<select>'+['Each','Roll','Pack','Case','Box','Pair','Set','Bag','Carton','Pallet','kg'].map(x=>'<option>'+x+'</option>').join('')+'</select></label></div><div class="pair">'+['Ordered','Sent previously','This delivery'].map(x=>'<label>'+x+'<input inputmode="numeric" maxlength="7"></label>').join('')+'</div><p class="packnote"></p>'
 row.querySelectorAll('input,select').forEach((el,i)=>el.value=data[i])
 row.querySelector('button').onclick=()=>{row.remove();render()}
 $('items').append(row)
}
function calculate(){
 const rows=[...$('items').children],items=[]
 $('add').disabled=rows.length>=50
 let error='',open=0,sent=false
 for(const [id,label] of [['business','sender'],['buyer','recipient'],['contact','delivery location'],['ref','delivery note number'],['date','dispatch date']]){
  const issue=required($(id),'Enter the '+label+'.')
  error||=issue
 }
 if(v('due')&&v('date')&&v('due')<v('date')){
  const msg='Arrival cannot precede dispatch.'
  feedback($('due'),msg);error||=msg
 }
 rows.forEach((row,i)=>{
  row.querySelector('strong').textContent='Item '+(i+1)
  row.querySelector('button').disabled=rows.length===1
  const [desc,sku,unit,...fields]=row.querySelectorAll('input,select')
  const issue=required(desc,'Describe item '+(i+1)+'.')
  error||=issue
  const [ordered,prior,now]=fields.map((el,j)=>{
   target=el
   check(/^\d{1,7}$/.test(el.value.trim())&&(+el.value>0||j>0),'Item '+(i+1)+'. Enter a whole count. Ordered must be at least 1.')
   return +el.value
  })
  const left=ordered-prior-now
  target=fields[prior>ordered?1:2]
  check(left>=0,'Item '+(i+1)+' exceeds the order by '+fmt(-left)+'. Check previous shipments and this delivery.')
  if(left)open++
  if(now)sent=true
  row.querySelector('.packnote').textContent=fmt(left)+' remaining · '+unit.value
  items.push({name:desc.value.trim(),sku:sku.value.trim(),unit:unit.value,counts:[ordered,prior,now,left]})
 })
 if(!sent)error||='Include at least one unit in this delivery.'
 const groups=window.billingPages(items.length,5,10)
 return {items,groups,pages:groups.length,error,status:open?('Outstanding lines  '+open+' of '+items.length):'All quantities dispatched'}
}
function draw(model,index,c){
 const {items,groups,pages,status}=model
 const [from,to]=groups[index]
 const [w,h]=v('paper')==='A4'?[595.276,841.89]:[612,792]
 c.width=Math.round(w*3);c.height=Math.round(h*3)
 const g=c.getContext('2d');g.scale(c.width/w,c.height/h)
 const ink='#192932',muted='#445863',accent=v('color'),font=v('font'),theme=v('theme')
 const rgb=accent.match(/\w\w/g).map(n=>parseInt(n,16))
 const dark=rgb.reduce((s,x,i)=>s+x*[.299,.587,.114][i],0)>145?ink:accent
 const contrast=dark===ink?ink:'#fff'
 const m=38,r=w-m
 function box(x,y,b,a,col){g.fillStyle=col;g.fillRect(x,y,b,a)}
 function set(size,bold){g.font=(bold?'bold ':'')+size+'px "'+font+'",sans-serif'}
 function text(t,x,y,width,size=11,col=ink,bold=false,right=false){
  t=String(t);set(size,bold)
  while(g.measureText(t).width>width&&size>8){size-=.5;set(size,bold)}
  check(g.measureText(t).width<=width,'Text too wide on page '+(index+1)+'. Shorten “'+t.slice(0,20)+'…” or change font.')
  g.textAlign=right?'right':'left';g.fillStyle=col;g.fillText(t,x,y)
 }
 function block(t,x,y,width,lines,size=10){
  if(!t)return
  const result=[]
  set(size,false)
  for(const part of t.split(/\r?\n/)){
   let line=''
   for(const word of part.trim().split(/\s+/)){
    const next=line?line+' '+word:word
    if(line&&g.measureText(next).width>width){result.push(line);line=word}
    else line=next
   }
   result.push(line)
  }
  check(result.length<=lines,'Shorten the block starting “'+t.slice(0,18)+'…” to '+lines+' lines.')
  result.forEach((line,i)=>text(line,x,y+i*(size+4),width,size,muted))
 }
 box(0,0,w,h,'white')
 const banner=theme==='Banner',studio=theme==='Studio',ledger=theme==='Ledger',mini=theme==='Minimal'
 if(banner)box(0,0,w,108,accent)
 else if(studio){box(0,0,14,h,accent);box(24,20,w-48,84,accent+'18')}
 else if(ledger){box(m,26,r-m,2,accent);box(m,102,r-m,2,accent)}
 else if(!mini)box(0,0,w,9,accent)
 const mark=banner?contrast:dark
 let start=m
 if(logo){
  const scale=Math.min(74/logo.width,52/logo.height)
  box(m,36,82,60,'white')
  g.drawImage(logo,m+41-logo.width*scale/2,66-logo.height*scale/2,logo.width*scale,logo.height*scale)
  start+=92
 }
 text(mini?'Delivery note':'DELIVERY NOTE',start,60,w-2*m-185-(start-m),mini?21:24,mark,!mini)
 target=$('ref')
 text(v('ref')||'Draft',start,84,w-2*m-185-(start-m),12,mark,true)
 text('Dispatch  '+(v('date')||'—'),r,50,178,11,mark,false,true)
 text('Expected  '+(v('due')||'—'),r,67,178,11,mark,true,true)
 text('Shipment record',r,87,178,10,mark,true,true)
 const span=(w-2*m-20)/2
 for(const [i,label,name,detail] of [[0,'FROM','business','shop'],[1,'DELIVER TO','buyer','contact']]){
  const x=m+i*(span+20)
  text(label,x,132,span,9,dark,true)
  target=$(name)
  const value=v(name)||'—'
  set(13,true)
  let lines=[value],size=13
  if(g.measureText(value).width>span){
   const chars=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter().segment(value),part=>part.segment):Array.from(value)
   for(size=12;size>=8;size-=.5){
    set(size,true)
    const fits=t=>g.measureText(t).width<=span
    const cuts=chars.map((_,j)=>j).slice(1).sort((a,b)=>Math.abs(a-chars.length/2)-Math.abs(b-chars.length/2))
    const cut=cuts.find(j=>/\s/.test(chars[j])&&fits(chars.slice(0,j).join(''))&&fits(chars.slice(j).join('').trim()))
     ||cuts.find(j=>fits(chars.slice(0,j).join(''))&&fits(chars.slice(j).join('')))
    if(cut){lines=[chars.slice(0,cut).join('').trim(),chars.slice(cut).join('').trim()];break}
   }
   check(lines.length===2,'Shorten the name on page '+(index+1)+' to fit two lines.')
  }
  lines.forEach((line,j)=>text(line,x,147+j*14,span,size,ink,true))
  target=$(detail)
  block(v(detail),x,lines.length===2?175:165,span,5)
 }
 box(m,237,r-m,.6,'#cdd8d4')
 text('PACKAGES / TRACKING',m,251,span,9,dark,true)
 target=$('ship');block(v('ship'),m,265,span,3,9)
 text('CARRIER / METHOD',m+span+20,251,span,9,dark,true)
 target=$('terms');block(v('terms'),m+span+20,265,span,2,9)
 target=$('offer');if(v('offer'))text('Order  '+v('offer'),m+span+20,291,span,9,muted)
 const filled=!mini&&!ledger
 if(filled)box(m,302,r-m,26,accent)
 else box(m,327,r-m,1,accent)
 const desc=r-m-295
 const columns=['ORDERED','PRIOR','THIS NOTE','LEFT']
 text('PRODUCT / SKU / UNIT',m+7,319,desc,9,filled?contrast:dark,true)
 columns.forEach((label,j)=>text(label,r-216+j*70,319,65,9,filled?contrast:dark,true,true))
 items.slice(from,to).forEach((row,i)=>{
  const y=328+i*38
  if((ledger||studio)&&i%2===0)box(m,y,r-m,38,accent+'10')
  const inputs=$('items').children[from+i].querySelectorAll('input')
  target=inputs[0];block(row.name||'—',m+7,y+10,desc,2,9)
  target=inputs[1];text((row.sku?row.sku+' · ':'')+row.unit,m+7,y+34,desc,9,dark,true)
  row.counts.forEach((n,j)=>text(fmt(n),r-216+j*70,y+20,65,10,j===2?dark:ink,j===2,true))
  box(m,y+37,r-m,.6,'#cdd8d4')
 })
 if(index===pages-1){
  target=$('notes')
  text(status,m,535,r-m,11,dark,true)
  block(v('notes'),m,553,r-m,4,10)
  text('RECEIVING NOTES  /  Record shortages or damage here',m,614,r-m,9,dark,true)
  for(const y of [637,660])box(m,y,r-m,.6,muted)
  target=$('signer')
  if(v('signer'))text('Prepared by  '+v('signer'),m,677,r-m,10,dark,true)
  if($('sign').checked){
   box(m,707,314,1,muted);box(r-145,707,145,1,muted)
   text('Received by (name and signature)',m,721,310,9,muted)
   text('Date and time',r-145,721,140,9,muted)
  }
 }else text('Continued on next page. Record exceptions on the last page.',m,h-62,r-m,10,muted)
 box(m,h-53,r-m,1,accent)
 text(v('ref')||'Draft',m,h-32,r-m-115,9,muted)
 text('Page '+(index+1)+' of '+pages,r,h-32,150,9,muted,false,true)
 return [w,h]
}
function message(t){$('message').textContent=t}
function render(){
 clearFeedback()
 for(const row of $('items').children)row.querySelector('.packnote').textContent=''
 $('next').hidden=true; $('download').disabled=true;$('totals').textContent=''
 try{
  const data=calculate()
  const i=Math.max(0,Math.min(Number(v('page')),data.pages-1))
  $('page').replaceChildren(...Array.from({length:data.pages},(_,j)=>new Option('Page '+(j+1)+' of '+data.pages,j)))
  $('page').value=i
  draw(data,i,preview)
  $('totals').textContent=data.error?'Draft':data.status
  message(data.error|| (loading?'Reading logo…':''))
  $('next').hidden=!!data.error||loading||!data.items.some(row=>row.counts[3])
  $('download').disabled=!!data.error||busy||loading

 }catch(e){preview.width=preview.width;feedback(target,e.message);message(e.message)}
}
function reset(sample){
 $('page').selectedIndex=0;$('sign').checked=true;$('signer').value=''
 for(const el of $('generator').querySelectorAll('[data-review]'))delete el.dataset.review
 revision++;logo=null;loading=false;$('logo').value='';$('logoInfo').textContent='';$('removeLogo').hidden=true
 const now=new Date(),date=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const defaults={business:'',buyer:'',shop:'',contact:'',date:new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10),due:'',ref:'',terms:'',ship:'',offer:'',notes:'',paper:'US Letter',font:'Arial',theme:'Classic',color:'#225743'}
 const i=$('case').selectedIndex
 const lines=i?[['Matte labels, 500 per roll','ML-500','Roll',12,i===1?0:8,i===1?8:4]]:[['Kraft hang tags, 100 per pack','KT-100','Pack',6,0,6],['Cotton cord','CC-01','Roll',2,0,2]]
 if(sample)Object.assign(defaults,{business:'Cedar Packing',shop:'18 Sample Road\nAustin TX 78701\norders@example.com',buyer:'Moss & Mill',contact:'Receiving desk, Dock B\n42 Example Lane\nAustin TX 78701',ref:'DN-'+(104+i),offer:i?'PO-208':'PO-207',ship:i?'1 carton':'2 cartons',terms:'Local van',signer:'Dispatch team',date:i===2?'2027-01-11':'2027-01-08',due:i===2?'2027-01-11':'2027-01-08',notes:i===1?'Four rolls scheduled for January 11.':'Count items at Dock B before signing.',theme:['Classic','Ledger','Banner'][i],paper:i?'A4':'US Letter'})
 for(const [id,val] of Object.entries(defaults))$(id).value=val
 $('items').replaceChildren()
 if(sample)lines.forEach(add);else add()
 render()
}
$('generator').oninput=e=>{if(e.target.id!=='logo'){e.target.dataset.review='1';render()}}
$('add').onclick=()=>{
 if($('items').children.length>=50)return
 add()
 const fields=$('items').lastChild.querySelectorAll('input')
 for(const input of fields)input.dataset.review='1'
 render()
 $('page').selectedIndex=$('page').options.length-1
 render()
 fields[0].focus()
}
$('next').onclick=()=>{
 const pending=calculate().items.filter(row=>row.counts[3])
 if(!pending.length||!confirm('Save the current PDF first. Replace this draft with the outstanding items for your next dispatch?'))return
 $('items').replaceChildren()
 for(const row of pending){
  const [ordered,prior,now,left]=row.counts
  add([row.name,row.sku,row.unit,ordered,prior+now,left])
 }
 for(const id of ['ref','date','due','terms','ship','notes']){
  $(id).value=''
  delete $(id).dataset.review
 }
 $('page').selectedIndex=0
 render()
 $('ref').focus()
}
$('sample').onclick=()=>{if(confirm('Replace the current draft and logo with this example?'))reset(true)}
$('clear').onclick=()=>{if(confirm('Clear all drafts and the logo? Save a PDF first if needed.'))reset(false)}
$('removeLogo').onclick=()=>{revision++;loading=false;logo=null;$('logoInfo').textContent='';$('removeLogo').hidden=true;render()}
$('logo').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value='';const id=++revision;loading=true;$('logoInfo').textContent='';render()
 try{
  check(['image/png','image/jpeg'].includes(file.type)&&file.size<=3*1024*1024,'Choose a PNG or JPG up to 3 MB.')
  const bitmap=await createImageBitmap(file)
  if(id!==revision){bitmap.close();return}
  logo=bitmap;$('removeLogo').hidden=false
 }catch(err){if(id===revision)$('logoInfo').textContent='Could not load logo. Choose a valid PNG or JPG up to 3 MB.'}
 finally{if(id===revision){loading=false;render()}}
}
$('download').onclick=save
async function save(){
 if(busy||loading)return
 busy=true
 const focused=document.activeElement
 const controls=[...$('generator').querySelectorAll('input,select,textarea,button')].filter(el=>!el.disabled)
 controls.forEach(el=>el.disabled=true)
 try{
  const model=calculate();check(!model.error,model.error)
  const doc=await window.PBCode.PDFDocument.create(),canvas=document.createElement('canvas')
  const append=await window.billingPDF(doc)
  for(let i=0;i<model.pages;i++)await append(canvas,()=>draw(model,i,canvas))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
  a.download='delivery-note-'+v('ref').replace(/[^a-z0-9_-]/gi,'-')+'.pdf';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  message('PDF prepared. Review all pages before sharing.')
 }catch(e){
  if(target&&e.message.includes('page ')){
   feedback(target,e.message)
   target.scrollIntoView({block:'center'})
  }
  message(e.message||'Unable to create the file.')
 }
 finally{busy=false;controls.forEach(el=>el.disabled=false);$('add').disabled=$('items').children.length>=50;if(document.activeElement===document.body)focused?.focus({preventScroll:true})}
}
reset(false)
})()
