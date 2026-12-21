import {archive} from '/how-to-split-shipping-labels-into-separate-4x6-pdfs/archive.js'
import {getDocument, GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id)
const say=s=>$('status').textContent=s
const files=[], rows=[]

let active, sample=false
const canvas=$('before')
const selected=()=>rows.filter(r=>r.include)
const size=r=>r.page.getViewport({scale:1,rotation:r.angle})
const dims=r=>{
  const {width,height}=size(r)
  return [width,height].map(n=>+(n/72).toFixed(3)).join(' × ')+' in'
}
function lock(v){$('batch').disabled=v}
function dispose(list){for(const f of list)f.task.destroy().catch(()=>{})}
function clear(){
  dispose(files.splice(0));rows.length=0;active=null;$('confirm').checked=false;sample=false
  $('queue').replaceChildren();$('caption').textContent='';canvas.width=1
  $('files').value='';$('editor').hidden=true
  $('demo').hidden=$('drop').hidden=false
  say('Start with your own PDFs or try two sample files.')
}
async function examples(){
  const result=[]
  for(const [name,orders] of [['market-A.pdf',[101,0,102]],['market-B.pdf',[103,104,0]]]){
    const doc=await window.PBCode.PDFDocument.create()
    for(const n of orders){
      const p=doc.addPage([288,432])
      if(!n)continue
      const ink={type:'RGB',red:.1,green:.25,blue:.18}
      p.drawRectangle({x:10,y:10,width:268,height:412,borderWidth:2,borderColor:ink})
      for(const [text,y,font] of [['PAPER & BATCH',390,15],['ORDER '+n,330,32],['SAMPLE  /  DO NOT SHIP',303,12],['SHIP TO',245,11],['Studio '+n,217,21],['123 Example Lane',193,15],['Sample City',173,15],['DEMO     00'+n,36,14]])
        p.drawText(text,{x:27,y,size:font,color:ink})
      for(let x=27;x<260;x+=7)p.drawRectangle({x,y:63,width:(x+n)%5+1,height:73,color:ink})
    }
    result.push(new File([await doc.save()],name,{type:'application/pdf'}))
  }
  return result
}
async function add(input,demo=false){
  if($('batch').disabled||(!demo&&!input.length))return
  if(sample&&!demo){say('Clear the sample before adding real orders.');return}
  lock(true);say('Checking the PDFs…')
  const pending=[], additions=[]
  const limit='Use at most 20 files, 50 pages and 30 MB per batch.'
  let message='Could not read this batch. Choose finished, unlocked PDFs.',skipped=0
  try{
    if(demo)input=await examples()
    let bytes=files.reduce((n,f)=>n+f.bytes.length,0)
    for(const source of input){
      if(source.size>30e6){message=limit;throw Error()}
      const data=new Uint8Array(await source.arrayBuffer())
      if([...files,...pending].some(f=>f.bytes.length===data.length&&f.bytes.every((b,i)=>b===data[i]))){skipped++;continue}
      bytes+=data.length
      if(bytes>30e6||files.length+pending.length>=20){message=limit;throw Error()}
      const doc=await window.PBCode.PDFDocument.load(data,{updateMetadata:false})
      if(!doc.getPageCount()||doc.isEncrypted)throw Error()
      if(doc.getForm().getFields().length){message='This file has form fields. Use a finished, flat shipping PDF.';throw Error()}
      if(rows.length+additions.length+doc.getPageCount()>50){message=limit;throw Error()}
      const task=getDocument({data:data.slice(),isEvalSupported:false,useWasm:false,useWorkerFetch:false,stopAtErrors:true,maxImageSize:40000000})
      const file={name:source.name,task,doc,bytes:data}
      pending.push(file)
      const pdf=await task.promise
      if(pdf.numPages!==doc.getPageCount())throw Error()
      for(let i=0;i<pdf.numPages;i++){
        const page=await pdf.getPage(i+1)
        const r={file,page,i,angle:page.rotate,include:false}
        const {width,height}=size(r)
        if(!Number.isFinite(width+height)||Math.min(width,height)<1||Math.max(width,height)>14400)throw Error()
        say('Scanning '+source.name+' · Page '+(i+1)+' of '+pdf.numPages)
        await scan(r)
        additions.push(r)
      }
    }
  }catch{
    dispose(pending);say(message+' No new files were added.');lock(false);return
  }
  files.push(...pending);rows.push(...additions)
  if(additions.length){
    sample=demo;active=additions[0];$('demo').hidden=true;$('drop').hidden=sample;$('editor').hidden=false
    confirmBox.checked=false;await preview()
    if(sample)say('Sample batch · Clear all to load your own files.')
  }
  lock(false)
  if(skipped)say('Skipped '+skipped+' identical file(s). Different PDFs can still contain duplicate tracking IDs.')
}

