(()=>{
'use strict';
const $=id=>document.getElementById(id);
const fail=m=>{throw Error(m)};
let image,job,page=0,rectHeight='1.5';
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function sample(){
 const c=canvas(1200,760),g=c.getContext('2d');
 g.fillStyle='#ffebcb';g.fillRect(0,0,1200,760);
 g.fillStyle='#d56835';g.beginPath();g.arc(600,215,118,Math.PI,2*Math.PI);g.fill();
 g.strokeStyle='#d56835';g.lineWidth=14;
 for(let i=0;i<9;i++){
  const t=i*Math.PI/8;
  g.beginPath();g.moveTo(600+145*Math.cos(t),215-145*Math.sin(t));g.lineTo(600+182*Math.cos(t),215-182*Math.sin(t));g.stroke();
 }
 g.fillStyle='#20513f';g.textAlign='center';g.font='bold 172px Georgia';g.fillText('Thank you',600,438);
 g.font='bold 51px Arial';g.fillText('F O R   Y O U R   O R D E R',600,562);
 g.fillRect(464,642,272,8);
 return c;
}
const example=sample();
function number(id,min,max){
 const v=$(id).valueAsNumber;
 if(!Number.isFinite(v)||v<min||v>max)fail('Set '+$(id).labels[0].textContent+' between '+min+' and '+max+'.');
 return v;
}
function build(){
 const mode=$('mode').selectedIndex,shape=$('shape').selectedIndex,style=$('style').selectedIndex;
 const src=mode===0?example:mode===1?image:null;
 if(mode===1&&!src)fail('Select a PNG or JPG to preview your sheet.');
 const [W,H]=$('paper').selectedIndex?[210/25.4,297/25.4]:[8.5,11];
 const w=number('width',.5,7.5),h=shape?w:number('height',.5,10),qty=number('qty',1,200);
 if(!Number.isInteger(qty))fail('Use a whole number of copies.');
 const margin=number('margin',.25,2),gap=number('gap',.125,1),b=src?number('inset',0,2):0;
 if(Math.min(w,h)<=2*b)fail('Reduce the white inset to leave space for artwork.');
 if(style===2&&gap<.25)fail('Use a gap of at least 0.25 inch for outside corner marks.');
 const ruler=$('ruler').checked,offset=ruler ? .5 : 0;
 const edge=style===2?Math.max(margin,.375):margin;
 const cols=Math.floor((W-2*edge+gap+1e-8)/(w+gap)),rows=Math.floor((H-2*edge-offset+gap+1e-8)/(h+gap));
 if(cols<1||rows<1)fail('This size will not fit inside the margins. Reduce the dimensions or margin.');
 const cap=cols*rows,pages=Math.ceil(qty/cap);
 if(pages>10)fail('Reduce copies or size to stay within 10 sheets.');
 const x0=(W-cols*w-(cols-1)*gap)/2,y0=edge+offset;
 const s=!src?0:$('fit').selectedIndex?Math.max((w-2*b)/src.width,(h-2*b)/src.height):shape===2?(w-2*b)/Math.hypot(src.width,src.height):Math.min((w-2*b)/src.width,(h-2*b)/src.height);
 return {W,H,w,h,qty,cols,rows,cap,pages,shape,style,src,s,b,gap,margin,ruler,x0,y0};
}
function tile(j,dpi){
 const {w,h,shape,style,b,s,src}=j,pad=style===2 ? .12 : 0;
 const tw=w+2*pad,th=h+2*pad,c=canvas(Math.round(tw*dpi),Math.round(th*dpi)),g=c.getContext('2d');
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 g.scale(c.width/tw,c.height/th);g.translate(pad,pad);
 function outline(inset){
  g.beginPath();
  if(shape===2)g.arc(w/2,h/2,w/2-inset,0,Math.PI*2);
  else g.rect(inset,inset,w-2*inset,h-2*inset);
 }
 if(src){
  g.save();outline(b);g.clip();g.imageSmoothingQuality='high';
  g.drawImage(src,(w-src.width*s)/2,(h-src.height*s)/2,src.width*s,src.height*s);g.restore();
 }
 g.strokeStyle='#626962';g.lineWidth=Math.max(.005,1/dpi);
 if(style===2){
  g.beginPath();
  for(const x of [0,w])for(const y of [0,h]){
   const dx=x?1:-1,dy=y?1:-1;
   g.moveTo(x+dx*.025,y);g.lineTo(x+dx*.115,y);g.moveTo(x,y+dy*.025);g.lineTo(x,y+dy*.115);
  }
 }else{
  if(style===1)g.setLineDash([.07,.045]);
  outline(g.lineWidth/2);
 }
 g.stroke();return {c,tw,th,pad};
}
function draw(j,p,c,dpi){
 c.width=Math.round(j.W*dpi);c.height=Math.round(j.H*dpi);
 const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 g.scale(c.width/j.W,c.height/j.H);
 if(j.ruler){
  g.save();g.translate(j.margin,j.margin+.18);g.strokeStyle=g.fillStyle='#173c30';g.lineWidth=.012;
  g.beginPath();g.moveTo(0,0);g.lineTo(1,0);
  for(const x of [0,1]){g.moveTo(x,-.09);g.lineTo(x,.09)}g.stroke();
  g.font='bold 0.145px Arial';g.textBaseline='middle';g.fillText('1 inch / 25.4 mm     •     Print at 100%',1.14,0);g.restore();
 }
 const {tw,th,pad,c:art}=tile(j,dpi);
 const count=Math.min(j.cap,j.qty-p*j.cap);
 for(let i=0;i<count;i++)g.drawImage(art,j.x0+i%j.cols*(j.w+j.gap)-pad,j.y0+Math.floor(i/j.cols)*(j.h+j.gap)-pad,tw,th);
 return count;
}
function preview(){
 const count=draw(job,page,$('sheet'),96);
 $('page').textContent='Page '+(page+1)+' of '+job.pages+' · '+count+' guides';
 $('prev').disabled=!page;$('next').disabled=page===job.pages-1;
}
function refresh(){
 const shape=$('shape').selectedIndex,mode=$('mode').selectedIndex;
 $('upload').hidden=mode!==1;$('place').hidden=mode===2;$('inset').disabled=mode===2;
 $('height').disabled=!!shape;if(shape)$('height').value=$('width').value;
 $('dimension').textContent=shape===2?'Diameter':'Width';
 $('style').options[2].disabled=shape===2;
 if(shape===2&&$('style').selectedIndex===2)$('style').selectedIndex=0;
 $('note').textContent='';page=0;
 try{
  job=build();preview();
  $('summary').textContent=job.cols+' across × '+job.rows+' down · '+job.cap+' per sheet · '+job.pages+' PDF '+(job.pages===1?'page':'pages');
  $('tip').textContent=(job.src&&1/job.s<299.99?'Source below 300 ppi. Try a larger image. ':'')+(job.style===2?'Keep the outside ticks until you have marked the cut lines.':'Trim just inside the printed outline.');
 }catch(e){job=null;$('error').textContent=e.message}
 $('valid').hidden=!job;$('error').hidden=!!job;
}
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 image?.close();image=null;$('work').inert=true;
 try{
  if(!['image/png','image/jpeg'].includes(f.type)||f.size>10000000)fail('Choose a PNG or JPG up to 10 MB.');
  const img=await createImageBitmap(f).catch(()=>fail('Unable to read this image.'));
  if(img.width*img.height>24000000){img.close();fail('Please use an image up to 24 megapixels.')}
  image=img;refresh();
 }catch(err){job=null;$('valid').hidden=true;$('error').hidden=false;$('error').textContent=err.message;e.target.value=''}
 finally{$('work').inert=false}
};
$('settings').oninput=e=>{if(e.target.id==='height')rectHeight=$('height').value;
 if(e.target.id==='shape'&&!$('shape').selectedIndex)$('height').value=rectHeight;
 if(e.target.id!=='file')refresh()};
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(()=>{image?.close();image=null;rectHeight='1.5';refresh()},0);
$('prev').onclick=()=>{if(page>0){page--;preview()}};
$('next').onclick=()=>{if(page+1<job.pages){page++;preview()}};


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
   const doc=await window.PBCode.PDFDocument.create();
   const {tw,th,pad,c:art}=tile(j,300);
   const img=await doc.embedPng(await (await png(art)).arrayBuffer());
   for(let p=0;p<j.pages;p++){
    const sheet=doc.addPage([j.W*72,j.H*72]);
    if(j.ruler){
     const x=j.margin*72,y=(j.H-j.margin-.18)*72;
     sheet.drawLine({start:{x,y},end:{x:x+72,y},thickness:.8});
     for(const a of [x,x+72])sheet.drawLine({start:{x:a,y:y-6},end:{x:a,y:y+6},thickness:.8});
     sheet.drawText('1 inch / 25.4 mm     -     Print at 100%',{x:x+82,y:y-3,size:10});
    }
    const count=Math.min(j.cap,j.qty-p*j.cap);
    for(let i=0;i<count;i++){
     const x=j.x0+i%j.cols*(j.w+j.gap)-pad,y=j.y0+Math.floor(i/j.cols)*(j.h+j.gap)-pad;
     sheet.drawImage(img,{x:x*72,y:(j.H-y-th)*72,width:tw*72,height:th*72});
    }
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }else{
   draw(j,page,c,300);blob=await physical(await png(c));
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=pdf?'cutting-guides.pdf':'cutting-guide-'+(page+1)+'.png';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready. Test one page at actual size.';
 }catch{$('note').textContent='Could not export. Try a smaller batch or reload the page.'}
 finally{c.width=c.height=1;$('work').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
refresh();
})();
