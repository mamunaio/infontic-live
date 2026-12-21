(()=>{
'use strict';
const $=id=>document.getElementById(id);
const values=[203,300];
let caption;
function draw(dpi,pt,bar){
 const canvas=$('c'+dpi),ctx=canvas.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,dpi,canvas.height);
 ctx.fillStyle='black';ctx.font=(pt*dpi/72)+'px Arial, sans-serif';
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText('B8-052',dpi/2,dpi*.136);
 const dots=Math.max(1,Math.round(bar*dpi/25.4));
 let x=Math.round(dpi*.06),i=0;
 const pattern=[1,1,2,1,1,2,3,1,2,2];
 while(x<dpi*.94){
 const w=pattern[i%pattern.length]*dots;
 if(x+w>dpi*.94)break;
 if(!(i%2))ctx.fillRect(x,Math.round(dpi*.26),w,Math.round(dpi*.18));
 x+=w;i++;
 }
 const img=ctx.getImageData(0,0,dpi,canvas.height);
 for(let j=0;j<img.data.length;j+=4)img.data[j]=img.data[j+1]=img.data[j+2]=img.data[j]<128?0:255;
 ctx.putImageData(img,0,0);
 return dots;
}
function update(){
 const custom=$('size').value==='custom',inch=$('unit').value==='in';
 $('custom').hidden=!custom;
 const size=custom?[$('width').valueAsNumber,$('height').valueAsNumber]:$('size').value.split(',').map(Number);
 const mm=custom?!inch:size[0]===100;
 const valid=size.every(n=>Number.isFinite(n)&&n>=(mm?2.54:0.1)&&n<=(mm?609.6:24));
 $('save').disabled=!valid;
 const pt=+$('font').value,bar=+$('bar').value;
 caption=(valid?size.join(' × ')+(mm?' mm':' in'):'Invalid size')+'  /  '+pt+' pt  /  '+bar+' mm bars';
 const errors=values.map(dpi=>{
 const dots=draw(dpi,pt,bar),actual=dots*25.4/dpi;
 const page=valid?size.map(n=>Math.round(n*dpi/(mm?25.4:1))).join(' × ')+' page dots':'Check dimensions';
 $('s'+dpi).textContent=page+' · '+dots+' dot'+(dots===1?'':'s')+' per narrow bar ('+actual.toFixed(3)+' mm)';
 $('c'+dpi).style.transform='scale('+$('zoom').value+')';
 return Math.abs(actual-bar);
 });
 $('note').textContent=valid?(Math.abs(errors[0]-errors[1])<.002?'Both grids are close in bar-width accuracy.':(errors[0]<errors[1]?'203':'300')+' DPI comes closer to this specific bar width.')+' Compare the openings in B and 8. Real dot spread and heat effects are excluded.':'Enter both dimensions from '+(mm?'2.54 to 609.6 mm.':'0.1 to 24 inches.');
}
$('unit').onchange=()=>{
 const inch=$('unit').value==='in';
 for(const key of ['width','height']){
 const e=$(key);e.min=inch ? 0.1:2.54;e.max=inch?24:609.6;
 if(e.value)e.value=Number((e.valueAsNumber*(inch?1/25.4:25.4)).toFixed(6));
 }
 update();
};
$('settings').oninput=update;
$('settings').onsubmit=e=>e.preventDefault();
$('reset').onclick=()=>{$('settings').reset();for(const k of ['width','height']){$(k).min=2.54;$(k).max=609.6}update()};
$('save').onclick=()=>{
 const c=document.createElement('canvas');c.width=1440;c.height=650;
 const g=c.getContext('2d');g.imageSmoothingEnabled=false;
 g.fillStyle='#e6eee1';g.fillRect(0,0,1440,650);
 g.fillStyle='#214d39';g.font='bold 32px Arial';g.fillText('Paper & Batch   /   '+caption,48,62);
 values.forEach((dpi,i)=>{
 const x=48+690*i,src=$('c'+dpi),z=+$('zoom').value;
 g.font='bold 34px Arial';g.fillText(dpi+' DPI',x,134);
 g.drawImage(src,src.width*(1-1/z)/2,src.height*(1-1/z)/2,src.width/z,src.height/z,x,158,640,320);
 g.font='22px Arial';g.fillText($('s'+dpi).textContent,x,524,640);
 });
 g.fillText('Digital simulation  /  '+$('zoom').selectedOptions[0].text+'  /  Illustrative bars only  /  infontic.com',48,602);
 const a=document.createElement('a');a.download='203-vs-300-dpi.png';a.href=c.toDataURL();a.click();
};
update();
})();
