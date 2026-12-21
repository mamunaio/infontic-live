import {getDocument,GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
import {archive} from './archive.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id), fields=['x','y','w','h']
const sheet=$('sheet'), out=$('out'), base=document.createElement('canvas')
const say=s=>$('status').textContent=s, lock=v=>$('batch').disabled=v
const tasks=[], pages=[]
let drag=null
const current=()=>pages[+$('page').value], active=()=>current().boxes[current().index]
const inches=n=>+(n/72).toFixed(4)
function grid(p,key){
  const cols=['lr','grid'].includes(key)?2:1,rows=['tb','grid'].includes(key)?2:1
  const w=p.W/cols,h=p.H/rows
  return Array.from({length:rows*cols},(_,i)=>({x:i%cols*w,y:Math.floor(i/cols)*h,w,h,angle:0,include:true}))
}
function setLayout(p,key){
  p.key=key;p.index=0;p.boxes=grid(p,key)
}
function clear(){
  for(const t of tasks.splice(0)) t.destroy().catch(()=>{})
  pages.length=0;drag=null
  $('list').replaceChildren();$('page').replaceChildren();$('files').value=''
  $('workspace').hidden=true;$('fit').selectedIndex=0;$('pages').open=false
  sheet.width=base.width=1;out.getContext('2d').clearRect(0,0,out.width,out.height)
  say('Choose PDFs or open the sample.')
}
async function example(){
  const doc=await window.PBCode.PDFDocument.create()
  for(const [w,h,n] of [[792,612,2],[612,792,4]]){
    const page=doc.addPage([w,h]), s=n===2?1:.84
    for(let i=0;i<n;i++){
      const x=w/4+(i%2)*w/2-144*s,top=h-(Math.floor(i/2)+.5)*h/(n/2)+216*s
      const black={type:'RGB',red:.1,green:.22,blue:.18}
      page.drawRectangle({x:x+5*s,y:top-427*s,width:278*s,height:422*s,borderWidth:2,borderColor:black})
      for(const [str,y,size] of [['PAPER & BATCH',37,18],['SAMPLE  /  DO NOT SHIP',61,11],['SHIP TO',127,11],['Studio '+(n===2?'A':'B')+(i+1),164,30],['123 Example Lane',194,16],['Sample City',217,16],['DEMO  00'+(i+1),398,15]])
        page.drawText(str,{x:x+22*s,y:top-y*s,size:size*s,color:black})
      for(let j=23;j<260;j+=7)page.drawRectangle({x:x+j*s,y:top-367*s,width:(j%5+1)*s,height:80*s})
    }
  }
  return doc.save()
}
async function load(files){
  clear(); lock(true);say('Opening pages…')
  try {
    if(files && (files.length>20 || files.reduce((a,f)=>a+f.size,0)>30e6))throw Error('limit')
    for(const [index,f] of (files||[null]).entries()){
      const data=f?new Uint8Array(await f.arrayBuffer()):await example()
      const task=getDocument({data,stopAtErrors:true,isEvalSupported:false,useWasm:false,useWorkerFetch:false,maxImageSize:40000000})
      tasks.push(task)
      const doc=await task.promise
      if(pages.length+doc.numPages>20)throw Error('limit')
      for(let i=1;i<=doc.numPages;i++){
        const page=await doc.getPage(i),{width:W,height:H}=page.getViewport({scale:1})
        if(!Number.isFinite(W+H)||Math.min(W,H)<72||Math.max(W,H)>7200)throw Error('size')
        const name=(index+1)+'. '+(f?f.name:'Sample.pdf')+' · p. '+i
        const check=document.createElement('input');check.type='checkbox';check.checked=true
        const label=document.createElement('label');label.append(check,' '+name);$('list').append(label)
        check.onchange=sync
        const p={page,W,H,name,check,num:pages.length+1}
        setLayout(p,!f&&i===2?'grid':W>H?'lr':'tb')
        $('page').add(new Option(name,pages.length));pages.push(p)
      }
    }
    $('workspace').hidden=false;await render()
  } catch(e){
    clear();say(e.message==='limit'?'Choose at most 20 pages and 30 MB total.':'Cannot open this batch. Choose readable, unlocked PDFs with pages between 1 and 100 inches.')
  } finally {lock(false)}
}
async function render(){
  lock(true);drag=null
  try{
    const p=current(),view=p.page.getViewport({scale:1350/Math.max(p.W,p.H)})
    sheet.width=base.width=Math.ceil(view.width);sheet.height=base.height=Math.ceil(view.height)
    await p.page.render({canvasContext:base.getContext('2d'),viewport:view}).promise
    $('dims').textContent=inches(p.W)+' × '+inches(p.H)+' in'
    sync();say('Review all crops and check barcode edges before downloading.')
  } catch {clear();say('Unable to render this page. Try a different PDF.')}
  finally {lock(false)}
}
function paint(){
  const p=current(),ctx=sheet.getContext('2d')
  ctx.drawImage(base,0,0)
  p.boxes.forEach((c,i)=>{
    const x=c.x*sheet.width/p.W,y=c.y*sheet.height/p.H,w=c.w*sheet.width/p.W,h=c.h*sheet.height/p.H
    ctx.fillStyle=!c.include||!p.check.checked?'#2227':i===p.index?'#21805220':'#fff1'
    ctx.fillRect(x,y,w,h)
    ctx.strokeStyle=i===p.index?'#b14519':'#185940';ctx.lineWidth=7;ctx.strokeRect(x+3,y+3,w-6,h-6)
    ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(x+4,y+4,64,64)
    ctx.font='bold 42px sans-serif';ctx.fillStyle='white';ctx.fillText(i+1,x+23,y+51)
  })
}
function factor(c){
  const [w,h]=c.angle%180?[c.h,c.w]:[c.w,c.h]
  return Math.min(288/w,432/h,$('fit').value==='limit'?1:Infinity)
}
// Both preview and export use the same crop center and rotation in displayed PDF points.
function prepare(canvas,c){
  const ctx=canvas.getContext('2d'),s=canvas.width/288*factor(c)
  ctx.save();ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(c.angle*Math.PI/180)
  ctx.beginPath();ctx.rect(-c.w*s/2,-c.h*s/2,c.w*s,c.h*s);ctx.clip()
  ctx.translate(-(c.x+c.w/2)*s,-(c.y+c.h/2)*s)
  return {ctx,s}
}
function preview(){
  const p=current(),c=active(),{ctx,s}=prepare(out,c)
  ctx.drawImage(base,0,0,p.W*s,p.H*s);ctx.restore()
  $('scale').textContent=+(100*factor(c)).toFixed(1)+'% · '+c.angle+'°'
  const overlap=p.boxes.some(b=>b!==c&&b.include&&Math.min(b.x+b.w,c.x+c.w)-Math.max(b.x,c.x)>.1&&Math.min(b.y+b.h,c.y+c.h)-Math.max(b.y,c.y)>.1)
  $('warning').textContent=!p.check.checked||!c.include?'Excluded from export.':overlap?'Overlapping crops. Check for duplicate content.':factor(c)<.999?'This crop will shrink. Trim extra margins or rotate.':factor(c)>1.001?'Enlargement can soften barcodes.':'Original crop size preserved.'
}
function selected(){
  return pages.flatMap(p=>p.boxes.map((c,i)=>({p,c,i})).filter(({c})=>c.include&&p.check.checked))
}
function sync(){
  const p=current(),c=active()
  $('preset').value=p.key;$('include').checked=c.include
  $('slots').replaceChildren(...p.boxes.map((b,i)=>{
    const btn=document.createElement('button');btn.type='button';btn.textContent=(i+1)+(b.include?'':' ×')
    btn.setAttribute('aria-pressed',String(i===p.index));btn.onclick=()=>{p.index=i;sync();$('slots').children[i].focus()}
    return btn
  }))
  fields.forEach(k=>{$(k).value=inches(c[k]);$(k).removeAttribute('aria-invalid')})
  const n=selected().length
  $('count').textContent=n+' label'+(n===1?'':'s')+' selected across '+pages.length+' source page'+(pages.length===1?'':'s')
  $('single').disabled=!c.include||!p.check.checked;$('combined').disabled=$('zip').disabled=!n
  paint();preview();say('')
}
function edit(){
  const p=current(),c=active()
  const left=$('x').valueAsNumber*72,top=$('y').valueAsNumber*72
  for(const k of fields) $(k).removeAttribute('aria-invalid')
  for(const k of fields){
    const input=$(k),value=input.valueAsNumber*72,max=k==='x'?p.W-7.2:k==='y'?p.H-7.2:k==='w'?p.W-left:p.H-top
    if(!Number.isFinite(value)||value<(k==='x'||k==='y'?0:7.2)-.001||value>max+.01){
      input.setAttribute('aria-invalid','true');say('Check '+input.parentElement.firstChild.textContent+'. Maximum here: '+inches(max)+' in. Minimum width and height: 0.1 in. Reset crop to undo.')
      $('single').disabled=$('combined').disabled=$('zip').disabled=true
      return
    }
  }
  for(const k of fields){c[k]=$(k).valueAsNumber*72;$(k).removeAttribute("aria-invalid")}
  paint();preview();say("")
  $("single").disabled=!c.include||!p.check.checked
  $("combined").disabled=$("zip").disabled=!selected().length
}

function point(e){
  const rect=sheet.getBoundingClientRect(),p=current()
  return [Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width))*p.W,Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))*p.H]
}
sheet.onpointerdown=e=>{
  if($('batch').disabled||drag||!e.isPrimary)return
  sheet.setPointerCapture(e.pointerId);drag={id:e.pointerId,start:point(e),original:{...active()}}
}
sheet.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const [a,b]=drag.start,[x,y]=point(e),w=Math.abs(x-a),h=Math.abs(y-b)
  if(w>=7.2&&h>=7.2){
    drag.moved=true
    Object.assign(active(),{x:Math.min(a,x),y:Math.min(b,y),w,h});sync()
  }
}
sheet.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const [x,y]=point(e)
  if(!drag.moved){
    const i=current().boxes.findIndex(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)
    if(i>=0)current().index=i
  }
  drag=null;sync()
}
sheet.onpointercancel=()=>{if(drag){Object.assign(active(),drag.original);drag=null;sync()}}
$('page').onchange=render
$('preset').onchange=()=>{setLayout(current(),$('preset').value);sync()}
$('reset').onclick=()=>{setLayout(current(),current().key);sync()}
$('undo').onclick=()=>{
  const p=current(),c=active()
  Object.assign(c,grid(p,p.key)[p.index],{include:c.include});sync()
}
$('apply').onclick=()=>{
  const p=current();let n=0
  for(const q of pages)if(q!==p&&Math.abs(q.W-p.W)<.01&&Math.abs(q.H-p.H)<.01){
    q.key=p.key;q.index=0;q.boxes=p.boxes.map((c,i)=>({...c,include:q.boxes[i]?.include??true}));n++
  }
  sync();say('Copied to '+n+' other same-size pages. Check the selected labels on each page.')
}
$('rotate').onclick=()=>{active().angle=(active().angle+90)%360;sync()}
$('include').onchange=()=>{active().include=$('include').checked;sync()}
$('fit').onchange=sync
for(const k of fields){
  $(k).step='any';$(k).min=k==='x'||k==='y'?0:.1
  $(k).oninput=edit
}
for(const key of ['all','none'])$(key).onclick=()=>{pages.forEach(p=>p.check.checked=key==='all');sync()}
async function add(doc,{p,c}){
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1800
  const {ctx,s}=prepare(canvas,c)
  const viewport=p.page.getViewport({scale:s})
  await p.page.render({canvasContext:ctx,viewport}).promise
  ctx.restore()
  const blob=await new Promise(resolve=>canvas.toBlob(resolve))
  const image=await doc.embedPng(await blob.arrayBuffer())
  doc.addPage([288,432]).drawImage(image,{x:0,y:0,width:288,height:432})
  await image.embed();canvas.width=1
}
async function download(mode){
  if($('batch').disabled)return
  const list=mode==='single'?[{p:current(),c:active(),i:current().index}]:selected()
  if(!list.length)return
  lock(true)
  try{
    let doc,filename
    const files=[]
    for(const [i,entry] of list.entries()){
      say('Rendering '+(i+1)+' of '+list.length+'…')
      if(!doc||mode==='zip')doc=await window.PBCode.PDFDocument.create()
      await add(doc,entry)
      filename='page-'+String(entry.p.num).padStart(2,'0')+'-label-'+(entry.i+1)+'.pdf'
      if(mode==='zip')files.push({name:filename,bytes:await doc.save()})
    }
    const blob=mode==='zip'?archive(files):new Blob([await doc.save()],{type:'application/pdf'})
    const a=document.createElement('a')
    a.download=mode==='single'?filename:'shipping-labels-4x6.'+(mode==='zip'?'zip':'pdf')
    a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    say('Prepared '+list.length+' label'+(list.length===1?'':'s')+'. Check each address and barcode in the saved file.')
  } catch {say('Export failed. Try fewer pages or a smaller PDF.')}
  finally{lock(false)}
}
for(const key of ['single','combined','zip'])$(key).onclick=()=>download(key)
$('demo').onclick=()=>load(null)
$('files').onchange=e=>{if(e.target.files.length)load([...e.target.files])}
$('clear').onclick=clear
clear();lock(false)
