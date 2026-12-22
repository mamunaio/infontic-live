(()=>{
'use strict';
const $=id=>document.getElementById(id),num=id=>Number($(id).value),str=id=>$(id).value.trim();
const art=$('art'),scene=$('scene'),paper=$('paper');
const presets={mailer:[8,5,2,'circle',2,2],box:[6,4,2,'rect',3,1.5],wrap:[7,5,2.5,'oval',2.5,1.5]};
let current=0,logo=null,logoIssue='',job=null,token=0;
const fmt=v=>Number(v.toFixed(3))+' in';
const fail=msg=>{throw Error(msg)};
function preset(){
 const [pw,ph,seam,shape,w,h]=presets[str('pack')];
 Object.entries({pw,ph,seam,center:seam,shape,w,h}).forEach(([k,v])=>$(k).value=v);
 $('seamField').hidden=str('pack')==='box';
 $('align').textContent=$('seamField').hidden?'Center on lid':'Center on seam';
}
function path(c,w,h,inset){
 c.beginPath();
 if(str('shape')==='rect')c.rect(inset,inset,w-2*inset,h-2*inset);
 else c.ellipse(w/2,h/2,w/2-inset,h/2-inset,0,0,2*Math.PI);
}
function lum(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function paint(w,h){
 const W=art.width=Math.round(w*300),H=art.height=Math.round(h*300),c=art.getContext('2d');
 const ink=str('ink'),bg=str('bg'),style=str('style'),m=Math.min(W,H);
 const ratio=(lum(ink)+.05)/(lum(bg)+.05);
 if(!str('brand')&&!str('message')&&!logo)fail('Enter a brand or message, or add a logo.');
 if((str('brand')||str('message'))&&Math.max(ratio,1/ratio)<3)fail('Increase contrast between the ink and background.');
 path(c,W,H,0);c.fillStyle=bg;c.fill();c.fillStyle=c.strokeStyle=ink;
 if(style!=='Minimal'){
  path(c,W,H,m*.052);c.lineWidth=Math.max(2,m*.006);c.stroke();
  if(style==='Double border'){path(c,W,H,m*.078);c.lineWidth=2;c.stroke()}
 }
 const oval=str('shape')!=='rect';
 const icon=logo||style==='Botanical';
 const lines=[str('brand'),str('message')].filter(Boolean);
 if(icon){
  const y=lines.length?H*.29:H*.5;
  if(logo){
   const scale=Math.min(W*(lines.length?.46:.58)/logo.width,H*(lines.length?.23:.58)/logo.height);
   const a=logo.width*scale,b=logo.height*scale;
   c.drawImage(logo,(W-a)/2,y-b/2,a,b);
  }else{
   c.save();c.translate(W/2,y);c.scale(m/600,m/600);
   c.beginPath();c.moveTo(-70,26);c.quadraticCurveTo(-18,28,65,-25);c.lineWidth=4;c.stroke();
   for(const [x,v,a] of [[-36,2,.87],[-2,-14,1.05],[25,9,.18],[64,-25,-.62],[-23,33,.28]]){
    c.beginPath();c.ellipse(x,v,22,9,a,0,Math.PI*2);c.fill();
   }
   c.restore();
  }
 }
 function text(s,y,max,limit,font){
  if(!s)return;
  let size=Math.floor(max);
  for(;size>=27;size--){
   c.font='bold '+size+'px "'+font+'",sans-serif';
   const b=c.measureText(s);
   if(Math.max(b.width,b.actualBoundingBoxLeft+b.actualBoundingBoxRight)<=W*limit)break;
  }
  if(size<27)fail('Text does not fit at this size. Shorten a line or enlarge the sticker.');
  c.textAlign='center';c.textBaseline='middle';c.fillText(s,W/2,H*y);
 }
 const both=lines.length===2;
 text(str('brand'),icon?(both?.535:.59):(both?.43:.5),H*.18,oval?.74:.78,str('font'));
 text(str('message'),both?(icon?.705:.64):(icon?.59:.5),both?H*.10:H*.14,oval?.60:.76,'Arial');
}
function mock(pw,ph,seam,center,w,h){
 const c=scene.getContext('2d'),kind=str('pack'),s=Math.min(916/pw,590/ph),W=pw*s,H=ph*s;
 c.fillStyle='#ebe5d9';c.fillRect(0,0,1100,760);
 c.save();c.translate((1100-W)/2,(760-H)/2);
 c.shadowColor='#45331d44';c.shadowBlur=32;c.shadowOffsetY=18;
 c.fillStyle=kind==='box'?'#ae8b66':kind==='wrap'?'#a7b9a6':'#c89d67';
 c.fillRect(0,0,W,H);c.shadowColor='transparent';
 const grad=c.createLinearGradient(0,0,W,H);
 const colors={mailer:['#edc992','#c39258'],box:['#fffaf0','#e4d6bd'],wrap:['#e0ebd9','#abc2af']}[kind];
 grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1]);c.fillStyle=grad;c.fillRect(0,0,W,H);
 c.strokeStyle='#51331644';c.lineWidth=2;
 if(kind==='box'){
  c.strokeRect(4,4,W-8,H-8);c.strokeRect(10,10,W-20,H-20);
 }else{
  const y=seam*s;
  c.beginPath();c.moveTo(0,H);c.lineTo(W*.5,y*.77);c.lineTo(W,H);c.stroke();
  c.shadowColor='#43311f55';c.shadowBlur=8;c.shadowOffsetY=5;
  c.beginPath();c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,y);c.lineTo(0,y);c.closePath();c.fillStyle=colors[0];c.fill();c.stroke();
 }
 c.shadowColor='#302a2155';c.shadowBlur=6;c.shadowOffsetY=4;
 c.drawImage(art,(W-w*s)/2,(center-h/2)*s,w*s,h*s);c.restore();
}
function layout(w,h,qty){
 const [W,H]=str('stock')==='A4'?[210/25.4,297/25.4]:[8.5,11];
 const gap=.125;
 const cols=Math.floor((W-.5+gap+1e-9)/(w+gap)),rows=Math.floor((H-.5+gap+1e-9)/(h+gap));
 const per=cols*rows,pages=Math.ceil(qty/per);
 const x=(W-cols*w-(cols-1)*gap)/2,y=(H-rows*h-(rows-1)*gap)/2;
 const pos=i=>[x+i%cols*(w+gap),y+Math.floor(i/cols)*(h+gap)];
 paper.width=Math.round(W*100);paper.height=Math.round(H*100);
 const c=paper.getContext('2d');c.fillStyle='white';c.fillRect(0,0,paper.width,paper.height);
 current=Math.min(current,pages-1);
 $('pages').hidden=paper.hidden||pages===1;
 $('prev').disabled=current===0;$('next').disabled=current===pages-1;
 $('number').textContent=(current+1)+' / '+pages;
 const count=Math.min(qty-current*per,per);
 paper.setAttribute('aria-label','Page '+(current+1)+' with '+count+' stickers');
 for(let i=0;i<count;i++){
  const [a,b]=pos(i);c.save();c.translate(a*100,b*100);c.drawImage(art,0,0,w*100,h*100);
  if($('cut').checked){path(c,w*100,h*100,0);c.strokeStyle='#888';c.stroke()}
  c.restore();
 }
 $('plan').textContent=cols+' across × '+rows+' down · '+per+' per sheet · '+qty+(qty===1?' sticker':' stickers')+' on '+pages+(pages===1?' page':' pages')+'.';
 return {W,H,w,h,qty,per,pos,pages};
}
function render(){
 job=null;$('pages').hidden=true;$('note').textContent=$('plan').textContent='';
 const round=str('shape')==='circle',box=str('pack')==='box';
 $('heightField').hidden=round;$('dimension').textContent=round?'Diameter':'Width';
 const pw=num('pw'),ph=num('ph'),w=num('w'),h=round?w:num('h'),seam=num('seam'),center=num('center'),qty=num('qty');
 try{
  if(logoIssue)fail(logoIssue);
  if(pw<1||ph<1||pw>30||ph>30)fail('Panel dimensions must be 1–30 inches.');
  if(w<1||h<1||w>6||h>6)fail('Use sticker dimensions from 1 to 6 inches.');
  if(!box&&(seam<=0||seam>=ph))fail('Place the seam inside the panel.');
  if(w>pw||center<h/2||center+h/2>ph+1e-9)fail('Sticker crosses the panel edge. Reduce its size or adjust the center.');
  if(!Number.isInteger(qty)||qty<1||qty>200)fail('Choose 1–200 whole copies.');
  paint(w,h);mock(pw,ph,seam,center,w,h);
  const above=seam-center+h/2,below=h-above,miss=!box&&Math.min(above,below)<=1e-8;
  $('fit').textContent=box?fmt((pw-w)/2)+' on each side · '+fmt(center-h/2)+' above · '+fmt(ph-center-h/2)+' below.':
   miss?'Sticker misses the seam. Center it to use as a seal.':fmt(above)+' above the seam · '+fmt(below)+' below, measured at the center.';
  $('fit').classList.toggle('bad',miss);
  job=layout(w,h,qty);
  $('note').textContent='PNG · '+art.width+' × '+art.height+' px at the requested size (300 pixels/in).';
 }catch(e){$('fit').textContent=e.message;$('fit').classList.add('bad')}
 for(const canvas of [art,scene,paper])canvas.style.display=job?'block':'none';
 $('pdf').disabled=$('png').disabled=!job;
}
$('prev').onclick=()=>{current--;render()};
$('next').onclick=()=>{current++;render()};
function tab(id){
 $('pages').hidden=id!=='sheet'||!job||job.pages===1;
 for(const [key,node] of Object.entries({package:scene,sticker:art,sheet:paper})){
  $(key).setAttribute('aria-pressed',String(id===key));node.hidden=id!==key;
 }
}
for(const id of ['package','sticker','sheet'])$(id).onclick=()=>tab(id);
$('studio').oninput=e=>{
 current=0;
 if(e.target.id==='logo')return;
 if(e.target.id==='pack'){preset();tab('package')}
 if(e.target.id==='shape'&&str('shape')==='circle')$('h').value=str('w');
 render();
};
$('align').onclick=()=>{$('center').value=str('pack')==='box'?num('ph')/2:num('seam');render()};
$('logo').onchange=async()=>{
 const file=$('logo').files[0];if(!file)return;
 const key=++token,url=URL.createObjectURL(file);logo=null;logoIssue='Reading logo…';$('remove').hidden=false;render();
 try{
  if(!['image/jpeg','image/png'].includes(file.type)||file.size>5000000)fail('Choose a PNG or JPEG up to 5 MB.');
  const image=new Image();image.src=url;await image.decode();
  if(image.width*image.height>20000000)fail('Reduce the logo to 20 megapixels or less.');
  if(key===token){logo=image;logoIssue=''}
 }catch(e){if(key===token)logoIssue=e.message+' Remove the logo or choose another.'}
 finally{URL.revokeObjectURL(url);if(key===token)render()}
};
$('remove').onclick=()=>{token++;logo=null;logoIssue='';$('logo').value='';$('remove').hidden=true;render()};
$('reset').onclick=()=>{
 document.querySelectorAll('#studio input:not([type=file])').forEach(el=>el.value=el.defaultValue);
 document.querySelectorAll('#studio select').forEach(el=>el.selectedIndex=0);
 current=0;$('cut').checked=true;preset();tab('package');$('remove').click();
};
async function save(pdf){
 if(!job)return;
 $('studio').inert=true;
 try{
  const {W,H,w,h,qty,per,pos}=job;
  let blob=await new Promise(resolve=>art.toBlob(resolve,'image/png'));
  if(pdf){
   const doc=await window.PBCode.PDFDocument.create(),image=await doc.embedPng(await blob.arrayBuffer());
   let page;
   for(let i=0;i<qty;i++){
    if(i%per===0)page=doc.addPage([W*72,H*72]);
    const [a,b]=pos(i%per),x=a*72,y=(H-b-h)*72;
    page.drawImage(image,{x,y,width:w*72,height:h*72});
    if($('cut').checked){
     const stroke={borderWidth:.35,borderColor:{type:'RGB',red:.55,green:.55,blue:.55}};
     if(str('shape')==='rect')page.drawRectangle({x,y,width:w*72,height:h*72,...stroke});
     else page.drawEllipse({x:x+w*36,y:y+h*36,xScale:w*36,yScale:h*36,...stroke});
    }
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download='packaging-'+w+'x'+h+(pdf?'-'+qty+'.pdf':'.png');link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('note').textContent=pdf?'Print at Actual Size on '+str('stock')+'.':'PNG ready. Set the width to '+fmt(w)+' when placing it.';
 }catch{$('note').textContent='Export failed. Try a smaller image or reload the page.'}
 finally{$('studio').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
preset();render();$('studio').hidden=false;
})();
