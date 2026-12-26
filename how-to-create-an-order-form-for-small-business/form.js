(()=>{
'use strict'
const $=id=>document.getElementById(id),v=id=>$(id).value.trim(),canvas=$('preview')
const fields=['business','shop','ref','date','buyer','contact','due','address','discount','fee','tax','paid','notes']
let size=null,busy=false
function check(ok,msg){if(!ok)throw Error(msg)}
function money(s,name,optional=false){
 if(!s&&optional)return 0
 check(/^\d{1,6}(\.\d{1,2})?$/.test(s),name+' needs a nonnegative amount up to 999999.99, such as 12.50.')
 const [a,b='']=s.split('.')
 return Number(a)*100+Number(b.padEnd(2,'0'))
}
function fmt(n){return Math.floor(n/100).toLocaleString('en-US')+'.'+String(n%100).padStart(2,'0')}
function add(data=['','1','']){
 const el=document.createElement('div');el.className='item'
 el.innerHTML='<div class="summary"><strong></strong><button>Remove</button></div><label>Product / variant<input maxlength="65"></label><div class="pair"><label>Quantity<input inputmode="numeric" maxlength="4"></label><label>Unit price<input inputmode="decimal" maxlength="9"></label></div>'
 el.querySelectorAll('input').forEach((x,i)=>x.value=data[i])
 el.querySelector('button').onclick=()=>{el.remove();render()}
 $('items').append(el)
}
function load(example){
 const d=new Date()
 const data=example?['Willow Goods','orders@example.com','FAIR-042','2026-12-03','Alex Reed','alex@example.com','2026-12-05','Market Hall, stall 8','4.00','0','3.60','15.00','Saturday pickup, 10 am to noon.\nWrap each mug separately.']:[]
 fields.forEach((k,i)=>$(k).value=data[i]||'')
 $('method').selectedIndex=0
 if(example){$('mode').value='filled';$('currency').value='USD'}
 else $('date').value=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
 $('items').replaceChildren()
 if(example){add(['Sage mug, 12 oz','2','18.50']);add(['Oat linen towel','1','12.00'])}
 else add()
 render()
}
function read(){
 const blank=v('mode')==='blank',currency=v('currency'),els=[...$('items').children]
 $('details').hidden=blank;$('blanks').hidden=!blank
 if(blank)$('big').width=0
 $('where').textContent=v('method')==='Pickup'?'Pickup location':'Delivery address'
 $('add').disabled=els.length>=8
 els.forEach((el,i)=>{
  el.querySelector('strong').textContent='Line '+(i+1)
  el.querySelector('button').disabled=els.length===1
  el.querySelector('button').setAttribute('aria-label','Remove line '+(i+1))
 })
 const o={blank,currency,business:v('business'),shop:v('shop')}
 if(blank)return {...o,rows:Array.from({length:+v('count')},()=>[])}
 for(const k of ['ref','date','buyer','contact','due','address','notes','method'])o[k]=v(k)
 check(o.ref&&o.date&&o.buyer,'Enter an order number, order date and customer name, or choose Blank form.')
 check(!o.due||o.due>=o.date,'Due date cannot precede the order date.')
 o.rows=els.map((e,i)=>{
  const [product,q,s]=[...e.querySelectorAll('input')].map(x=>x.value.trim()),line='Line '+(i+1)
  check(product,line+' needs a product name.')
  check(/^\d+$/.test(q)&&+q>0&&+q<=9999,line+' needs a whole quantity from 1 to 9,999.')
  const price=money(s,line+' unit price')
  return [product,+q,price,price*+q]
 })
 const sub=o.rows.reduce((a,r)=>a+r[3],0),discount=money(v('discount'),'Discount',true),fee=money(v('fee'),'Delivery',true),tax=money(v('tax'),'Tax',true),paid=money(v('paid'),'Deposit',true)
 check(discount<=sub,'Discount exceeds the item subtotal.')
 const total=sub-discount+fee+tax
 check(paid<=total,'Deposit exceeds the order total. Check the amounts.')
 o.sums=[sub,discount,fee,tax,total,paid,total-paid]
 return o
}
function paint(o){
 const [w,h]=$('paper').selectedIndex?[595.276,841.89]:[612,792]
 canvas.width=Math.round(w*4);canvas.height=Math.round(h*4)
 const c=canvas.getContext('2d');c.scale(4,4)
 const accent=['#204e3c','#202020','#653951'][$('style').selectedIndex],ink='#202923',muted='#46564f',l=35,r=w-l,mid=w/2
 function rect(x,y,width,height,color){c.fillStyle=color;c.fillRect(x,y,width,height)}
 function rule(x,y,end){rect(x,y,end-x,.65,'#92a29b')}
 function font(sz,b){c.font=(b?'bold ':'')+sz+'px Arial'}
 function text(s,x,y,sz=11,b=false,color=ink,align='left',width=0){
  font(sz,b);c.fillStyle=color;c.textAlign=align
  if(width&&c.measureText(s).width>width)check(c.measureText(s).width<width*1.55,'A field is too wide. Shorten the business line, reference, contact or amount.')
  if(width)c.fillText(s,x,y,width);else c.fillText(s,x,y)
 }
 function lines(s,x,y,width,max,label,sz=11){
  font(sz,false);const result=[]
  for(const part of (s||'').split('\n')){
   let line=''
   for(const word of part.split(/\s+/)){
    if(line&&c.measureText(line+' '+word).width>width){result.push(line);line=''}
    if(line)line+=' '
    for(const ch of word){
     if(c.measureText(line+ch).width>width){result.push(line);line=''}
     line+=ch
    }
   }
   if(line)result.push(line)
  }
  check(result.length<=max,'Shorten '+label+' to fit '+max+' printed lines.')
  result.forEach((s,i)=>text(s,x,y+i*(sz+2),sz))
 }
 rect(0,0,w,h,'white');rect(l,31,r-l,4,accent)
 text(o.business||'__________________',l,63,20,true,accent,'left',r-l-159)
 text('ORDER FORM',r,62,16,true,accent,'right')
 text(o.shop||'',l,81,10,false,muted,'left',r-l-90);text(o.currency,r,81,10,true,muted,'right')
 function field(label,value,x,y,end){
  text(label,x,y,9,true,accent);if(value)text(value,x,y+17,11,false,ink,'left',end-x)
  rule(x,y+22,end)
 }
 field('ORDER NO.',o.ref,l,105,mid-37)
 field('ORDER DATE',o.date,mid-20,105,mid+96)
 field('DUE DATE',o.due,mid+112,105,r)
 field('CUSTOMER',o.buyer,l,146,mid-10);field('EMAIL / PHONE',o.contact,mid+10,146,r)
 field('FULFILLMENT',o.method,l,188,l+105)
 text(o.blank?'PICKUP LOCATION / DELIVERY ADDRESS':o.method==='Pickup'?'PICKUP LOCATION':'DELIVERY ADDRESS',l+120,188,9,true,accent)
 lines(o.address,l+120,204,r-l-120,3,'the address',10)
 rule(l+120,233,r)
 const y=246,qty=r-218,unit=r-112,amount=r-8
 rect(l,y,r-l,24,accent)
 text('PRODUCT / VARIANT',l+8,y+16,9,true,'white')
 for(const [key,x] of [['QTY',qty],['UNIT PRICE',unit],['AMOUNT',amount]])text(key,x,y+16,9,true,'white','right')
 const top=y+24,step=Math.min(o.blank?100:42,(h-270-top)/o.rows.length),end=top+step*o.rows.length
 if(!o.blank&&end<h-304){
  text('PAYMENT REFERENCE',l,h-123,9,true,accent)
  text('COLLECTED / SENT ON',mid+16,h-123,9,true,accent)
  rule(l,h-92,mid-10);rule(mid+16,h-92,r)
 }
 o.rows.forEach(([name,q,price,value],i)=>{
  const yy=top+step*i
  if(!o.blank){
   lines(name,l+8,yy+14,qty-l-52,Math.floor((step-4)/12),'item '+(i+1),10)
   text(q,qty,yy+15,10,true,ink,'right')
   text(fmt(price),unit,yy+15,10,false,ink,'right',86)
   text(fmt(value),amount,yy+15,10,true,ink,'right',88)
  }
  rule(l,yy+step,r)
 })
 if(o.blank)for(const x of [qty-36,qty+10,unit+10])rect(x,top,.55,end-top,'#b4c1ba')
 const bx=r-221
 text('ORDER NOTES',l,end+22,9,true,accent)
 if(o.blank)for(let i=0;i<5;i++)rule(l,end+46+i*22,bx-18)
 else lines(o.notes,l,end+42,bx-l-20,8,'the notes')
 ;['Subtotal','Discount (−)','Shipping / delivery','Tax','Order total','Deposit paid (−)','Balance due'].forEach((key,i)=>{
  const yy=end+22+22*i
  if(i===6)rect(bx,yy-15,o.blank?98:r-bx,23,accent)
  if(i===6&&o.blank)rule(bx+102,yy+6,r)
  const color=i===6?'white':ink
  text(key,bx+6,yy,10,i===4||i===6,color)
  if(!o.blank)text(fmt(o.sums[i]),r-8,yy,11,true,color,'right',108)
  if(i<6)rule(bx,yy+6,r)
 })
 rule(l,h-61,mid+45);rule(mid+72,h-61,r)
 text('Customer confirmation / signature',l,h-46,9,false,muted)
 text('Date',mid+72,h-46,9,false,muted)
 return [w,h]
}
function render(){
 size=null;$('error').textContent=$('totals').textContent=''
 try{
  const o=read();size=paint(o)
  $('totals').textContent=o.blank?'Blank · '+o.rows.length+' writing rows':'Total '+o.currency+' '+fmt(o.sums[4])+'  ·  Balance due '+o.currency+' '+fmt(o.sums[6])
 }catch(err){$('error').textContent=err.message}
 $('size').textContent=v('paper')
 $('screen').hidden=!size;$('pdf').disabled=$('zoom').disabled=!size||busy
}
$('new').onclick=()=>load(false);$('exampleBtn').onclick=()=>load(true)
$('add').onclick=()=>{add();render();$('items').lastElementChild.querySelector('input').focus()}
$('fields').oninput=render
$('zoom').onclick=()=>{
 const b=$('big');b.width=canvas.width;b.height=canvas.height;b.getContext('2d').drawImage(canvas,0,0)
 $('large').showModal()
}
$('close').onclick=()=>$('large').close()
$('large').onclose=()=>{$('big').width=0}
$('pdf').onclick=async()=>{
 if(!size||busy)return
 const [width,height]=size,blank=v('mode')==='blank'
 busy=true;$('fields').inert=true;$('pdf').disabled=true
 try{
  const doc=await window.PBCode.PDFDocument.create()
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png'))
  const img=await doc.embedPng(await blob.arrayBuffer())
  doc.addPage(size).drawImage(img,{x:0,y:0,width,height})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
  a.download=blank?'blank-order-form.pdf':'order-form.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch(e){$('error').textContent='PDF creation failed. Please retry in a current browser.'}
 finally{busy=false;$('fields').inert=false;$('pdf').disabled=!size}
}
load(true)
})()
