(()=>{
'use strict';
const $=id=>document.getElementById(id),text=(id,t)=>$(id).textContent=t;
let src=null,reader=null,task=null,sizes=[],side=0,config,revision=0,painting=null,locked=false;
const controls=['count','paper','orientation','order','margin','gap','font','border','range'];
function lock(on){
 locked=on;
 for(const el of $('maker').querySelectorAll('button,input,select'))el.disabled=on
}
function selected(){
 const value=$('range').value.trim(),max=sizes.length;
 if(!value)return sizes.map((_,i)=>i);
 let arr=[];
 for(const part of value.split(',')){
 const m=part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
 if(!m)throw Error('Use page numbers or ranges separated by commas, like 1-3, 6.');
 const a=+m[1],b=+(m[2]||m[1]);
 if(a<1||a>max||b<a||b>max)throw Error('Use ascending ranges between 1 and '+max+'.');
 if(arr.length+b-a+1>400)throw Error('Select up to 400 pages, including repeats.');
 for(let i=a;i<=b;i++)arr.push(i-1)
 }return arr
}
function metric(el,min,max){
 const v=$(el).valueAsNumber;
 if(!Number.isFinite(v)||v<min||v>max)throw Error('Enter a '+({gap:'gap',margin:'margin',font:'text size'}[el])+' from '+min+' to '+max+'.');
 return v
}
function compute(k,list){
 const m=metric('margin',0,1.5)*72,g=metric('gap',0,1)*72,pt=metric('font',1,200);
 function grid(land){
 let [w,h]=$('paper').value==='A4'?[210*72/25.4,297*72/25.4]:[612,792];
 let [C,R]=({2:[1,2],4:[2,2],6:[2,3],8:[2,4],9:[3,3],16:[4,4]})[k];
 if(land){[w,h]=[h,w];[C,R]=[R,C]}
 const cw=(w-2*m-(C-1)*g)/C,ch=(h-2*m-(R-1)*g)/R;
 const scale=i=>Math.min(cw/sizes[i].w,ch/sizes[i].h);
 const min=Math.min(...list.map(scale));
 return {w,h,m,g,C,R,cw,ch,k,scale,min,pt:pt*min,land,list,total:Math.ceil(list.length/k),order:$('order').value,border:$('border').checked}
 }
 const a=grid(false),b=grid(true),o=$('orientation').value;
 return o==='portrait'?a:o==='landscape'?b:b.min>a.min+1e-8?b:a
}
function positions(s,j){
 const cells=Array(s.k).fill(null);
 s.list.slice(j*s.k,(j+1)*s.k).forEach((i,a)=>{
 const col=s.order==='down'?Math.floor(a/s.R):s.order==='rtl'?s.C-1-a%s.C:a%s.C;
 const row=s.order==='down'?a%s.R:Math.floor(a/s.C);
 const z=s.scale(i),w=sizes[i].w*z,h=sizes[i].h*z;
 cells[row*s.C+col]={i,z,w,h,x:s.m+col*(s.cw+s.g)+(s.cw-w)/2,y:s.m+row*(s.ch+s.g)+(s.ch-h)/2}
 });return cells
}
async function preview(s,v,cells){
 const cv=document.createElement('canvas'),z=1.45;
 cv.width=Math.round(s.w*z);cv.height=Math.round(s.h*z);
 const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height);
 for(const a of cells){
 if(!a)continue;
 const page=await reader.getPage(a.i+1);if(v!==revision)return;
 const vp=page.getViewport({scale:a.w*z/page.getViewport({scale:1}).width});
 const tile=document.createElement('canvas');tile.width=Math.ceil(vp.width);tile.height=Math.ceil(vp.height);
 painting=page.render({canvasContext:tile.getContext('2d'),viewport:vp,intent:'print',annotationMode:0});
 await painting.promise;if(v!==revision)return;
 ctx.drawImage(tile,a.x*z,a.y*z,a.w*z,a.h*z);
 if(s.border){ctx.strokeStyle='#40554b';ctx.strokeRect(a.x*z,a.y*z,a.w*z,a.h*z)}
 }
 if(v!==revision)return;
 const out=$('sheet');out.width=cv.width;out.height=cv.height;out.getContext('2d').drawImage(cv,0,0);out.hidden=false;
}
function refresh(message=''){
 const v=++revision;painting?.cancel();painting=null;config=null;$('sheet').hidden=true;
 text('error','');text('status',message);$('options').replaceChildren();
 try{
 const list=selected(),s=compute(+$('count').value,list);
 side=Math.min(side,s.total-1);
 const cells=positions(s,side);config=s;
 text('number','Side '+(side+1)+' / '+s.total);
 text('stats',$('paper').value+' · '+(s.land?'Landscape':'Portrait')+' · '+list.length+' selected · '+s.total+' single-sided / '+Math.ceil(s.total/2)+' duplex sheets');
 const rows=[];for(let r=0;r<s.R;r++)rows.push(cells.slice(r*s.C,(r+1)*s.C).map(x=>x?x.i+1:'—').join(' · '));
 text('positions','Rows from top to bottom: '+rows.join('  /  '));
 for(const k of [...new Set([2,4,s.k===2||s.k===4?6:s.k])]){
 const option=compute(k,list),btn=document.createElement('button');
 btn.innerHTML='<strong>'+k+'-up</strong><span>'+option.pt.toFixed(1)+' pt</span><span>'+option.total+(option.total===1?' side':' sides')+'</span>';
 btn.setAttribute('aria-pressed',s.k===k);
 btn.onclick=()=>{$('count').value=k;side=0;refresh()};$('options').append(btn)
 }
 text('advice','Smallest scale: '+(s.min*100).toFixed(1)+'%. '+(s.pt<8?'Try a proof before printing small type. ':'')+(s.m<18?'Check the printer’s minimum margins.':''));
 preview(s,v,cells).catch(()=>{if(v===revision)text('error','Preview unavailable for this side. Check the downloaded proof before printing.')})
 }catch(e){text('error',e.message);for(const id of ['number','positions','stats','advice'])text(id,'')}
 $('save').disabled=$('proof').disabled=!config;
 $('next').disabled=!config||side===config.total-1;$('prev').disabled=!config||side===0
}
for(const id of controls)$(id).oninput=()=>{if(id==='range'||id==='count')side=0;refresh()};
$('prev').onclick=()=>{side--;refresh()};$('next').onclick=()=>{side++;refresh()};
$('every').onclick=()=>{$('range').value='';side=0;refresh()};
$('repeat').onclick=()=>{
 const p=$('range').value.trim()||'1';
 if(!/^\d+$/.test(p)||+p<1||+p>sizes.length){text('status','Enter just one valid page number before filling a sheet.');return}
 $('range').value=Array(+$('count').value).fill(p).join(', ');side=0;refresh()
};
async function example(){
 const d=await PDFLib.PDFDocument.create(),bold=await d.embedFont('Helvetica-Bold');
 for(let i=1;i<=10;i++){
 const page=d.addPage([612,792]),green=PDFLib.rgb(.08,.29,.24),brick=PDFLib.rgb(.67,.27,.11);
 page.drawRectangle({x:0,y:0,width:612,height:792,color:i%2?PDFLib.rgb(1,.97,.9):PDFLib.rgb(.89,.95,.9)});
 const line=(t,y,size,color=green)=>page.drawText(t,{x:46,y,size,font:bold,color});
 line('PAPER & BATCH    /    WORKSHOP NOTES',718,18);line(String(i).padStart(2,'0'),452,194,i%2?brick:green);
 line(['Materials','Measurements','Paper stock','Color swatches','Cutting guide','Assembly','Finishing','Packaging','Checklist','Notes'][i-1],355,46);
 line('Write down one change for your next print.',298,18);
 for(let y=250;y>50;y-=50)page.drawLine({start:{x:46,y},end:{x:566,y},thickness:1,color:green});
 line('Sample text at 12 points. Can you read this line?',42,12)
 }return d.save()
}
async function load(file){
 if(locked)return;
 lock(true);text('status','Opening PDF…');let pending;
 try{
 if(file&&file.size>30000000)throw Error();
 const bytes=file?new Uint8Array(await file.arrayBuffer()):await example();
 const lib=await import('/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js');
 lib.GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js';
 const pdf=await PDFLib.PDFDocument.load(bytes,{updateMetadata:false});
 if(!pdf.getPageCount()||pdf.getPageCount()>200)throw Error();
 pending=lib.getDocument({data:bytes.slice(),useWasm:false,useWorkerFetch:false,isEvalSupported:false});
 const view=await pending.promise;
 const dims=pdf.getPages().map(page=>{
 const {x,y,width:w,height:h}=page.getCropBox(),a=(page.getRotation().angle%360+360)%360;
 const matrix={0:[1,0,0,1,-x,-y],90:[0,-1,1,0,-y,x+w],180:[-1,0,0,-1,x+w,y+h],270:[0,1,-1,0,y+h,-x]}[a];
 if(!matrix||!(w>0&&h>0))throw Error();
 return {w:a%180?h:w,h:a%180?w:h,matrix,box:{left:x,bottom:y,right:x+w,top:y+h}}
 });
 task?.destroy().catch(()=>{});task=pending;src=pdf;reader=view;sizes=dims;
 side=0;$('range').value='';text('filename',file?file.name+' · '+dims.length+' pages':'10-page sample · Workshop notes');
 lock(false);refresh()
 }catch{
 pending?.destroy().catch(()=>{});lock(false);
 if(src)refresh('Could not open this PDF. Check its size and password protection. The previous file is still selected.');
 else{lock(true);text('error','Could not start the PDF maker. Reload this page in an updated browser.')}
 }finally{$('file').value=''}
}
$('file').onchange=e=>{if(e.target.files[0])load(e.target.files[0])};$('drop').ondragover=e=>e.preventDefault();$('drop').ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])load(e.dataTransfer.files[0])};
$('reset').onclick=()=>load();
async function exportPDF(one){
 if(!config||locked)return;lock(true);const s=config;let message;
 try{
 const d=await PDFLib.PDFDocument.create(),cache=new Map();
 d.setAuthor('Paper & Batch');d.setTitle('Print layout · '+s.k+' per side');
 for(let j=one?side:0;j<(one?side+1:s.total);j++){
 const page=d.addPage([s.w,s.h]);text('status','Preparing side '+(j+1)+'…');
 for(const a of positions(s,j)){
 if(!a)continue;
 const spec=sizes[a.i],original=src.getPage(a.i),x=a.x,y=s.h-a.y-a.h;
 if(original.node.Contents()){
 if(!cache.has(a.i))cache.set(a.i,await d.embedPage(original,spec.box,spec.matrix));
 page.drawPage(cache.get(a.i),{x,y,xScale:a.z,yScale:a.z})
 }
 if(s.border)page.drawRectangle({x,y,width:a.w,height:a.h,borderWidth:.5,borderColor:PDFLib.rgb(.25,.33,.29)})
 }}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await d.save()],{type:'application/pdf'}));
 a.download='layout-'+s.k+'up-'+(one?'side-'+(side+1):'all')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 message='PDF ready. Print one page per sheet at 100%.'
 }catch{message='Could not create this layout. Try a smaller page range or a flattened PDF.'}
 finally{lock(false);refresh(message)}
}
$('save').onclick=()=>exportPDF(false);$('proof').onclick=()=>exportPDF(true);load()
})();
