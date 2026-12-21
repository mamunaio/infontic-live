(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {JsBarcode,QR,PDFDocument}=window.PBCode;
const stocks={5163:[288,144,10],5164:[288,240,6],3:[216,144,1],4:[288,144,1],5:[288,216,1]};
const fail=s=>{throw new Error(s)};
let job,page=0;
function draw(j,i,c){
 const W=c.width=j.w*4,H=c.height=j.h*4,g=c.getContext('2d'),p=j.codes[i];
 g.fillStyle='white';g.fillRect(0,0,W,H);
 function text(str,x,y,max,size,color){
  while(size>32){g.font='bold '+size+'px Arial, sans-serif';if(g.measureText(str).width<=max)break;size--}
  if(size<=32)fail('Shorten the header or location code.');
  g.textBaseline='middle';g.textAlign='center';g.fillStyle=color;g.fillText(str,x,y);
 }
 const band=H*.19;
 g.fillStyle=j.tone;g.fillRect(24,24,W-48,band);
 text(j.zone,W/2,24+band/2,W-280,band*.61,'white');
 if(j.arrow){
  g.save();g.translate(W-92,24+band/2);g.rotate([0,0,Math.PI,-Math.PI/2,Math.PI/2][j.arrow]);
  g.fillStyle='white';g.beginPath();g.moveTo(0,-37);for(const [x,y] of [[34,-2],[11,-2],[11,34],[-11,34],[-11,-2],[-34,-2]])g.lineTo(x,y);g.fill();g.restore();
 }
 const code=p.matrix;
 if(j.qr){
  const step=Math.floor(Math.min(H*.65,W*.46)/(code.size+8));
  const l=Math.floor((W*.5-code.size*step)/2),t=Math.floor(H*.61-code.size*step/2);
  g.fillStyle='black';
  for(let r=0;r<code.size;r++)for(let k=0;k<code.size;k++)if(code.get(r,k))g.fillRect(l+k*step,t+r*step,step,step);
  text('LOCATION',W*.736,H*.51,W*.43,44,'#333');
  text(p.id,W*.736,H*.65,W*.44,96,'black');
 }else{
  text(p.id,W/2,H*.41,W-72,H*.25,'black');
  const x=Math.floor((W-code.length*p.step)/2);
  for(let k=0;k<code.length;k++)if(code[k]==='1')g.fillRect(x+k*p.step,Math.round(H*.59),p.step,Math.floor(H*.34));
 }
 return c;
}
function slots(j,n,fn){
 for(let s=0;s<j.cap;s++){
  const ix=Math.floor((n*j.cap+s-j.start)/j.copies);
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
 draw(job,i,$('label'));$('encoded').textContent='Scan value · '+job.codes[i].id;
}
function layout(){
 const cap=stocks[$('stock').value][2];
 $('position').hidden=cap===1;
 $('start').replaceChildren(...Array.from({length:cap},(_,i)=>new Option((i+1)+' · Row '+(Math.floor(i/2)+1)+(i%2?', right':', left'),i)));
 refresh();
}
function refresh(){
 job=null;page=0;$('note').textContent='';
 try{
 const ids=['aisle','rack','level'].map(k=>$(k).value.trim());
 if(ids.some(s=>!/^[a-zA-Z0-9]{1,6}$/.test(s)))fail('Enter 1–6 letters or digits for aisle, rack and level.');
 const bin=$('bin').value,qty=+$('count').value,copies=+$('copies').value,zone=$('zone').value.trim();
 if(!/^\d{1,6}$/.test(bin)||+bin+qty-1>999999)fail('Use bin numbers from 0 to 999999.');
 if(!Number.isInteger(qty)||qty<1||qty>60||!Number.isInteger(copies)||copies<1||copies>10||qty*copies>120)fail('Choose 1–60 bins and 1–10 copies, up to 120 labels total.');
 if(!zone)fail('Enter a short header such as PICK FACE.');
 const [w,h,cap]=stocks[$('stock').value],roll=cap===1,start=+$('start').value,qr=$('type').value==='qr';
 const codes=Array.from({length:qty},(_,i)=>{
 const id=[...ids,String(+bin+i).padStart(bin.length,'0')].join($('sep').value);
 if(qr)return {id,matrix:QR.create(id,{errorCorrectionLevel:'M'}).modules};
 const out={};JsBarcode(out,id,{format:'CODE128',displayValue:false});
 const matrix=out.encodings.map(e=>e.data).join(''),step=Math.floor((w*4-48)/(matrix.length+22));
 if(step<3)fail('This barcode is too dense. Shorten the code, try wider stock or use QR.');
 return {id,matrix,step};
 });
 const pages=Math.ceil((start+qty*copies)/cap);
 const j={codes,pages,copies,start,w,h,cap,roll,pw:roll?w:612,ph:roll?h:792,qr,zone,tone:$('tone').value,arrow:$('arrow').selectedIndex};
 const test=document.createElement('canvas');
 draw(j,qty-1,test);
 const prev=$('row').selectedIndex;
 $('row').replaceChildren(...codes.map((p,i)=>new Option(p.id,i)));
 $('row').selectedIndex=Math.max(0,Math.min(prev,qty-1));
 job=j;single();preview();
 $('summary').textContent=qty+(qty===1?' location · ':' locations · ')+qty*copies+(qty*copies===1?' label · ':' labels · ')+pages+(pages===1?' PDF page':' PDF pages');
 }catch(e){job=null;$('error').textContent=e.message}
 $('error').hidden=!!job;$('valid').hidden=!job;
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
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=pdf?'warehouse-bins.pdf':'bin-'+j.codes[$('row').selectedIndex].id.replaceAll('/','-')+'.png';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready. Test a sample at actual size.';
 }catch{$('note').textContent='Export failed. Try a smaller batch.'}finally{$('work').inert=false}
}
$('settings').oninput=e=>e.target.id==='stock'?layout():refresh();
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(layout,0);
$('row').onchange=()=>{page=Math.floor((job.start+$('row').selectedIndex*job.copies)/job.cap);single();preview()};
$('prev').onclick=()=>{if(page>0){page--;preview()}};
$('next').onclick=()=>{if(page<job.pages-1){page++;preview()}};
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
layout();
})();