async function scan(r){
  const view=size(r),viewport=r.page.getViewport({scale:1200/Math.max(view.width,view.height)})
  const c=document.createElement('canvas')
  c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height)
  const ctx=c.getContext('2d',{willReadFrequently:true})
  await r.page.render({canvasContext:ctx,viewport,background:'white'}).promise
  const data=ctx.getImageData(0,0,c.width,c.height).data
  let marks=0,dark=0
  for(let i=0;i<data.length;i+=4){
    const v=Math.min(data[i],data[i+1],data[i+2])
    if(v<255)marks++
    if(v<210)dark++
  }
  c.width=1
  r.blank=!marks && !(await r.page.getAnnotations()).length && !(await r.page.getOperatorList()).fnArray.length
  r.include=r.blank
  r.result=r.blank?'Clear blank':dark<view.width*view.height*viewport.scale**2*.002?'Review faint or sparse content':'Content detected'
  r.page.cleanup()
}
const confirmBox=$('confirm')
function update(){
  confirmBox.checked=false
  render()
  say(sample?'Sample batch · Clear all to use your files.':'')
}
function controls(){
  const invalid=files.some(f=>!rows.some(r=>r.file===f&&!r.include))
  const n=selected().length
  $('summary').textContent=rows.length+' pages · '+n+' to remove · '+(rows.length-n)+' to keep'
  $('notice').textContent=invalid?'Keep at least one page in each PDF.':!n?'No pages selected for removal. Check the list to select manually.':selected().some(r=>!r.blank)?'Your selection includes possible content. Double-check those pages.':'Check the selected blanks before downloading.'
  confirmBox.disabled=invalid||!n
  $('download').disabled=$('zip').disabled=confirmBox.disabled||!confirmBox.checked
}
confirmBox.onchange=controls
function render(){
  controls()
  $('prev').disabled=active===rows[0]
  $('next').disabled=active===rows.at(-1)
  $('caption').textContent=active.file.name+' · Page '+(active.i+1)+' · '+dims(active)
  $('hint').textContent=active.result+(active.include?' · Will remove':' · Will keep')
  $('toggle').textContent=active.include?'Keep this page':'Remove this page'
  $('queue').replaceChildren(...rows.map((r,i)=>{
    const li=document.createElement('li'),check=document.createElement('input')
    const label=r.file.name+' · p. '+(r.i+1)
    check.type='checkbox';check.checked=r.include;check.setAttribute('aria-label','Remove '+label)
    check.onchange=()=>{
      r.include=check.checked;update();$('queue').children[i].querySelector('input').focus({preventScroll:true})
    }
    const show=document.createElement('button')
    show.type='button';show.className='pick';show.textContent=label
    show.setAttribute('aria-pressed',String(r===active));show.onclick=()=>openPage(r)
    const meta=document.createElement('small')
    meta.textContent=(r.include?'Remove · ':'Keep · ')+r.result
    show.append(meta);li.append(check,show);return li
  }))
}
function zoom(v){
  canvas.parentNode.classList.toggle('large',v)
  $('zoom').textContent=v?'Fit page':'Zoom in'
  canvas.parentNode.scrollTo(0,0)
}
$('zoom').onclick=()=>zoom(!canvas.parentNode.classList.contains('large'))
$('toggle').onclick=()=>{active.include=!active.include;update()}
$('auto').onclick=()=>{rows.forEach(r=>r.include=r.blank);update()}
$('none').onclick=()=>{rows.forEach(r=>r.include=false);update()}

async function preview(){
  lock(true);zoom(false);say(sample?'Sample batch · Clear all to use your files.':'')
  try{
    const view=active.page.getViewport({scale:1})
    const viewport=active.page.getViewport({scale:1024/Math.max(view.width,view.height)})
    canvas.hidden=false;canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
    await active.page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    active.page.cleanup()
  }catch{canvas.width=1;canvas.hidden=true;say('Unable to preview this page. Verify it in your PDF reader.')}
  finally{render();lock(false)}
}
async function openPage(r){
  active=r

  await preview()
  const list=$('queue'),li=list.children[rows.indexOf(r)]
  if(li.offsetTop<list.scrollTop||li.offsetTop+li.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=li.offsetTop
}
$('prev').onclick=()=>openPage(rows[rows.indexOf(active)-1])
$('next').onclick=()=>openPage(rows[rows.indexOf(active)+1])
async function build(group){
  const out=await window.PBCode.PDFDocument.create()
  for(const file of group){
    const list=rows.filter(r=>r.file===file&&!r.include)
    const pages=await out.copyPages(file.doc,list.map(r=>r.i))
    pages.forEach(p=>out.addPage(p))
  }
  return out.save()
}
async function save(zip){
  lock(true);say('Preparing retained pages…')
  try{
    let blob
    if(zip){
      const parts=[]
      for(const [i,file] of files.entries()){
        const stem=file.name.replace(/\.pdf$/i,'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,60)
        parts.push({name:String(i+1).padStart(2,'0')+'-'+stem+'-clean.pdf',bytes:await build([file])})
      }
      blob=archive(parts)
    }else blob=new Blob([await build(files)],{type:'application/pdf'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob);a.download='clean-shipping-labels.'+(zip?'zip':'pdf')
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    say('Saved '+(rows.length-selected().length)+' pages. Reopen the download and check your orders.')
  }catch{say('Export failed. Try a smaller batch of finished shipping PDFs.')}
  finally{lock(false)}
}
$('download').onclick=()=>save(false)
$('zip').onclick=()=>save(true)
$('files').onchange=e=>{const input=[...e.target.files];e.target.value='';add(input)}
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])}
$('clear').onclick=clear
$('demo').onclick=()=>add([],true)
clear();lock(false)
