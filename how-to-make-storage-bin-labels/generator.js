(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {QR,Papa,PDFDocument}=window.PBCode;
const stocks={5163:[288,144,10],5164:[288,240,6],3:[216,144,1],4:[288,144,1]};
const fail=s=>{throw new Error(s)};
let job,page=0;
const columns=['category','room','bin','contents','icon','copies'];
function records(){
 if(!$('mode').selectedIndex)return [columns.map(id=>$(id).value)];
 const raw=$('list').value.trim();
 const {data,errors}=Papa.parse(raw,{delimiter:raw.split('\n')[0].includes('\t')?'\t':',',skipEmptyLines:'greedy'});
 if(errors.length||data.length<2||data.length>61)fail('Enter a header and 1–60 rows. Check CSV quotes.');
 const head=data.shift().map(v=>v.trim().toLowerCase());
 if(head.length!==6||!columns.every(k=>head.includes(k)))fail('Use the six headers shown in the example.');
 return data.map((row,i)=>{
  if(row.length!==6)fail('Expected six columns on row '+(i+2)+'.');
  return columns.map(k=>row[head.indexOf(k)]);
 });
}
const icons={
 shirt:'M32 12 Q50 39 68 12 L94 28 82 50 72 44 72 90 28 90 28 44 18 50 6 28 Z',
 box:'M8 25 L50 9 92 25 92 75 50 92 8 75 Z M8 25 L50 43 92 25 M50 43 V92 M29 17 L71 34',
 book:'M50 24 Q32 12 8 17 V78 Q30 72 50 85 Q70 72 92 78 V17 Q68 12 50 24 V85',
 star:'M50 6 L63 35 95 38 71 59 78 91 50 74 22 91 29 59 5 38 37 35 Z',
 house:'M6 45 L50 8 94 45 M17 37 V89 H40 V59 H60 V89 H83 V37',
 none:''
};
function build(){
 const [w,h,cap]=stocks[$('stock').value],roll=cap===1,start=+$('start').value;
 const order=[],seen=new Set(),mode=$('symbol').selectedIndex;
 const codes=records().map((cells,i)=>{
  const [name,room,id,contents,symbol,copies]=cells.map(v=>v.trim());
  const bad=s=>fail('Bin '+(i+1)+' — '+s);
  if(!name||name.length>40||room.length>32||id.length>20||/[\r\n\t]/.test(name+room+id))bad('Use a short category, room and ID on single lines.');
  if(!id&&mode!==2)bad('Enter a bin ID or select No QR code.');
  if(id&&seen.has(id.toUpperCase()))bad('Repeated ID. Use copies for a matching pair.');
  seen.add(id.toUpperCase());
  const lines=contents.split(/[|\r\n]/).map(s=>s.trim()).filter(Boolean);
  if(lines.length>3)bad('Use up to three contents lines.');
  const icon=symbol.toLowerCase()||'none';
  if(!Object.hasOwn(icons,icon))bad('Choose Shirt, Box, Book, Star, House or None.');
  if(!/^\d+$/.test(copies)||+copies<1||order.length+Number(copies)>120)bad('Use whole copies and up to 120 labels total.');
  const value=mode===2?'':mode===0?id:[id,room,name,...lines].filter(Boolean).join('\n');
  if(new TextEncoder().encode(value).length>180)bad('Shorten the QR text or encode the ID only.');
  const matrix=value?QR.create(value,{errorCorrectionLevel:'M'}).modules:null;
  for(let n=0;n<+copies;n++)order.push(i);
  return {name,room,id,lines,icon,value,matrix};
 });
 return {codes,order,start,w,h,cap,roll,pw:roll?w:612,ph:roll?h:792,pages:Math.ceil((order.length+start)/cap),tone:roll?'#111111':$('tone').value,design:$('design').selectedIndex};
}
function draw(j,i,c){
 const W=c.width=j.w*4,H=c.height=j.h*4,g=c.getContext('2d'),p=j.codes[i];
 g.fillStyle='white';g.fillRect(0,0,W,H);
 const rgb=j.tone.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 const dark=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]<.18;
 const ink=dark?j.tone:'#182721',fg=j.design?ink:dark?'white':'black';
 function line(s,x,y,limit,size,color,align='left'){
  if(!s)return;
  for(let px=Math.floor(size);px>=28;px--){
   g.font='bold '+px+'px Arial, sans-serif';
   if(g.measureText(s).width<=limit){g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y);return}
  }
  fail('Bin '+(i+1)+' — text too long. Shorten a line or use wider stock.');
 }
 const band=Math.floor(H*.22),y=30+band/2;
 g.fillStyle=j.tone;
 if(!j.design)g.fillRect(30,30,W-60,band);
 else g.fillRect(44,30+band,W-88,6);
 if(j.design===2){g.strokeStyle=j.tone;g.lineWidth=14;g.strokeRect(28,28,W-56,H-56)}
 const icon=icons[p.icon],side=Math.min(108,band*.72);
 if(icon){
  g.save();g.translate(60,y-side/2);g.scale(side/100,side/100);g.strokeStyle=fg;g.lineWidth=7;g.lineJoin='round';g.lineCap='round';g.stroke(new Path2D(icon));g.restore();
 }
 const x=icon?side+82:62,space=W-x-64;
 line(p.room,x,y,space*(p.id ? .59 : 1),band*.49,fg);
 line(p.id,W-62,y,space*(p.room ? .37 : 1),band*.49,fg,'right');
 const top=band+48,mid=(top+H-40)/2,qr=p.matrix?Math.floor(Math.min(W*.35,H*.56)):0;
 if(p.matrix){
  const m=p.matrix,k=Math.floor(qr/(m.size+8)),a=Math.floor(W-42-(qr+m.size*k)/2),b=Math.floor(mid-m.size*k/2);
  if(k<5)fail('Bin '+(i+1)+' — QR too dense. Use ID only or shorten the contents.');
  g.fillStyle='black';
  for(let r=0;r<m.size;r++)for(let t=0;t<m.size;t++)if(m.get(r,t))g.fillRect(a+t*k,b+r*k,k,k);
 }
 const room=W-qr-110,step=H*.115,heading=mid-p.lines.length*step/2;
 line(p.name,60,heading,room,H*.18,ink);
 p.lines.forEach((s,k)=>line(s,60,heading+H*.16+k*step,room,H*.09,'#222'));
 return c;
}


function refresh(){
 job=null;page=0;$('note').textContent='';
 const batch=$('mode').selectedIndex===1;
 $('manual').hidden=batch;$('bulk').hidden=!batch;$('tone').disabled=stocks[$('stock').value][2]===1;
 try{
 const j=build(),test=document.createElement('canvas');
 j.codes.forEach((p,i)=>draw(j,i,test));
 const prev=$('row').selectedIndex;
 $('row').replaceChildren(...j.codes.map((p,i)=>new Option((i+1)+' · '+[p.name,p.id].filter(Boolean).join(' · '),i)));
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
 draw(job,i,$('label'));const p=job.codes[i];$('encoded').textContent=p.value?'QR text · '+p.value:'No QR code';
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
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=pdf?'storage-bins.pdf':'storage-bin.png';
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
