import {archive} from '/how-to-split-shipping-labels-into-separate-4x6-pdfs/archive.js'
import {getDocument,GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id)
const say=text=>$('status').textContent=text
const size=n=>n.toLocaleString('en-US')+' B'
const saved=(a,b)=>size(a-b)+' ('+((a-b)*100/a).toFixed(1)+'%)'
const batch=[]
let active, page=1, sample=false
const PDF=()=>window.PBCode.PDFDocument
function lock(value){$('batch').disabled=value}
function reset(){
  batch.length=0;active=null;sample=false;page=1
  $('queue').replaceChildren();$('files').value='';$('editor').hidden=true
  $('before').width=$('after').width=1
  $('demo').hidden=$('drop').hidden=false
  say('Choose finished label PDFs or try two sample files.')
}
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
async function expand(data,budget){
  const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  const chunks=[]
  try{
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      budget.left-=value.length
      if(budget.left<0)return null
      chunks.push(value)
    }
    return new Uint8Array(await new Blob(chunks).arrayBuffer())
  }finally{await reader.cancel().catch(()=>{})}
}
async function compress(bytes,level){
  const doc=await PDF().load(bytes,{updateMetadata:false,throwOnInvalidObject:true})
  if(doc.isEncrypted||!doc.getPageCount()||doc.getForm().getFields().length)throw Error('Use finished PDFs without passwords or form fields.')
  const ctx=doc.context,budget={left:24000000}
  const entries=ctx.enumerateIndirectObjects()
  const value=(dict,name)=>dict.entries().find(([k])=>k.toString()==='/'+name)?.[1]
  let best=bytes
  for(let pass=0;pass<=level;pass++){
    let changed=pass===0
    if(pass)for(const [ref,obj] of entries){
      if(!obj.dict||!obj.getContents||!obj.contents)continue
      const d=obj.dict,filter=value(d,'Filter')?.toString()
      if(value(d,'F')||value(d,'DecodeParms')||value(d,'Type')?.toString()==='/XRef')continue
      if(pass===1?filter!==undefined:filter!=='/FlateDecode')continue
      const raw=obj.getContents()
      if(raw.length<64)continue
      let data=raw
      if(pass===2){
        if(budget.left<=0||!window.DecompressionStream)continue
        try{data=await expand(raw,budget)}catch{continue}
        if(!data)continue
      }
      const packed=ctx.flateStream(data)
      if(packed.getContents().length+(pass===1?24:0)>=raw.length)continue
      for(const [key,val] of d.entries())if(!['/Length','/Filter'].includes(key.toString()))packed.dict.set(key,val)
      ctx.assign(ref,packed);changed=true
    }
    if(changed){
      const out=await doc.save({useObjectStreams:true,addDefaultPage:false,updateFieldAppearances:false})
      if(out.length<best.length)best=out
    }
  }
  return best
}
function load(bytes){
  return getDocument({data:bytes.slice(),isEvalSupported:false,useWasm:false,useWorkerFetch:false,stopAtErrors:true,maxImageSize:40000000})
}
async function draw(doc,i,c,limit){
  const pg=await doc.getPage(i),base=pg.getViewport({scale:1})
  if(!Number.isFinite(base.width+base.height)||Math.min(base.width,base.height)<1||Math.max(base.width,base.height)>14400)throw Error()
  const viewport=pg.getViewport({scale:limit/Math.max(base.width,base.height)})
  c.width=Math.ceil(viewport.width);c.height=Math.ceil(viewport.height)
  const ctx=c.getContext('2d',{willReadFrequently:true})
  await pg.render({canvasContext:ctx,viewport}).promise
  pg.cleanup()
  return {width:base.width,height:base.height,angle:pg.rotate,pixels:ctx.getImageData(0,0,c.width,c.height).data}
}
async function compare(f){
  const a=load(f.src),b=load(f.out)
  try{
    const before=await a.promise,after=await b.promise
    if(before.numPages!==f.count||after.numPages!==f.count)return false
    for(let i=1;i<=f.count;i++){
      say('Comparing '+f.name+' · page '+i+' of '+f.count)
      const x=await draw(before,i,document.createElement('canvas'),1200)
      const y=await draw(after,i,document.createElement('canvas'),1200)
      if(x.width!==y.width||x.height!==y.height||x.angle!==y.angle||!x.pixels.every((v,j)=>v===y.pixels[j]))return false
    }
    return true
  }finally{await Promise.allSettled([a.destroy(),b.destroy()])}
}
async function run(){
  lock(true);$('editor').hidden=true
  try{
    for(const f of batch){
      say('Optimizing '+f.name+'…')
      f.out=await compress(f.src,+$('level').value)
      f.note='Original retained · no smaller file'
      if(f.out!==f.src){
        let ok=false
        try{ok=await compare(f)}catch{}
        if(ok)f.note='Preview check passed'
        else{f.out=f.src;f.note='Original retained · comparison failed'}
      }
    }
    active=batch[0];page=1;$('editor').hidden=false
    await preview()
  }catch{reset();say('Unable to process this batch. Try a smaller, unlocked PDF without form fields.')}
  finally{lock(false)}
}
async function add(input,demo=false){
  if($('batch').disabled||sample||(!demo&&!input.length))return
  lock(true)
  const list=[]
  try{
    if(demo)input=await examples()
    let bytes=batch.reduce((n,f)=>n+f.src.length,0),pages=batch.reduce((n,f)=>n+f.count,0)
    const limit='Maximum 20 files, 30 MB and 50 pages in total.'
    for(const file of input){
      if(file.size>30000000)throw Error(limit)
      const src=new Uint8Array(await file.arrayBuffer())
      if([...batch,...list].some(f=>f.src.length===src.length&&src.every((n,i)=>f.src[i]===n)))continue
      bytes+=src.length
      if(bytes>30000000||batch.length+list.length>=20)throw Error(limit)
      const doc=await PDF().load(src,{updateMetadata:false,throwOnInvalidObject:true})
      const count=doc.getPageCount()
      if(!count||doc.isEncrypted||doc.getForm().getFields().length)throw Error()
      pages+=count
      if(pages>50)throw Error(limit)
      list.push({src,count,name:file.name})
    }
    if(!list.length){say('Identical files skipped.');return}
    batch.push(...list);sample=demo;$('drop').hidden=sample;$('demo').hidden=true
    await run()
  }catch(e){say(e.message.startsWith('Maximum')?e.message:'Choose unlocked, finished PDFs without form fields. No files added.')}
  finally{lock(false)}
}

