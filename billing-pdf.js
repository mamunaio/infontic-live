// Rows per page. Later pages repeat the header, and the last page keeps room for the summary.
window.billingPages=function(count,last,full){
 const groups=[]
 let start=0
 while(count-start>last){
  const open=count-start,size=Math.min(full,Math.max(open-last,Math.ceil(open/2)))
  groups.push([start,start+size]);start+=size
 }
 groups.push([start,count])
 return groups
}
// Paint artwork once, then draw selectable text on top in PDF points.
// Leave scripts requiring shaping (including Bengali) to the browser renderer.
window.billingPDF=async function(doc){
 const fonts={}
 for(const family of ['Helvetica','Times','Courier']){
  for(const weight of ['','-Bold']){
   const name=family==='Times'&&!weight?'Times-Roman':family+weight
   fonts[family+weight]=await doc.embedFont(name)
  }
 }
 const supported=new Set(fonts.Helvetica.getCharacterSet())
 return async function addPage(canvas,render){
  const ctx=canvas.getContext('2d'),runs=[]
  const original=ctx.fillText
  ctx.fillText=function(value,x,y){
   const text=String(value)
   if(!text||Array.from(text).some(c=>!supported.has(c.codePointAt(0)))){
    original.call(ctx,text,x,y)
    return
   }
   const family=ctx.font.includes('Courier')?'Courier':ctx.font.includes('Georgia')?'Times':'Helvetica'
   const font=fonts[family+(/\bbold\b|^700 /.test(ctx.font)?'-Bold':'')]
   const requested=parseFloat(ctx.font.match(/[\d.]+px/)[0])
   const width=ctx.measureText(text).width
   const size=Math.min(requested,width/font.widthOfTextAtSize(text,1))
   const offset=font.widthOfTextAtSize(text,size)*({right:1,center:.5}[ctx.textAlign]||0)
   const [red,green,blue]=ctx.fillStyle.match(/[0-9a-f]{2}/gi).map(c=>parseInt(c,16)/255)
   runs.push({text,x:x-offset,y,font,size,color:{type:'RGB',red,green,blue}})
  }
  let dimensions
  try{dimensions=render()}finally{delete ctx.fillText}
  const [width,height]=dimensions
  const image=await new Promise(done=>canvas.toBlob(done,'image/png'))
  const page=doc.addPage(dimensions)
  page.drawImage(await doc.embedPng(await image.arrayBuffer()),{x:0,y:0,width,height})
  for(const {text,y,...style} of runs)page.drawText(text,{...style,y:height-y})
 }
}
