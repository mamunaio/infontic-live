import {getDocument,GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id), status=s=>$('status').textContent=s
let tasks=[],labels=[],sheets=[],W,H,marks
const preview=$('preview')
function lock(v){
 for(const id of ['editor','demo','file','clear'])$(id).disabled=v
}
function clear(){
 for(const task of tasks)task.destroy()
 tasks=[];labels=[];sheets=[]
 $('file').value='';$('editor').hidden=true
 $('orderList').replaceChildren();$('range').replaceChildren(new Option('All labels','all'),new Option('Custom selection & order','custom'));$('sheet').replaceChildren()
 $('summary').textContent=$('positions').textContent='';$('sheetMap').replaceChildren()
 preview.width=1
 for(const id of ['layout','paper','marks','start'])$(id).selectedIndex=0
 status('Choose your label PDFs or try the sample.')
}
async function example(){
 const doc=await window.PBCode.PDFDocument.create()
 for(let i=1;i<=3;i++){
 const p=doc.addPage([288,432])
 p.drawRectangle({x:9,y:9,width:270,height:414,borderWidth:1,borderColor:{type:'RGB',red:0,green:0,blue:0}})
 for(const [text,y,size] of [['SAMPLE 0'+i,375,28],['NOT VALID FOR SHIPPING',346,13],['SHIP TO',272,12],['Studio '+i,240,23],['12'+i+' Example Lane',214,16],['Sample City',194,16],['DEMO   0000   000'+i,42,14]])p.drawText(text,{x:28,y,size})
 for(let x=28;x<260;x+=7)p.drawRectangle({x,y:70,width:(x+i)%5+1,height:72})
 }
 return doc.save()
}
async function load(files){
 clear();lock(true);status('Checking PDF pages…')
 try{
 if(files.length>20||files.reduce((s,f)=>s+f.size,0)>20000000)throw Error('limit')
 const demo=!files.length
 for(let i=0;i<(demo?1:files.length);i++){
 const data=demo?await example():new Uint8Array(await files[i].arrayBuffer())
 const task=getDocument({data,isEvalSupported:false,useWasm:false,useWorkerFetch:false,stopAtErrors:true,maxImageSize:40000000})
 tasks.push(task)
 const doc=await task.promise
 if(labels.length+doc.numPages>20)throw Error('limit')
 for(let n=1;n<=doc.numPages;n++){
 const page=await doc.getPage(n),v=page.getViewport({scale:1})
 const horizontal=v.width>v.height
 if(Math.abs(Math.min(v.width,v.height)-288)>1||Math.abs(Math.max(v.width,v.height)-432)>1)throw Error('size')
 const label={page,included:true,source:(demo?'Sample':files[i].name)+' · p. '+n,rotation:(page.rotate+(horizontal?90:0))%360,id:labels.length+1}
 labels.push(label)
 $('range').add(new Option('Label '+label.id+' · File '+(i+1)+', page '+n,label.id))
 }
 }
 updateOrder();$('editor').hidden=false
 await layout()
 }catch(e){
 clear()
 status(e.message==='size'?'No files loaded. Every page must be 4 × 6 or 6 × 4 inches. Crop larger pages with the converter first.':e.message==='limit'?'Choose up to 20 pages and 20 MB total.':'Cannot read this batch. Choose valid, unlocked PDFs.')
 }finally{lock(false)}
}
function cuts(x,y,segment){
 if(!marks)return
 for(const a of [-1,1])for(const b of [-1,1]){
 const u=a<0?x:x+288,v=b<0?y:y+432
 segment(u+2*a,v,u+11*a,v);segment(u,v+2*b,u,v+11*b)
 }
}
async function raster(label,scale){
 const canvas=document.createElement('canvas')
 canvas.width=288*scale;canvas.height=432*scale
 const base=label.page.getViewport({scale:1,rotation:label.rotation})
 const k=Math.min(canvas.width/base.width,canvas.height/base.height)
 const viewport=label.page.getViewport({scale:k,rotation:label.rotation})
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 await label.page.render({canvasContext:ctx,viewport,transform:[1,0,0,1,(canvas.width-viewport.width)/2,(canvas.height-viewport.height)/2]}).promise
 return canvas
}
function updateOrder(){
 const list=$('orderList')
 list.replaceChildren()
 for(const label of labels){
  const row=document.createElement('div')
  const name=document.createElement('span')
  name.textContent=label.id+' · '+label.source
  const toggle=document.createElement('input')
  toggle.type='checkbox';toggle.checked=label.included
  toggle.setAttribute('aria-label','Include label '+label.id)
  toggle.onchange=()=>{label.included=toggle.checked;layout()}
  row.append(toggle,name)
  for(const delta of [-1,1]){
   const btn=document.createElement('button')
   btn.textContent=delta<0?'↑':'↓'
   btn.setAttribute('aria-label','Move label '+label.id+(delta<0?' up':' down'))
   const index=labels.indexOf(label),dest=index+delta
   btn.disabled=dest<0||dest>=labels.length
   btn.onclick=async()=>{
    labels.splice(index,1);labels.splice(dest,0,label)
    updateOrder();await layout()
    $('orderList').children[dest]?.querySelector('input')?.focus({preventScroll:true})
   }
   row.append(btn)
  }
  list.append(row)
 }
}
$('restore').onclick=()=>{
 labels.sort((a,b)=>a.id-b.id)
 labels.forEach(l=>l.included=true)
 updateOrder();layout()
}
$('reverse').onclick=()=>{labels.reverse();updateOrder();layout()}
function layout(){
 const count=+$('layout').value,mode=$('range').value
 $('custom').hidden=mode!=='custom'
 $('startField').hidden=count!==2
 const offset=count===2&&$('start').value==='right'?1:0
 const selection=mode==='custom'?labels.filter(l=>l.included):labels.filter(l=>mode==='all'||l.id===+mode).sort((a,b)=>a.id-b.id)
 const paper=$('paper').value==='a4'?[210*72/25.4,297*72/25.4]:[612,792]
 ;[W,H]=count===2?paper.reverse():paper
 marks=$('marks').value==='yes'
 sheets=[];$('sheet').replaceChildren();$('sheetMap').replaceChildren()
 if(!selection.length){
  preview.width=1;preview.hidden=true
  $('save').disabled=$('saveSheet').disabled=true
  $('summary').textContent='Select at least one label.'
  $('positions').textContent=''
  status('No labels selected. Check a box or restore the original order.')
  return
 }
 preview.hidden=false
 selection.forEach((label,index)=>{
 const i=index+offset
 if(!index||i%count===0){
 sheets.push([]);$('sheet').add(new Option('Sheet '+sheets.length,sheets.length-1))
 }
 sheets.at(-1).push({label,x:W/2-144+(count===1?0:i%2?162:-162),y:H/2-216})
 })
 if(sheets.length>1)sheets.forEach((items,index)=>{
 const entry=document.createElement('button')
 const spots=count===1?['Empty']:['Empty','Empty']
 for(const {label,x} of items)spots[x>W/2?1:0]='Label '+label.id
 entry.textContent='Sheet '+(index+1)+' · '+spots.join(' / ')
 entry.onclick=async()=>{
 $('sheet').value=String(index)
 await draw()
 entry.focus({preventScroll:true})
 }
 $('sheetMap').append(entry)
 })
 $('summary').textContent='Labels: '+selection.length+' · Sheets: '+sheets.length+' · Scale: 100%'
 return draw()
}