const panes=[$('before').parentElement,$('after').parentElement]
for(const [i,pane] of panes.entries())pane.onscroll=()=>{
  if(!$('zoom').checked)return
  const other=panes[1-i]
  if(other.scrollLeft!==pane.scrollLeft)other.scrollLeft=pane.scrollLeft
  if(other.scrollTop!==pane.scrollTop)other.scrollTop=pane.scrollTop
}
async function preview(){
  lock(true)
  $('queue').replaceChildren(...batch.map((f,i)=>{
    const li=document.createElement('li'),btn=document.createElement('button')
    btn.className='pick';btn.textContent=f.name+' · '+f.count+' page'+(f.count===1?'':'s')
    btn.setAttribute('aria-pressed',String(f===active))
    for(const line of [size(f.src.length)+' → '+size(f.out.length),'Saved '+saved(f.src.length,f.out.length),f.note]){
      const el=document.createElement('small');el.textContent=line;btn.append(el)
    }
    btn.onclick=async()=>{active=f;page=1;await preview();$('queue').children[i].firstChild.focus({preventScroll:true})}
    li.append(btn);return li
  }))
  const total=k=>batch.reduce((n,f)=>n+f[k].length,0)
  $('summary').textContent='Estimated PDF savings · '+saved(total('src'),total('out'))+' before ZIP overhead'
  $('caption').textContent=active.name+' · Page '+page+' of '+active.count
  $('prev').disabled=page===1;$('next').disabled=page===active.count
  $('original').textContent=size(active.src.length);$('final').textContent=size(active.out.length)
  $('download').textContent=active.out===active.src?'Download original PDF':'Download compressed PDF'
  $('zip').disabled=batch.length<2
  $('zoom').checked=false
  const a=load(active.src),b=load(active.out)
  $('before').width=$('after').width=1
  try{
    const v=await draw(await a.promise,page,$('before'),1600)
    await draw(await b.promise,page,$('after'),1600)
    $('hint').textContent=[v.width,v.height].map(n=>+(n/72).toFixed(3)).join(' × ')+' in · '+active.note
    say((sample?'Sample files · Clear all to load your PDFs. ':'')+batch.filter(f=>f.out!==f.src).length+' of '+batch.length+' files reduced.')
  }catch{$('hint').textContent='Preview unavailable. Inspect the original in a PDF reader.';say('Check the downloaded file before printing.')}
  finally{await Promise.allSettled([a.destroy(),b.destroy()]);lock(false)}
}
function filename(f){
  return String(batch.indexOf(f)+1).padStart(2,'0')+'-'+f.name.replace(/\.pdf$/i,'').replace(/[^a-z0-9_-]/gi,'-').slice(0,60)+(f.src===f.out?'-original':'-compressed')+'.pdf'
}
function download(zip){
  const blob=zip?archive(batch.map(f=>({name:filename(f),bytes:f.out}))):new Blob([active.out],{type:'application/pdf'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=zip?'shipping-labels.zip':filename(active)
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
$('level').onchange=()=>{if(batch.length)run()}
$('prev').onclick=()=>{page--;preview()}
$('next').onclick=()=>{page++;preview()}
$('download').onclick=()=>download(false)
$('zip').onclick=()=>download(true)
$('files').onchange=e=>{const input=[...e.target.files];e.target.value='';add(input)}
$('drop').ondragover=e=>e.preventDefault()
$('drop').ondrop=e=>{e.preventDefault();add([...e.dataTransfer.files])}
$('clear').onclick=reset
$('demo').onclick=()=>add([],true)
reset();lock(false)
