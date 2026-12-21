(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {QR,PDFDocument}=window.PBCode;
const stocks={5163:[288,144,10],5164:[288,240,6],3:[216,144,1],4:[288,144,1],2:[144,72,1]};
const fail=s=>{throw new Error(s)};
let job,page=0;
function draw(j,i,c){
 const W=c.width=j.w*4,H=c.height=j.h*4,g=c.getContext('2d'),p=j.codes[i];
 g.fillStyle='white';g.fillRect(0,0,W,H);
 const pad=Math.round(W*.035),band=Math.round(H*.20);
 function text(str,x,y,max,size,color){
  if(!str)return;
  for(let px=Math.floor(size);px>=26;px--){
   g.font='bold '+px+'px Arial, sans-serif';
   if(g.measureText(str).width<=max){
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=color;g.fillText(str,x,y);return;
   }
  }
  fail('Text will not fit. Shorten the header, group or ID, or choose a larger tag.');
 }
 g.fillStyle=j.tone;g.fillRect(pad,pad,W-2*pad,band);
 text(j.owner,W/2,pad+band/2,W-3*pad,band*.64,'white');
 const side=Math.min(Math.floor(W*.43),H-2*pad-band);
 const code=p.matrix,step=Math.floor(side/(code.size+8));
 if(step<5)fail('This QR is too dense for this tag. Use a larger label or encode the ID only.');
 const cy=(H+band)/2,left=pad+Math.floor((side-code.size*step)/2),top=Math.floor(cy-code.size*step/2);
 g.fillStyle='#000';
 for(let r=0;r<code.size;r++)for(let k=0;k<code.size;k++)if(code.get(r,k))g.fillRect(left+k*step,top+r*step,step,step);
 const x=(W+side)/2,room=W-side-2*pad;
 text('ASSET ID',x,cy-H*.17,room,H*.095,j.tone);
 text(p.id,x,cy+(j.group?0:H*.035),room,H*.182,'black');
 text(j.group,x,cy+H*.177,room,H*.104,'black');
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
 draw(job,i,$('label'));$('encoded').textContent='Scan value · '+job.codes[i].value;
}
function layout(){
 const cap=stocks[$('stock').value][2];
 $('position').hidden=cap===1;
 $('start').replaceChildren(...Array.from({length:cap},(_,i)=>new Option((i+1)+' · Row '+(Math.floor(i/2)+1)+(i%2?', right':', left'),i)));
 refresh();
}
function build(){
 const list=$('mode').value==='list',url=$('type').value==='url';
 $('series').hidden=list;$('list').hidden=!list;$('link').hidden=!url;
 let ids,base='';
 if(list)ids=$('ids').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 else{
  const first=$('first').value,prefix=$('prefix').value.trim(),n=+$('count').value;
  if(!Number.isInteger(n)||n<1||n>60)fail('Choose 1–60 assets.');
  if(!/^\d{1,8}$/.test(first)||Number(first)+n-1>99999999)fail('Use a starting number and final number within eight digits.');
  ids=Array.from({length:n},(_,i)=>prefix+String(Number(first)+i).padStart(first.length,'0'));
 }
 if(!ids.length||ids.length>60)fail('Enter 1–60 asset IDs.');
 const seen=new Set();
 for(const id of ids){
  if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,21}$/.test(id))fail('Use 1–22 characters per ID. Begin with a letter or digit and use only letters, numbers, dots, dashes or underscores.');
  if(seen.has(id.toUpperCase()))fail('Duplicate asset ID: '+id+'. Use copies for a spare tag.');
  seen.add(id.toUpperCase());
 }
 if(url){
  const raw=$('base').value.trim();
  let u;
  try{u=new URL(raw)}catch{fail('Enter the full HTTPS folder address for your records.')}
  if(!/^https:\/\/[^/]/i.test(raw)||/[?#\\\s]/.test(raw)||u.username||u.password)fail('Use an HTTPS folder without credentials, spaces, queries or fragments.');
  base=u.href.endsWith('/')?u.href:u.href+'/';
 }
 const owner=$('owner').value.trim(),group=$('group').value.trim(),copies=+$('copies').value,qty=ids.length;
 if(!owner)fail('Enter an organization or header.');
 if(!Number.isInteger(copies)||copies<1||copies>10||qty*copies>120)fail('Choose 1–10 copies and at most 120 tags total.');
 const [w,h,cap]=stocks[$('stock').value],roll=cap===1,start=+$('start').value;
 const codes=ids.map(id=>({id,value:base+id,matrix:QR.create(base+id,{errorCorrectionLevel:'M'}).modules}));
 const pages=Math.ceil((start+qty*copies)/cap);
 return {codes,pages,copies,start,w,h,cap,roll,pw:roll?w:612,ph:roll?h:792,owner,group,tone:roll?'#111111':$('tone').value};
}
function refresh(){
 job=null;page=0;$('note').textContent='';
 $('tone').disabled=stocks[$('stock').value][2]===1;
 try{
 const j=build(),{codes,copies,pages}=j,qty=codes.length;
 const test=document.createElement('canvas');
 for(let i=0;i<qty;i++)draw(j,i,test);
 const prev=$('row').selectedIndex;
 $('row').replaceChildren(...codes.map((p,i)=>new Option(p.id,i)));
 $('row').selectedIndex=Math.max(0,Math.min(prev,qty-1));
 job=j;page=Math.floor((j.start+$('row').selectedIndex*copies)/j.cap);single();preview();
 $('summary').textContent=qty+(qty===1?' asset · ':' assets · ')+qty*copies+(qty*copies===1?' tag · ':' tags · ')+pages+(pages===1?' PDF page':' PDF pages');
 }catch(e){job=null;$('error').textContent=e.message}
 $('error').hidden=!!job;$('valid').hidden=!job;
}
$('manifest').onclick=()=>{
 if(!job)return;
 const text=['Asset ID\tQR content',...job.codes.map(p=>p.id+'\t'+p.value)].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download='asset-scan-list.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};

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
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=pdf?'asset-tags.pdf':'asset-'+j.codes[$('row').selectedIndex].id.replaceAll('/','-')+'.png';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready. Test a sample at actual size.';
 }catch{$('note').textContent='Export failed. Try a smaller batch.'}finally{$('work').inert=false}
}
$('settings').oninput=e=>e.target.id==='stock'?layout():refresh();
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(()=>{$("row").selectedIndex=0;layout()},0);
$('row').onchange=()=>{page=Math.floor((job.start+$('row').selectedIndex*job.copies)/job.cap);single();preview()};
$('prev').onclick=()=>{if(page>0){page--;preview()}};
$('next').onclick=()=>{if(page<job.pages-1){page++;preview()}};
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
layout();
})();
