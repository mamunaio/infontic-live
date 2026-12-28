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
 for(const [id,label] of Object.entries({business:'business name',order:'order number',date:'valid order date',customer:'customer name',address:'shipping address'}))check(val(id),'Enter '+(id==='order'?'an ':'a ')+label+'.')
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
const prepare=window.PBPackingLayout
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
