(()=>{
'use strict';
const $=id=>document.getElementById(id),val=id=>$(id).value;
let image,job,page=0;
const fail=s=>{throw Error(s)};
function layout(d){
 const [w,h]=$('paper').selectedIndex?[210/25.4,297/25.4]:[8.5,11];
 // The last circle needs no trailing gap.
 const count=length=>Math.floor((length-.5+.125+1e-8)/(d+.125));
 const cols=count(w),rows=count(h);
 return {w,h,cols,rows,cap:cols*rows};
}
const choices=[1,1.5,2,2.5,3].map(d=>{
 const make=id=>{
  const b=document.createElement('button');
  b.type='button';b.textContent=d+'″';
  b.onclick=()=>{$('diameter').value=d;refresh()};
  $(id).append(b);return b;
 };
 const preset=make('presets'),card=make('compare');
 const box=document.createElement('span'),canvas=document.createElement('canvas'),info=document.createElement('small');
 canvas.width=canvas.height=d*100;canvas.style.width=(d/3*100)+'%';
 canvas.setAttribute('aria-hidden','true');box.append(canvas);card.prepend(box);card.append(info);
 return {d,preset,card,canvas,info};
});
function plan(){
 const d=$('diameter').valueAsNumber,q=$('qty').valueAsNumber,paper=val('paper');
 const valid=d>=1&&d<=5&&Math.abs(d*100-Math.round(d*100))<1e-6;
 $('fill').disabled=!valid;
 $('stock').textContent=paper+' · '+(job?'Preview uses the same artwork at each diameter. Select a size to recheck text and image detail.':'Set up your design above to see the artwork.');
 for(const item of choices){
  const {preset,card,canvas,info}=item;
  for(const b of [preset,card])b.setAttribute('aria-pressed',String(d===item.d));
  info.textContent=item.d*300+' px · '+layout(item.d).cap+' per sheet';
  const g=canvas.getContext('2d');g.clearRect(0,0,canvas.width,canvas.height);
  if(job)g.drawImage(job.c,0,0,canvas.width,canvas.height);
  else {g.beginPath();g.arc(canvas.width/2,canvas.height/2,canvas.width/2-2,0,Math.PI*2);g.strokeStyle='#729984';g.lineWidth=3;g.stroke()}
 }
 if(!valid){$('plan').textContent='Enter a valid diameter.';return}
 const {cols,rows,cap}=layout(d);
 let msg=paper+' · '+cols+' across × '+rows+' down = '+cap+' per sheet.';
 if(Number.isInteger(q)&&q>0&&q<=120){
  const pages=Math.ceil(q/cap);
  msg+=' '+pages+' sheet'+(pages===1?'':'s')+' · '+((q-1)%cap+1)+' on the last · '+(pages*cap-q)+' unused spots.';
 }
 $('plan').textContent=msg;
}
$('fill').onclick=()=>{$('qty').value=layout($('diameter').valueAsNumber).cap;refresh()};
function build(){
 const d=$('diameter').valueAsNumber,q=$('qty').valueAsNumber;
 if(!(d>=1&&d<=5&&Math.abs(d*100-Math.round(d*100))<1e-6))fail('Choose a diameter from 1 to 5 inches with up to two decimals.');
 if(!Number.isInteger(q)||q<1||q>120)fail('Enter 1–120 whole copies.');
 const {w,h,cols,cap}=layout(d);
 const n=Math.round(d*300),c=document.createElement('canvas');c.width=c.height=n;
 const g=c.getContext('2d'),ink=val('ink'),bg=val('paperColor'),style=$('style').selectedIndex,warnings=[];
 g.translate(n/2,n/2);g.scale(n/1000,n/1000);
 function ring(r){g.beginPath();g.arc(0,0,r,0,Math.PI*2)}
 ring(500);g.clip();g.fillStyle=bg;g.fillRect(-500,-500,1000,1000);
 const crop=$('mode').selectedIndex===1;
 function place(s,x,y){
  g.imageSmoothingQuality='high';g.drawImage(image,x,y,image.width*s,image.height*s);
  const ppi=Math.floor(1000/(d*s)+.00001);
  warnings.push('Image detail ≈ '+ppi+' ppi.'+(ppi<300?' Use a larger original or a smaller print.':''));
 }
 if(crop){
  if(!image)fail('Upload a PNG or JPG of one Canva design to preview the crop.');
  const s=1000/Math.min(image.width,image.height)*Number(val('zoom'))/100;
  const offset=(size,key)=>-500-(size*s-1000)*(100-Number(val(key)))/200;
  place(s,offset(image.width,'x'),offset(image.height,'y'));
 }else{
  const lum=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  const a=lum(ink),b=lum(bg);
  if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5)warnings.push('Low text contrast. Choose colors farther apart.');
  g.fillStyle=g.strokeStyle=ink;
  if(!style){
   for(const r of [450,468]){ring(r);g.lineWidth=r===450?4:9;g.stroke()}
  }else if(style===1){
   for(let k=0;k<54;k++){
    const t=k*Math.PI/27;
    g.beginPath();g.arc(441*Math.cos(t),441*Math.sin(t),28,t-1.30,t+1.30);g.lineWidth=8;g.stroke();
   }
  }
  g.textAlign='center';g.textBaseline='middle';
  const font=size=>'bold '+size+'px "'+val('font')+'",serif';
  function arc(str,sign){
   if(!str)return;
   const chars=Array.from(str),rad=355,gap=8;
   let size=78,total,widths;
   do{
    g.font=font(size);widths=chars.map(x=>g.measureText(x).width);
    total=widths.reduce((s,x)=>s+x,0)+(chars.length-1)*gap;
    if(total<=rad*2.55)break;
    size-=1;
   }while(size>=25);
   if(size<25)fail('Shorten the curved text to fit the available arc.');
   if(size*d*72/1000<7)warnings.push('Small arc lettering. Shorten the text or increase diameter.');
   let pos=-total/2;
   chars.forEach((ch,i)=>{
    const t=(pos+widths[i]/2)/rad;
    g.save();g.translate(rad*Math.sin(t),-sign*rad*Math.cos(t));g.rotate(sign*t);g.fillText(ch,0,0);g.restore();
    pos+=widths[i]+gap;
   });
  }
  arc(val('top').trim(),1);arc(val('bottom').trim(),-1);
  const message=val('center').trim();
  if(image){
   const s=(message?228:390)/Math.max(image.width,image.height);
   place(s,-image.width*s/2,(message?-104:0)-image.height*s/2);
  }else if(style!==2){
   g.save();g.translate(0,message?-100:0);g.lineWidth=8;
   g.stroke(new Path2D('M-142 40 Q-38 52 126 -36'));
   g.fill(new Path2D('M-68 31Q-150 30 -152 -32Q-80 -25 -68 31 M-29 18Q-82 -40 -38 -80Q-1 -25 -29 18 M27 -3Q8 -67 66 -85Q77 -28 27 -3 M66 -12Q122 -78 165 -43Q120 -5 66 -12 M32 0Q96 -7 126 45Q69 64 32 0 M-55 26Q9 18 34 79Q-31 77 -55 26'));
   g.restore();
  }
  if(!message&&!val('top').trim()&&!val('bottom').trim()&&!image&&style===2)fail('Add text or upload a logo.');
  let size=140;
  while(size>=30){g.font=font(size);if(g.measureText(message).width<=568)break;size--}
  if(size<30)fail('Shorten the center message.');
  if(message&&size*d*72/1000<7)warnings.push('The center message may print too small.');
  g.fillText(message,0,image||style!==2?100:0);
  for(const x of [-355,355]){g.beginPath();g.arc(x,0,13,0,Math.PI*2);g.fill()}
 }
 return {c,n,d,q,w,h,cols,cap,pages:Math.ceil(q/cap),cut:$('cut').checked,warnings};
}
function slots(j,p,fn){
 const count=Math.min(j.cap,j.q-p*j.cap);
 for(let k=0;k<count;k++)fn(.25+k%j.cols*(j.d+.125),.25+Math.floor(k/j.cols)*(j.d+.125));
 return count;
}
function sheet(){
 const j=job,c=$('sheet');c.width=Math.round(j.w*72);c.height=Math.round(j.h*72);
 const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 const count=slots(j,page,(x,y)=>{
  g.drawImage(j.c,x*72,y*72,j.d*72,j.d*72);
  if(j.cut){g.beginPath();g.arc((x+j.d/2)*72,(y+j.d/2)*72,j.d*36,0,Math.PI*2);g.strokeStyle='#888';g.stroke()}
 });
 $('page').textContent='Page '+(page+1)+' of '+j.pages+' · '+count+' on sheet';
 $('prev').disabled=page===0;$('next').disabled=page===j.pages-1;
}
function refresh(){
 const crop=$('mode').selectedIndex===1;
 $('seal').hidden=crop;$('crop').hidden=!crop;$('remove').hidden=!image;
 $('prompt').textContent=crop?'Upload Canva artwork':'Center logo (optional)';
 $('level').textContent=val('zoom')+'%';$('note').textContent='';
 try{
  job=build();page=0;
  const {c,d,n,cap,pages,warnings}=job;
  const preview=$('art');preview.width=preview.height=n;const g=preview.getContext('2d');g.drawImage(c,0,0);
  if($('safe').checked){
   g.beginPath();g.arc(n/2,n/2,n/2-37.5,0,2*Math.PI);
   g.setLineDash([n/70,n/85]);g.strokeStyle='#fff';g.lineWidth=n/180;g.stroke();g.strokeStyle='#9c354e';g.lineWidth=n/350;g.stroke();
  }
  $('summary').textContent=d+' in · '+n+' × '+n+' px · '+cap+' per sheet · '+pages+' PDF '+(pages===1?'page':'pages');
  $('warning').textContent=[...new Set(warnings)].join(' ');sheet();
 }catch(e){job=null;$('error').textContent=e.message}
 plan();$('valid').hidden=!job;$('error').hidden=!!job;
}
function clearImage(){
 image?.close();image=null;$('file').value='';
 $('x').value=$('y').value='0';$('zoom').value='100';
}
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 clearImage();$('work').inert=true;
 try{
  if(!['image/jpeg','image/png'].includes(file.type)||file.size>10000000)fail('Choose a PNG or JPG up to 10 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>fail('Unable to open the image. Try another PNG or JPG.'));
  if(bitmap.width*bitmap.height>24000000){bitmap.close();fail('Choose an image up to 24 megapixels.')}
  image=bitmap;refresh();
 }catch(e){job=null;plan();$('valid').hidden=true;$('error').hidden=false;$('error').textContent=e.message}
 finally{$('work').inert=false}
};
$('settings').oninput=e=>{if(e.target.id!=='file')refresh()};
$('remove').onclick=()=>{clearImage();refresh()};
$('settings').onreset=()=>setTimeout(()=>{clearImage();refresh()},0);
$('settings').onsubmit=e=>e.preventDefault();
$('prev').onclick=()=>{if(page>0){page--;sheet()}};
$('next').onclick=()=>{if(page<job.pages-1){page++;sheet()}};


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
 const j=job;$('work').inert=true;$('note').textContent='Preparing…';
 try{
  let blob;
  if(pdf){
   const doc=await window.PBCode.PDFDocument.create();
   const bitmap=document.createElement('canvas');bitmap.width=bitmap.height=j.n;
   const g=bitmap.getContext('2d');g.drawImage(j.c,0,0);
   if(j.cut){g.beginPath();g.arc(j.n/2,j.n/2,j.n/2-1,0,Math.PI*2);g.lineWidth=2;g.strokeStyle='#888';g.stroke()}
   const img=await doc.embedPng(await (await png(bitmap)).arrayBuffer());
   for(let p=0;p<j.pages;p++){
    const out=doc.addPage([j.w*72,j.h*72]);
    slots(j,p,(x,y)=>out.drawImage(img,{x:x*72,y:(j.h-y-j.d)*72,width:j.d*72,height:j.d*72}));
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }else blob=await physical(await png(j.c));
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=pdf?'round-stickers.pdf':'round-sticker.png';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready.';
 }catch{$('note').textContent='Unable to export. Try a smaller batch.'}finally{$('work').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
refresh();
})();
