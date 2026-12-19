import {getDocument,GlobalWorkerOptions} from '/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js'
GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js'
const $=id=>document.getElementById(id),keys=['x','y','w','h'],stage=$('stage'),source=$('source'),out=$('output')
const status=s=>$('status').textContent=s,clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
let task,pages=[],drag,busy=false
const current=()=>pages[+$('page').value]
const full=p=>({x:0,y:0,w:p.W,h:p.H})
function lock(v){
 busy=v
 for(const id of ['demo','file','clear','editor'])$(id).disabled=v
}
function clear(){
 task?.destroy();task=null;pages=[];drag=null
 $('page').replaceChildren();$('editor').hidden=true;$('file').value=''
 source.width=out.width=480;$('range').selectedIndex=$('fit').selectedIndex=0
 status('Choose a file or try the sample.')
}
function format(w,h){
 const [a,b]=[w,h].sort((x,y)=>x-y)
 return [[612,792,'US Letter'],[595.28,841.89,'A4'],[288,432,'4 × 6']].find(([x,y])=>Math.abs(a-x)<2&&Math.abs(b-y)<2)?.[2]||'Custom'
}
async function load(file){
 clear();lock(true);status('Opening PDF…')
 try{
 if(file&&file.size>20000000){status('Choose a file under 20 MB.');return}
 let data
 if(file)data=new Uint8Array(await file.arrayBuffer())
 else{
 const d=await window.PBCode.PDFDocument.create()
 for(const [w,h] of [[612,792],[595.28,841.89]]){
 const p=d.addPage([w,h])
 p.drawRectangle({x:43,y:h-461,width:274,height:418,borderWidth:1,borderColor:{type:'RGB',red:0,green:0,blue:0}})
 for(const [s,y,size] of [['P & B    /    SAMPLE',82,21],['NOT VALID FOR SHIPPING',110,13],['SHIP TO',178,11],['Sample Studio',207,23],['123 Example Lane',231,15],['Sample City',253,15],['DEMO  0000  0000',423,14],['Receipt - leave outside the crop',537,16]])p.drawText(s,{x:62,y:h-y,size})
 for(let x=62;x<290;x+=7)p.drawRectangle({x,y:h-397,width:x%5+1,height:64})
 }
 data=await d.save()
 }
 task=getDocument({data,stopAtErrors:true,isEvalSupported:false,useWasm:false,useWorkerFetch:false,maxImageSize:40000000})
 const doc=await task.promise
 if(doc.numPages>20)throw Error('limit')
 for(let i=1;i<=doc.numPages;i++){
 const page=await doc.getPage(i),v=page.getViewport({scale:1})
 if(Math.min(v.width,v.height)<8||Math.max(v.width,v.height)>7200)throw Error('size')
 const p={page,W:v.width,H:v.height,rotation:page.rotate,type:format(v.width,v.height)}
 p.crop=full(p);pages.push(p)
 $('page').add(new Option(i+' · '+p.type,i-1))
 }
 $('editor').hidden=false
 await draw()
 }catch(e){clear();status(e.name==='PasswordException'?'Password-protected PDF. Choose an unlocked copy.':e.message==='limit'?'Choose a PDF with 20 pages or fewer.':e.message==='size'?'Unsupported page dimensions.':'Cannot open this PDF. Try the original, unlocked shipping file.')}
 finally{lock(false)}
}
function factor(c){return Math.min(288/c.w,432/c.h,$('fit').value==='limit'?1:Infinity)}
function preview(){
 const p=current(),c=p.crop,k=factor(c)
 const b=$('box')
 b.hidden=false;out.hidden=false;$('save').disabled=$('copy').disabled=false
 Object.assign(b.style,{left:100*c.x/p.W+'%',top:100*c.y/p.H+'%',width:100*c.w/p.W+'%',height:100*c.h/p.H+'%'})
 const ctx=out.getContext('2d'),s=k*out.width/288
 ctx.fillStyle='white';ctx.fillRect(0,0,out.width,out.height)
 ctx.drawImage(source,c.x/p.W*source.width,c.y/p.H*source.height,c.w/p.W*source.width,c.h/p.H*source.height,(out.width-c.w*s)/2,(out.height-c.h*s)/2,c.w*s,c.h*s)
 $('scale').textContent='Scale: '+ +(100*k).toFixed(2)+'% · '+ +(c.w*k/72).toFixed(2)+' × '+ +(c.h*k/72).toFixed(2)+' in printed.'+(k<.999?' Check for extra page margins.':k>1.001?' Enlarged. Check print quality.':'')
}
function sync(){
 for(const key of keys)$(key).value=+(current().crop[key]/72).toFixed(5)
 preview()
}
async function draw(){
 lock(true);drag=null
 const p=current(),viewport=p.page.getViewport({scale:1200/Math.max(p.W,p.H),rotation:p.rotation})
 source.width=Math.ceil(viewport.width);source.height=Math.ceil(viewport.height)
 stage.style.width=Math.min(420,460*p.W/p.H)+'px'
 $('sourceSize').textContent=p.type+' · '+ +(p.W/72).toFixed(2)+' × '+ +(p.H/72).toFixed(2)+' in'
 try{
 await p.page.render({canvasContext:source.getContext('2d'),viewport}).promise
 sync();status(pages.length+(pages.length===1?' page':' pages')+' loaded. Review the selection on each shipping page.')
 }catch{clear();status('Page rendering failed. Choose another PDF.')}
 finally{lock(false)}
}
$('page').onchange=draw
$('rotate').onclick=()=>{
 const p=current(),{x,y,w,h}=p.crop
 p.crop={x:p.H-y-h,y:x,w:h,h:w}
 ;[p.W,p.H]=[p.H,p.W];p.rotation=(p.rotation+90)%360;draw()
}
$('whole').onclick=()=>{current().crop=full(current());sync()}
$('exact').onclick=()=>{
 const p=current()
 p.crop={x:0,y:0,w:Math.min(p.W,288),h:Math.min(p.H,432)}
 sync()
}
$('copy').onclick=()=>{
 const p=current();let count=0
 for(const other of pages)if(other!==p&&Math.abs(other.W-p.W)<.001&&Math.abs(other.H-p.H)<.001){
 other.crop={...p.crop};count++
 }
 status(count?'Copied to '+count+' other '+(count===1?'page':'pages')+'. Review each selection.':'No other pages have matching dimensions.')
}
$('fit').onchange=()=>{if(!$('save').disabled)preview()}
for(const key of keys)$(key).oninput=()=>{
 const p=current(),v=Object.fromEntries(keys.map(k=>[k,$(k).valueAsNumber*72]))
 if(!(v.x>=0&&v.y>=0&&v.w>=7.19&&v.h>=7.19&&v.x+v.w<=p.W+.002&&v.y+v.h<=p.H+.002)){
 $('save').disabled=$('copy').disabled=out.hidden=$('box').hidden=true
 $('scale').textContent='Keep the crop inside the page with both dimensions at least 0.1 in. Reset with Full page.'
 return
 }
 p.crop=v;preview()
}
function point(e){
 const r=stage.getBoundingClientRect(),p=current()
 return {x:clamp((e.clientX-r.left)/r.width,0,1)*p.W,y:clamp((e.clientY-r.top)/r.height,0,1)*p.H}
}
stage.onpointerdown=e=>{
 if(busy||!e.isPrimary)return
 e.preventDefault();stage.setPointerCapture(e.pointerId)
 drag={start:point(e),mode:e.target===stage?'new':e.target===$('box')?'move':'resize',c:{...current().crop}}
}
stage.onpointermove=e=>{
 if(!drag||busy||!e.isPrimary)return
 const p=current(),{x,y}=point(e),{start,mode,c}=drag
 if(mode==='move')p.crop={...c,x:clamp(c.x+x-start.x,0,p.W-c.w),y:clamp(c.y+y-start.y,0,p.H-c.h)}
 else if(mode==='resize')p.crop={...c,w:clamp(x-c.x,7.2,p.W-c.x),h:clamp(y-c.y,7.2,p.H-c.y)}
 else if(Math.abs(x-start.x)>=7.2&&Math.abs(y-start.y)>=7.2)p.crop={x:Math.min(start.x,x),y:Math.min(start.y,y),w:Math.abs(x-start.x),h:Math.abs(y-start.y)}
 sync()
}
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=()=>{drag=null}
$('save').onclick=async()=>{
 lock(true)
 try{
 const list=$('range').value==='all'?pages:[current()]
 const doc=await window.PBCode.PDFDocument.create()
 for(const [i,p] of list.entries()){
 status('Converting page '+(i+1)+' of '+list.length+'…')
 const c=p.crop,s=factor(c)*300/72
 const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1800
 const ctx=canvas.getContext('2d'),x=(1200-c.w*s)/2,y=(1800-c.h*s)/2
 ctx.fillStyle='white';ctx.fillRect(0,0,1200,1800)
 ctx.beginPath();ctx.rect(x,y,c.w*s,c.h*s);ctx.clip()
 const viewport=p.page.getViewport({scale:s,rotation:p.rotation})
 await p.page.render({canvasContext:ctx,viewport,transform:[1,0,0,1,x-c.x*s,y-c.y*s]}).promise
 const blob=await new Promise(resolve=>canvas.toBlob(resolve))
 const img=await doc.embedPng(await blob.arrayBuffer())
 doc.addPage([288,432]).drawImage(img,{x:0,y:0,width:288,height:432})
 await img.embed();canvas.width=1
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
 a.download='shipping-labels-4x6.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 status('Created '+list.length+(list.length===1?' page.':' pages.')+' Check each label before printing at 100%.')
 }catch{status('Conversion failed. Try a smaller file or a single page.')}
 finally{lock(false)}
}
$('file').onchange=e=>{if(e.target.files[0])load(e.target.files[0])}
$('demo').onclick=()=>load()
$('clear').onclick=clear
clear()
