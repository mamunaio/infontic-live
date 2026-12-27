(()=>{
'use strict'
const $=id=>document.getElementById(id)
const mm=72/25.4
const sizes={'10':[684,297],A7:[522,378],A2:[414,315],DL:[220*mm,110*mm],C6:[162*mm,114*mm]}
const canvas=$('preview'),ctx=canvas.getContext('2d')
let busy=false
function message(text,bad=false){
 $('status').textContent=text
 $('status').classList.toggle('problem',bad)
}
function lines(id){
 const text=$(id).value.trim()
 return ($('upper').checked?text.toUpperCase():text).split(/\r?\n/).map(v=>v.trim()).filter(Boolean)
}
function render(){
 const key=$('size').value
 $('custom').hidden=key!=='custom'
 const [w,h]=sizes[key]||[$('width').valueAsNumber*72,$('height').valueAsNumber*72]
 $('proof').disabled=$('download').disabled=true
 if(!(w>=360&&w<=720&&h>=252&&h<=504&&w>h)){
  canvas.width=600;canvas.height=280;$('measure').textContent=''
  message('Choose a landscape size from 5 to 10 inches wide and 3.5 to 7 inches tall.',true);return
 }
 canvas.width=Math.round(w*4);canvas.height=Math.round(h*4)
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
 ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)
 ctx.fillStyle='#111'
 $('measure').textContent=+(w/72).toFixed(3)+' × '+ +(h/72).toFixed(3)+' in · '+ +(w/mm).toFixed(2)+' × '+ +(h/mm).toFixed(2)+' mm'
 const to=lines('to'),from=lines('from'),pt=Number($('points').value)
 const dx=$('x').valueAsNumber,dy=$('y').valueAsNumber
 if(![dx,dy].every(v=>Number.isFinite(v)&&Math.abs(v)<=20)){message('Enter offsets from −20 to 20 mm.',true);return}
 function block(rows,size,x,y,maxWidth,bottom){
  ctx.font=size+'px "'+$('font').value+'"'
  ctx.textBaseline='alphabetic'
  const width=Math.max(0,...rows.map(line=>{const m=ctx.measureText(line);return Math.max(m.width,m.actualBoundingBoxRight)}))
  const left=x===null?(w-width)/2+dx*mm:x
  const end=y+rows.length*size*1.3
  if(width>maxWidth||left<18||left+width>w-18||end>bottom)return false
  rows.forEach((line,i)=>ctx.fillText(line,left,y+size*(1+i*1.3)))
  return end
 }
 const end=block(from,10,24,21,w-150,93)
 if(!end){message('Return address too large. Shorten it or use fewer lines.',true);return}
 if(!to.length){message('Enter the recipient address or try the sample.');return}
 const top=h*.57-to.length*pt*.65+dy*mm
 const fits=top>=Math.max(84,from.length?end+10:0)&&block(to,pt,null,top,w-36,h-45)
 if(!fits){message('Recipient block does not fit. Reset offsets, shorten the lines or reduce the font.',true);return}
 if(to.length<3){message('Use at least three lines for name, delivery address and city with postal code.',true);return}
 message('Layout fits the preview. Check the printer margins with a test sheet.')
 $('proof').disabled=$('download').disabled=busy
 return {w,h,key}
}
$('generator').addEventListener('input',render)
$('sample').onclick=()=>{
 $('to').value='Maya Chen\n18 Sample St Apt 4B\nBoston MA  02108'
 $('from').value='Cedar Studio\n42 Example Ave\nAustin TX  78701'
 render()
}
$('clear').onclick=()=>{$('from').value=$('to').value='';render();$('to').focus()}
$('center').onclick=()=>{$('x').value=$('y').value='0';render()}
async function download(test){
 if(busy)return
 const layout=render()
 if(!layout)return
 const {w,h,key}=layout
 const [pw,ph]=test?($('paper').value==='A4'?[297*mm,210*mm]:[792,612]):[w,h]
 const x=(pw-w)/2,y=(ph-h)/2
 busy=true;$('proof').disabled=$('download').disabled=true
 try{
  const png=await new Promise(done=>canvas.toBlob(done,'image/png'))
  const pdf=await PBCode.PDFDocument.create()
  const img=await pdf.embedPng(await png.arrayBuffer())
  const page=pdf.addPage([pw,ph])
  page.drawImage(img,{x,y,width:w,height:h})
  if(test){
   const line=(x1,y1,x2,y2)=>page.drawLine({start:{x:x1,y:y1},end:{x:x2,y:y2},thickness:0.8})
   line(x,y,x+w,y);line(x,y+h,x+w,y+h);line(x,y,x,y+h);line(x+w,y,x+w,y+h)
   line(36,32,180,32);for(const edge of [36,180])line(edge,28,edge,36)
   page.drawText('2 inches (50.8 mm) at 100% scale',{x:194,y:28,size:10})
   page.drawText('PAPER & BATCH    /    TEST SHEET    /    '+(w/72).toFixed(3)+' x '+(h/72).toFixed(3)+' in    /    TOP EDGE',{x:36,y:ph-34,size:10})
  }
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}))
  a.download='envelope-'+key+(test?'-test':'')+'.pdf';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{busy=false;render();message('PDF could not be created. Check the page has fully loaded and try again.',true)}
 finally{if(busy){busy=false;render()}}
}
$('download').onclick=()=>download(false)
$('proof').onclick=()=>download(true)
render()
})()
