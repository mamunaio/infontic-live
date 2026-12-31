(()=>{
'use strict';
const $=id=>document.getElementById(id),say=(id,t)=>$(id).textContent=t,fmt=x=>+x.toFixed(4),unit=()=>+$('unit').value;
let src,task,pdf,selection=0,layout,busy=false,scaleUnit=1;
let dim={width:18,height:24,margin:.5,overlap:.25};
const ids=['all','map','test','single'];
function lock(on){
 busy=on;
 for(const e of $('maker').querySelectorAll('button,input,select'))e.disabled=on;
 if(!on)ids.forEach(id=>$(id).disabled=!layout)
}
function sample(){
 const c=document.createElement('canvas');c.width=2700;c.height=3600;
 const g=c.getContext('2d');g.scale(3,3);
 g.fillStyle='#f8e3bd';g.fillRect(0,0,900,1200);
 g.fillStyle='#164c40';g.textAlign='center';g.font='bold 32px Arial';g.fillText('S A T U R D A Y    /    9 — 2',450,103);
 g.font='bold 176px Georgia';g.fillText('Garden',450,295);g.fillText('Market',450,465);
 g.lineWidth=22;g.strokeStyle=g.fillStyle;
 for(let x of [205,450,695]){
 const y=x===450?655:788;
 g.beginPath();g.moveTo(x,y);g.lineTo(x,1030);g.stroke();
 for(const d of [-1,1]){g.beginPath();g.ellipse(x+54*d,953,72,29,-d*.7,0,7);g.fill()}
 g.save();g.translate(x,y);
 for(let i=0;i<10;i++){g.rotate(Math.PI/5);g.fillStyle=x===450?'#e3a025':'#cd532f';g.beginPath();g.ellipse(0,76,38,73,0,0,7);g.fill()}
 g.restore();g.beginPath();g.arc(x,y,54,0,7);g.fill()
 }
 g.fillRect(0,1060,900,140);g.fillStyle='#fff6da';g.font='bold 42px Arial';g.fillText('FLOWERS   /   SEEDS   /   HERBS',450,1145);
 return {image:c,w:c.width,h:c.height}
}
function grid(land){
 let [w,h]=$('paper').value==='letter'?[8.5,11]:[210/25.4,297/25.4];if(land)[w,h]=[h,w];
 const {width:W,height:H,margin:m,overlap:o}=dim;
 const count=(a,b)=>Math.max(1,Math.ceil((a-o)/(b-2*m-o)-1e-9));
 const C=count(W,w),R=count(H,h),tw=(W+(C-1)*o)/C,th=(H+(R-1)*o)/R;
 return {w,h,W,H,C,R,N:C*R,tw,th,dx:tw-o,dy:th-o,land}
}
const tile=(i,s)=>'R'+(1+Math.floor(i/s.C))+' C'+(1+i%s.C);
function choose(i){
 selection=i;$('tile').value=i;
 [...$('tiles').children].forEach((e,k)=>e.setAttribute('aria-pressed',i===k));
 say('single','Download '+tile(i,layout)+' ↓');
 say('position','PDF page '+(i+1)+' of '+layout.N+' · Trimmed piece '+fmt(layout.tw*unit())+' × '+fmt(layout.th*unit())+(unit()===1?' in':' mm'))
}
function render(){
 layout=null;say('status','');say('error','');
 const {width:w,height:h,margin:m,overlap:o}=dim;
 let msg='';
 if(!Object.values(dim).every(Number.isFinite)||Math.min(w,h)<1||Math.max(w,h)>240)msg='Each finished side must be 1–240 inches (25.4–6,096 mm).';
 else if(m<.5-1e-8||m>1.5+1e-8)msg='Set the margin between 0.5 and 1.5 inches (12.7–38.1 mm) to leave room for marks.';
 else if(o<0||o>1||o>=Math.min(w,h))msg='Use 0–1 inch (0–25.4 mm) overlap, smaller than the poster.';
 const a=grid(false),b=grid(true),dir=$('orientation').value;
 const s=dir==='auto'?(a.N<=b.N?a:b):dir==='portrait'?a:b;
 if(!msg&&s.N>60)msg='This layout needs '+s.N+' sheets. Reduce the size or change orientation to fit within 60 sheets.';
 ids.forEach(id=>$(id).disabled=!!msg);
 $('board').hidden=$('repair').hidden=!!msg;
 if(msg){say('error',msg);for(const id of ['stats','quality','hint','comparison'])say(id,'');return}
 layout=s;const {C,R,N,W,H,land}=s;
 const orientation=land?'Landscape':'Portrait';
 say('comparison','Portrait: '+a.N+'  ·  Landscape: '+b.N+(a.N===b.N?'  ·  Same sheet count': '  ·  '+(a.N<b.N?'Portrait':'Landscape')+' saves '+Math.abs(a.N-b.N)+ (Math.abs(a.N-b.N)===1?' sheet':' sheets')));
 say('stats',C+' across × '+R+' down · '+N+(N===1?' sheet':' sheets')+' · '+orientation+' · '+($('paper').value==='letter'?'Letter':'A4'));
 say('hint',orientation+' · One-sided · Actual size (100%). Test the scale bars first.');
 const ppi=Math.round(src.w/W);say('quality',src.page?'PDF page '+src.page.pageNumber+' · Check small type on one printed tile.':ppi+' source pixels per inch.'+(ppi<100?' Detail may look soft. Try a smaller size.':''));
 const box=$('tiles'),cv=$('canvas');
 box.replaceChildren();$('tile').replaceChildren();
 cv.width=src.preview.width;cv.height=src.preview.height;cv.getContext('2d').drawImage(src.preview,0,0);
 $('board').style.width='min(100%, '+Math.min(440,435*W/H)+'px)';
 for(let i=0;i<N;i++){
 const x=i%C,y=Math.floor(i/C),el=document.createElement('button'),id=tile(i,s);
 el.textContent=id;el.title='Select '+id;el.onclick=()=>choose(i);
 const L=x*s.dx+(x?o/2:0),T=y*s.dy+(y?o/2:0);
 const right=(x+1===C?W:(x+1)*s.dx+o/2),bottom=(y+1===R?H:(y+1)*s.dy+o/2);
 el.style.cssText='left:'+100*L/W+'%;top:'+100*T/H+'%;width:'+100*(right-L)/W+'%;height:'+100*(bottom-T)/H+'%';
 box.append(el);$('tile').add(new Option(id,i))
 }
 const ctx=cv.getContext('2d');ctx.fillStyle='rgba(15,42,33,.28)';
 for(let x=1;x<C;x++)ctx.fillRect(x*s.dx*cv.width/W,0,o*cv.width/W,cv.height);
 for(let y=1;y<R;y++)ctx.fillRect(0,y*s.dy*cv.height/H,cv.width,o*cv.height/H);
 choose(Math.min(selection,N-1))
}
async function raster(source,w,h,x,y,sw,sh){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;
 const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
 if(source.page){
 const z=w/sw,vp=source.page.getViewport({scale:z});
 await source.page.render({canvasContext:ctx,viewport:vp,transform:[1,0,0,h/sh/z,-x*z,-y*h/sh],intent:'print'}).promise
 }else ctx.drawImage(source.image,x,y,sw,sh,0,0,w,h);
 return cv
}
async function prepare(source){
 const z=1100/Math.max(source.w,source.h);
 source.preview=await raster(source,Math.max(1,Math.round(source.w*z)),Math.max(1,Math.round(source.h*z)),0,0,source.w,source.h);
 return source
}
function set(source,name){
 src?.image?.close?.();src=source;selection=0;say('name',name);
 dim.width=18;dim.height=18*src.h/src.w;
 for(let k of ['width','height'])$(k).value=fmt(dim[k]*unit());
 render()
}
async function getPage(d,p){
 const page=await d.getPage(p),v=page.getViewport({scale:1});
 return prepare({page,w:v.width,h:v.height})
}
async function open(file){
 if(!file||busy)return;lock(true);say('status','Reading file…');let pending=null;
 try{
 if(file.size>25000000)throw Error('Use a file under 25 MB.');
 let next,data=null;
 if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){
 const lib=await import('/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js');
 lib.GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js';
 pending=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),useWasm:false,useWorkerFetch:false,isEvalSupported:false,maxImageSize:40000000});
 data=await pending.promise;if(data.numPages>500)throw Error('Choose a shorter PDF.');
 next=await getPage(data,1)
 }else{
 if(!['image/jpeg','image/png'].includes(file.type))throw Error('Choose a JPG, PNG or PDF.');
 const image=await createImageBitmap(file);
 if(image.width*image.height>40000000){image.close();throw Error('Use an image under 40 megapixels.')}
 next=await prepare({image,w:image.width,h:image.height})
 }
 task?.destroy().catch(()=>{});task=pending;pdf=data;$('pages').hidden=!pdf;$('page').replaceChildren();
 if(pdf)for(let i=1;i<=pdf.numPages;i++)$('page').add(new Option('Page '+i,i));
 set(next,file.name)
 }catch(e){pending?.destroy().catch(()=>{});say('status','Could not open file. Use an unlocked PDF (up to 500 pages) or JPG/PNG up to 40 MP, under 25 MB. Previous artwork kept.')}
 finally{$('file').value='';lock(false)}
}
$('file').onchange=e=>open(e.target.files[0]);$('drop').ondragover=e=>e.preventDefault();$('drop').ondrop=e=>{e.preventDefault();open(e.dataTransfer.files[0])};
$('page').onchange=async()=>{lock(true);try{set(await getPage(pdf,+$('page').value),$('name').textContent)}catch{$('page').value=src.page.pageNumber;say('status','Could not render that page. Previous page kept.')}finally{lock(false)}};
$('tile').onchange=e=>choose(+e.target.value);
$('unit').onchange=()=>{for(const k in dim)$(k).value=Number.isFinite(dim[k])?fmt(dim[k]*unit()):'';render()};
for(const k in dim)$(k).oninput=()=>{
 dim[k]=$(k).valueAsNumber/unit();
 if(k==='width'||k==='height'){
 const other=k==='width'?'height':'width';
 dim[other]=dim[k]*(k==='width'?src.h/src.w:src.w/src.h);
 $(other).value=Number.isFinite(dim[other])?fmt(dim[other]*unit()):''
 }render()
};
$('paper').onchange=$('orientation').onchange=render;
async function image(doc,cv){
 const blob=await new Promise(ok=>cv.toBlob(ok,'image/jpeg',.96));cv.width=cv.height=1;
 const img=await doc.embedJpg(await blob.arrayBuffer());await img.embed();return img
}
async function save(mode){
 if(!layout||busy)return;lock(true);
 try{
 const s=layout,{w,h,W,H,C,R,N,tw,th,dx,dy}=s,doc=await PDFLib.PDFDocument.create();
 doc.setAuthor('Paper & Batch');doc.setTitle('Poster · '+mode);
 const add=()=>doc.addPage([72*w,72*h]);
 const line=(p,x,y,X,Y)=>p.drawLine({start:{x:x*72,y:y*72},end:{x:X*72,y:Y*72},thickness:.65});
 const label=(p,t,x,y,size=10)=>p.drawText(t,{x:x*72,y:y*72,size});
 if(mode==='test'){
 const p=add();label(p,'Poster scale check  /  Print at 100%',1,h-1.3,18);
 for(const [size,t,y] of [[2,'2 inches',h-2.5],[50/25.4,'50 mm',h-3.7]]){
 line(p,1,y,1+size,y);for(const x of [1,1+size])line(p,x,y-.13,x,y+.13);
 label(p,t,3.4,y-.05,13)
 }
 label(p,'Measure between the centers of the end marks.',1,h-4.7,12);
 }else if(mode==='map'){
 const p=add(),z=Math.min((w-1)/W,(h-1.8)/H),l=(w-W*z)/2,t=h-1;
 label(p,'Assembly map   /   '+fmt(W)+' x '+fmt(H)+' in   /   '+N+' sheets',.5,h-.6,14);
 const im=await image(doc,await raster(src,src.preview.width,src.preview.height,0,0,src.w,src.h));
 p.drawImage(im,{x:72*l,y:72*(t-H*z),width:W*z*72,height:H*z*72,opacity:.5});
 for(let i=0;i<N;i++){
 const x=l+z*((i%C)*dx+tw/2),y=t-z*(Math.floor(i/C)*dy+th/2);
 const size=Math.min(12,72*z*dx/5,72*z*dy/2);
 label(p,tile(i,s),x-size*1.5/72,y-size/144,size)
 }
 for(let i=1;i<C;i++)line(p,l+(i*dx+dim.overlap/2)*z,t,l+(i*dx+dim.overlap/2)*z,t-H*z);
 for(let i=1;i<R;i++)line(p,l,t-(i*dy+dim.overlap/2)*z,l+W*z,t-(i*dy+dim.overlap/2)*z);
 }else{
 for(const i of mode==='single'?[selection]:Array.from({length:N},(_,j)=>j)){
 say('status','Rendering '+tile(i,s)+'…');
 const x=(i%C)*dx,y=Math.floor(i/C)*dy,l=(w-tw)/2,b=(h-th)/2;
 const cv=await raster(src,Math.round(tw*180),Math.round(th*180),x/W*src.w,y/H*src.h,tw/W*src.w,th/H*src.h);
 const p=add();p.drawImage(await image(doc,cv),{x:l*72,y:b*72,width:tw*72,height:th*72});
 for(let u of [-1,1])for(let v of [-1,1]){
 const X=(w+u*tw)/2,Y=(h+v*th)/2;
 line(p,X+u*.02,Y,X+u*.15,Y);line(p,X,Y+v*.02,X,Y+v*.15)
 }
 label(p,tile(i,s)+'   /   '+(i+1)+' of '+N+'   /   TOP   /   100%',w/2-1.05,h-b+.11,8)
 }}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}));
 a.download='poster-'+(mode==='single'?tile(selection,s).replace(' ','-'):mode)+'-'+$('paper').value+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('status','PDF ready. Use Actual size for tiles and the scale test.')
 }catch{say('status','Could not create a PDF. Try fewer sheets or a smaller source file.')}finally{lock(false)}
}
ids.forEach(id=>$(id).onclick=()=>save(id));
async function reset(){lock(true);task?.destroy().catch(()=>{});task=pdf=null;$('pages').hidden=true;$('unit').value='1';$('paper').value='letter';$('orientation').value='auto';dim.margin=.5;dim.overlap=.25;$('margin').value=.5;$('overlap').value=.25;set(await prepare(sample()),'Sample poster · Garden market');lock(false)}
$('reset').onclick=reset;reset()
})();
