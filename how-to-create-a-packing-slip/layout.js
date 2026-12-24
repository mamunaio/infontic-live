(()=>{
'use strict'
const {JsBarcode,QR}=window.PBCode
function check(ok,msg){if(!ok)throw Error(msg)}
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
window.PBPackingLayout=prepare
})()
