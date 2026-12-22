(()=>{
'use strict';
const $=id=>document.getElementById(id);
const fail=message=>{throw Error(message)};
let image,job,timer;
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function sample(){
 const c=canvas(900,900),g=c.getContext('2d');g.scale(9,9);
 const paint=(color,path)=>{g.fillStyle=color;g.fill(new Path2D(path))};
 paint('#c83e48','M50 26 C12 10 5 46 24 69 Q50 108 76 69 C95 46 88 10 50 26');
 paint('#eb5950','M47 27 Q12 18 21 52 Q26 72 46 83 Q66 79 73 52 Q81 26 47 27');
 paint('#205745','M49 24 Q43 10 28 7 Q27 18 34 24 Q19 21 12 34 Q30 41 43 32 Q39 44 48 48 Q57 43 59 32 Q72 41 88 33 Q80 20 64 23 Q73 13 70 5 Q56 6 49 24');
 for(const [x,y] of [[28,46],[39,54],[51,61],[63,50],[74,43],[34,66],[48,76],[62,67]]){
  g.beginPath();g.ellipse(x,y,1.7,3,0,0,Math.PI*2);g.fillStyle='#ffdf96';g.fill();
 }
 return c;
}
// Visit only background pixels reachable from a page edge.
function flood(mask,w,h){
 const stack=new Int32Array(w*h);let n=0;
 function push(i){if(mask[i]===0){mask[i]=2;stack[n++]=i}}
 for(let x=0;x<w;x++){push(x);push(x+w*(h-1))}
 for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(n){
  const k=stack[--n];
  if(k%w)push(k-1);
  if(k%w<w-1)push(k+1);
  if(k>=w)push(k-w);
  if(k<w*(h-1))push(k+w);
 }
}
function trim(){
 const ratio=Math.min(1,2400/Math.max(image.width,image.height));
 const w=Math.max(1,Math.round(image.width*ratio)),h=Math.max(1,Math.round(image.height*ratio));
 const c=canvas(w,h),g=c.getContext('2d');
 g.drawImage(image,0,0,w,h);
 const data=g.getImageData(0,0,w,h),p=data.data,mask=new Uint8Array(w*h);
 const white=$('bg').selectedIndex===1,limit=255-Number($('tolerance').value);
 for(let k=0;k<mask.length;k++){
  const i=k*4;
  mask[k]=p[i+3]>=32&&(!white||Math.min(p[i],p[i+1],p[i+2])<limit)?1:0;
 }
 flood(mask,w,h);
 let l=w,r=-1,t=h,b=-1;
 for(let k=0;k<mask.length;k++){
  if(mask[k]===2){p[4*k+3]=0;continue}
  const x=k%w,y=Math.floor(k/w);
  l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b);
 }
 if(r<l)fail('No artwork remains. Lower the white tolerance or try another image.');
 g.putImageData(data,0,0);
 return {c,l,t,w:r-l+1,h:b-t+1};
}
// Dilate each horizontal run by a disk. Fill enclosed gaps before tracing.
function contour(data,w,h,r){
 const mask=new Uint8Array(w*h);
 const spans=Array.from({length:r*2+1},(_,i)=>Math.floor(Math.sqrt(r*r-(i-r)**2)));
 let runs=0;
 for(let y=0;y<h;y++){
  let x=0;
  while(x<w){
   if(data[(x+y*w)*4+3]<32){x++;continue}
   const left=x;
   while(x<w&&data[(x+y*w)*4+3]>=32)x++;
   if(++runs*(2*r+1)>6000000)fail('The edge is too noisy. Clean up small specks or use a simpler image.');
   for(let dy=-r;dy<=r;dy++){
    const dx=spans[dy+r],row=(y+dy)*w;
    mask.fill(1,row+left-dx,row+x+dx);
   }
  }
 }
 flood(mask,w,h);
 const edges=new Map(),stride=w+1;
 let count=0;
 function add(a,b){
  if(++count>90000)fail('Too many edge details. Clean up the image before tracing.');
  if(!edges.has(a))edges.set(a,[]);
  edges.get(a).push(b);
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const k=y*w+x;if(mask[k]===2)continue;
  const a=y*stride+x;
  if(!y||mask[k-w]===2)add(a,a+1);
  if(x===w-1||mask[k+1]===2)add(a+1,a+stride+1);
  if(y===h-1||mask[k+w]===2)add(a+stride+1,a+stride);
  if(!x||mask[k-1]===2)add(a+stride,a);
 }
 const paths=[];
 for(const start of edges.keys()){
  while(edges.get(start).length){
   let a=start,last=0,d='M'+(a%stride)+' '+Math.floor(a/stride);
   do{
    const options=edges.get(a);
    if(!options?.length)fail('Could not close an outline. Try another border width.');
    const turn=last===1?stride:last===stride?-1:last===-1?-stride:1;
    const idx=options.indexOf(a+turn);
    const next=options.splice(idx<0?0:idx,1)[0];
    if(last&&next-a!==last)d+='L'+(a%stride)+' '+Math.floor(a/stride);
    last=next-a;a=next;
   }while(a!==start);
   paths.push(d+'Z');
   if(paths.length>250)fail('Too many separate pieces. Remove stray pixels or increase the border.');
  }
 }
 if(!paths.length)fail('No visible silhouette at this size. Use a larger width.');
 return paths;
}
function build(){
 const width=$('width').valueAsNumber,border=$('border').valueAsNumber,qty=$('qty').valueAsNumber;
 if(!(width>=.5&&width<=5&&border>=.01&&border<=.3&&width-2*border>=.1))fail('Use a width of 0.5–5 inches and a border of 0.01–0.30 inches. Leave 0.1 inch for the image.');
 if(!Number.isInteger(qty)||qty<1||qty>100)fail('Enter 1–100 whole copies.');
 const src=trim(),w=Math.round(width*300),r=Math.round(border*300),iw=w-2*r,ih=Math.round(iw*src.h/src.w),h=ih+2*r;
 const [pw,ph]=$('paper').selectedIndex?[210/25.4,297/25.4]:[8.5,11];
 const cols=Math.floor((pw-.375)/(w/300+.125)),rows=Math.floor((ph-.375)/(h/300+.125)),cap=cols*rows;
 if(!cap||ih<1)fail('This shape does not fit. Reduce the width or crop the original.');
 const c=canvas(w,h),g=c.getContext('2d');
 g.drawImage(src.c,src.l,src.t,src.w,src.h,r,r,iw,ih);
 const paths=contour(g.getImageData(0,0,w,h).data,w,h,r);
 const d=paths.join(''),path=new Path2D(d);
 g.globalCompositeOperation='destination-over';g.fillStyle=$('color').value;g.fill(path);
 g.globalCompositeOperation='source-over';
 if($('guide').checked){
  g.save();g.clip(path);g.strokeStyle=$('line').value;g.lineWidth=4;g.lineJoin='round';g.stroke(path);g.restore();
 }
 return {c,w,h,d,pw,ph,cols,cap,qty,pieces:paths.length,ppi:Math.floor(300*src.w/iw),rect:src.l===0&&src.t===0&&src.w===src.c.width&&src.h===src.c.height};
}
function refresh(){
 clearTimeout(timer);job=null;$('valid').hidden=true;$('note').textContent='';
 $('tol').hidden=!$('bg').selectedIndex;$('level').textContent=$('tolerance').value;
 try{
  if(!image)fail('Choose an image or restore the sample.');
  const j=build(),c=$('artwork');c.width=j.w;c.height=j.h;c.getContext('2d').drawImage(j.c,0,0);
  $('summary').textContent=(j.w/300).toFixed(2)+' × '+(j.h/300).toFixed(2)+' in · '+j.pieces+(j.pieces===1?' outline':' outlines')+' · '+j.cap+' per sheet · '+Math.ceil(j.qty/j.cap)+' PDF page'+(j.qty>j.cap?'s':'');
  $('warning').textContent=[j.rect?'Artwork reaches all four edges. Check for a rectangular background.':'',j.pieces>1?'Separate pieces detected. Increase the border to join nearby parts.':'',j.ppi<300?'Source detail is about '+j.ppi+' ppi. Try a smaller width for sharper print.':''].filter(Boolean).join(' ');
  job=j;$('error').hidden=true;$('valid').hidden=false;
 }catch(e){$('error').textContent=e.message;$('error').hidden=false}
}
$('settings').oninput=e=>{
 if(e.target.id==='file')return;
 clearTimeout(timer);job=null;$('valid').hidden=true;$('level').textContent=$('tolerance').value;
 timer=setTimeout(refresh,120);
};
$('settings').onsubmit=e=>e.preventDefault();
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 clearTimeout(timer);$('work').inert=true;
 try{
  if(!['image/png','image/jpeg'].includes(f.type)||f.size>10000000)fail('Use a PNG or JPG up to 10 MB.');
  const next=await createImageBitmap(f).catch(()=>fail('Could not read this image. Try a PNG or JPG.'));
  if(next.width*next.height>24000000){next.close();fail('Use an image of 24 megapixels or less.')}
  image?.close?.();image=next;$('bg').selectedIndex=f.type==='image/jpeg'?1:0;refresh();
 }catch(err){
  e.target.value='';image?.close?.();image=null;job=null;$('valid').hidden=true;$('error').hidden=false;$('error').textContent=err.message;
 }finally{$('work').inert=false}
};
$('settings').onreset=()=>setTimeout(()=>{image?.close?.();image=sample();refresh()},0);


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
async function save(type){
 if(!job)return;
 const j=job;$('work').inert=true;$('note').textContent='Preparing file…';
 try{
  let blob;
  if(type==='svg'){
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+j.w/300+'in" height="'+j.h/300+'in" viewBox="0 0 '+j.w+' '+j.h+'"><path fill="none" stroke="'+$('line').value+'" stroke-width="1" d="'+j.d+'"/></svg>';
   blob=new Blob([svg],{type:'image/svg+xml'});
  }else if(type==='png')blob=await physical(await png(j.c));
  else{
   const doc=await window.PBCode.PDFDocument.create();
   const art=await doc.embedPng(await (await png(j.c)).arrayBuffer());
   const width=j.w*.24,height=j.h*.24;
   let sheet;
   for(let i=0;i<j.qty;i++){
    const slot=i%j.cap;
    if(!slot)sheet=doc.addPage([j.pw*72,j.ph*72]);
    sheet.drawImage(art,{width,height,x:18+slot%j.cols*(width+9),y:j.ph*72-18-height-Math.floor(slot/j.cols)*(height+9)});
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sticker-outline.'+type;
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready.';
 }catch{$('note').textContent='Export failed. Try a smaller design.'}finally{$('work').inert=false}
}
for(const type of ['pdf','svg','png'])$(type).onclick=()=>save(type);
image=sample();refresh();
})();
