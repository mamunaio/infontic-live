import {archive} from '/how-to-split-shipping-labels-into-separate-4x6-pdfs/archive.js'
import {getDocument, GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id)
const say=s=>$('status').textContent=s
const files=[], rows=[]
const historyStack=[]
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
  dispose(files.splice(0));rows.length=0;active=null;historyStack.length=0;sample=false
  $('queue').replaceChildren();$('caption').textContent='';canvas.width=1
  $('files').value='';$('editor').hidden=true
  $('after').width=1;$('scope').value='current';$('demo').hidden=$('drop').hidden=false
  say('Start with your own PDFs or try two sample files.')
}
async function examples(){
  const result=[]
  for(const [name,orders] of [['market-A.pdf',[101,102]],['market-B.pdf',[103,104]]]){
    const doc=await window.PBCode.PDFDocument.create()
    for(const n of orders){
      const p=doc.addPage([288,432])
      p.setRotation({type:'degrees',angle:[270,0,90,180][n-101]})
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
        additions.push(r)
      }
    }
  }catch{
    dispose(pending);say(message+' No new files were added.');lock(false);return
  }
  files.push(...pending);rows.push(...additions)
  if(additions.length){
    sample=demo;active=additions[0];$('demo').hidden=true;$('drop').hidden=sample;$('editor').hidden=false
    $('scope').value='current';selectScope();await preview()
    if(sample)say('Sample batch · Clear all to load your own files.')
  }
  lock(false)
  if(skipped)say('Skipped '+skipped+' identical file(s). Different PDFs can still contain duplicate tracking IDs.')
}

const delta=r=>(r.angle-r.page.rotate+360)%360
const turns=['left','right','flip','reset']
function selectScope(){
  rows.forEach(r=>{
    const {width,height}=size(r)
    r.include=({current:r===active,all:true,file:r.file===active.file,wide:width>height,odd:r.i%2===0,even:r.i%2===1,none:false})[$('scope').value]
  })
}
function render(){
  const n=selected().length,changed=rows.filter(delta).length
  $('summary').textContent=n+' selected for rotation · '+changed+' changed · '+rows.length+' pages to save'
  $('prev').disabled=active===rows[0]
  $('next').disabled=active===rows.at(-1)
  turns.forEach(id=>$(id).disabled=!n)
  $('undo').disabled=!historyStack.length
  $('notice').textContent=new Set(rows.map(dims)).size>1?'Mixed page dimensions. Review the print orientation and paper size for each file.':'All output pages: '+dims(active)
  $('caption').textContent=active.file.name+' · Page '+(active.i+1)
  $('hint').textContent=active.include?'This page is selected. Rotation buttons affect every checked page.':'Preview only. Check this page to rotate it.'
  $('original').textContent=dims({...active,angle:active.page.rotate})
  $('final').textContent=dims(active)
  $('queue').replaceChildren(...rows.map((r,i)=>{
    const li=document.createElement('li'),check=document.createElement('input')
    const label=r.file.name+' · p. '+(r.i+1)
    check.type='checkbox';check.checked=r.include;check.setAttribute('aria-label','Rotate '+label)
    check.onchange=()=>{
      r.include=check.checked;$('scope').value='custom'
      render();$('queue').children[i].querySelector('input').focus()
    }
    const show=document.createElement('button')
    show.type='button';show.className='pick';show.textContent=label
    show.setAttribute('aria-pressed',String(r===active));show.onclick=()=>openPage(r)
    const meta=document.createElement('small')
    meta.textContent=dims(r)+' · '+(['Original','Right 90°','180°','Left 90°'][delta(r)/90])
    show.append(meta);li.append(check,show);return li
  }))
  const ctx=$('after').getContext('2d'),angle=delta(active)
  ctx.canvas.width=angle%180?canvas.height:canvas.width
  ctx.canvas.height=angle%180?canvas.width:canvas.height
  ctx.translate(ctx.canvas.width/2,ctx.canvas.height/2);ctx.rotate(angle*Math.PI/180)
  ctx.drawImage(canvas,-canvas.width/2,-canvas.height/2)
}
async function preview(){
  lock(true);say('')
  try{
    const view=active.page.getViewport({scale:1})
    const viewport=active.page.getViewport({scale:1024/Math.max(view.width,view.height)})
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
    await active.page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    active.page.cleanup()
  }catch{canvas.width=1;say('Unable to preview this page. Verify it in your PDF reader.')}
  finally{render();lock(false)}
}
async function openPage(r){
  active=r
  if(['current','file'].includes($('scope').value))selectScope()
  await preview()
  const list=$('queue'),li=list.children[rows.indexOf(r)]
  if(li.offsetTop<list.scrollTop||li.offsetTop+li.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=li.offsetTop
}
$('scope').onchange=()=>{selectScope();render();say('')}
for(const [id,step] of [['left',270],['right',90],['flip',180],['reset',0]]){
  $(id).onclick=()=>{
    const group=selected()
    if(!group.length)return
    historyStack.push(group.map(r=>[r,r.angle]))
    if(historyStack.length>100)historyStack.shift()
    for(const r of group)r.angle=step?(r.angle+step)%360:r.page.rotate
    if($('scope').value==='wide')$('scope').value='custom'
    render();say((sample?'Sample batch · ':'')+'Updated '+group.length+' page'+(group.length===1?'':'s')+'.')
  }
}
$('undo').onclick=()=>{
  for(const [r,angle] of historyStack.pop())r.angle=angle
  render();say('Last change undone.')
}
$('prev').onclick=()=>openPage(rows[rows.indexOf(active)-1])
$('next').onclick=()=>openPage(rows[rows.indexOf(active)+1])
async function build(group){
  const out=await window.PBCode.PDFDocument.create()
  for(const file of group){
    const list=rows.filter(r=>r.file===file)
    const pages=await out.copyPages(file.doc,list.map(r=>r.i))
    pages.forEach((p,i)=>{
      p.setRotation({type:'degrees',angle:list[i].angle})
      out.addPage(p)
    })
  }
  return out.save()
}
async function save(zip){
  lock(true);say('Preparing all pages…')
  try{
    let blob
    if(zip){
      const parts=[]
      for(const [i,file] of files.entries()){
        const stem=file.name.replace(/\.pdf$/i,'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,60)
        parts.push({name:String(i+1).padStart(2,'0')+'-'+stem+'-rotated.pdf',bytes:await build([file])})
      }
      blob=archive(parts)
    }else blob=new Blob([await build(files)],{type:'application/pdf'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob);a.download='rotated-shipping-labels.'+(zip?'zip':'pdf')
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    say('Saved '+rows.length+' pages. Reopen your download to confirm the orientation.')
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
