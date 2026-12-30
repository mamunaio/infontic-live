'use strict';
const $=id=>document.getElementById(id),ids=['left','right','top','bottom'];
const layouts=[
 {n:3,w:5,h:9,title:'Easy Cut',cards:[[0,0],[0,3],[0,6]]},
 {n:4,w:6,h:10,title:'Standard Grid',cards:[[0,0,1],[3,0,1],[0,5,1],[3,5,1]]},
 {n:5,w:8,h:10,title:'Paper Saver',cards:[[0,0],[0,3],[0,6],[5,0,1],[5,5,1]]}
];
const choices=$('choices'),sheet=$('sheet'),ctx=sheet.getContext('2d');
const tile=document.createElement('canvas');tile.width=1500;tile.height=900;
const pen=tile.getContext('2d'),px=300;
let chosen=5,index=0,job=null,busy=false,lastUnit=1;
const count=(n,s)=>n+' '+s+(n===1?'':'s');
for(const l of layouts){
 const b=document.createElement('button');b.id='layout'+l.n;
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 10 12">'+l.cards.map(([x,y,r])=>'<rect x="'+(x+(10-l.w)/2+.08)+'" y="'+(y+1+.08)+'" width="'+((r?3:5)-.16)+'" height="'+((r?5:3)-.16)+'" fill="currentColor" rx=".16"/>').join('')+'</svg>'+l.title+'<b></b>';
 b.onclick=()=>{chosen=l.n;index=0;refresh()};choices.append(b);
}
const unit=()=>$('units').value==='in'?1:25.4;
function options(){
 const a4=$('paper').value==='a4',W=a4?210/25.4:8.5,H=a4?297/25.4:11;
 const margins=ids.map(id=>Number($(id).dataset.inches??$(id).valueAsNumber/unit()));
 const [left,right,top,bottom]=margins;
 const qty=$('qty').valueAsNumber;
 const invalid=margins.some(v=>!Number.isFinite(v)||v<0);
 $('marginLabel').textContent=invalid?'Check values':new Set(margins).size===1?'· '+$('left').value+' '+$('units').value+' each':'· Custom';
 $('size').textContent=a4?'A4 · 210 × 297 mm':'Letter · 8.5 × 11 in';
 const fits=[];
 for(const l of layouts){
  const ok=!invalid&&l.w<=W-left-right+1e-8&&l.h<=H-top-bottom+1e-8;
  const b=$('layout'+l.n);b.disabled=!ok;b.setAttribute('aria-pressed','false');
  b.querySelector('b').textContent=l.n+' cards · '+(!ok?'No fit':Number.isInteger(qty)&&qty>0&&qty<=200?count(Math.ceil(qty/l.n),'sheet'):'—');
  if(ok)fits.push(l)
 }
 if(invalid)throw Error('Enter four margins of zero or more under Printer margins.');
 if(!fits.length)throw Error('No layout fits. Check the units under Printer margins. You need at least 5 × 9 inches (127 × 228.6 mm).');
 const best=fits.at(-1),l=fits.find(v=>v.n===chosen)||best;
 $('layout'+l.n).setAttribute('aria-pressed','true');
 const x=Math.max(left,Math.min((W-l.w)/2,W-right-l.w)),y=Math.max(top,Math.min((H-l.h)/2,H-bottom-l.h));
 const width=W-left-right,height=H-top-bottom;
 const mm=v=>Number((25.4*v).toFixed(3));
 const reason=[width<8-1e-8?'width '+mm(width)+' mm (need 203.2)':null,height<10-1e-8?'height '+mm(height)+' mm (need 254)':null].filter(Boolean).join(', ');
 $('fit').className=best.n<5?'warn':'';
 $('fit').textContent=best.n<5?'Five won’t fit. Printable '+reason+'. Using '+l.title+' at full size.':l.n===5?'Five fit the entered margins. Check all four edges on a proof.':'You can also fit five with the Paper Saver layout.';
 if(!Number.isInteger(qty)||qty<1||qty>200)throw Error('Enter a whole number from 1 to 200 cards.');
 const pages=Math.ceil(qty/l.n),unused=pages*l.n-qty,base=Math.ceil(qty/4),save=base-pages;
 $('stats').replaceChildren();const label=document.createElement('strong');
 label.textContent=count(qty,'card')+' · '+count(pages,'sheet')+' · '+unused+' unused '+(unused===1?'spot':'spots');
 $('stats').append(label,l.n===5?(save?'Save '+count(save,'sheet')+' vs. four per sheet ('+Number((100*save/base).toFixed(1))+'%).':'Same sheet count as four per sheet.'):best.n>l.n?'Use '+best.title+' for '+count(Math.ceil(qty/best.n),'sheet')+'.':'Most cards per sheet for these margins.');
 const style=$('style').value,heading=$('heading').value.trim(),raw=$('text').value.trim(),different=$('mode').value==='different';
 const entries=different?raw.split(/\r?\n/).map(v=>v.trim()).filter(Boolean):[raw];
 $('hint').textContent=different?entries.length+' filled of '+qty+'. One nonempty line per card. Remaining cards stay empty except for the heading.':'Press Enter for a new line. Check the preview before downloading.';
 if(different&&entries.length>qty)throw Error('You entered '+entries.length+' cards. Increase Cards needed or remove extra lines.');
 const j={l,x,y,W,H,qty,pages,style,heading,entries,different,space:Number($('space').value),color:$('color').value,a4};
 for(let i=0;i<entries.length;i++)lettering(j,i,false);
 return j;
}
function lettering(j,k,draw){
 const txt=j.entries[j.different?k:0]||'', head=j.heading;
 if(!head&&!txt)return 0;
 if(draw)pen.clearRect(0,0,1500,900);
 pen.fillStyle='#183647';pen.font='bold 60px Georgia';
 const max=4.55*px;
 if(pen.measureText(head).width>max)throw Error('Shorten the shared heading so it fits on one line.');
 if(draw)pen.fillText(head,65,115);
 pen.font='46px Arial';
 const lined=['ruled','lined'].includes(j.style),step=lined?j.space:.25;
 let y=(head||lined ? .5+step : .34)-.035;
 function add(line){
  if(y>2.87||pen.measureText(line).width>max)throw Error('Text on card '+(k+1)+' is too long. Shorten it or split long words.');
  if(draw)pen.fillText(line,65,y*px);y+=step
 }
 if(txt)for(const para of txt.split('\n')){
  let line='';
  for(const word of para.trim().split(/\s+/)){
   const next=line?line+' '+word:word;
   if(line&&pen.measureText(next).width>max){add(line);line=word}else line=next;
  }
  add(line);
 }
 return Math.ceil(Math.max(head?145:0,(y-step)*px+22));
}
function drawSheet(j,num,api){
 const {l,x,y,style,space,color}=j;
 l.cards.forEach(([dx,dy,rot],i)=>{
  const k=num*l.n+i;if(k>=j.qty)return;
  const a=x+dx,b=y+dy;
  const point=(u,v)=>rot?[a+3-v,b+u]:[a+u,b+v];
  const line=(u,v,r,s,c=color,t=.45)=>api.line(...point(u,v),...point(r,s),c,t);
  if(style==='ruled'||style==='lined'){
   line(.12,.5,4.88,.5,style==='ruled'?'#c65a56':color,.72);
   for(let v=.5+space;v<=2.9;v+=space)line(.12,v,4.88,v)
  }else if(style==='graph'||style==='dots'){
   const start=j.heading ? .55 : .15;
   for(let u=.15;u<=4.85;u+=space){
    if(style==='graph')line(u,start,u,2.85);
    else for(let v=start;v<=2.85;v+=space)api.dot(...point(u,v),color)
   }
   if(style==='graph')for(let v=start;v<=2.85;v+=space)line(.15,v,4.85,v);
  }
  api.art(a,b,rot,k);
  for(const pts of [[0,0,5,0],[5,0,5,3],[5,3,0,3],[0,3,0,0]])line(...pts,'#616b69',.38);
 });
}
function preview(){
 const j=job;index=Math.min(index,j.pages-1);
 const seen=Math.min(j.qty-index*j.l.n,j.l.n);
 $('orient').textContent=(j.l.n===5 && seen>3?'Turn the cards on the right a quarter turn after cutting.':j.l.n===4?'Turn each card a quarter turn after cutting.':'Each card is 5 inches wide and 3 inches tall.');
 sheet.hidden=false;sheet.width=Math.round(j.W*128);sheet.height=Math.round(j.H*128);
 ctx.scale(sheet.width/j.W,sheet.height/j.H);
 ctx.fillStyle='white';ctx.fillRect(0,0,j.W,j.H);
 drawSheet(j,index,{
  line(a,b,c,d,ink,t){ctx.strokeStyle=ink;ctx.lineWidth=Math.max(t/72,.017);ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()},
  dot(x,y,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,.018,0,Math.PI*2);ctx.fill()},
  art(x,y,r,k){if(!lettering(j,k,true))return;ctx.save();ctx.translate(x+(r?3:0),y);if(r)ctx.rotate(Math.PI/2);ctx.drawImage(tile,0,0,5,3);ctx.restore()}
 });
 $('page').textContent='Sheet '+(index+1)+' of '+j.pages;
 sheet.setAttribute('aria-label',j.l.title+', '+$('page').textContent+', '+Math.min(j.l.n,j.qty-index*j.l.n)+' cards');
 $('prev').disabled=index===0;$('next').disabled=index===j.pages-1;
}
function refresh(){
 for(const id of ['fit','stats','error','hint','orient'])$(id).textContent='';
 $('marks').hidden=$('style').value==='blank';
 $('prompt').textContent=$('mode').value==='same'?'Text for each card':'One line per card';
 try{job=options();preview()}catch(e){job=null;sheet.hidden=true;$('error').textContent=e.message;$('fit').textContent=e.message;$('fit').className='warn';$('page').textContent='Check settings';$('prev').disabled=$('next').disabled=true}
 for(const id of ['proof','pdf','map'])$(id).disabled=!job||busy;
}
document.querySelector('.editor').addEventListener('input',e=>{
 if(e.target.id==='units'){
  for(const id of ids){
   const f=$(id),value=Number(f.dataset.inches??f.valueAsNumber/lastUnit);
   if(Number.isFinite(value)){f.dataset.inches=value;f.value=Number((value*unit()).toFixed(6))}
  }
  lastUnit=unit()
 }else if(ids.includes(e.target.id))delete e.target.dataset.inches;
 if(['paper','qty','units',...ids].includes(e.target.id))index=0;refresh()
});
$('prev').onclick=()=>{index--;preview()};$('next').onclick=()=>{index++;preview()};
refresh();

