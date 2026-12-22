(()=>{
'use strict';
const $=id=>document.getElementById(id),num=id=>Number($(id).value),str=id=>$(id).value.trim();
const art=$('art'),paper=$('paper'),fmt=n=>n+' in';
const fail=msg=>{throw Error(msg)};
const round=()=>[0,1,2,5].includes($('size').selectedIndex);
let current=0,job=null,full=false;
function preset(){
 const i=$('size').selectedIndex;
 if(i<5){
  const [w,h]=[[2.5,2.5],[2,2],[3,3],[3,2],[4,2]][i];
  $('w').value=w;$('h').value=h;
 }
 $('heightField').hidden=round();
 $('dimension').textContent=round()?'Diameter':'Width';
 $('w').readOnly=$('h').readOnly=i<5;
}
function path(c,w,h){
 c.beginPath();
 if(round())c.arc(w/2,h/2,w/2,0,2*Math.PI);
 else c.rect(0,0,w,h);
}
function paint(w,h){
 const W=art.width=Math.round(w*300),H=art.height=Math.round(h*300),c=art.getContext('2d');
 const px=num('pt')*300/72,leading=Math.ceil(px*1.22),pad=30;
 const groups=[...$('rules').children].map(el=>el.textContent);
 for(const id of ['extra','batch'])if(str(id))groups.push(...str(id).split(/\n+/).map(s=>s.trim()).filter(Boolean));
 const title=Math.ceil(px*1.24),bar=Math.ceil(title*1.4);
 c.font='bold '+title+'px Arial';
 const tw=c.measureText('WARNING').width,headWidth=Math.ceil(tw+title*1.85);
 c.font=px+'px Arial';
 function space(y,height){
  if(y<pad||y+height>H-pad)return 0;
  if(!round())return W-2*pad;
  const dy=Math.max(Math.abs(y-H/2),Math.abs(y+height-H/2));
  return 2*Math.sqrt(Math.max(0,(W/2-pad)**2-dy**2));
 }
 // Fit complete words within the narrowest chord for each line.
 function arrange(top){
  if(headWidth>space(top,bar))return null;
  const lines=[];let y=top+bar+9;
  for(const group of groups){
   const words=group.split(/\s+/);
   while(words.length){
    const limit=space(y,leading);
    let line='';
    while(words.length){
     const test=line?line+' '+words[0]:words[0],m=c.measureText(test);
     if(Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)>limit-6)break;
     line=test;words.shift();
    }
    if(!line)return null;
    lines.push([line,y+leading/2]);y+=leading;
   }
   y+=7;
  }
  return {top,lines,balance:Math.abs(top-(H-y+7))};
 }
 let fit;
 const first=round()?Math.ceil(H/2-Math.sqrt(Math.max(0,(W/2-pad)**2-(headWidth/2)**2))):pad;
 for(let y=first;y<H/2;y+=4){
  const candidate=arrange(y);
  if(candidate&&(!fit||candidate.balance<fit.balance))fit=candidate;
  if(fit&&fit.balance<5)break;
  if(fit&&y>H/2-(bar+leading*groups.length)/2)break;
  if(!round()&&!candidate)break;
 }
 if(!fit)fail('The full warning does not fit. Use a larger label or move the optional ID. Keep all safety instructions.');
 path(c,W,H);c.fillStyle='white';c.fill();c.save();c.clip();
 const {top,lines}=fit,x=(W-headWidth)/2;
 c.fillStyle=$('style').selectedIndex?'#ffda51':'white';c.fillRect(x,top,headWidth,bar);
 c.strokeStyle='#111';c.lineWidth=3;c.strokeRect(x,top,headWidth,bar);
 const cx=x+title*.8,cy=top+bar/2;
 c.beginPath();c.moveTo(cx,cy-title*.54);c.lineTo(cx-title*.57,cy+title*.46);c.lineTo(cx+title*.57,cy+title*.46);c.closePath();
 c.fillStyle='#111';c.fill();c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='white';c.font='bold '+title*.74+'px Arial';c.fillText('!',cx,cy+title*.125);
 c.fillStyle='#111';c.font='bold '+title+'px Arial';c.fillText('WARNING',x+title*1.55+tw/2,cy+2);
 c.font=px+'px Arial';for(const [line,y] of lines)c.fillText(line,W/2,y);
 c.restore();art.setAttribute('aria-label','Warning. '+groups.join(' '));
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
 paper.setAttribute('aria-label','Page '+(current+1)+' with '+count+' labels');
 for(let i=0;i<count;i++){
  const [a,b]=pos(i);c.save();c.translate(a*100,b*100);c.drawImage(art,0,0,w*100,h*100);
  if($('cut').checked){path(c,w*100,h*100,0);c.strokeStyle='#888';c.stroke()}
  c.restore();
 }
 $('plan').textContent=cols+' across × '+rows+' down · '+per+' per sheet · '+qty+(qty===1?' label':' labels')+' on '+pages+(pages===1?' page':' pages')+'.';
 return {W,H,w,h,qty,per,pos,pages};
}
function render(){
 job=null;$('pages').hidden=true;$('plan').textContent=$('note').textContent='';
 try{
  const w=num('w'),h=round()?w:num('h'),qty=num('qty');
  if(w<1.5||w>5||h<1.5||h>5)fail('Enter dimensions between 1.5 and 5 inches.');
  if(!Number.isInteger(qty)||qty<1||qty>200)fail('Enter 1–200 whole copies.');
  paint(w,h);paper.hidden=!full;
  job=layout(w,h,qty);
  $('fit').textContent=w+' × '+h+' in · '+num('pt')+' pt body · All lines fit. Check the printed proof for readability.';
  $('note').textContent='PNG · '+art.width+' × '+art.height+' pixels.';
 }catch(e){$('fit').textContent=e.message}
 $('fit').classList.toggle('bad',!job);
 $('test').disabled=$('pdf').disabled=$('png').disabled=!job;
 art.hidden=!job||full;paper.hidden=!job||!full;
}
function view(sheet){
 full=sheet;$('one').setAttribute('aria-pressed',String(!full));$('all').setAttribute('aria-pressed',String(full));render();
}
$('one').onclick=()=>view(false);$('all').onclick=()=>view(true);
$('prev').onclick=()=>{current--;render()};$('next').onclick=()=>{current++;render()};
$('studio').oninput=e=>{current=0;if(e.target.id==='size')preset();render()};
$('reset').onclick=()=>{
 document.querySelectorAll('#studio select').forEach(el=>el.selectedIndex=0);
 $('batch').value=$('extra').value='';$('qty').value=12;$('cut').checked=true;current=0;preset();view(false);
};
async function save(pdf,proof=false){
 if(!job)return;
 $('studio').inert=true;
 try{
  const {W,H,w,h,per,pos}=job,qty=proof?1:job.qty;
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
     if(!round())page.drawRectangle({x,y,width:w*72,height:h*72,...stroke});
     else page.drawEllipse({x:x+w*36,y:y+h*36,xScale:w*36,yScale:h*36,...stroke});
    }
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download=(proof?'candle-proof-':'candle-warning-')+w+'x'+h+(pdf?'-'+qty+'.pdf':'.png');link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('note').textContent=pdf?'Print at Actual Size on '+str('stock')+'.':'PNG ready. Set the width to '+fmt(w)+' when placing it.';
 }catch{$('note').textContent='Export failed. Try a smaller image or reload the page.'}
 finally{$('studio').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
$('test').onclick=()=>save(true,true);
preset();render();$('studio').hidden=false;
})();
