(()=>{
'use strict';
const $=id=>document.getElementById(id), canvas=$('artwork'),ctx=canvas.getContext('2d');
const layouts={22806:[600,600],22807:[600,600],5160:[788,300],5163:[1200,600]};
let matrix;
function luminance(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function draw(c,m,left,top,step){
 c.fillStyle=$('ink').value;
 for(let y=0;y<m.size;y++)for(let x=0;x<m.size;x++)if(m.get(y,x))c.fillRect(left+(x+4)*step,top+(y+4)*step,step,step);
}
function update(){
 matrix=null;
 const input=$('payload').value.trim(),url=$('kind').value==='url',id=$('layout').value;
 const [w,h]=layouts[id],round=id==='22807',wide=w>h,caption=$('caption').value.trim();
 $('prompt').textContent=url?'Destination URL':'Text to encode';
 $('art').hidden=true;$('status').textContent='';$('warning').hidden=true;
 $('labelPng').disabled=$('qrPng').disabled=true;
 try{
  if(!input)throw Error('Enter a link or text to begin.');
  if(url){
   let u;try{u=new URL(input)}catch{}
   if(!u||!/^https?:\/\/[^\s/]/i.test(input)||/\s|\\/.test(input)||u.username||u.password)throw Error('Enter a full http:// or https:// URL without spaces or login details.');
  }
  const ink=luminance($('ink').value),paper=luminance($('paper').value),ratio=(paper+.05)/(ink+.05);
  if(ratio<4.5)throw Error('Choose darker ink and a lighter background. This designer requires at least 4.5:1 contrast.');
  const m=window.PBCode.QR.create(input,{errorCorrectionLevel:$('level').value}).modules;
  const n=m.size+8,box=round?(caption?360:392):h-(wide?48:caption?150:60),step=Math.floor(box/n);
  if(step<4)throw Error('Too dense for this layout. Shorten the content, choose Medium or switch to 5163.');
  canvas.width=w;canvas.height=h;
  ctx.fillStyle=$('paper').value;ctx.fillRect(0,0,w,h);
  const x=wide&&caption?Math.round(h/2):w/2,y=wide||!caption?h/2:round?268:258;
  draw(ctx,m,Math.round(x-n*step/2),Math.round(y-n*step/2),step);
  if(caption){
   const width=wide?w-h-60:round?312:520;
   let size=wide?Math.round(h*.15):44;
   do{ctx.font='bold '+size+'px Arial, sans-serif';if(ctx.measureText(caption).width<=width)break}while(--size>=30);
   if(size<30)throw Error('Shorten the caption or choose a wider label.');
   ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(caption,wide?(w+h)/2:w/2,wide?h/2:round?486:530);
  }
  matrix=m;
  $('art').hidden=false;canvas.style.borderRadius=round?'50%':'0';
  $('status').textContent=w+' × '+h+' px · '+ratio.toFixed(1)+':1 contrast · '+step+' px per module. '+(round?'The circle shows the cut. Your PNG stays square. ':'')+'Scan value: '+input;
  $('labelPng').disabled=$('qrPng').disabled=false;
 }catch(e){$('warning').hidden=false;$('warning').textContent=e.message}
}
function save(only){
 if(!matrix)return;
 let image=canvas;
 if(only){
  const n=matrix.size+8,step=Math.ceil(1200/n);
  image=document.createElement('canvas');image.width=image.height=n*step;
  const c=image.getContext('2d');c.fillStyle=$('paper').value;c.fillRect(0,0,image.width,image.height);
  draw(c,matrix,0,0,step);
 }
 const a=document.createElement('a');a.href=image.toDataURL();a.download=only?'qr-only.png':'qr-label-'+$('layout').value+'.png';a.click();
}
$('controls').oninput=update;
$('labelPng').onclick=()=>save(false);$('qrPng').onclick=()=>save(true);
$('restart').onclick=()=>{$('controls').reset();update()};
$('controls').onsubmit=e=>e.preventDefault();
update();
})();
