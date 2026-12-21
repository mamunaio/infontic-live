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
function dispose(list){for(const f of list)f.task.destroy().catch(()=>{})}
const files=[],rows=[]
let active,sample=false,ready=false
const lock=v=>$('batch').disabled=v
const selected=()=>rows.filter(r=>r.include)
const mm=72/25.4
const presets={thermal:[288,432],metric:[100*mm,150*mm],square:[288,288],small:[216,144],letter:[612,792],a4:[210*mm,297*mm]}
const fmt=n=>Number(n.toFixed(2))
const inches=(w,h)=>fmt(w/72)+' × '+fmt(h/72)+' in'
function reset(){
  dispose(files.splice(0));rows.length=0;active=null;sample=ready=false
  $('queue').replaceChildren();$('files').value='';$('editor').hidden=true
  $('demo').hidden=$('drop').hidden=false
  $('source').width=$('output').width=1
  $('barcode').value=''
  say('Add a PDF or try two sample files.')
}
function config(){
  const custom=$('stock').value==='custom'
  $('custom').hidden=!custom
  const unit=$('unit').value==='mm'?mm:72
  let [w,h]=custom?[+$('width').value*unit,+$('height').value*unit]:presets[$('stock').value]
  if($('swap').checked)[w,h]=[h,w]
  const m=$('margin').valueAsNumber*mm
  if(!Number.isFinite(w+h)||Math.min(w,h)<18||Math.max(w,h)>1728)throw Error('Use dimensions from 0.25 to 24 inches (6.35 to 609.6 mm).')
  if(!Number.isFinite(m)||m<0||Math.min(w,h)-2*m<1)throw Error('Use a non-negative margin smaller than half the shortest side.')
  return {w,h,m,mode:$('mode').value}
}
function plan(r,c){
  const {w,h,m,mode}=c
  const {width:a,height:b}=r.base
  const fit=(x,y)=>Math.min((w-2*m)/x,(h-2*m)/y)
  const turn=r.turn??($('auto').checked&&fit(b,a)>fit(a,b)+1e-8?90:0)
  const [x,y]=turn%180?[b,a]:[a,b]
  const ratio=fit(x,y)
  const k=mode==='actual'?1:mode==='fill'?ratio:Math.min(1,ratio)
  const left=(w-x*k)/2,bottom=(h-y*k)/2
  return {...c,turn,k,left,bottom,ok:ratio>=1-1e-9||mode!=='actual',x:x*k,y:y*k}
}
function queue(){
  $('queue').replaceChildren(...rows.map((r,i)=>{
    const li=document.createElement('li'),box=document.createElement('input'),button=document.createElement('button')
    const label=(i+1)+'. '+r.file.name+' · p. '+r.page.pageNumber
    box.type='checkbox';box.checked=r.include;box.setAttribute('aria-label','Include '+label)
    box.onchange=()=>{r.include=box.checked;update()}
    button.className='pick';button.textContent=label
    button.onclick=()=>show(r)
    button.append(document.createElement('small'));li.append(box,button);return li
  }))
}
function update(){
  const c=$('output'),ctx=c.getContext('2d')
  c.width=1;c.height=1
  $('download').disabled=$('zip').disabled=true
  $('details').textContent=$('measure').textContent=$('warning').textContent=''
  const chosen=selected()
  $('summary').textContent=chosen.length+' of '+rows.length+' pages selected'
  const items=Array.from($('queue').children)
  items.forEach((li,i)=>{
    li.firstChild.checked=rows[i].include
    li.lastChild.setAttribute('aria-pressed',String(rows[i]===active))
    li.lastChild.lastChild.textContent=''
  })
  let cfg
  try{cfg=config()}catch(e){$('warning').textContent=e.message;return}
  const plans=rows.map(r=>plan(r,cfg))
  plans.forEach((p,i)=>items[i].lastChild.lastChild.textContent=inches(rows[i].base.width,rows[i].base.height)+' → '+(p.ok?fmt(100*p.k)+'% · '+p.turn+'°':'Does not fit'))
  const p=plans[rows.indexOf(active)]
  const {w,h,m,x,y,left,bottom,k,turn}=p
  const bad=plans.some((p,i)=>rows[i].include&&!p.ok)
  const reduced=plans.filter((p,i)=>rows[i].include&&p.ok&&p.k<.99999).length
  if(!bad&&chosen.length&&ready)$('download').disabled=$('zip').disabled=false
  $('summary').textContent+=bad?' · Some selected pages do not fit. Use Shrink only or choose larger paper.':' · '+reduced+' reduced'
  $('stockSize').textContent=inches(w,h)+' · '+fmt(w/mm)+' × '+fmt(h/mm)+' mm'
  if(!p.ok){$('warning').textContent='At 100% this page exceeds the printable area. No clipped preview or export is created.';return}
  if(!ready)return
  const s=1080/Math.max(w,h)
  c.width=Math.ceil(w*s);c.height=Math.ceil(h*s)
  ctx.scale(s,s);ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
  ctx.save();ctx.translate(w/2,h/2);ctx.rotate(turn*Math.PI/180)
  const [a,b]=turn%180?[y,x]:[x,y]
  ctx.drawImage($('source'),-a/2,-b/2,a,b);ctx.restore()
  if($('guides').checked){
    ctx.lineWidth=3/s;ctx.setLineDash([10/s,7/s]);ctx.strokeStyle='#af4a18';ctx.strokeRect(m,m,w-2*m,h-2*m)
    ctx.lineDashOffset=10/s;ctx.strokeStyle='#09705d';ctx.strokeRect(left,bottom,x,y)
  }
  $('details').textContent=fmt(k*100)+'% scale · '+inches(x,y)+' on sheet · '+turn+'° clockwise. Space on each side: '+fmt(left/mm)+' mm left/right, '+fmt(bottom/mm)+' mm top/bottom.'
  const width=$('barcode').valueAsNumber
  $('measure').textContent=$('barcode').value===''?'':width>0&&width<=Math.max(active.base.width,active.base.height)/mm?'Estimated barcode width: '+fmt(width*k)+' mm.':'Check the original width in mm.'
  $('warning').textContent=(k<.99999?'Reduction makes the narrowest bars smaller. ':k>1.00001?'Enlarging cannot restore missing detail. ':'Original scale retained. ')+(m===0?'Zero margin assumes your printer can reach the edges. ':'')+'Check white space and scan a test print.'
}
async function show(r){
  lock(true);active=r;ready=false
  const i=rows.indexOf(r)
  $('barcode').value=r.barcode||''
  $('prev').disabled=i===0;$('next').disabled=i===rows.length-1
  $('caption').textContent=r.file.name+' · Page '+r.page.pageNumber+' · '+inches(r.base.width,r.base.height)
  say(sample?'Sample batch · Clear all to add your own labels.':'')
  try{
    const viewport=r.page.getViewport({scale:1200/Math.max(r.base.width,r.base.height)})
    const c=$('source');c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height)
    await r.page.render({viewport,canvasContext:c.getContext('2d'),background:'white'}).promise
    r.page.cleanup();ready=true
  }catch{$('source').width=1;say('Preview failed. Try a finished PDF from the carrier.')}
  finally{update();lock(false)}
  const li=$('queue').children[i],list=$('queue')
  if(li.offsetTop<list.scrollTop||li.offsetTop+li.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=li.offsetTop
}
async function build(list,cfg){
  const out=await PDF().create()
  for(const r of list){
    const p=plan(r,cfg)
    if(!p.ok)throw Error()
    const target=out.addPage([p.w,p.h])
    const src=r.file.source.getPage(r.page.pageNumber-1)
    if(!src.node.Contents())continue
    const [left,bottom,right,top]=r.page.view
    // Convert the viewport's top-left origin to PDF bottom-left coordinates.
    const v=r.page.getViewport({scale:p.k,rotation:(r.page.rotate+p.turn)%360})
    const [a,b,c,d,e,f]=v.transform
    const embedded=await out.embedPage(src,{left,bottom,right,top},[a,-b,c,-d,e,v.height-f])
    target.drawPage(embedded,{x:p.left,y:p.bottom,xScale:1,yScale:1})
    await embedded.embed()
  }
  return out.save()
}
async function save(zip){
  lock(true);say('Preparing your labels…')
  try{
    const cfg=config(),list=selected()
    if(!list.length)return
    let blob
    if(zip){
      const parts=[]
      for(const [i,file] of files.entries()){
        const group=list.filter(r=>r.file===file)
        if(!group.length)continue
        const name=String(i+1).padStart(2,'0')+'-'+file.name.replace(/\.pdf$/i,'').replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,60)+'-resized.pdf'
        parts.push({name,bytes:await build(group,cfg)})
      }
      blob=archive(parts)
    }else blob=new Blob([await build(list,cfg)],{type:'application/pdf'})
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob);link.download='resized-shipping-labels.'+(zip?'zip':'pdf')
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    say('Prepared '+list.length+' pages. Reopen and print at Actual size.')
  }catch{say('Export failed. Try a smaller batch of flattened, unlocked PDFs.')}
  finally{lock(false)}
}
for(const id of ['stock','width','height','margin','mode','swap','guides'])$(id).oninput=update
let lastUnit='in'
$('unit').onchange=()=>{
  const factor=$('unit').value==='mm'?25.4:1/25.4
  if(lastUnit!==$('unit').value)for(const id of ['width','height'])$(id).value=+($(id).value*factor).toFixed(6)
  lastUnit=$('unit').value;update()
}
$('auto').onchange=()=>{rows.forEach(r=>r.turn=null);update()}
$('turn').onclick=()=>{try{active.turn=(plan(active,config()).turn+90)%360;update()}catch{update()}}
$('restore').onclick=()=>{active.turn=null;update()}
$('barcode').oninput=()=>{active.barcode=$('barcode').value;update()}
$('prev').onclick=()=>show(rows[rows.indexOf(active)-1])
$('next').onclick=()=>show(rows[rows.indexOf(active)+1])
for(const id of ['all','none'])$(id).onclick=()=>{rows.forEach(r=>r.include=id==='all');update()}
$('download').onclick=()=>save(false)
$('zip').onclick=()=>save(true)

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
      file.source=await PDF().load(bytes,{updateMetadata:false})
      if(file.source.isEncrypted||file.source.getPageCount()!==doc.numPages)throw Error()
      if(doc.numPages+rows.length+added.length>50){message=limit;throw Error()}
      if(!doc.numPages||await doc.getFieldObjects())throw Error()
      for(let n=1;n<=doc.numPages;n++){
        const page=await doc.getPage(n),base=page.getViewport({scale:1})
        if(!Number.isFinite(base.width+base.height)||Math.min(base.width,base.height)<1)throw Error()
        if((await page.getAnnotations()).some(a=>a.subtype!=='Link')){
          message='Flatten added notes, stamps or form fields before resizing.';throw Error()
        }
        added.push({page,base,file,include:true})
      }
    }
  }catch{
    dispose(pending);say(message+' No new files added.');lock(false);return
  }
  if(!added.length){say('Identical files skipped.');lock(false);return}
  files.push(...pending);rows.push(...added);active=added[0];sample=demo
  $('editor').hidden=false;$('demo').hidden=true;$('drop').hidden=sample
  queue();await show(active)
}
$('files').onchange=e=>{const input=[...e.target.files];e.target.value='';add(input)}
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])}
$('clear').onclick=reset
$('demo').onclick=()=>add([],true)
reset();lock(false)
