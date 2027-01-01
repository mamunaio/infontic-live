(()=>{
'use strict'
const $=id=>document.getElementById(id),v=id=>$(id).value.trim(),put=(id,t)=>$(id).textContent=t
const {PDFDocument,QR}=window.PBCode
let mark=null,revision=0,page=0,doc=null,busy=false
const requireValue=(ok,msg)=>{if(!ok)throw Error(msg)}
function add(a=['','','1','Changed mind','Refund','']){
 const row=document.createElement('div')
 row.className='item'
 row.innerHTML='<div class="summary"><b></b><button>Remove</button></div><label>Product<input maxlength="56"></label><div class="pair"><label>Original SKU<input maxlength="25"></label><label>Return quantity<input type="number" min="1" max="9999" step="1"></label></div><div class="pair"><label>Reason<select><option>Changed mind</option><option>Damaged</option><option>Wrong item</option><option>Too small</option><option>Too large</option><option>Defective</option><option>Other</option></select></label><label>Request<select><option>Refund</option><option>Exchange</option><option>Store credit</option></select></label></div><label>Details or requested replacement<input maxlength="75"></label>'
 row.querySelectorAll('input,select').forEach((el,i)=>el.value=a[i])
 row.querySelector('button').onclick=()=>{row.remove();render()}
 $('items').append(row)
}
function read(){
 const empty=v('mode')==='empty',a4=v('paper')==='A4'
 const rows=[...$('items').children]
 const data=rows.map((r,i)=>{
   r.querySelector('b').textContent='Item '+(i+1)
   r.querySelector('button').disabled=rows.length===1
   return Array.from(r.querySelectorAll('input,select'),el=>el.value.trim())
 })
 $('add').disabled=rows.length>=20
 $('details').hidden=$('lines').hidden=empty
 const color={Botanical:'#175340',Slate:'#253d62','Ink saver':'#181818'}[v('style')]
 let qr=null
 if(!empty){
  for(const [id,label] of Object.entries({business:'business name',address:'return address',order:'order number',date:'order date',customer:'customer name',rid:'return ID'}))
   requireValue(v(id),'Enter the '+label+'.')
  requireValue(/^[A-Za-z0-9._/-]{1,32}$/.test(v('rid')),'Use letters, digits, dots, slashes, hyphens or underscores in the return ID.')
  data.forEach(([name,sku,n,reason,action,details],i)=>{
   const prefix='Item '+(i+1)+' — '
   requireValue(name,prefix+'enter a product.')
   requireValue(/^[1-9]\d{0,3}$/.test(n),prefix+'use a whole quantity from 1 to 9,999.')
   requireValue(details||action!=='Exchange'&&reason!=='Other',prefix+'describe the replacement or reason.')
  })
  if($('qr').checked)qr=QR.create(v('rid'),{errorCorrectionLevel:'M'}).modules
 }
 return {empty,w:a4?595.276:612,h:a4?841.89:792,rows:empty?Array.from({length:4},()=>[]):data,count:empty?1:Math.ceil(data.length/4),color,qr,mark,
 ...Object.fromEntries(['business','address','order','date','customer','contact','rid','notes','style'].map(k=>[k,v(k)]))}
}
function units(rows){
 const n=rows.reduce((s,r)=>s+Number(r[2]),0)
 return n+(n===1?' unit':' units')
}
function draw(canvas,d,p,scale){
 const {w,h,color,empty,qr}=d,m=32,end=w-m,mid=w/2
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 const c=canvas.getContext('2d')
 c.scale(canvas.width/w,canvas.height/h)
 const rect=(x,y,b,l,ink)=>{c.fillStyle=ink;c.fillRect(x,y,b,l)}
 const rule=(y,x=m,b=end-x)=>rect(x,y,b,.65,'#9daaa7')
 const font=(size,b)=>c.font=(b?'bold ':'')+size+'px Arial'
 function text(t,x,y,width,size=11,b=false,ink='#172b28'){
  font(size,b)
  while(size>8.5&&c.measureText(t).width>width)font(size-=.5,b)
  requireValue(c.measureText(t).width<=width+.05,'Shorten “'+t.slice(0,18)+'…” to fit the form.')
  c.fillStyle=ink;c.fillText(t,x,y)
 }
 function block(t,x,y,width,limit,label){
  if(!t){for(let j=0;j<limit;j++)rule(y+3+j*14,x,width);return}
  const out=[]
  font(10,false)
  for(const part of t.split('\n')){
   let line=''
   for(const word of part.trim().split(/\s+/)){
    const next=line?line+' '+word:word
    if(line&&c.measureText(next).width>width){out.push(line);line=word}else line=next
   }
   out.push(line)
  }
  requireValue(out.length<=limit,'Shorten the '+label+' to '+limit+' printed lines.')
  out.forEach((line,i)=>text(line,x,y+i*14,width,10))
 }
 const tag=(a,x,y)=>text(a,x,y,180,9,true,color)
 rect(0,0,w,h,'white')
 const minimal=d.style==='Ink saver'
 rect(m,28,w-64,minimal?1:4,color)
 let x=m
 if(d.mark){
  const f=48/Math.max(d.mark.width,d.mark.height)
  c.drawImage(d.mark,m,48,d.mark.width*f,d.mark.height*f);x+=58
 }
 text(d.business||'Store ______________________',x,57,end-x-95,12,true,color)
 font(24,true);if(d.style==='Botanical')c.font='bold 26px Georgia'
 c.fillStyle=color;c.fillText('Return request',x,87)
 if(qr){
  const k=74/(qr.size+8)
  for(let j=0;j<qr.size;j++)for(let i=0;i<qr.size;i++)if(qr.data[j*qr.size+i])
   rect(end-74+(i+4)*k,35+(j+4)*k,k+.06,k+.06,'#000')
 }
 rule(110)
 const field=(label,value,x,y,width)=>{
   tag(label,x,y)
   if(empty)rule(y+22,x,width);else text(value,x,y+18,width,12,true)
 }
 field('ORDER NUMBER',d.order,m,127,164);field('ORDER DATE',d.date,m+182,127,130);field('RETURN ID',d.rid,m+330,127,end-m-330)
 rule(158);tag('RETURN TO',m,175);block(d.address,m,192,mid-m-12,4,'return address')
 tag('CUSTOMER',mid+8,175)
 if(empty){rule(200,mid+8);tag('EMAIL OR PHONE',mid+8,220);rule(240,mid+8)}
 else {text(d.customer,mid+8,193,end-mid-8,12,true);if(d.contact)block(d.contact,mid+8,211,end-mid-8,2,'customer contact')}
 const tint=minimal?'white':d.style==='Slate'?'#e8edf7':'#e6f0ea'
 rect(m,253,end-m,25,tint);if(minimal){rule(253);rule(278)}
 tag('ITEM / ORIGINAL SKU',m+6,269);tag('QTY',m+209,269);tag('REASON',m+261,269);tag('REQUEST',m+390,269)
 d.rows.slice(p*4,p*4+4).forEach(([name,sku,n,reason,action,details],i)=>{
  const y=278+73*i
  if(empty){
   for(const [dx,b] of [[6,190],[209,36],[261,110],[390,end-m-398]])rule(y+29,m+dx,b)
   text('Details',m+6,y+54,50,9);rule(y+56,m+50,end-m-58)
  }else{
   text(name,m+6,y+20,193,11,true);text(sku?'SKU '+sku:'',m+6,y+36,192,9)
   text(n,m+209,y+20,38,11,true);text(reason,m+261,y+20,116,10)
   text(action,m+390,y+20,end-m-397,11,true,color)
   if(details)text(details,m+6,y+57,end-m-15,10)
  }
  rule(y+73)
 })
 if(empty)text('Request a refund, exchange or store credit if offered. Include the new size or color for exchanges.',m,589,end-m,10)
 else text('Page subtotal   /   '+units(d.rows.slice(p*4,p*4+4)),m,589,end-m,11,true,color)
 tag('RETURN INSTRUCTIONS',m,617);block(d.notes,m,636,end-m,4,'instructions')
 rule(h-85);text('Customer signature _____________________________',m,h-57,285,10)
 text('Date ___________________',mid+42,h-57,200,10)
 text('Request only. This form is not a prepaid shipping label.',m,h-32,385,9,false,color)
 text('Page '+(p+1)+' of '+d.count,end-66,h-32,66,10,true,color)
}
function render(){
 doc=null;$('pdf').disabled=true;$('screen').hidden=$('pager').hidden=true;put('stats','')
 try{
  const d=read();page=Math.min(page,d.count-1)
  const test=document.createElement('canvas')
  for(let i=0;i<d.count;i++)draw(i===page?$('preview'):test,d,i,i===page?1.6:1)
  put('stats',d.empty?'4 write-in rows':d.rows.length+(d.rows.length===1?' line · ':' lines · ')+units(d.rows))
  put('page',(page+1)+' / '+d.count)
  $('prev').disabled=!page;$('next').disabled=page+1>=d.count;$('pager').hidden=d.count===1
  doc=d;$('screen').hidden=false;$('pdf').disabled=busy;put('msg','')
 }catch(e){put('msg',e.message)}
}
function clearLogo(){revision++;mark=null;$('logo').value='';$('removeLogo').hidden=true;put('logoMsg','')}
function load(sample){
 clearLogo();page=0;$('items').replaceChildren()
 const a={business:'Willow & Pine Goods',address:'Returns Department\n100 Sample Lane\nExample City, OR 00000',order:'1048',date:'2026-12-15',rid:'R-1048-A',customer:'Sample Customer',contact:'buyer@example.com',notes:'Place this form inside the parcel. Keep your tracking number until the return is complete.'}
 for(const [key,t] of Object.entries(a))$(key).value=sample?t:''
 for(const id of ['mode','style','paper'])$(id).selectedIndex=0
 $('qr').checked=true
 if(sample){add(['Garden Mint candle','GM-08','1','Damaged','Refund','Glass cracked on arrival.']);add(['Oven mitts (pair)','OM-M','1','Too small','Exchange','Large, same color.'])}else add()
 render()
}
$('blank').onclick=()=>load(false);$('sample').onclick=()=>load(true)
$('newid').onclick=()=>{$('rid').value='R-'+crypto.randomUUID().slice(0,13).toUpperCase();render()}
$('add').onclick=()=>{if($('items').children.length>=20)return;add();page=Math.floor(($('items').children.length-1)/4);render();$('items').lastChild.querySelector('input').focus()}
$('controls').oninput=e=>{if(e.target.id!=='logo')render()}
$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()}
$('removeLogo').onclick=()=>{clearLogo();render()}
$('logo').onchange=async()=>{
 const file=$('logo').files[0],id=++revision
 if(!file)return
 try{
  requireValue(file.size<=5000000&&['image/png','image/jpeg'].includes(file.type),'Choose a PNG or JPEG up to 5 MB.')
  const img=await createImageBitmap(file)
  if(id!==revision){img.close();return}
  const ratio=Math.min(1,420/Math.max(img.width,img.height))
  mark=document.createElement('canvas');mark.width=Math.max(1,img.width*ratio);mark.height=Math.max(1,img.height*ratio)
  mark.getContext('2d').drawImage(img,0,0,mark.width,mark.height);img.close();$('removeLogo').hidden=false;put('logoMsg','Logo added.');render()
 }catch{if(id===revision){clearLogo();put('logoMsg','No logo added. Choose a valid PNG or JPEG up to 5 MB.');render()}}
}
$('pdf').onclick=async()=>{
 if(!doc||busy)return
 const d=doc
 busy=true;$('pdf').disabled=true;put('pdf','Preparing PDF…')
 try{
  const pdf=await PDFDocument.create(),c=document.createElement('canvas')
  for(let i=0;i<d.count;i++){
   draw(c,d,i,3)
   const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
   const img=await pdf.embedPng(await blob.arrayBuffer())
   pdf.addPage([d.w,d.h]).drawImage(img,{x:0,y:0,width:d.w,height:d.h})
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}))
  a.download=d.empty?'return-insert.pdf':'return-request.pdf';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{put('msg','Could not build the PDF. Check your preview and try again.')}
 finally{busy=false;$('pdf').disabled=!doc;put('pdf','Download return form PDF')}
}
load(true)
})()
