import {getDocument, GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id)
const say=s=>$('status').textContent=s
const files=[], rows=[]
let active, dragged, sample=false
const canvas=$('view')
const selected=()=>rows.filter(r=>r.include)
const size=r=>r.page.getViewport({scale:1,rotation:r.angle})
const dims=r=>{
  const {width,height}=size(r)
  return [width,height].map(n=>+(n/72).toFixed(3)).join(' × ')+' in'
}
function lock(v){$('batch').disabled=v}
function dispose(list){for(const f of list)f.task.destroy().catch(()=>{})}
function clear(){
  dispose(files.splice(0));rows.length=0;active=dragged=null;sample=false
  $('queue').replaceChildren();$('caption').textContent='';canvas.width=1
  $('files').value='';$('editor').hidden=true
  $('filename').value='shipping-labels';$('demo').hidden=$('drop').hidden=false
  say('Start with your own PDFs or try two sample files.')
}
async function examples(){
  const result=[]
  for(const [name,orders] of [['market-A.pdf',[104,0]],['market-B.pdf',[102,103]]]){
    const doc=await window.PBCode.PDFDocument.create()
    for(const n of orders){
      const p=doc.addPage(n?[288,432]:[612,792])
      if(!n){
        p.drawText('RECEIPT  /  ORDER 104',{x:52,y:680,size:32})
        p.drawText('Sample only. Exclude this page from your label run.',{x:52,y:620,size:18})
        continue
      }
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
        const r={file,page,i,angle:page.rotate,include:true,order:rows.length+additions.length}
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
    render();await preview()
    if(sample)say('Sample batch · Clear all to load your own files.')
  }
  lock(false)
  if(skipped)say('Skipped '+skipped+' identical file(s). Different PDFs can still contain duplicate tracking IDs.')
}
function move(r,index){
  if(index<0||index>=rows.length||!r)return
  rows.splice(rows.indexOf(r),1);rows.splice(index,0,r);active=r
  render();preview().then(()=>$('queue').children[index]?.querySelector('.pick').focus())
}
function button(text,label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=text
  b.setAttribute('aria-label',label);b.onclick=fn;return b
}
function render(){
  const chosen=selected(),position=rows.indexOf(active)
  $('download').disabled=!chosen.length
  $('prev').disabled=position===0;$('next').disabled=position===rows.length-1
  $('summary').textContent=files.length+' PDF'+(files.length===1?'':'s')+' · '+chosen.length+' of '+rows.length+' pages selected'
  const sizes=new Set(chosen.map(dims))
  $('notice').textContent=sizes.size>1?'Mixed sizes or orientations. Check for receipts. Each page keeps its own dimensions.':chosen.length?'Output: '+dims(chosen[0])+' per page':'Select at least one page.'
  $('notice').classList.toggle('warn',sizes.size>1)
  $('caption').textContent=active.file.name+' · p. '+(active.i+1)+' · '+dims(active)+' · '+active.angle+'°'
  $('queue').replaceChildren(...rows.map((r,i)=>{
    const li=document.createElement('li'),check=document.createElement('input')
    const label=r.file.name+' · p. '+(r.i+1),num=chosen.indexOf(r)+1
    check.type='checkbox';check.checked=r.include;check.setAttribute('aria-label','Include '+label)
    check.onchange=()=>{r.include=check.checked;render();$('queue').children[i].querySelector('input').focus()}
    const show=button((num?'#'+num:'Skip')+'  '+label,'Preview '+label,()=>{active=r;render();preview()})
    show.className='pick';show.setAttribute('aria-pressed',String(r===active))
    const meta=document.createElement('small');meta.textContent=dims(r);show.append(meta)
    const up=button('↑','Move up '+label,()=>move(r,i-1)),down=button('↓','Move down '+label,()=>move(r,i+1))
    up.disabled=!i;down.disabled=i===rows.length-1
    li.draggable=true
    li.ondragstart=e=>{if($('batch').disabled){e.preventDefault();return}dragged=r;e.dataTransfer.setData('text/plain','Move page')}
    li.ondragend=()=>dragged=null
    li.ondragover=e=>{if(dragged)e.preventDefault()}
    li.ondrop=e=>{e.preventDefault();if(dragged&&!$('batch').disabled)move(dragged,i);dragged=null}
    li.append(check,show,up,down);return li
  }))
}
async function preview(){
  lock(true);say('')
  try{
    const {width,height}=size(active)
    const viewport=active.page.getViewport({scale:960/Math.max(width,height),rotation:active.angle})
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
    await active.page.render({canvasContext:canvas.getContext('2d'),viewport}).promise
    active.page.cleanup()
  }catch{canvas.width=1;say('Preview unavailable. Check the source PDF before including this page.')}
  finally{lock(false)}
}
$('download').onclick=async()=>{
  const list=selected()
  if(!list.length)return
  lock(true);say('Combining selected pages…')
  try{
    const out=await window.PBCode.PDFDocument.create(),copies=new Map()
    for(const file of files){
      const group=list.filter(r=>r.file===file)
      if(!group.length)continue
      const pages=await out.copyPages(file.doc,group.map(r=>r.i))
      group.forEach((r,i)=>copies.set(r,pages[i]))
    }
    for(const r of list){
      const page=copies.get(r)
      if(r.angle!==r.page.rotate)page.setRotation({type:'degrees',angle:r.angle})
      out.addPage(page)
    }
    const blob=new Blob([await out.save()],{type:'application/pdf'})
    const a=document.createElement('a')
    a.download=($('filename').value.trim().replace(/\.pdf$/i,'').replace(/[\\/:*?"<>|]/g,'-')||'shipping-labels')+'.pdf'
    a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    say('Created '+list.length+' page'+(list.length===1?'':'s')+'. Check the saved PDF against your packing list.')
  }catch{say('Unable to combine these pages. Try a smaller batch of finished PDFs.')}
  finally{lock(false)}
}
$('files').onchange=e=>{const input=[...e.target.files];e.target.value='';add(input)}
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])}
$('clear').onclick=clear
$('demo').onclick=()=>add([],true)
$('restore').onclick=()=>{rows.sort((a,b)=>a.order-b.order);render()}
for(const id of ['all','none'])$(id).onclick=()=>{rows.forEach(r=>r.include=id==='all');render()}
for(const [id,delta] of [['next',1],['prev',-1]])$(id).onclick=()=>{
  active=rows[rows.indexOf(active)+delta];render();preview()
  $('queue').children[rows.indexOf(active)].scrollIntoView({block:'nearest'})
}
$('rotate').onclick=()=>{active.angle=(active.angle+90)%360;render();preview()}
$('filename').onkeydown=e=>{if(e.key==='Enter')$('download').click()}
clear();lock(false)
