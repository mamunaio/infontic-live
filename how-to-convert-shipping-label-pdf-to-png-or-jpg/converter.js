import {archive} from '/how-to-split-shipping-labels-into-separate-4x6-pdfs/archive.js'
import {getDocument,GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id)
const say=text=>$('status').textContent=text
const PDF=()=>window.PBCode.PDFDocument
async function examples(){
  const files=[]
  for(const [name,orders] of [['parcel-A',[101,102]],['parcel-B',[103]]]){
    const doc=await PDF().create()
    for(const n of orders){
      const p=doc.addPage([288,432])
      p.drawText('PAPER & BATCH',{x:20,y:390,size:14})
      p.drawText('ORDER '+n,{x:20,y:325,size:32})
      p.drawText('Sample only  /  Do not ship',{x:20,y:297,size:14})
      p.drawText('SHIP TO',{x:20,y:247,size:10})
      p.drawText('Studio '+n,{x:20,y:222,size:19})
      p.drawText('123 Example Lane',{x:20,y:201,size:14})
      const code={}
      window.PBCode.JsBarcode(code,'DEMO'+n,{format:'CODE128'})
      const bits=code.encodings[0].data
      const unit=230/bits.length
      const bars=Array.from(bits,(bit,i)=>bit==='1'?((29+i*unit).toFixed(4)+' 63 '+unit.toFixed(4)+' 75 re f'):'').join('\n')
      p.node.addContentStream(doc.context.register(doc.context.stream('q 0 g\n'+bars+'\nQ')))
      p.drawText('DEMO'+n,{x:112,y:42,size:13})
    }
    files.push(new File([await doc.save({useObjectStreams:false})],name+'.pdf',{type:'application/pdf'}))
  }
  return files
}
const files=[], rows=[]
let active, previewBlob, sample=false
const dpi=()=>Number($('dpi').value)
const format=()=>$('format').value
const lock=v=>$('batch').disabled=v
const selected=()=>rows.filter(r=>r.include)
const pad=n=>String(n).padStart(2,'0')
function name(r){
  const stem=r.file.name.replace(/\.pdf$/i,'').replace(/[^a-z0-9_-]/gi,'-').slice(0,60)
  return pad(files.indexOf(r.file)+1)+'-'+stem+'-p'+pad(r.page.pageNumber)+'-'+dpi()+'dpi.'+format()
}
function release(){
  if(previewBlob)URL.revokeObjectURL($('image').src)
  previewBlob=null
  $('image').removeAttribute('src')
}
function dispose(list){for(const f of list)f.task.destroy().catch(()=>{})}
function reset(){
  dispose(files.splice(0));rows.length=0;active=null;sample=false;release()
  $('queue').replaceChildren();$('files').value='';$('editor').hidden=true
  $('demo').hidden=$('drop').hidden=false
  delete $('range').dataset.pending
  $('range').value=''
  say('Choose your PDFs or try the three sample labels.')
}
async function add(input,demo=false){
  if($('batch').disabled||sample||(!demo&&!input.length))return
  lock(true);say('Reading PDFs…')
  const pending=[],added=[]
  let message='Choose finished, unlocked PDF files without forms.'
  const limit='Use at most 20 PDFs, 50 pages and 30 MB in total.'
  try{
    if(demo)input=await examples()
    let total=files.reduce((s,f)=>s+f.bytes.length,0)
    for(const source of input){
      if(source.size>30000000){message=limit;throw Error()}
      const bytes=new Uint8Array(await source.arrayBuffer())
      if([...pending,...files].some(f=>f.bytes.length===bytes.length&&bytes.every((b,i)=>f.bytes[i]===b)))continue
      total+=bytes.length
      if(total>30000000||files.length+pending.length>=20){message=limit;throw Error()}
      const task=getDocument({data:bytes.slice(),isEvalSupported:false,useWasm:false,useWorkerFetch:false,stopAtErrors:true,maxImageSize:40000000})
      const file={name:source.name,bytes,task};pending.push(file)
      const doc=await task.promise
      if(doc.numPages+rows.length+added.length>50){message=limit;throw Error()}
      if(!doc.numPages||await doc.getFieldObjects())throw Error()
      for(let n=1;n<=doc.numPages;n++){
        const page=await doc.getPage(n),base=page.getViewport({scale:1})
        if(!Number.isFinite(base.width+base.height)||Math.min(base.width,base.height)<1)throw Error()
        added.push({page,base,file,include:true})
      }
    }
  }catch{
    dispose(pending);say(message+' No new files added.');lock(false);return
  }
  if(!added.length){say('Identical files skipped.');lock(false);return}
  delete $('range').dataset.pending;files.push(...pending);rows.push(...added);active=added[0];sample=demo
  $('editor').hidden=false;$('demo').hidden=true;$('drop').hidden=sample
  await preview()
}
// Browser encoders can default to 96 DPI. Store the requested print density
// without re-encoding pixel data. PNG uses pixels per meter, JFIF uses DPI.
function withDensity(bytes,res,jpg){
  if(jpg){
    if(bytes[0]!==255||bytes[1]!==216)throw Error()
    if(bytes[2]===255&&bytes[3]===224&&String.fromCharCode(...bytes.slice(6,10))==='JFIF'){
      bytes[13]=1
      const v=new DataView(bytes.buffer)
      v.setUint16(14,res);v.setUint16(16,res)
      return new Blob([bytes],{type:'image/jpeg'})
    }
    const header=Uint8Array.of(255,224,0,16,74,70,73,70,0,1,1,1,res>>8,res&255,res>>8,res&255,0,0)
    return new Blob([bytes.subarray(0,2),header,bytes.subarray(2)],{type:'image/jpeg'})
  }
  const chunk=new Uint8Array(21),view=new DataView(chunk.buffer)
  view.setUint32(0,9);chunk.set([112,72,89,115],4)
  const ppm=Math.round(res/.0254)
  view.setUint32(8,ppm);view.setUint32(12,ppm);chunk[16]=1
  let crc=0xffffffff
  for(const b of chunk.subarray(4,17)){
    crc^=b
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  view.setUint32(17,crc^0xffffffff)
  const parts=[bytes.subarray(0,33),chunk],src=new DataView(bytes.buffer)
  for(let pos=33;pos<bytes.length;){
    const end=pos+12+src.getUint32(pos)
    if(src.getUint32(pos+4)!==0x70485973)parts.push(bytes.subarray(pos,end))
    pos=end
  }
  return new Blob(parts,{type:'image/png'})
}
function dimensions(r){
  const w=Math.round(r.base.width*dpi()/72),h=Math.round(r.base.height*dpi()/72)
  return {w,h,valid:w*h<=36000000&&Math.max(w,h)<=12000}
}
async function encode(r){
  const {w,h,valid}=dimensions(r)
  if(!valid)throw Error()
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  try{
    const viewport=r.page.getViewport({scale:dpi()/72})
    const ctx=canvas.getContext('2d',{alpha:false})
    await r.page.render({canvasContext:ctx,viewport,background:'#fff',transform:[w/viewport.width,0,0,h/viewport.height,0,0]}).promise
    const jpg=format()==='jpg'
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,jpg?'image/jpeg':'image/png',Number($('quality').value)/100))
    if(!blob||blob.type!==(jpg?'image/jpeg':'image/png'))throw Error()
    return withDensity(new Uint8Array(await blob.arrayBuffer()),dpi(),jpg)
  }finally{canvas.width=1;r.page.cleanup()}
}
function update(sync=true){
  if(!sync){
    $('zip').disabled=false
    $('summary').textContent='Press Apply to update the list.'
    return
  }
  const list=selected(),large=list.some(r=>!dimensions(r).valid)
  $('summary').textContent=list.length+' of '+rows.length+' pages selected for ZIP'+(large?' · Lower DPI or uncheck oversized pages.':'')
  $('zip').disabled=!list.length||large
  delete $('range').dataset.pending
  $('range').value=rows.flatMap((r,i)=>r.include?[i+1]:[]).join(', ')
  Array.from($('queue').children).forEach((li,i)=>{li.firstChild.checked=rows[i].include})
}
function render(){
  $('queue').replaceChildren(...rows.map((r,i)=>{
    const li=document.createElement('li'),check=document.createElement('input'),btn=document.createElement('button')
    const label=(i+1)+'. '+r.file.name+' · p. '+r.page.pageNumber
    check.type='checkbox';check.setAttribute('aria-label','Include '+label+' in ZIP')
    check.onchange=()=>{r.include=check.checked;update();say('')}
    btn.className='pick';btn.textContent=label;btn.setAttribute('aria-pressed',String(active===r))
    btn.onclick=()=>openPage(r)
    const meta=document.createElement('small'),{w,h,valid}=dimensions(r)
    meta.textContent=w+' × '+h+' px'+(valid?'':' · Too large')
    btn.append(meta);li.append(check,btn);return li
  }))
  $('prev').disabled=active===rows[0];$('next').disabled=active===rows.at(-1)
  $('caption').textContent=active.file.name+' · Page '+active.page.pageNumber
  $('download').textContent='Download this '+format().toUpperCase()
  update(!$('range').matches('[data-pending]'))
}
async function openPage(r){
  active=r;await preview()
  const li=$('queue').children[rows.indexOf(r)]
  li.lastChild.focus({preventScroll:true})
  if(li.offsetTop<$('queue').scrollTop||li.offsetTop+li.offsetHeight>$('queue').scrollTop+$('queue').clientHeight)$('queue').scrollTop=li.offsetTop
}
async function preview(){
  lock(true);release();render();$('zoom').checked=false
  $('download').disabled=true;$('hint').textContent='';say('Rendering preview…')
  const {w,h,valid}=dimensions(active)
  try{
    if(!valid){say('This page exceeds the image limit. Choose a lower DPI.');return}
    previewBlob=await encode(active)
    $('image').src=URL.createObjectURL(previewBlob);await $('image').decode()
    $('hint').textContent=w+' × '+h+' px · '+dpi()+' DPI · '+Math.ceil(previewBlob.size/1000)+' kB'
    $('download').disabled=false;say(sample?'Sample files · Clear all before adding your orders.':'')
  }catch{release();say('Could not render this page. Try a lower DPI or a different PDF.')}
  finally{lock(false)}
}

