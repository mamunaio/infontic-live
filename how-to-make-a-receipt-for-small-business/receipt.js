(()=>{
'use strict'
const $=id=>document.getElementById(id),v=id=>$(id).value.trim(),box=$('items')
const money=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const mm=72/25.4,canvas=$('preview')
let logo,loading=false,revision=0,dirty=false,pages=[],total=0
function check(ok,msg,field){
 if(ok)return
 if(field){
  field.setAttribute('aria-invalid','true')
  const note=document.createElement('span')
  note.className='invoice-feedback';note.id='field-error';note.textContent=msg
  field.after(note);field.setAttribute('aria-describedby',note.id)
 }
 throw Error(msg)
}
function amount(field,label,max=99999999,optional=false){
 const raw=field.value.trim()
 if(!raw&&optional&&!field.validity.badInput)return 0
 check(/^(?:\d+(\.\d{0,2})?|\.\d{1,2})$/.test(raw),label+' needs a nonnegative value with up to two decimals.',field)
 const n=Math.round(Number(raw)*100)
 check(n<=max,label+' cannot exceed '+money(max)+'.',field)
 return n
}
function add(data=['','1','']){
 const row=document.createElement('div')
 row.className='item'
 row.innerHTML='<div class="row"><strong></strong><button>Remove</button></div><label>Description<input maxlength="95"></label><div class="pair"><label>Quantity<input inputmode="decimal" maxlength="8"></label><label>Unit price<input inputmode="decimal" maxlength="9"></label></div>'
 row.querySelectorAll('input').forEach((el,i)=>el.value=data[i])
 row.querySelector('button').onclick=()=>{dirty=true;row.remove();render()}
 box.append(row)
}
function model(){
 const rows=[...box.children]
 $('add').disabled=rows.length>=30
 rows.forEach((row,i)=>{
  row.querySelector('strong').textContent='Item '+(i+1)
  row.querySelector('button').disabled=rows.length===1
 })
 const items=rows.map((row,i)=>{
  const [name,q,p]=row.querySelectorAll('input')
  const qty=amount(q,'Quantity',999999)
  check(qty>0,'Quantity must be positive.',q)
  const rate=amount(p,'Price',99999999,true)
  return {name:name.value.trim(),qty:qty/100,rate,line:Math.round(qty*rate/100),ok:!!(name.value.trim()&&p.value.trim())}
 })
 const sub=items.reduce((n,item)=>n+item.line,0)
 const pct=v('mode')==='Percent'
 const d=amount($('discount'),'Discount',pct?10000:sub,true)
 const part=(n,bp)=>Number((BigInt(n)*BigInt(bp)+5000n)/10000n)
 const discount=pct?part(sub,d):d
 const rate=amount($('tax'),'Tax rate',10000,true),tax=part(sub-discount,rate)
 total=sub-discount+tax
 $('exact').disabled=!total
 const received=amount($('received'),'Amount received',99999999999999,true)
 check(v('method')==='Cash'||received<=total,'For a non-cash payment, enter no more than '+money(total)+'.',$('received'))
 const paid=Math.min(received,total),due=total-paid,change=received-paid
 const missing=items.findIndex(o=>!o.ok)
 const error=!v('business')?'Enter a business name.':!v('ref')?'Enter a receipt number.':!v('date')?'Choose a payment date.':
 missing>=0?'Complete the description and unit price for item '+(missing+1)+'.':!total?'Enter a positive sale total.':!paid?'Enter a payment received.':loading?'Loading logo…':''
 const status=error?'DRAFT':due?'PARTIAL':'PAID'
 const sums=[['Subtotal',sub],['Discount'+(pct?' '+d/100+'%':''),-discount],['Tax '+rate/100+'%',tax],['Total',total],['Received',received]]
 if(v('method')==='Cash')sums.push(['Change',change])
 sums.push(['Paid',paid])
 if(due)sums.push(['Balance due',due])
 return {items,error,status,sums,paid,due,change}
}
function layout(data){
 const paper=v('paper'),roll=paper==='58'||paper==='80',letter=paper==='US Letter'
 const w=roll?Number(paper)*mm:letter?612:210*mm,h=roll?2600:letter?792:297*mm
 const margin=roll?(paper==='58'?5:6)*mm:45,width=w-2*margin
 const theme=v('theme'),ink=roll?'#000':'#182f33',accent=roll?'#000':v('color')
 const [r,g,b]=accent.match(/\w\w/g).map(x=>parseInt(x,16))
 const onColor=.299*r+.587*g+.114*b>145?ink:'#fff'
 const size=roll?8.5:11,leading=size*1.48
 const font=(s,bold)=>(bold?'bold ':'')+s+'px "'+v('font')+'",sans-serif'
 const meter=document.createElement('canvas').getContext('2d'),all=[]
 let page,y
 function lines(str,s,bold){
  meter.font=font(s,bold)
  const out=[]
  for(let para of str.split('\n')){
   let row=''
   for(const word of para.split(/\s+/)){
    const candidate=row?row+' '+word:word
    if(meter.measureText(candidate).width<=width-8){row=candidate;continue}
    if(row)out.push(row)
    row=''
    for(const char of word){
     if(meter.measureText(row+char).width>width-8){out.push(row);row=''}
     row+=char
    }
   }
   if(row)out.push(row)
  }
  return out
 }
 function write(text,x,pos,s=size,bold=false,align='left',color=ink){
  page.ops.push(c=>{c.font=font(s,bold);c.textAlign=align;c.fillStyle=color;c.fillText(text,x,pos)})
 }
 function rule(dashed=false){
  const pos=y
  page.ops.push(c=>{c.strokeStyle=accent;c.lineWidth=.8;c.setLineDash(dashed?[3,2]:[]);c.beginPath();c.moveTo(margin,pos);c.lineTo(w-margin,pos);c.stroke()})
  y+=6
 }
 function band(text){
  const pos=y,bar=theme==='Market'||theme==='Studio'
  if(bar)page.ops.push(c=>{c.fillStyle=accent;c.fillRect(margin,pos,width,leading+6)})
  write(text,w/2,y+size+3,size,true,'center',bar?onColor:ink)
  y+=leading+10
 }
 function start(){
  page={w,h,ops:[]};all.push(page);y=margin
  if(theme==='Classic'||theme==='Studio')rule()
  band(all.length===1?'RECEIPT':'RECEIPT · CONTINUED')
  if(all.length>1)block(v('ref'),true)
 }
 function fit(n){if(y+n>h-margin-24)start()}
 function block(str,bold=false,s=size,center=false){
  for(const line of lines(str,s,bold)){
   fit(s*1.5)
   write(line,center?w/2:margin+2,y+s,s,bold,center?'center':'left');y+=s*1.5
  }
 }
 function pair(label,val,bold=false){
  meter.font=font(size,bold)
  const wide=meter.measureText(label).width+meter.measureText(val).width>width-13
  fit((wide?2:1)*leading)
  write(label,margin+2,y+size,size,bold)
  if(wide)y+=leading
  write(val,w-margin-2,y+size,size,bold,'right');y+=leading
 }
 start()
 if(logo){
  const k=Math.min(width*.54/logo.width,(roll?35:56)/logo.height),pos=y
  const image=logo
  page.ops.push(c=>c.drawImage(image,(w-image.width*k)/2,pos,image.width*k,image.height*k))
  y+=image.height*k+6
 }
 const centered=theme!=='Minimal'&&theme!=='Ledger'
 block(v('business')||'Your business',true,roll?12:18,centered)
 block(v('shop'),false,size,centered)
 y+=6;rule(true)
 block('No. '+(v('ref')||'—'),true)
 pair('Date',v('date'));pair('Method',v('method'))
 if(v('order'))block('Ref. '+v('order'))
 if(v('buyer'))block('Customer · '+v('buyer'),true)
 block(v('contact'))
 y+=6;rule()
 pair('ITEMS',v('currency'),true)
 data.items.forEach((item,i)=>{
  const title=item.name||'Item '+(i+1)
  fit((lines(title,size,true).length+2)*leading+12)
  block(title,true)
  pair(item.qty+' × '+money(item.rate),money(item.line))
  y+=4
  if(theme==='Ledger')rule(true)
 })
 fit(data.sums.length*leading*2+75)
 rule(theme==='Minimal')
 for(const [label,n] of data.sums)pair(label,money(n||0),['Total','Paid','Balance due'].includes(label))
 y+=5;rule()
 if(data.status!=='PAID'||$('stamp').checked){
  const pos=y,stamp=data.status
  page.ops.push(c=>{c.setLineDash([]);c.strokeStyle=ink;c.lineWidth=1;c.strokeRect(w/2-39,pos,78,22)})
  write(stamp,w/2,y+15,11,true,'center');y+=29
 }
 block(v('notes'),false,size,true)
 if(theme==='Studio'){y+=5;rule()}
 for(const [i,p] of all.entries()){
  page=p
  if(roll)p.h=Math.min(h,(i===all.length-1?y:h-margin-24)+margin+16)
  write((i+1)+' / '+all.length,w/2,p.h-margin+1,roll?7:9,false,'center')
 }
 return all
}
function paint(c,p){
 c.width=Math.round(p.w*3);c.height=Math.round(p.h*3)
 const g=c.getContext('2d')
 g.scale(c.width/p.w,c.height/p.h);g.fillStyle='white';g.fillRect(0,0,p.w,p.h)
 for(const draw of p.ops)draw(g)
}
function show(){
 const page=pages[Number(v('page'))]
 if(!page)return
 paint(canvas,page)
 canvas.style.maxWidth=page.w<300?'340px':'100%'
 $('dimensions').textContent=(page.w/mm).toFixed(1)+' × '+(page.h/mm).toFixed(1)+' mm · '+canvas.width+' × '+canvas.height+' px'
}
function render(){
 const note=$('field-error')
 if(note){const f=note.previousElementSibling;f.removeAttribute('aria-describedby');f.removeAttribute('aria-invalid');note.remove()}
 $('download').disabled=$('png').disabled=$('exact').disabled=true
 $('totals').textContent='Draft';$('dimensions').textContent=''
 try{
  const data=model()
  pages=layout(data)
  const idx=Math.min(+v('page'),pages.length-1)
  $('page').replaceChildren(...pages.map((p,i)=>new Option('Page '+(i+1)+' of '+pages.length,i)))
  $('page').value=idx
  $('totals').textContent=data.status+' · '+v('currency')+' '+money(total)+' total\nPaid '+money(data.paid)+(data.due?' · Due '+money(data.due):v('method')==='Cash'?' · Change '+money(data.change):'')
  $('message').textContent=data.error
  show()
  $('download').disabled=$('png').disabled=!!data.error
 }catch(e){pages=[];canvas.width=canvas.width;$('page').replaceChildren();$('message').textContent=e.message}
}
function reset(sample){
 revision++;loading=false;logo?.close();logo=null;dirty=false
 $('removeLogo').hidden=true;$('logoInfo').textContent='';$('logo').value=''
 const now=new Date()
 const values={date:new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10),business:'',shop:'',buyer:'',contact:'',ref:'',order:'',method:'Cash',discount:0,tax:0,received:'',notes:'',theme:'Classic',font:'Arial',color:'#21523e',currency:'USD',mode:'Percent',paper:'80'}
 if(sample)Object.assign(values,{date:'2026-12-28',business:'Willow Paper Co.',shop:'Market stall 12\nhello@example.com',ref:'RC-1042',buyer:'Sam Lee',discount:10,tax:8,received:30,notes:'Thank you for shopping locally!'})
 for(const [id,val] of Object.entries(values))$(id).value=val
 $('stamp').checked=true;$('page').replaceChildren();box.replaceChildren()
 if(sample){add(['Linen notebook','2','8.50']);add(['Personalization (hours)','0.5','16'])}else add()
 render()
}
$('generator').oninput=e=>{
 if(e.target.id==='page'){show();return}
 dirty=true
 if(e.target.id!=='logo')render()
}
$('sample').onclick=()=>{if(!dirty||confirm('Replace this receipt with the sample?'))reset(true)}
$('clear').onclick=()=>{if(!dirty||confirm('Clear this receipt? Download it first if needed.'))reset(false)}
$('add').onclick=()=>{if(box.children.length>=30)return;dirty=true;add();render();box.lastChild.querySelector('input').focus()}
$('exact').onclick=()=>{dirty=true;$('received').value=(total/100).toFixed(2);render()}
$('removeLogo').onclick=()=>{revision++;loading=false;logo?.close();logo=null;$('removeLogo').hidden=true;$('logoInfo').textContent='';render()}
$('logo').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value='';const id=++revision;loading=true;$('logoInfo').textContent='';render()
 try{
  check(['image/png','image/jpeg'].includes(file.type)&&file.size<=3145728,'Select a PNG or JPG up to 3 MB.')
  const img=await createImageBitmap(file)
  if(id!==revision){img.close();return}
  logo?.close();logo=img;$('removeLogo').hidden=false
 }catch{if(id===revision)$('logoInfo').textContent='Could not read this logo. Select a PNG or JPG up to 3 MB.'}
 finally{if(id===revision){loading=false;render()}}
}
function save(blob,name){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(blob);link.download=name;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
const filename=()=>'receipt-'+v('ref').replace(/[^A-Za-z0-9_-]/g,'-')
$('png').onclick=()=>{
 const name=filename()+'-page-'+(+v('page')+1)+'.png'
 canvas.toBlob(blob=>{if(blob)save(blob,name);else $('message').textContent='PNG export failed. Try fewer items.'})
}
$('download').onclick=async()=>{
 const focused=document.activeElement
 const controls=[...$('generator').querySelectorAll('input,select,button,textarea')].filter(el=>!el.disabled)
 controls.forEach(el=>el.disabled=true)
 try{
  const pdf=await window.PBCode.PDFDocument.create(),c=document.createElement('canvas')
  const append=await window.billingPDF(pdf)
  for(const p of pages)await append(c,()=>{paint(c,p);return [p.w,p.h]})
  save(new Blob([await pdf.save()],{type:'application/pdf'}),filename()+'.pdf')
 }catch{$('message').textContent='PDF export failed. Save the PNG or try fewer items.'}
 finally{controls.forEach(el=>el.disabled=false);if(document.activeElement===document.body)focused?.focus({preventScroll:true})}
}
reset(false)
})()
