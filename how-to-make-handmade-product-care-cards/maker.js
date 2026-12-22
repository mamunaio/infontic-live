(()=>{
'use strict';
const $=id=>document.getElementById(id),num=id=>Number($(id).value),str=id=>$(id).value.trim();
const art=$('art'),paper=$('paper'),fmt=n=>n+' in';
const fail=msg=>{throw Error(msg)};
const examples=[
 ['Jewelry care','Wipe with a soft, dry cloth.\nRemove before swimming.\nStore separately in the pouch.'],
 ['Knitwear care','Wash gently by hand in cool water.\nReshape and lay flat to dry.\nFold for storage.'],
 ['Ceramic care','Wash by hand with a soft sponge.\nAvoid abrasive pads.\nDry before stacking.'],
 ['Leather care','Dust with a dry cloth.\nKeep away from direct heat.\nStore in the fabric bag.'],
 ['Print care','Hold the print by its edges.\nKeep the surface dry.\nFrame away from direct sun.'],
 ['','']
];
let drafts,current=0,job=null,full=false,logo=null,logoIssue='',token=0;
function sample(){
 const [title,tips]=drafts[$('sample').selectedIndex];
 $('title').value=title;$('tips').value=tips;
}
function lum(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function paint(w,h){
 const W=art.width=w*300,H=art.height=h*300,c=art.getContext('2d');
 const bg=str('bg'),accent=str('accent'),style=str('style'),band=style==='Color band';
 const dark=color=>lum(color)>.179?'#101010':'#ffffff';
 const contrast=(lum(bg)+.05)/(lum(accent)+.05),ink=dark(bg);
 const titleInk=band?dark(accent):Math.max(contrast,1/contrast)>=4.5?accent:ink;
 const pad=Math.round(W*.065),top=H*.255,body=num('pt')*300/72;
 const rect=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
 const measure=s=>{const m=c.measureText(s);return Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)};
 if(!str('title')||!str('tips'))fail('Add a title and at least one care tip.');
 const tips=str('tips').split(/\n+/).map(t=>t.trim()).filter(Boolean);
 if(tips.length>8)fail('Use up to eight tips. Put longer instructions on a linked page.');
 rect(bg,0,0,W,H);
 if(style==='Botanical'){
  c.strokeStyle=accent;c.lineWidth=3;c.strokeRect(24,24,W-48,H-48);
  c.save();c.translate(W-pad-53,top*.58);c.rotate(-.48);
  c.fillStyle=accent;c.beginPath();c.moveTo(-58,0);c.lineTo(58,0);c.stroke();
  for(let i=-1;i<=1;i++)for(const sign of [-1,1]){
   c.beginPath();c.ellipse(i*32,sign*13,18,7,sign*.74,0,2*Math.PI);c.fill();
  }
  c.restore();
 }
 if(band)rect(accent,0,0,W,top);
 else rect(accent,pad,top,W-2*pad,3);
 function line(label,s,x,y,width,max,font,color,bold=true){
  if(!s)return;
  let size=Math.floor(max);
  for(;size>=30;size--){
   c.font=(bold?'bold ':'')+size+'px "'+font+'",sans-serif';
   if(measure(s)<=width)break;
  }
  if(size<30)fail(label+' is too long. Shorten it or select a larger card.');
  c.fillStyle=color;c.textAlign='left';c.textBaseline='middle';c.fillText(s,x,y);
 }
 let left=pad;
 if(logo){
  const scale=Math.min(W*.16/logo.width,top*.58/logo.height);
  const a=logo.width*scale,b=logo.height*scale;
  c.drawImage(logo,left,(band?.5:.56)*top-b/2,a,b);left+=a+24;
 }
 line('Title',str('title'),left,top*(band?.51:.57),W-pad-left-(style==='Botanical'?130:0),Math.min(H*.12,102),str('font'),titleInk);
 let right=W-pad;
 if(str('url')){
  let url;
  try{url=new URL(str('url'))}catch{fail('Enter a complete HTTPS link or clear the QR field.')}
  if(url.protocol!=='https:'||url.username||url.password)fail('Use a public HTTPS address without login details.');
  const m=window.PBCode.QR.create(url.href,{errorCorrectionLevel:'M'}).modules;
  const step=Math.floor(Math.min(315,H*.44)/(m.size+8));
  if(step<6)fail('Use a shorter QR link or a larger card.');
  const side=(m.size+8)*step,x=right-side,y=Math.round(H*.551-side/2);
  rect('#fff',x,y,side,side);
  for(let r=0;r<m.size;r++)for(let k=0;k<m.size;k++)if(m.get(r,k))rect('#000',x+(k+4)*step,y+(r+4)*step,step,step);
  right=x-34;
 }
 const foot=!!(str('brand')||str('contact')),bottom=H*(foot?.82:.91);
 const indent=body*1.13,limit=right-pad-indent;
 c.font=body+'px Arial,sans-serif';c.textAlign='left';c.textBaseline='middle';
 const lines=[];
 for(const tip of tips){
  let text='',first=true;
  for(const word of tip.split(/\s+/)){
   if(measure(word)>limit)fail('A word is too wide. Shorten it or choose a wider card.');
   const next=text?text+' '+word:word;
   if(measure(next)>limit){lines.push({text,first});text=word;first=false}
   else text=next;
  }
  lines.push({text,first});
 }
 const leading=body*1.23,gap=body*.32,used=lines.length*leading+(tips.length-1)*gap;
 const start=top+H*.044;
 if(used>bottom-start)fail('Tips do not fit. Shorten a line, remove the QR link or choose a larger card.');
 let y=start+(bottom-start-used+leading)/2;
 for(const [i,{text,first}] of lines.entries()){
  if(first){
   if(i)y+=gap;
   c.fillStyle=Math.max(contrast,1/contrast)>=3?accent:ink;c.beginPath();
   c.arc(pad+body*.33,y,body*.13,0,Math.PI*2);c.fill();
  }
  c.fillStyle=ink;c.fillText(text,pad+indent,y);y+=leading;
 }
 if(foot){
  rect(accent,pad,bottom,W-2*pad,2);
  const both=str('brand')&&str('contact'),space=W-2*pad;
  line('Shop name',str('brand'),pad,H*.892,space*(both?.42:1),H*.055,'Arial',ink);
  line('Contact',str('contact'),pad+(both?space*.46:0),H*.892,space*(both?.54:1),H*.05,'Arial',ink,false);
 }
 art.setAttribute('aria-label',[str('title'),...tips,str('brand'),str('contact')].join(' '));
}
function path(c,w,h){c.beginPath();c.rect(0,0,w,h)}
function layout(w,h,qty){
 const [W,H]=str('stock')==='A4'?[210/25.4,297/25.4]:[8.5,11];
 const gap=0;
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
 paper.setAttribute('aria-label','Page '+(current+1)+' with '+count+' cards');
 for(let i=0;i<count;i++){
  const [a,b]=pos(i);c.save();c.translate(a*100,b*100);c.drawImage(art,0,0,w*100,h*100);
  if($('cut').checked){path(c,w*100,h*100,0);c.strokeStyle='#888';c.stroke()}
  c.restore();
 }
 $('plan').textContent=cols+' across × '+rows+' down · '+per+' per sheet · '+qty+(qty===1?' card':' cards')+' on '+pages+(pages===1?' page':' pages')+'.';
 return {W,H,w,h,qty,per,pos,pages};
}
function render(){
 job=null;$('pages').hidden=true;$('plan').textContent=$('note').textContent='';
 try{
  if(logoIssue)fail(logoIssue);
  const [w,h]=[[4,3],[3.5,2],[5,3.5]][$('size').selectedIndex],qty=num('qty');
  if(!Number.isInteger(qty)||qty<1||qty>200)fail('Enter 1–200 whole copies.');
  paint(w,h);paper.hidden=!full;
  job=layout(w,h,qty);
  $('fit').textContent=w+' × '+h+' in · '+num('pt')+' pt body · All lines fit. Check the printed proof.';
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

$('studio').oninput=e=>{
 if(e.target.id==='logo')return;
 current=0;
 if(e.target.id==='sample')sample();
 if(['title','tips'].includes(e.target.id))drafts[$('sample').selectedIndex]=[$('title').value,$('tips').value];
 render();
};
function reset(){
 document.querySelectorAll('#studio input:not([type=file])').forEach(el=>el.value=el.defaultValue);
 document.querySelectorAll('#studio select').forEach(el=>el.selectedIndex=0);
 $('cut').checked=true;current=0;token++;logo=null;logoIssue='';$('logo').value='';$('remove').hidden=true;
 drafts=examples.map(row=>row.slice());sample();view(false);
}
$('reset').onclick=reset;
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
     page.drawRectangle({x,y,width:w*72,height:h*72,...stroke});
    }
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download=(proof?'care-proof-':'care-card-')+w+'x'+h+(pdf?'-'+qty+'.pdf':'.png');link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('note').textContent=pdf?'Print at Actual Size on '+str('stock')+'.':'PNG ready. Set the width to '+fmt(w)+' when placing it.';
 }catch{$('note').textContent='Export failed. Try a smaller image or reload the page.'}
 finally{$('studio').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
$('test').onclick=()=>save(true,true);
reset();$('studio').hidden=false;
})();
