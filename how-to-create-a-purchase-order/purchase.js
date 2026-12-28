(()=>{
'use strict'
const $=id=>document.getElementById(id),v=id=>$(id).value.trim()
const preview=$('preview'),money=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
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
function validateFields(){
 let first=''
 for(const [id,name] of [['business','business name'],['buyer','supplier name'],['ship','ship-to address or service location'],['terms','payment terms'],['ref','PO number'],['date','issue date'],['due','requested delivery date']]){
  const issue=required($(id),'Enter the '+name+'.')
  if(issue&&!first)first=issue
 }
 if(v('date')&&v('due')&&v('date')>v('due')){
  const msg='Delivery cannot precede the PO issue date.'
  feedback($('due'),msg)
  first=first||msg
 }
 for(const row of $('items').children){
  const [description,,price]=row.querySelectorAll('input')
  const missingName=required(description,'Enter a description.')
  const missingPrice=required(price,'Enter a unit price. Use 0 for a free item.')
  if(!first&&(missingName||missingPrice))first=row.querySelector('strong').textContent+' · '+(missingName||missingPrice)
 }
 return first
}
function value(s,label,limit=99999999){
 check(/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(s),label+' needs a nonnegative number with up to two decimals.')
 const [a,b='']=s.split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'))
 check(n<=limit,label+' cannot exceed '+money(limit)+'.')
 return n
}
function add(data=['','1','','','Each','1']){
 const row=document.createElement('div')
 row.className='item'
 row.innerHTML='<div class="row"><strong></strong><button>Remove</button></div><label>Description<input maxlength="75"></label><div class="pair"><label>Quantity<input inputmode="decimal" maxlength="8"></label><label>Price per unit<input inputmode="decimal" maxlength="9"></label></div><div class="pair"><label>Supplier SKU (optional)<input maxlength="24"></label><label>Buying unit<select><option>Each</option><option>Roll</option><option>Case</option><option>Pack</option><option>Box</option><option>Hour</option><option>Service</option><option>Meter</option><option>Kg</option></select></label></div><label class="pack">Pieces per unit<input inputmode="numeric" maxlength="6" value="1"></label><output class="packnote"></output>'
 row.querySelectorAll('input,select').forEach((el,i)=>el.value=data[i])
 row.querySelector('button').onclick=()=>{row.remove();render()}
 $('items').append(row)
}
function calculate(){
 const rows=[...$('items').children]
 $('add').disabled=rows.length>=50
 rows.forEach((el,i)=>{
  el.querySelector('strong').textContent='Item '+(i+1)
  el.querySelector('button').disabled=rows.length===1
 })
 const items=rows.map((el,i)=>{
  const fields=el.querySelectorAll('input')
  const [name,qty,price,sku,packSize]=[...fields].map(x=>x.value.trim())
  const unit=el.querySelector('select').value
  const packed=['Case','Roll','Pack','Box'].includes(unit)
  el.querySelector('.pack').hidden=!packed
  el.querySelector('.packnote').textContent=''
  target=fields[1]
  const q=value(qty,'Item '+(i+1)+' quantity',999999)
  check(q>0,'Enter a quantity above zero for item '+(i+1)+'.')
  target=fields[2]
  const rate=value(price||'0','Item '+(i+1)+' price')
  if(packed||unit==='Each') {target=fields[1];check(q%100===0,'Use whole units for '+unit+'.')}
  target=fields[4]
  if(packed)check(/^\d+$/.test(packSize)&&Number(packSize)>0,'Enter a whole number of pieces per '+unit.toLowerCase()+'.')
  const count=q/100
  const detail=packed?unit+' of '+Number(packSize)+' / '+fmt(count*Number(packSize))+' pcs':unit
  el.querySelector('.packnote').textContent=packed?fmt(count)+' × '+Number(packSize)+' = '+fmt(count*Number(packSize))+' pieces':count+' × '+money(rate)+' '+v('currency')
  return {name,sku,detail,qty:count,rate,total:Math.round(q*rate/100)}
 })
 const subtotal=items.reduce((sum,r)=>sum+r.total,0)
 const adjustment=(id,label,limit)=>{
  target=$(id)
  check(!$(id).validity.badInput,'Check '+label+'.')
  return value(v(id)||'0',label,limit)
 }
 const percent=v('mode')==='Percent'
 const d=adjustment('discount','Discount',percent?10000:subtotal)
 const discount=percent?Math.round(subtotal*d/10000):d
 const shipping=adjustment('shipping','Shipping')
 const rate=adjustment('tax','Tax rate',10000)
 const tax=Math.round((subtotal-discount+($('taxShip').checked?shipping:0))*rate/10000)
 const total=subtotal-discount+tax+shipping
 const currency=v('currency')
 const sums=[['Subtotal',subtotal],['Discount'+(percent?' ('+(d/100)+'%)':''),-discount],['Shipping',shipping],['Tax ('+(rate/100)+'%)',tax],['Order total',total]]
 const groups=window.billingPages(items.length,5,10),pages=groups.length
 target=null
 const error=validateFields()
 return {items,sums,groups,pages,currency,total,error}
}
function draw(model,index,c){
 const {items,sums,groups,pages,currency}=model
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
 text(mini?'Purchase order':'PURCHASE ORDER',start,60,w-2*m-185-(start-m),mini?21:24,mark,!mini)
 target=$('ref')
 text(v('ref')||'Draft',start,84,w-2*m-185-(start-m),12,mark,true)
 text('Issued  '+(v('date')||'—'),r,50,178,11,mark,false,true)
 text('Deliver by  '+(v('due')||'—'),r,67,178,11,mark,true,true)
 text('PURCHASE ORDER'+'  /  '+currency,r,87,178,10,mark,true,true)
 const span=(w-2*m-20)/2
 for(const [i,label,name,detail] of [[0,'BUYER / BILL TO','business','shop'],[1,'SUPPLIER','buyer','contact']]){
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
 text('SHIP TO / LOCATION',m,251,span,9,dark,true)
 target=$('ship');block(v('ship'),m,265,span,3,9)
 text('PAYMENT TERMS',m+span+20,251,span,9,dark,true)
 target=$('terms');block(v('terms'),m+span+20,265,span,2,9)
 target=$('offer');if(v('offer'))text('Quote  '+v('offer'),m+span+20,291,span,9,muted)
 const filled=!mini&&!ledger
 if(filled)box(m,302,r-m,26,accent)
 else box(m,327,r-m,1,accent)
 const desc=w-2*m-271
 for(const [t,x,width,right] of [['ITEM / SKU / UNIT',m+7,desc,false],['QTY',r-196,50,true],['RATE',r-113,76,true],['AMOUNT',r-6,103,true]])
  text(t,x,319,width,9,filled?contrast:dark,true,right)
 items.slice(from,to).forEach((row,i)=>{
  const y=328+i*38
  if((ledger||studio)&&i%2===0)box(m,y,r-m,38,accent+'10')
  target=$('items').children[from+i].querySelector('input')
  block(row.name||'—',m+7,y+10,desc,2,9)
  target=$('items').children[from+i].querySelectorAll('input')[3]
  text((row.sku?row.sku+' · ':'')+row.detail,m+7,y+34,desc,9,dark,true)
  text(row.qty,r-196,y+20,50,10,ink,false,true)
  text(money(row.rate),r-113,y+20,76,10,ink,false,true)
  text(money(row.total),r-6,y+20,103,10,ink,true,true)
  box(m,y+37,r-m,.6,'#cdd8d4')
 })
 target=$('notes')
 if(index===pages-1){
  if(v('notes')){text('SUPPLIER INSTRUCTIONS',m,533,200,10,dark,true);block(v('notes'),m,554,w-2*m-264,8)}
  {
   target=$('signer')
   if(v('signer'))text('Requested by  '+v('signer'),m,677,r-m,10,dark,true)
   if($('sign').checked){
    box(m,707,290,1,muted);box(r-145,707,145,1,muted)
    text('Buyer approval',m,721,250,9,muted);text('Date',r-145,721,140,9,muted)
   }
  }
  sums.forEach(([label,n],i)=>{
   const y=534+26*i,final=i===sums.length-1
   if(final)box(r-246,y-18,246,29,accent)
   const col=final?contrast:ink
   text(label,r-239,y,110,10,col,final||i===4)
   text((final?currency+' ':'')+money(n||0),r-6,y,121,11,col,final||i===4,true)
  })
 }else text('Continued on the next page. Totals appear on the final page.',m,h-62,w-2*m,10,muted)
 box(m,h-53,r-m,1,accent)
 text(v('ref')||'Draft',m,h-32,r-m-115,9,muted)
 text('Page '+(index+1)+' of '+pages,r,h-32,150,9,muted,false,true)
 return [w,h]
}
function message(t){$('message').textContent=t}
$('copy').onclick=()=>{$('ship').value=v('shop');$('ship').focus();render()}
function render(){
 for(const row of $('items').children)row.querySelector('.pack').hidden=!['Case','Roll','Pack','Box'].includes(row.querySelector('select').value)
 clearFeedback()
 for(const row of $('items').children)row.querySelector('.packnote').textContent=''
 $('download').disabled=true;$('totals').textContent=''
 try{
  const data=calculate()
  const i=Math.max(0,Math.min(Number(v('page')),data.pages-1))
  $('page').replaceChildren(...Array.from({length:data.pages},(_,j)=>new Option('Page '+(j+1)+' of '+data.pages,j)))
  $('page').value=i
  draw(data,i,preview)
  $('totals').textContent=(data.error?'Draft':'Order total')+' · '+data.currency+' '+money(data.total)
  message(data.error|| (loading?'Reading logo…':''))
  $('download').disabled=!!data.error||busy||loading

 }catch(e){preview.width=preview.width;feedback(target,e.message);message(e.message)}
}
function reset(sample){
 $('page').selectedIndex=0;$('sign').checked=true;$('signer').value=''
 for(const el of $('generator').querySelectorAll('[data-review]'))delete el.dataset.review
 revision++;logo=null;loading=false;$('logo').value='';$('logoInfo').textContent='';$('removeLogo').hidden=true
 const now=new Date(),date=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const defaults={business:'',shop:'',buyer:'',contact:'',ref:'',date,due:date,notes:'',mode:'Percent',discount:0,ship:'',terms:'',offer:'',tax:0,shipping:0,currency:'USD',theme:'Classic',color:'#225743',font:'Arial',paper:'US Letter'}
 const examples=[
  [{buyer:'Juniper Paper Supply',ref:'PO-208',offer:'Q-88-R2',discount:10,tax:8,shipping:18,theme:'Studio',notes:'Deliver to Dock B, weekdays 9 am to noon. No substitutions without written approval. Include the PO number on the packing slip.'},[['Matte labels, 2 inch round','12','18.50','LB-02','Roll','500'],['Kraft mailers, 6 x 9 inch','4','12','ML-69','Pack','25']]],
  [{buyer:'Elm Artwork',ref:'PO-209',currency:'GBP',mode:'Fixed amount',discount:15,theme:'Ledger',font:'Georgia',paper:'A4',ship:'Digital delivery\nproofs@example.com',notes:'Send one proof PDF and the final artwork.'},[['Layout design','2.5','48','ART-01','Hour','1'],['Press proof','1','30','PROOF','Service','1']]],
  [{buyer:'Cedar Packing',ref:'PO-210',currency:'EUR',shipping:12,tax:5,theme:'Banner',color:'#773e32',paper:'A4',notes:'Keep packs dry. Confirm stock before dispatch.'},[['Paper sleeves, natural','25','4.80','SL-N','Pack','10']]]
 ]
 const [details,lines]=examples[$('case').selectedIndex]
 if(sample)Object.assign(defaults,{business:'Moss & Mill',shop:'Accounts payable\naccounts@example.com',contact:'orders@example.com',ship:'Moss & Mill · Dock B\n42 Example Lane\nAustin TX 78701',terms:'Net 30 from invoice date',date:'2026-12-28',due:'2027-01-11',signer:'Purchasing desk'},details)
 for(const [id,val] of Object.entries(defaults))$(id).value=val
 $('taxShip').checked=sample&&$('case').selectedIndex===2;$('items').replaceChildren()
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
  a.download='purchase-order-'+v('ref').replace(/[^a-z0-9_-]/gi,'-')+'.pdf';a.click()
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
