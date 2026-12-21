(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {JsBarcode,QR,PDFDocument}=window.PBCode;
const stocks={5163:[288,144,10],5161:[288,72,20],3:[216,72,1],4:[288,72,1],5:[288,144,1]};
const fail=s=>{throw new Error(s)};
let job,page=0;
function number(key,min,max){
 const el=$(key),s=el.value;
 if(!/^\d+$/.test(s)||+s<min||+s>max)fail(el.labels[0].textContent+' must be a whole number from '+min+' to '+max+'.');
 return +s;
}
function build(){
 const [w,h,cap]=stocks[$('stock').value],roll=cap===1,start=+$('start').value;
 const first=number('first',0,999999999999),digits=number('digits',1,12),count=number('count',1,200),copies=number('copies',1,500);
 const delta=number('step',1,999999)*($('direction').selectedIndex?-1:1);
 const prefix=$('prefix').value,suffix=$('suffix').value,mode=$('symbol').selectedIndex;
 if(!/^[A-Za-z0-9._/-]*$/.test(prefix+suffix))fail('Use letters A–Z, digits, hyphens, periods, underscores or slashes in the prefix and suffix.');
 if(count*copies>500)fail('Reduce the count or copies to fit 500 labels per run.');
 const codes=[],order=[];
 for(let i=0;i<count;i++){
  const n=first+i*delta;
  if(n<0||n>999999999999)fail('This run goes below zero or exceeds 12 digits. Check the direction, count and step.');
  const id=prefix+String(n).padStart(digits,'0')+suffix;
  const item={id};
  if(mode===0){
   const out={};JsBarcode(out,id,{format:'CODE128',displayValue:false});
   item.bars=out.encodings.map(e=>e.data).join('');
   item.step=Math.min(8,Math.floor((w*4-44)/(item.bars.length+24)));
   if(item.step<3)fail('Code 128 is too wide. Choose QR, text only or a larger label.');
  }else if(mode===1)item.matrix=QR.create(id,{errorCorrectionLevel:'M'}).modules;
  codes.push(item);
  for(let k=0;k<copies;k++)order.push(i);
 }
 return {codes,order,start,w,h,cap,roll,pw:roll?w:612,ph:roll?h:792,pages:Math.ceil((order.length+start)/cap),tone:roll?'#111111':$('tone').value,heading:$('heading').value.trim()};
}
function draw(j,i,c){
 const W=c.width=j.w*4,H=c.height=j.h*4,g=c.getContext('2d'),p=j.codes[i];
 g.fillStyle='white';g.fillRect(0,0,W,H);
 function line(s,x,y,max,size,color){
  for(let px=Math.floor(size);px>=26;px-=2){
   g.font='bold '+px+'px Arial, sans-serif';
   if(g.measureText(s).width<=max){
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);return;
   }
  }
  fail('Text will not fit. Shorten the heading or ID, or choose wider stock.');
 }
 const side=p.matrix?H-32:0,room=W-side-48,cx=(side+W)/2;
 if(j.heading){
  g.fillStyle=j.tone;g.fillRect(side+24,18,room,Math.round(H*.2));
  line(j.heading,cx,18+H*.1,room-28,H*.133,'white');
 }
 const top=j.heading?18+H*.2:16,bottom=H-18,mid=top+(bottom-top)*.43;
 g.fillStyle='#000';
 if(p.matrix){
  const m=p.matrix,k=Math.floor(side/(m.size+8)),x=16+Math.floor((side-m.size*k)/2),y=Math.floor((H-m.size*k)/2);
  for(let r=0;r<m.size;r++)for(let a=0;a<m.size;a++)if(m.get(r,a))g.fillRect(x+a*k,y+r*k,k,k);
 }
 if(p.bars){
  const x=Math.floor((W-p.bars.length*p.step)/2);
  for(let a=0;a<p.bars.length;a++)if(p.bars[a]==='1')g.fillRect(x+a*p.step,Math.round(top+H*.055),p.step,Math.floor(mid-top));
 }
 line(p.id,cx,((p.bars?mid:top)+bottom)/2+(p.bars?H*.025:0),room,H*(p.bars ? .27 : .48),'black');
 return c;
}
function refresh(){
 job=null;page=0;$('note').textContent='';
 $('tone').disabled=stocks[$('stock').value][2]===1;
 try{
  const j=build(),test=document.createElement('canvas');
  j.codes.forEach((p,i)=>draw(j,i,test));
  const prev=$('row').selectedIndex;
  $('row').replaceChildren(...j.codes.map((p,i)=>new Option(p.id,i)));
  $('row').selectedIndex=Math.max(0,Math.min(prev,j.codes.length-1));
  job=j;page=Math.floor((j.start+j.order.indexOf($('row').selectedIndex))/j.cap);single();preview();
  $('summary').textContent=j.order.length+(j.order.length===1?' label · ':' labels · ')+j.pages+(j.pages===1?' PDF page':' PDF pages');
 }catch(e){job=null;$('error').textContent=e.message}
 $('error').hidden=!!job;$('valid').hidden=!job;
}


