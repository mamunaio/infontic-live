(()=>{
'use strict'
const $=id=>document.getElementById(id),val=id=>$(id).value.trim(),root=$('generator')
const {JsBarcode,QR,Papa,PDFDocument}=window.PBCode
const storage='pb-slip-business-v1',keys=['Product','SKU','Quantity','Price']
const samples=[['Garden Mint, 100 g','GM-100','2','6.50'],['Ceramic dish','CD-01','1','12.00']]
let logo=null,job=null,current=0,busy=false,serial=0,csvSerial=0
const show=(id,value)=>$(id).textContent=value
function check(ok,msg){if(!ok)throw Error(msg)}
function today(){
 const d=new Date()
 return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
function add(values=['','','1','']){
 const el=document.createElement('div')
 el.className='item'
 el.innerHTML='<div class="summary"><strong></strong><button>Remove</button></div><label>Product / variant<input maxlength="90"></label><div class="pair"><label>SKU<input maxlength="32"></label><label>Quantity<input type="number" min="1" max="9999"></label></div><label class="money">Unit price ($)<input inputmode="decimal" maxlength="10"></label>'
 el.querySelectorAll('input').forEach((v,i)=>v.value=values[i])
 el.querySelector('button').onclick=()=>{el.remove();render()}
 $('items').append(el)
}
function replace(rows){$('items').replaceChildren();rows.forEach(add)}
function validate([name,sku,q,price],i,withPrice){
 check(name&&name.length<=90&&sku.length<=32,'Item '+i+': enter a product (up to 90 characters) and keep the SKU within 32 characters.')
 check(/^\d+$/.test(q)&&+q>=1&&+q<=9999,'Item '+i+': use a whole quantity from 1 to 9,999.')
 if(withPrice)check(/^\d{1,7}(\.\d{1,2})?$/.test(price),'Item '+i+': enter a USD price such as 6.50 or turn off prices.')
 return [name,sku,+q,withPrice?'$'+Number(price).toFixed(2):'']
}
function order(){
 const gift=$('gift').checked,price=!gift&&$('prices').checked
 $('pricesLabel').hidden=gift
 show('noteLabel',gift?'Gift message':'Packing note')
 const rows=[...$('items').children]
 $('add').disabled=rows.length>=100
 rows.forEach((el,i)=>{
  el.querySelector('.money').hidden=!price
  el.querySelector('strong').textContent='Item '+(i+1)
  el.querySelector('button').setAttribute('aria-label','Remove item '+(i+1))
 })
 check(rows.length,'Add at least one item.')
 const products=rows.map((el,i)=>validate([...el.querySelectorAll('input')].map(v=>v.value.trim()),i+1,price))
 const total=products.reduce((n,r)=>n+r[2],0)
 show('total',products.length+(products.length===1?' line':' lines')+' · '+total+(total===1?' unit':' units'))
 for(const [id,label] of Object.entries({business:'business name',order:'order number',date:'valid order date',customer:'customer name',address:'shipping address'}))check(val(id),'Enter a '+label+'.')
 const thermal=$('paper').selectedIndex===2
 const [w,h]=[[612,792],[210*72/25.4,297*72/25.4],[288,432]][$('paper').selectedIndex]
 const style=val('theme'),minimal=style==='Minimal'
 const accent=val('accent'),rgb=accent.match(/\w\w/g).map(c=>parseInt(c,16))
 const dark=rgb.reduce((n,v,i)=>n+v*[.21,.72,.07][i],0)<145
 return {products,total,w,h,thermal,gift,price,logo,style,accent:minimal?'#111':accent,
 ink:minimal||dark?'white':'black',font:{Sans:'Arial',Serif:'Georgia',Mono:'monospace'}[val('font')],
 title:val('business'),contact:val('contact'),id:val('order'),date:val('date'),customer:val('customer'),
 address:val('address'),note:val('note'),code:val('code')}
}
function prepare(o){
 const {w,h,thermal:t,price,style,code,id}=o
 const m=t?15:34,a=w-2*m,sz=t?9:11,lh=sz+3
 const c=document.createElement('canvas').getContext('2d')
 const font=(size,bold=false)=>(bold?'bold ':'')+size+'px '+o.font
 function wrap(str,width,size=sz,bold=false){
  c.font=font(size,bold)
  const lines=[]
  for(const p of str.split(/\r?\n/)){
   let line=''
   for(const word of p.trim().split(/\s+/)){
    if(line&&c.measureText(line+' '+word).width>width){lines.push(line);line=''}
    if(line)line+=' '
    for(const ch of word){
     if(c.measureText(line+ch).width>width){lines.push(line);line=''}
     line+=ch
    }
   }
   if(line)lines.push(line)
  }
  return lines
 }
 const qr=code==='QR code'||code==='Both',bar=code==='Code 128'||code==='Both'
 const qSize=t?42:55
 if(qr)o.qr=QR.create(id,{errorCorrectionLevel:'M'}).modules
 if(bar){
  check(/^[ -~]+$/.test(id),'Use QR alone for non-ASCII order numbers.')
  const obj={}
  JsBarcode(obj,id,{format:'CODE128',displayValue:false})
  o.bits=obj.encodings.map(x=>x.data).join('')
  o.step=Math.min(7,Math.floor((a-(qr?qSize+8:0))*4/(o.bits.length+24)))
  check(o.step>=3,'Order number too wide for Code 128. Choose QR code or a larger page.')
 }
 const titleSize=t?14:21,logoWidth=o.logo?(t?43:70):0
 const title=wrap(o.title,a-logoWidth,titleSize,true),contact=wrap(o.contact,a-logoWidth,sz)
 const ref=wrap('Order '+id,a-(t?76:106),sz,true)
 const recipient=wrap(o.customer,a,sz,true),addr=wrap(o.address,a)
 const note=wrap(o.note,a-8)
 const headH=Math.max(logoWidth,title.length*(titleSize+3)+contact.length*lh)+9
 const start=m+headH+24+ref.length*lh+(code==='None'?0:qSize+6)+17+(recipient.length+addr.length)*lh+12+21
 const stop=h-m-32-(note.length?note.length*lh+23:0)
 const tick=style==='Checklist'?14:0,amount=price?(t?72:105):0,qty=t?32:50
 const skuW=t?(price?54:74):120
 const skuX=w-m-qty-amount-skuW,qtyX=w-m-amount,productX=m+4+tick
 const pages=[[]]
 let y=start
 for(const [name,sku,n,cost] of o.products){
  const names=wrap(name,skuX-productX-5),skus=wrap(sku||'–',skuW-4)
  const height=Math.max(names.length,skus.length)*lh+10
  check(start+height<=stop,'Too much text for this page. Shorten the address, note or product, or choose A4 / Letter.')
  if(y+height>stop){pages.push([]);y=start}
  pages[pages.length-1].push({names,skus,n,cost,y})
  y+=height
 }
 return {pages,w,h,paint(canvas,index){
  canvas.width=Math.round(w*4);canvas.height=Math.round(h*4)
  const g=canvas.getContext('2d')
  g.scale(4,4)
  function rect(x,y,width,height,color){g.fillStyle=color;g.fillRect(x,y,width,height)}
  function text(str,x,y,size=sz,bold=false,align='left',color='#171d1a'){
   g.textAlign=align;g.textBaseline='top';g.font=font(size,bold);g.fillStyle=color;g.fillText(str,x,y)
  }
  function lines(list,x,y,size=sz,bold=false){
   list.forEach((s,i)=>text(s,x,y+i*(size+3),size,bold))
   return y+list.length*(size+3)
  }
  rect(0,0,w,h,'white')
  if(o.logo){
   const z=Math.min((logoWidth-7)/o.logo.width,(logoWidth-7)/o.logo.height)
   g.drawImage(o.logo,m,m,o.logo.width*z,o.logo.height*z)
  }
  lines(contact,m+logoWidth,lines(title,m+logoWidth,m,titleSize,true))
  let top=m+headH
  rect(m,top,a,18,o.accent)
  text(o.gift?'GIFT PACKING SLIP':'PACKING SLIP',m+5,top+4,10,true,'left',o.ink)
  text((index+1)+' / '+pages.length,w-m-5,top+4,10,true,'right',o.ink)
  top+=24
  text(o.date,w-m,top,sz,false,'right')
  top=lines(ref,m,top,sz,true)
  if(o.bits){
   const x=m+o.step*12/4
   for(let i=0;i<o.bits.length;i++)if(o.bits[i]==='1')rect(Math.round(x*4+i*o.step)/4,top+4,o.step/4,qSize-8,'black')
  }
  if(o.qr){
   const q=o.qr,k=Math.floor(4*qSize/(q.size+8)),x=Math.round((o.bits?w-m-qSize:m)*4)
   for(let j=0;j<q.size;j++)for(let i=0;i<q.size;i++)if(q.data[j*q.size+i])rect((x+(i+4)*k)/4,(Math.round(top*4)+(j+4)*k)/4,k/4,k/4,'black')
  }
  if(code!=='None')top+=qSize+6
  text('SHIP TO',m,top,9,true)
  lines(addr,m,lines(recipient,m,top+17,sz,true))
  const header=start-21
  rect(m,header,a,20,style==='Studio'?'#edf1ef':'#f2f2f2')
  text('Product',m+4,header+5,sz,true);text('SKU',skuX,header+5,sz,true)
  text('Qty',qtyX-4,header+5,sz,true,'right')
  if(price)text('Unit price',w-m-4,header+5,sz,true,'right')
  for(const r of pages[index]){
   rect(m,r.y,a,.5,'#adb4af')
   if(tick)g.strokeRect(m+3,r.y+6,8,8)
   lines(r.names,productX,r.y+5);lines(r.skus,skuX,r.y+5)
   text(String(r.n),qtyX-4,r.y+5,sz,true,'right')
   if(price)text(r.cost,w-m-4,r.y+5,sz,false,'right')
  }
  rect(m,stop+2,a,1,o.accent)
  text('Total units in parcel',m,stop+9,sz,true)
  text(String(o.total),w-m,stop+9,sz,true,'right')
  if(note.length){text(o.gift?'GIFT MESSAGE':'NOTE',m,stop+30,9,true);lines(note,m,stop+46)}
 }}
}
function draw(){
 current=Math.min(current,job.pages.length-1)
 job.paint($('preview'),current)
 show('pages','Page '+(current+1)+' of '+job.pages.length)
 $('pager').hidden=job.pages.length<2
 $('prev').disabled=!current
 $('next').disabled=current===job.pages.length-1
}
function render(){
 job=null;show('error','');show('pages','');show('total','')
 $('pager').hidden=$('screen').hidden=$('pdf').disabled=true
 try{
  job=prepare(order());draw()
  $('screen').hidden=false;$('pdf').disabled=busy
 }catch(e){job=null;show('error',e.message)}
}

function init(sample,duplicate=false){
 serial++;csvSerial++;current=0
 for(const id of ['csv','logo','note','customer','address','order'])$(id).value=''
 for(const id of ['businessMsg','csvMsg'])show(id,'')
 $('date').value=today()
 if(!duplicate){
  for(const el of root.querySelectorAll('select'))el.selectedIndex=0
  $('accent').value='#245542'
  $('prices').checked=$('gift').checked=false
  replace(sample?samples:[['','','1','']])
 }
 if(!sample&&!duplicate&&val('business')==='Fern & Field'&&val('contact')==='hello@example.com'){
  $('business').value=$('contact').value=''
 }
 if(sample){
  logo=null
  for(const [id,v] of Object.entries({business:'Fern & Field',contact:'hello@example.com',customer:'Alex Morgan',address:'123 Sample Lane\nPortland, OR 97205',order:'PB-1048',note:'Thank you for supporting our small shop.'}))$(id).value=v
 }
 render()
}
$('sample').onclick=()=>init(true)
$('blank').onclick=()=>init(false)
$('duplicate').onclick=()=>{init(false,true);$('order').focus()}
$('add').onclick=()=>{add();render();$('items').lastElementChild.querySelector('input').focus()}
$('prev').onclick=()=>{current--;draw()}
$('next').onclick=()=>{current++;draw()}
root.addEventListener('input',e=>{if(e.target.type!=='file')render()})
$('csv').onchange=async e=>{
 const file=e.target.files[0],id=++csvSerial
 if(!file)return
 try{
  check(file.size<=200000,'Use a CSV under 200 KB.')
  const result=Papa.parse(await file.text(),{delimiter:',',skipEmptyLines:'greedy'})
  const [header,...rows]=result.data
  check(!result.errors.length&&rows.length&&rows.length<=100,'Use 1–100 product rows and check CSV quotes.')
  const fields=header.map(s=>s.trim().toLowerCase())
  check(new Set(fields).size===fields.length&&fields.includes('product')&&fields.includes('quantity'),'Use unique headers including Product and Quantity.')
  const input=rows.map((r,i)=>{
   check(r.length===fields.length,'Check the column count on item '+(i+1)+'.')
   const item=keys.map(k=>(r[fields.indexOf(k.toLowerCase())]||'').trim())
   validate(item,i+1,!!item[3])
   return item
  })
  if(id!==csvSerial)return
  replace(input);current=0;render()
  show('csvMsg',rows.length+' rows imported. Check this parcel before printing.')
 }catch(err){if(id===csvSerial)show('csvMsg',err.message+' Current items kept.')}
 finally{e.target.value=''}
}
async function image(src){
 const img=new Image()
 img.src=src;await img.decode()
 return img
}
$('logo').onchange=async e=>{
 const file=e.target.files[0],id=++serial
 if(!file)return
 const url=URL.createObjectURL(file)
 try{
  check(file.size<=2000000&&['image/jpeg','image/png'].includes(file.type),'Choose a PNG or JPG up to 2 MB.')
  const img=await image(url),c=document.createElement('canvas')
  const ratio=Math.min(1,400/Math.max(img.width,img.height))
  c.width=Math.max(1,img.width*ratio);c.height=Math.max(1,img.height*ratio)
  c.getContext('2d').drawImage(img,0,0,c.width,c.height)
  const decoded=await image(c.toDataURL())
  if(id===serial){logo=decoded;show('businessMsg','Logo loaded.');render()}
 }catch(err){if(id===serial)show('businessMsg','Could not load logo. Choose a PNG or JPG up to 2 MB.')}
 finally{URL.revokeObjectURL(url);e.target.value=''}
}
$('removeLogo').onclick=()=>{serial++;logo=null;show('businessMsg','Logo removed from this slip. Save again to update stored details.');render()}
$('remember').onclick=()=>{
 try{
  check(val('business'),'Enter your business name first.')
  localStorage.setItem(storage,JSON.stringify([val('business'),val('contact'),logo?.src||'']))
  show('businessMsg','Business details saved in this browser.')
 }catch{show('businessMsg','Enter a business name and allow local storage to save details.')}
}
$('forget').onclick=()=>{
 try{localStorage.removeItem(storage);show('businessMsg','Saved details cleared. The open slip is unchanged.')}
 catch{show('businessMsg','Local storage is unavailable.')}
}
$('pdf').onclick=async()=>{
 if(!job||busy)return
 const task=job
 busy=true;$('pdf').disabled=true;show('pdf','Preparing PDF…')
 try{
  const doc=await PDFDocument.create(),c=document.createElement('canvas')
  for(let i=0;i<task.pages.length;i++){
   task.paint(c,i)
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
   const img=await doc.embedPng(await blob.arrayBuffer())
   doc.addPage([task.w,task.h]).drawImage(img,{x:0,y:0,width:task.w,height:task.h})
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
  a.download='packing-slip.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{show('error','Could not generate PDF. Try a smaller batch or reload.')}
 finally{busy=false;$('pdf').disabled=!job;show('pdf','Download packing slip PDF')}
}
init(true)
try{
 const saved=JSON.parse(localStorage.getItem(storage))
 if(saved){
  init(false);$('business').value=saved[0];$('contact').value=saved[1];render()
  const id=serial
  if(/^data:image\/png;base64,/.test(saved[2]))image(saved[2]).then(img=>{if(serial===id){logo=img;render()}}).catch(()=>show('businessMsg','Reload your logo.'))
 }
}catch{show('businessMsg','Local settings unavailable. You can still print.')}
})()
