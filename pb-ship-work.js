(()=>{
'use strict';
const root=document.querySelector('#workbench'),$=id=>root.querySelector('#wb-'+id);
const job=$('job'),task=$('task'),file=$('file'),page=$('page'),canvas=$('view'),result=$('result'),status=$('status');
const order=['4x6-shipping','resize-shipping','regular-printer','split-shipping','merge-multiple','rotate-shipping','remove-blank','pdf-to-png','compress-shipping','set-up-a-4x6','calibrate-a-thermal','203-dpi','right-thermal','skipping-labels','printing-blank','faded-thermal','thermal-vs-inkjet'];
const tools=order.map(slug=>root.ownerDocument.querySelector('#catalog article a[href*="'+slug+'"][href*="#"]')?.closest('article')).map(card=>({
 title:card.querySelector('h2').textContent.trim(),url:card.querySelector('a[href*="#"]').href
}));
const choices=[
 ['Crop away a receipt','Resize without clipping','Place two labels on a sheet','Split a PDF','Merge PDFs','Rotate pages','Remove blank pages','Convert to PNG or JPG','Reduce file size'],
 ['Set up a printer','Calibrate a sensor','Compare 203 and 300 DPI','Choose a roll size','Printer skips labels','Labels come out blank','Print looks faded','Compare printer costs']
];
let doc,loading,rev=0,viewId=0,size;
function suggest(){
 const link=document.createElement('a'),desc=document.createElement('p');
 result.replaceChildren();
 let index=Number(task.value),message='';
 if(!job.selectedIndex){
  const sheet=$('paper').selectedIndex,content=$('content').selectedIndex;
  if(content===2){index=3;message='Separate the labels first. Check one page before splitting the batch.'}
  else if(content===1){index=0;message='Select just the label. Leave a clear margin around the barcode.'}
  else if(sheet){index=2;message='Use separate 4 × 6 pages as input. Choose your paper and check the layout at 100%.'}
  else if(size?.portrait){index=9;message='This page already fits 4 × 6. Select the matching roll and print at actual size.'}
  else if(size?.landscape){index=5;message='Rotate 90° to make the page 4 × 6. Check the feed direction before printing.'}
  else {index=1;message=size?'Check the aspect ratio and leave the barcode intact. Verify the carrier permits resizing.':'For a full-page label, check the dimensions first. Open a PDF above for a more specific suggestion.'}
 }
 desc.textContent=message;
 link.textContent=tools[index].title+' →';link.href=tools[index].url;
 result.append(desc,link);
}
function choose(){
 const i=job.selectedIndex;
 $('print').hidden=!!i;$('other').hidden=!i;
 task.replaceChildren();
 if(i)choices[i-1].forEach((text,j)=>task.add(new Option(text,j+(i===2?9:0))));
 suggest();
}
job.onchange=choose;
for(const el of [task,$('paper'),$('content')])el.onchange=suggest;
function reset(){
 rev++;viewId++;size=null;doc=null;page.replaceChildren();
 if(loading)loading.destroy().catch(()=>{});
 loading=null;$('picker').hidden=true;
 canvas.hidden=true;canvas.width=1;
 status.textContent='No PDF selected. You can still choose a task.';
 suggest();
}
async function show(){
 const ticket=++viewId,current=doc,number=+page.value;
 size=null;canvas.hidden=true;status.textContent='Reading page…';suggest();
 try{
  const pg=await current.getPage(number);
  if(ticket!==viewId)return;
  const {width:w,height:h}=pg.getViewport({scale:1});
  if(!(w>0&&h>0&&Number.isFinite(w+h)))throw Error();
  const match=(x,y)=>Math.abs(w-x)<0.5&&Math.abs(h-y)<0.5;
  size={portrait:match(288,432),landscape:match(432,288)};
  const kind=match(612,792)||match(792,612)?'US Letter':match(595.28,841.89)||match(841.89,595.28)?'A4':w>h?'Landscape':w<h?'Portrait':'Square';
  status.textContent='Page '+number+' of '+current.numPages+' · '+(w/72).toFixed(2)+' × '+(h/72).toFixed(2)+' in · '+kind;
  suggest();
  const viewport=pg.getViewport({scale:480/Math.max(w,h)});
  const tmp=document.createElement('canvas');
  tmp.width=Math.ceil(viewport.width);tmp.height=Math.ceil(viewport.height);
  await pg.render({canvasContext:tmp.getContext('2d'),viewport}).promise;
  if(ticket!==viewId)return;
  canvas.width=tmp.width;canvas.height=tmp.height;
  canvas.getContext('2d').drawImage(tmp,0,0);canvas.hidden=false;pg.cleanup();
 }catch{if(ticket===viewId)status.textContent+=size?' Preview unavailable.':' Unable to check this page.'}
}
async function open(f){
 reset();const id=rev;
 status.textContent='Opening PDF…';
 try{
  if(f&&f.size>15000000){status.textContent='Choose a PDF up to 15 MB.';return}
  const data=new Uint8Array(await (f||await fetch('/downloads/shipping-size-practice.pdf')).arrayBuffer());
  const path='/how-to-print-canva-labels-at-actual-size-without-scaling/';
  const pdf=await import(path+'pdfjs.js');
  if(id!==rev)return;
  pdf.GlobalWorkerOptions.workerSrc=path+'pdfjs-worker.js';
  loading=pdf.getDocument({data,isEvalSupported:false,useWorkerFetch:false,useWasm:false,maxImageSize:24000000});
  const opened=await loading.promise;
  if(id!==rev)return;
  if(opened.numPages>500){reset();status.textContent='Choose a file with 500 pages or fewer.';return}
  doc=opened;
  for(let n=1;n<=doc.numPages;n++)page.add(new Option('Page '+n,n));
  $('picker').hidden=doc.numPages===1;
  await show();
 }catch{if(id===rev){reset();status.textContent='Cannot open this PDF. Try an unlocked, valid PDF or the sample.'}}
}
page.onchange=show;
file.onchange=()=>{if(file.files[0])open(file.files[0])};
$('clear').onclick=()=>{file.value='';reset()};
$('example').onclick=()=>{file.value='';job.selectedIndex=$('paper').selectedIndex=$('content').selectedIndex=0;choose();open()};
choose();reset();
})();
