(()=>{
'use strict';
const $=id=>document.getElementById(id);
const fields=['shape','width','height','qty','fit'];
let items=[],selected=0,samples=true,job,page=0;
const fail=m=>{throw Error(m)};
function canvas(w,h){
 const el=document.createElement('canvas');el.width=w;el.height=h;return el;
}
function sample(index){
 const c=canvas(900,900),g=c.getContext('2d');
 g.scale(9,9);
 const path=(d,color)=>{g.fillStyle=color;g.fill(new Path2D(d))};
 function dot(x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()}
 g.fillStyle=['#fce6cc','#dbeadb','#f8d8cd'][index];g.fillRect(0,0,100,100);
 const green='#205643';
 if(index===0){
 dot(50,60,29,'#e76528');dot(40,50,3,'#ffb251');dot(35,56,2,'#ffb251');
 path('M49 34Q44 6 18 16Q24 36 49 34M50 34Q57 8 80 17Q74 34 50 34',green);
 }else if(index===1){
 g.strokeStyle=green;g.lineWidth=3;g.stroke(new Path2D('M25 63 Q48 47 53 23 L74 63'));
 path('M53 23Q67 3 87 22Q73 36 53 23',green);
 for(const x of [29,70]){dot(x,67,17,'#b63442');dot(x-6,61,3,'#ffaea3')}
 }else{
 for(let k=0;k<8;k++){let a=k*Math.PI/4;dot(50+23*Math.cos(a),50+23*Math.sin(a),14,'#fffef4')}
 dot(50,50,16,'#e6a222');
 }
 return c;
}
function make(image,name){return {image,name,width:'1.8',height:'1.8',shape:0,fit:1,qty:'1'}}
function reset(){
 items.forEach(d=>d.image.close?.());
 samples=true;
 items=['Citrus','Cherries','Daisy'].map((n,i)=>({...make(sample(i),n),qty:'4',shape:i===1?1:0}));
 $('status').textContent='';select(0);
}
function select(i){
 selected=i;
 $('thumbs').replaceChildren(...items.map((d,k)=>{
  const btn=document.createElement('button'),c=canvas(96,96),s=96/Math.max(d.image.width,d.image.height);
  const w=d.image.width*s,h=d.image.height*s;
  c.getContext('2d').drawImage(d.image,(96-w)/2,(96-h)/2,w,h);
  c.setAttribute('aria-hidden','true');btn.type='button';btn.title='Edit '+d.name;btn.setAttribute('aria-label','Edit '+d.name+' ('+(k+1)+' of '+items.length+')');btn.setAttribute('aria-pressed',String(i===k));btn.append(c);
  btn.onclick=()=>{select(k);$('thumbs').children[k].focus()};return btn;
 }));
 $('edit').hidden=!items.length;
 if(items.length){
  const d=items[i];$('name').textContent=d.name;
  for(const f of fields)if(f==='shape'||f==='fit')$(f).selectedIndex=d[f];else $(f).value=d[f];
 }
 refresh();
}
$('files').onchange=async e=>{
 const files=Array.from(e.target.files);if(!files.length)return;
 e.target.value='';const added=[];
 $('work').inert=true;$('status').textContent='Reading images…';
 try{
  const keep=samples?[]:items;
  if(keep.length+files.length>12)fail('Choose up to 12 designs in total.');
  let pixels=keep.reduce((s,d)=>s+d.image.width*d.image.height,0);
  for(const f of files){
   if(!['image/png','image/jpeg'].includes(f.type)||f.size>10000000)fail('Use PNG or JPG files up to 10 MB each.');
   const image=await createImageBitmap(f).catch(()=>fail('Could not read '+f.name+'. Try another PNG or JPG.'));
   added.push(make(image,f.name));
   pixels+=image.width*image.height;
   if(pixels>40000000)fail('Reduce the total image resolution to 40 megapixels.');
  }
  samples=false;items=keep.concat(added);$('status').textContent='';select(keep.length);
 }catch(err){added.forEach(d=>d.image.close());$('status').textContent=err.message+' Previous sheet unchanged.'}
 finally{$('work').inert=false}
};
$('remove').onclick=()=>{
 items.splice(selected,1)[0].image.close?.();$('status').textContent='';
 if(!items.length)samples=false;
 select(Math.max(0,selected-1));
};
function scale(d,b){
 const w=d.w-2*b,h=d.h-2*b,x=w/d.image.width,y=h/d.image.height;
 return d.fit?Math.max(x,y):d.shape===0?w/Math.hypot(d.image.width,d.image.height):Math.min(x,y);
}
function arrange(){
 if(!items.length)fail('Choose a PNG or JPG to start a new sheet.');
 const [W,H]=$('paper').selectedIndex?[210/25.4,297/25.4]:[8.5,11];
 const m=$('margin').valueAsNumber,gap=$('gap').valueAsNumber,b=$('border').valueAsNumber;
 if(![m,gap,b].every(v=>Number.isFinite(v)&&v>=0))fail('Use zero or a positive value for margin, gap and border.');
 const maxW=W-2*m,maxH=H-2*m;
 let total=0;
 const designs=items.map((item,i)=>{
  const w=+item.width,h=item.shape===2?+item.height:w,n=+item.qty;
  const bad=msg=>fail(item.name+' — '+msg);
  if(w<.25||h<.25||w>maxW||h>maxH)bad('Use at least 0.25 inch per side and fit within the page margins.');
  if(Math.min(w,h)-2*b<.01)bad('Reduce the white border or increase the sticker size.');
  if(!Number.isInteger(n)||n<1||(total+=n)>500)bad('Use whole copies, up to 500 stickers total.');
  const d={...item,i,w,h,n};
  d.ppi=Math.floor(1/scale(d,b)+1e-8);
  d.capacity=Math.floor((maxW+gap+1e-8)/(w+gap))*Math.floor((maxH+gap+1e-8)/(h+gap));
  return d;
 });
 const pages=[[]];let x=m,y=m,row=0;
 for(const d of [...designs].sort((a,b)=>b.h-a.h||b.w-a.w)){
  for(let i=0;i<d.n;i++){
   if(x+d.w>W-m+1e-8){x=m;y+=row+gap;row=0}
   if(y+d.h>H-m+1e-8){
    if(pages.length>=10)fail('This batch exceeds 10 sheets. Reduce copies or split the batch.');
    pages.push([]);x=y=m;row=0;
   }
   pages.at(-1).push({x,y,d});x+=d.w+gap;row=Math.max(row,d.h);
  }
 }
 return {W,H,pages,designs,total,b,guides:$('guides').checked,clear:$('clear').checked};
}
function draw(c,j,index,dpi,clear){
 c.width=Math.round(j.W*dpi);c.height=Math.round(j.H*dpi);
 const g=c.getContext('2d');g.scale(dpi,dpi);g.imageSmoothingQuality='high';
 if(!clear){g.fillStyle='white';g.fillRect(0,0,j.W+1,j.H+1)}
 for(const {d,x,y} of j.pages[index]){
  const shape=inset=>{
   g.beginPath();
   if(d.shape===0)g.arc(x+d.w/2,y+d.h/2,d.w/2-inset,0,2*Math.PI);
   else g.rect(x+inset,y+inset,d.w-inset*2,d.h-inset*2);
  };
  g.save();shape(0);g.fillStyle='white';g.fill();
  shape(j.b);g.clip();
  const s=scale(d,j.b),w=s*d.image.width,h=s*d.image.height;
  g.drawImage(d.image,x+(d.w-w)/2,y+(d.h-h)/2,w,h);
  g.restore();
  if(j.guides){shape(.003);g.strokeStyle='#8b908e';g.lineWidth=Math.max(.006,.7/dpi);g.stroke()}
 }
}
function preview(){
 draw($('sheet'),job,page,80,job.clear);
 $('page').textContent='Sheet '+(page+1)+' of '+job.pages.length+' · '+job.pages[page].length+(job.pages[page].length===1?' sticker':' stickers');
 $('prev').disabled=!page;$('next').disabled=page===job.pages.length-1;
}
function refresh(){
 job=null;$('note').textContent='';$('resolution').textContent='';
 const item=items[selected];
 if(item){
  $('dimension').textContent=item.shape===0?'Diameter':'Width';
  $('height').disabled=item.shape!==2;
  if(item.shape!==2)$('height').value=item.width;
 }
 try{
  job=arrange();
  const d=job.designs[selected];
  $('resolution').textContent=d.capacity+' per sheet if used alone · '+d.ppi+' ppi at this size.'+(d.ppi<300?' For sharper detail, use a larger source image or print smaller.':'');
  $('summary').textContent=job.total+(job.total===1?' sticker on ':' stickers across ')+job.pages.length+(job.pages.length===1?' sheet':' sheets');
  page=job.pages.findIndex(list=>list.some(p=>p.d.i===selected));preview();
 }catch(e){job=null;$('error').textContent=e.message}
 $('error').hidden=!!job;$('valid').hidden=!job;
}
$('settings').oninput=e=>{
 const t=e.target;if(t.id==='files')return;
 if(fields.includes(t.id)){
  const item=items[selected];
  item[t.id]=t.tagName==='SELECT'?t.selectedIndex:t.value;
  if(t.id==='shape'&&item.shape===2)$('height').value=item.height;
 }
 refresh();
};
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(reset,0);
$('prev').onclick=()=>{if(page>0){page--;preview()}};
$('next').onclick=()=>{if(page+1<job.pages.length){page++;preview()}};


const png=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG export failed')),'image/png'));
// Set PNG physical resolution to 300 pixels per inch (11,811 pixels per metre).
async function physical(blob){
 const bytes=new Uint8Array(await blob.arrayBuffer()),v=new DataView(bytes.buffer);
 const chunk=new Uint8Array(21),view=new DataView(chunk.buffer);
 view.setUint32(0,9);chunk.set([112,72,89,115],4);
 view.setUint32(8,11811);view.setUint32(12,11811);chunk[16]=1;
 let crc=0xffffffff;
 for(const b of chunk.slice(4,17)){
  crc^=b;
  for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
 }
 view.setUint32(17,crc^0xffffffff);
 const parts=[bytes.subarray(0,33),chunk];
 for(let pos=33;pos<bytes.length;){
  const end=pos+12+v.getUint32(pos);
  if(v.getUint32(pos+4)!==0x70485973)parts.push(bytes.subarray(pos,end));
  pos=end;
 }
 return new Blob(parts,{type:'image/png'});
}
async function save(pdf){
 if(!job)return;
 const c=canvas(1,1),j=job;$('work').inert=true;
 try{
  let blob;
  if(pdf){
   const doc=await window.PBCode.PDFDocument.create(),images=new Map();
   for(let n=0;n<j.pages.length;n++){
    $('note').textContent='Preparing sheet '+(n+1)+'…';
    const sheet=doc.addPage([j.W*72,j.H*72]);
    // Embed each sticker once and reuse its full-resolution artwork across copies.
    for(const {x,y,d} of j.pages[n]){
     if(!images.has(d.i)){
      draw(c,{...j,W:d.w,H:d.h,pages:[[{x:0,y:0,d}]]},0,300,true);
      const image=await doc.embedPng(await (await png(c)).arrayBuffer());
      await image.embed();images.set(d.i,image);
     }
     sheet.drawImage(images.get(d.i),{x:x*72,y:(j.H-y-d.h)*72,width:d.w*72,height:d.h*72});
    }
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }else{
   draw(c,j,page,300,j.clear);blob=await physical(await png(c));
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=pdf?'sticker-sheets.pdf':'sticker-sheet-'+(page+1)+'.png';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready. Test one page at actual size.';
 }catch{$('note').textContent='Could not export. Try a smaller batch or reload the page.'}
 finally{c.width=c.height=1;$('work').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
reset();
})();
