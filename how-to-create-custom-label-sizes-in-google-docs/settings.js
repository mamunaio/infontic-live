(()=>{
const $=id=>document.getElementById(id),ids=['w','h','gx','gy','left','top'],values=()=>ids.map(id=>$(id).valueAsNumber);
const unit=$('unit'),page=$('paper'),mode=$('mode'),out=$('output'),status=$('status');
let factor=25.4,report='';
function render(maximize=false){
 const manual=mode.value==='manual';
 $('manual').hidden=!manual;
 $('note').textContent='';$('fallback').hidden=true;
 out.hidden=true;report='';
 const [W,H]=page.selectedIndex?[210,297]:[215.9,279.4];
 const [w,h,gx,gy,l,t]=values().map(n=>n*factor);
 let left=manual?l:0,top=manual?t:0;
 const fail=s=>{status.textContent=s;status.className='bad'};
 if(![w,h,gx,gy,left,top].every(v=>Number.isFinite(v)&&v>=0)||w<1-1e-7||h<1-1e-7)
  return fail('Enter label dimensions of at least 1 mm (about 0.04 in). Gaps and margins must be zero or positive.');
 const px=w+gx,py=h+gy;
 if(px>1e5||py>1e5)return fail('Check the gap measurements and units.');
 const maxX=Math.floor((W-left+gx+1e-7)/px),maxY=Math.floor((H-top+gy+1e-7)/py);
 if(maxX<1||maxY<1)return fail('Even one label exceeds the page. Check dimensions and margins.');
 if(maximize){$('nx').value=maxX;$('ny').value=maxY}
 const x=$('nx').valueAsNumber,y=$('ny').valueAsNumber;
 if(![x,y].every(n=>Number.isInteger(n)&&n>0))return fail('Enter positive whole numbers for both counts.');
 if(x>maxX||y>maxY)return fail('Grid exceeds paper. At most '+maxX+' across and '+maxY+' down fit with these settings.');
 const freeX=Math.max(0,W-x*w-(x-1)*gx),freeY=Math.max(0,H-y*h-(y-1)*gy);
 if(!manual){left=freeX/2;top=freeY/2}
 const right=Math.max(0,freeX-left),bottom=Math.max(0,freeY-top);
 const fmt=v=>Number((v/factor).toFixed(6))+' '+unit.value;
 const sx=x>1&&gx>0,sy=y>1&&gy>0;
 const cols=sx?2*x-1:x,rows=sy?2*y-1:y;
 const data={'Page size':page.value+' ('+fmt(W)+' × '+fmt(H)+')','Table grid':cols+(cols===1?' column × ':' columns × ')+rows+(rows===1?' row':' rows'),'Left margin':fmt(left),'Right margin':fmt(right),'Top margin':fmt(top),'Bottom margin':fmt(bottom),'Label column width':fmt(w),'Minimum label row height':fmt(h),'Spacer width':sx?fmt(gx):'None','Spacer row height':sy?fmt(gy):'None'};
 const map=(n,spacer,name)=>!spacer?'Use every '+name+'.':'Use '+name+'s '+Array.from({length:Math.min(n,10)},(_,i)=>i*2+1).join(', ')+(n>10?' … '+(n*2-1):'')+'. Leave even '+name+'s empty.';
 $('map').textContent=map(x,sx,'column')+' '+map(y,sy,'row');
 const warning=$('warning');
 warning.hidden=cols<=20&&rows<=20;
 warning.textContent=warning.hidden?'':'This grid exceeds the 20 × 20 Insert table picker. Use a template for pre-cut stock or reduce the counts for uncut paper.';
 $('settings').replaceChildren();
 for(const [label,value] of Object.entries(data)){
  const term=document.createElement('dt'),desc=document.createElement('dd');
  term.textContent=label;desc.textContent=value;$('settings').append(term,desc);
  report+=label+': '+value+'\n';
 }
 status.className='';
 status.textContent=x+' across × '+y+' down · '+x*y+(x*y===1?' label per sheet':' labels per sheet');
 $('remaining').textContent='Right margin '+fmt(right)+' · Bottom margin '+fmt(bottom)+(Math.min(left,top,right,bottom)<.001?' · Edge-to-edge grid. Verify printable limits.':'');
 report+=$('map').textContent+'\n'+$('remaining').textContent+'\n'+warning.textContent;
 const canvas=$('sheet'),ctx=canvas.getContext('2d'),scale=600/W;
 canvas.height=Math.round(H*scale);
 ctx.scale(scale,scale);ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#e6b969';ctx.fillRect(left,top,W-freeX,H-freeY);
 ctx.lineWidth=.4;ctx.strokeStyle='#51806a';
 for(let r=0;r<y;r++)for(let c=0;c<x;c++){
  ctx.fillStyle=r||c?'#e3f0e6':'#285641';
  ctx.fillRect(left+c*px,top+r*py,w,h);ctx.strokeRect(left+c*px,top+r*py,w,h);
 }
 out.hidden=false;
}
function example(a4){
 page.selectedIndex=a4?1:0;unit.value=a4?'mm':'in';factor=a4?1:25.4;mode.value='center';
 const v=a4?[63,38,3,0,7.5,15.5]:[2.5,1.25,.125,.125,.375,.75];
 ids.forEach((id,i)=>$(id).value=v[i]);$('nx').value=3;$('ny').value=7;render();
}
unit.onchange=()=>{
 const next=unit.value==='in'?25.4:unit.value==='cm'?10:1;
 values().forEach((v,i)=>{if(Number.isFinite(v))$(ids[i]).value=+(v*factor/next).toFixed(12)});
 factor=next;render();
};
$('letter').onclick=()=>example(false);$('a4').onclick=()=>example(true);
$('avery').onclick=()=>{
 example(false);
 [2.625,1,.125,0,.1875,.5].forEach((v,i)=>$(ids[i]).value=v);
 $('ny').value=10;render();
};
$('max').onclick=()=>render(true);
page.onchange=mode.onchange=()=>render();
[...ids,'nx','ny'].forEach(id=>$(id).oninput=()=>render());
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(report);$('note').textContent=' Settings copied.'}
 catch{const box=$('fallback');box.hidden=false;box.value=report;box.select();$('note').textContent=' Copy the selected text.'}
};
factor=unit.value==='in'?25.4:unit.value==='cm'?10:1;render();
})();