function settings(){
  const jpg=format()==='jpg'
  $('qualityBox').hidden=!jpg
  $('percent').textContent=$('quality').value+'%'
  $('notice').textContent='Barcode check · '+(dpi()===150?'150 DPI can lose narrow bars. Try the printer’s native resolution. ':'')+(jpg?'JPG can blur bar edges. Prefer PNG if accepted. ':'PNG keeps rendered pixels lossless. ')+'Inspect the white margins and scan a printed test label.'
}
function refresh(){settings();if(active)preview()}
$('format').onchange=$('dpi').onchange=refresh
$('quality').oninput=settings
$('quality').onchange=refresh
$('all').onclick=()=>{rows.forEach(r=>r.include=true);update();say('')}
$('none').onclick=()=>{rows.forEach(r=>r.include=false);update();say('')}
function applyRange(){
  const nums=new Set()
  for(const part of $('range').value.split(',')){
    const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    const a=Number(m?.[1]),b=Number(m?.[2]??a)
    if(!a||a>b||b>rows.length){say('Use batch numbers from 1 to '+rows.length+' in ascending ranges. Selection unchanged.');return false}
    for(let n=a;n<=b;n++)nums.add(n)
  }
  rows.forEach((r,i)=>r.include=nums.has(i+1));update();say('');return true
}
$('range').oninput=()=>{
  $('range').dataset.pending='true'
  update(false)
}
$('range').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();applyRange()}}
$('apply').onclick=applyRange
$('prev').onclick=()=>openPage(rows[rows.indexOf(active)-1])
$('next').onclick=()=>openPage(rows[rows.indexOf(active)+1])
function save(blob,file){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download=file;a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('download').onclick=()=>{if(previewBlob)save(previewBlob,name(active))}
$('zip').onclick=async()=>{
  if(!applyRange())return
  const list=selected(),parts=[]
  if(!list.length||$('zip').disabled)return
  let total=0
  lock(true)
  try{
    for(const [i,r] of list.entries()){
      say('Preparing image '+(i+1)+' of '+list.length+'…')
      const blob=r===active&&previewBlob?previewBlob:await encode(r)
      total+=blob.size
      if(total>120000000){say('ZIP exceeds 120 MB. Select fewer pages.');return}
      parts.push({name:name(r),bytes:new Uint8Array(await blob.arrayBuffer())})
    }
    save(archive(parts),'shipping-labels-'+dpi()+'dpi-'+format()+'.zip')
    say('Prepared '+parts.length+' images in batch order.')
  }catch{say('Could not export the full batch. Try fewer pages or a lower DPI.')}
  finally{lock(false)}
}
$('files').onchange=e=>{const input=[...e.target.files];e.target.value='';add(input)}
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])}
$('clear').onclick=reset
$('demo').onclick=()=>add([],true)
settings();reset();lock(false)
