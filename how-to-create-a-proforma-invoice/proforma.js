(()=>{
'use strict'
const $=id=>document.getElementById(id),v=id=>$(id).value.trim()
const preview=$('preview'),money=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
let logo=null,revision=0,busy=false,loading=false
let invoice=false,original=null
let target=null,fieldNumber=0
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
 for(const [id,name] of [['business','business name'],['buyer','customer name'],['ref',invoice?'invoice number':'proforma number'],['date','issue date'],['due',invoice?'due date':'expiration date']]){
  const issue=required($(id),'Enter the '+name+'.')
  if(issue&&!first)first=issue
 }
 if(v('date')&&v('due')&&v('date')>v('due')){
  const msg=invoice?'Payment cannot be due before issue.':'Expiration cannot precede the proforma date.'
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
function add(data=['','1','','']){
 const row=document.createElement('div')
 row.className='item'
 row.innerHTML='<div class="row"><strong></strong><button>Remove</button></div><label>Description<input maxlength="72"></label><div class="pair"><label>Quantity<input inputmode="decimal" maxlength="8"></label><label>Unit price<input inputmode="decimal" maxlength="9"></label></div><label>SKU (optional)<input maxlength="22"></label>'
 row.querySelectorAll('input').forEach((el,i)=>el.value=data[i]??'')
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
  const [name,qty,price,sku]=[...fields].map(x=>x.value.trim())
  target=fields[1]
  const q=value(qty,'Item '+(i+1)+' quantity',999999)
  check(q>0,'Enter a quantity above zero for item '+(i+1)+'.')
  target=fields[2]
  const rate=value(price||'0','Item '+(i+1)+' price')
  return {name,sku,qty:q/100,rate,total:Math.round(q*rate/100)}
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
 const paid=invoice?adjustment('paid','Amount paid',99999999999999):0
 check(paid<=total,'Payment exceeds the invoice total of '+money(total)+'. Check the payment or item prices.')
 const due=total-paid,status=due===0?'Paid':paid?'Partially paid':'Unpaid'
 const currency=v('currency')
 const sums=[['Subtotal',subtotal],['Discount'+(percent?' ('+(d/100)+'%)':''),-discount],['Shipping',shipping],['Tax ('+(rate/100)+'%)',tax],['Total',total],['Paid',paid],['Balance due',due]]
 const groups=window.billingPages(items.length,6,11),pages=groups.length
 target=null
 const error=validateFields()||(invoice&&v('ref')===original.fields.ref?'Choose an invoice number distinct from the proforma.':'')
 return {items,sums:invoice?sums:sums.slice(0,5),groups,pages,currency,status,total,due,error}
}
function draw(model,index,c){
 const {items,sums,groups,pages,currency,status}=model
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
 text(invoice?(mini?'Invoice':'INVOICE'):(mini?'Proforma invoice':'PROFORMA INVOICE'),start,60,w-2*m-185-(start-m),invoice?26:21,mark,!mini)
 target=$('ref')
 text(v('ref')||'Draft',start,84,w-2*m-185-(start-m),12,mark,true)
 text('Issued  '+(v('date')||'—'),r,50,178,11,mark,false,true)
 text((invoice?'Due  ':'Valid until  ')+(v('due')||'—'),r,67,178,11,mark,true,true)
 text((invoice?status.toUpperCase():'FOR REVIEW')+'  /  '+currency,r,87,178,10,mark,true,true)
 const span=(w-2*m-20)/2
 for(const [i,label,name,detail] of [[0,'FROM','business','shop'],[1,invoice?'BILL TO':'PREPARED FOR','buyer','contact']]){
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
 const filled=!mini&&!ledger
 if(filled)box(m,239,r-m,26,accent)
 else box(m,264,r-m,1,accent)
 const desc=w-2*m-271
 for(const [t,x,width,right] of [['DESCRIPTION / SKU',m+7,desc,false],['QTY',r-196,50,true],['RATE',r-113,76,true],['AMOUNT',r-6,103,true]])
  text(t,x,256,width,9,filled?contrast:dark,true,right)
 items.slice(from,to).forEach((row,i)=>{
  const y=265+i*40
  if((ledger||studio)&&i%2===0)box(m,y,r-m,40,accent+'10')
  target=$('items').children[from+i].querySelector('input')
  block(row.name||'—',m+7,y+11,desc,2,9)
  if(row.sku)text(row.sku,m+7,y+35,desc,9,dark,true)
  text(row.qty,r-196,y+20,50,10,ink,false,true)
  text(money(row.rate),r-113,y+20,76,10,ink,false,true)
  text(money(row.total),r-6,y+20,103,10,ink,true,true)
  box(m,y+39,r-m,.6,'#cdd8d4')
 })
 target=$('notes')
 if(index===pages-1){
  const width=w-2*m-264
  if(v('notes')){
   text('PAYMENT TERMS & NOTES',m,527,width,9,dark,true)
   block(v('notes'),m,542,width,v('bank')?5:10,9)
  }
  if(v('bank')){
   target=$('bank')
   text('BANK DETAILS',m,607,width,9,dark,true)
   block(v('bank'),m,622,width,4,9)
  }
  if(!invoice){
   target=$('signer')
   if(v('signer'))text('Prepared by  '+v('signer'),m,677,r-m,10,dark,true)
   if($('sign').checked){
    box(m,707,290,1,muted);box(r-145,707,145,1,muted)
    text('Customer signature',m,721,250,9,muted);text('Date',r-145,721,140,9,muted)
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
 text((v('ref')||'Draft')+(invoice?'   /   Proforma '+original.fields.ref:''),m,h-32,r-m-115,9,muted)
 text('Page '+(index+1)+' of '+pages,r,h-32,150,9,muted,false,true)
 return [w,h]
}
function message(t){$('message').textContent=t}
const convert=$('convert')
function render(){
 clearFeedback()
 convert.disabled=!invoice
 $('download').disabled=true;$('totals').textContent=''
 try{
  const data=calculate()
  const i=Math.max(0,Math.min(Number(v('page')),data.pages-1))
  $('page').replaceChildren(...Array.from({length:data.pages},(_,j)=>new Option('Page '+(j+1)+' of '+data.pages,j)))
  $('page').value=i
  draw(data,i,preview)
  $('totals').textContent=!invoice?(data.error?'Draft':'Proforma total')+' · '+data.currency+' '+money(data.total):data.error?'Draft · '+data.currency+' '+money(data.total):data.status+' · '+data.currency+' '+money(data.total)+' total\nBalance due  '+data.currency+' '+money(data.due)
  message(data.error|| (loading?'Reading logo…':''))
  $('download').disabled=!!data.error||busy||loading
  convert.disabled=invoice?busy||loading:$('download').disabled
 }catch(e){preview.width=preview.width;feedback(target,e.message);message(e.message)}
}
function today(){
 const now=new Date()
 return new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
function mode(on){
 invoice=on
 $('paidLabel').hidden=!on;$('signature').hidden=on
 $('refLabel').textContent=on?'Invoice number':'Proforma number'
 $('ref').placeholder=on?'INV-304':'PI-304'
 $('dueLabel').textContent=on?'Payment due':'Valid until'
 $('termsLabel').textContent=on?'Payment terms and notes':'Payment terms and notes'
 $('previewTitle').textContent=on?'Live invoice preview':'Live proforma preview'
 $('download').textContent=on?'Download invoice PDF ↓':'Download proforma PDF ↓'
 convert.textContent=on?'Return to original proforma':'Convert to final invoice →'
 $('switchHint').textContent=on?'Choose a payment due date. Check the suggested number, terms and bank details. Add only payments received. Save your invoice before returning.':'After approval, make a separate invoice draft. Your original proforma stays available until you leave this page.'
}
const ids='business shop buyer contact ref date due notes bank mode discount paid tax shipping currency theme color font paper signer'.split(' ')
convert.onclick=()=>{
 if(invoice){
  if(!confirm('Discard invoice edits and restore the original proforma?'))return
  mode(false)
  for(const id of ids)$(id).value=original.fields[id]
  $('taxShip').checked=original.taxShip
  logo=original.logo;$('removeLogo').hidden=!logo;$('logoInfo').textContent=''
  $('items').replaceChildren();original.rows.forEach(add);original=null
 }else{
  if($('download').disabled)return
  original={fields:Object.fromEntries(ids.map(id=>[id,v(id)])),logo,taxShip:$('taxShip').checked,
   rows:[...$('items').children].map(r=>[...r.querySelectorAll('input')].map(el=>el.value))}
  mode(true)
  $('ref').value='INV-'+v('ref').replace(/^PI-/i,'').slice(0,20)
  if(v('ref')===original.fields.ref)$('ref').value=''
  $('date').value=today();$('due').value=''
  $('paid').value='0'
 }
 $('page').selectedIndex=0;render();$('ref').focus()
}
function reset(sample){
 $('page').selectedIndex=0;mode(false);original=null;$('sign').checked=true;$('signer').value=''
 for(const el of $('generator').querySelectorAll('[data-review]'))delete el.dataset.review
 revision++;logo=null;loading=false;$('logo').value='';$('logoInfo').textContent='';$('removeLogo').hidden=true
 const now=new Date(),date=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const defaults={business:'',shop:'',buyer:'',contact:'',ref:'',date,due:date,bank:'',notes:'',mode:'Percent',discount:0,paid:0,tax:0,shipping:0,currency:'USD',theme:'Classic',color:'#225743',font:'Arial',paper:'US Letter'}
 const examples=[
  [{business:'Dune Supply',buyer:'Orchard Studio',ref:'PI-304',discount:10,tax:8,shipping:12,theme:'Studio',notes:'USD 50 deposit to start production. Balance due on dispatch. Ship within 7 days of approval.',bank:'Dune Supply / Sample Bank (example only)\nReference PI-304'},[['Linen gift pouches, sand','40','3.25','LP-SAND'],['Cotton ribbon, 5 m roll','10','2','RB-05']]],
  [{business:'Fern Design',buyer:'Oak Street Florist',ref:'PI-305',currency:'GBP',mode:'Fixed amount',discount:15,theme:'Ledger',font:'Georgia',paper:'A4',notes:'Payment on delivery of the approved design. One revision included.'},[['Layout design (hours)','2.5','48','DES-HR'],['Proof preparation','1','20','PROOF']]],
  [{business:'Elm Packaging',buyer:'Birch Studio',ref:'PI-306',currency:'EUR',paper:'A4',shipping:10,tax:5,theme:'Banner',color:'#773e32',notes:'Payment before dispatch. Flat-packed boxes without ribbon.'},[['Gift boxes','30','3.50','BOX-01']]]
 ]
 const [details,lines]=examples[$('case').selectedIndex]
 if(sample)Object.assign(defaults,{shop:'orders@example.com',contact:'buyer@example.com',date:'2026-12-28',due:'2027-01-11',signer:'Studio desk'},details)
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
  a.download=(invoice?'invoice-':'proforma-')+v('ref').replace(/[^a-z0-9_-]/gi,'-')+'.pdf';a.click()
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