function slots(j,n,fn){
 for(let s=0;s<j.cap;s++){
  const ix=j.order[n*j.cap+s-j.start];
  if(ix>=0&&ix<j.codes.length)fn(ix,j.roll?0:11.25+s%2*301.5,j.roll?0:36+Math.floor(s/2)*j.h);
 }
}
function preview(){
 const j=job,c=$('sheet'),g=c.getContext('2d'),tmp=document.createElement('canvas');
 c.width=j.pw*2;c.height=j.ph*2;
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 if(!j.roll){g.strokeStyle='#9aac9c';for(let i=0;i<j.cap;i++)g.strokeRect(22.5+i%2*603,72+Math.floor(i/2)*j.h*2,576,j.h*2)}
 slots(j,page,(i,x,y)=>g.drawImage(draw(j,i,tmp),x*2+1,y*2+1,j.w*2-2,j.h*2-2));
 $('page').textContent='Page '+(page+1)+' of '+j.pages;
 $('prev').disabled=!page;$('next').disabled=page===j.pages-1;
}
function single(){
 const i=$('row').selectedIndex;
 draw(job,i,$('label'));$('encoded').textContent='First ID · '+job.codes[0].id+'   →   Last ID · '+job.codes[job.codes.length-1].id;
}
function layout(){
 const cap=stocks[$('stock').value][2];
 $('position').hidden=cap===1;
 $('start').replaceChildren(...Array.from({length:cap},(_,i)=>new Option((i+1)+' · Row '+(Math.floor(i/2)+1)+(i%2?', right':', left'),i)));
 refresh();
}
const png=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),'image/png'));
async function save(pdf){
 if(!job)return;
 const j=job;$('work').inert=true;$('note').textContent='Preparing download…';
 try{
 let blob;
 if(pdf){
 const doc=await PDFDocument.create(),tmp=document.createElement('canvas');
 let last=-1,img;
 for(let n=0;n<j.pages;n++){
 const sheet=doc.addPage([j.pw,j.ph]),parts=[];
 slots(j,n,(...args)=>parts.push(args));
 for(const [i,x,y] of parts){
 if(last!==i){img=await doc.embedPng(await (await png(draw(j,i,tmp))).arrayBuffer());last=i}
 sheet.drawImage(img,{x,y:j.ph-y-j.h,width:j.w,height:j.h});
 }
 $('note').textContent='Preparing page '+(n+1)+' of '+j.pages;
 }
 blob=new Blob([await doc.save()],{type:'application/pdf'});
 }else blob=await png($('label'));
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=pdf?'sequence.pdf':'label-'+j.codes[$('row').selectedIndex].id.replaceAll('/','-')+'.png';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready. Test a sample at actual size.';
 }catch{$('note').textContent='Export failed. Try a smaller batch.'}finally{$('work').inert=false}
}
$('settings').oninput=e=>e.target.id==='stock'?layout():refresh();
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(()=>{$("row").selectedIndex=0;layout()},0);
$('row').onchange=()=>{page=Math.floor((job.start+job.order.indexOf($('row').selectedIndex))/job.cap);single();preview()};
$('prev').onclick=()=>{if(page>0){page--;preview()}};
$('next').onclick=()=>{if(page<job.pages-1){page++;preview()}};
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
layout();
})();