async function draw(){
 lock(true);$('save').disabled=true
 try{
 const current=sheets[+$('sheet').value]
 Array.from($('sheetMap').children).forEach((button,index)=>button.setAttribute('aria-pressed',String(index===+$('sheet').value)))
 preview.width=Math.round(W);preview.height=Math.round(H)
 const ctx=preview.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,W+1,H+1)
 for(const {label,x,y} of current){
 ctx.drawImage(await raster(label,1),x,y)
 cuts(x,y,(a,b,c,d)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()})
 }
 $('positions').textContent=current.map(({label,x})=>(x>W/2?'Right: ':x+288<W/2?'Left: ':'')+'Label '+label.id).join('  /  ')
 status('Check the preview before printing. Save the full batch or just the sheet shown.')
 $('save').disabled=$('saveSheet').disabled=false
 }catch{clear();status('Could not render this file. Try the original carrier PDF.')}
 finally{lock(false)}
}
async function exportSheets(selected){
 if(!selected.length)return
 lock(true)
 try{
 const doc=await window.PBCode.PDFDocument.create()
 for(const [index,items] of selected.entries()){
 status('Building sheet '+(index+1)+' of '+selected.length+'…')
 const page=doc.addPage([W,H])
 for(const {label,x,y} of items){
 const canvas=await raster(label,300/72)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve))
 const image=await doc.embedPng(await blob.arrayBuffer())
 page.drawImage(image,{x,y,width:288,height:432})
 cuts(x,y,(a,b,c,d)=>page.drawLine({start:{x:a,y:b},end:{x:c,y:d},thickness:.5}))
 await image.embed();canvas.width=1
 }
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
 a.download='shipping-'+$('paper').value+(selected===sheets?'-batch':'-sheet-'+(+$('sheet').value+1))+'.pdf';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 status('PDF ready. Match the paper size and print at 100%.')
 }catch{status('Export failed. Try a smaller batch.')}
 finally{lock(false)}
}
$('save').onclick=()=>exportSheets(sheets)
$('saveSheet').onclick=()=>exportSheets([sheets[+$('sheet').value]])
$('sheet').onchange=()=>{if(sheets.length)draw()}
for(const id of ['paper','layout','range','marks','start'])$(id).onchange=layout
$('file').onchange=e=>{if(e.target.files.length)load([...e.target.files])}
$('demo').onclick=()=>load([])
$('clear').onclick=clear
clear()
