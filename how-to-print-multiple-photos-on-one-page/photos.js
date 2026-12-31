(()=>{
const $=id=>document.getElementById(id),val=id=>$(id).value,num=id=>$(id).valueAsNumber,put=(id,t)=>$(id).textContent=t;
let pics=[],sel=0,page=0,plan,example=false;
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function photo(img,name){return {img,name,q:1,turn:0,fill:false,pos:50}}
function samples(){
 pics=[0,1].map(i=>{
 const c=canvas(1500,1000),g=c.getContext('2d');
 g.fillStyle=i?'#c2ded7':'#f5d5ab';g.fillRect(0,0,1500,1000);
 g.fillStyle=i?'#fff4cf':'#dc6539';g.beginPath();g.arc(i?420:1080,300,153,0,7);g.fill();
 for(let k=0;k<3;k++){
 g.fillStyle=(i?['#729d97','#316563','#133f41']:['#c6784b','#9c4930','#522f32'])[k];
 g.beginPath();g.moveTo(0,1000);for(let x=0;x<=1500;x+=5)g.lineTo(x,485+k*161+119*Math.cos(x/218+i*4+k*2)+45*Math.sin(x/95));g.lineTo(1500,1000);g.fill()
 }
 g.fillStyle='white';g.font='54px Georgia';g.fillText(i?'Morning Mist':'Desert Light',70,920);
 return photo(c,i?'Morning Mist':'Desert Light')});
 example=true;sel=0;refresh()
}
function refresh(){
 $('pick').replaceChildren(...pics.map((p,i)=>new Option((i+1)+'. '+p.name,i)));
 $('pick').disabled=$('edit').hidden=!pics.length;
 $('pick').value=sel;let p=pics[sel];
 if(p){$('copies').value=p.q;$('fit').value=p.fill?'fill':'fit';$('pos').value=p.pos;$('earlier').disabled=!sel;$('later').disabled=sel===pics.length-1}
 render(true)
}
function geometry(p,w,h){
 let a=p.img.width,b=p.img.height;if(p.turn%2)[a,b]=[b,a];
 const r=(p.fill?Math.max:Math.min)(w/a,h/b),W=a*r,H=b*r;
 return {W,H,x:(w-W)*(p.fill?p.pos/100:.5),y:(h-H)*(p.fill?p.pos/100:.5),ppi:1/r,loss:p.fill?100*(1-w*h/(W*H)):0}
}
function paint(g,p,x,y,w,h,r){
 const f=geometry(p,w,h);
 g.save();g.scale(r,r);g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
 g.translate(f.x+f.W/2,f.y+f.H/2);g.rotate(Math.PI*p.turn/2);
 const [a,b]=p.turn%2?[f.H,f.W]:[f.W,f.H];
 g.drawImage(p.img,-a/2,-b/2,a,b);g.restore()
}
function render(focus=false){
 plan=null;const custom=val('size')==='custom';$('custom').hidden=!custom;
 const [W,H]=val('paper')==='a4'?[210/25.4,297/25.4]:[8.5,11],m=num('margin'),d=num('gap');
 let [a,b]=custom?[num('w'),num('h')]:val('size').split(',').map(Number);
 const bad=t=>{put('stats',t);for(const k of ['quality','warn','number'])put(k,'');for(const k of ['prev','next','all','one'])$(k).disabled=true;$('sheet').hidden=true};
 $('shift').hidden=!pics[sel]?.fill;
 if(!pics.length)return bad('Add a picture to start.');
 if(![a,b].every(v=>v>=.5&&v<=12)||![m,d].every(v=>v>=0&&v<=2))return bad('Use sizes of 0.5–12 in and margins and gaps of 0–2 in.');
 if(pics.some(p=>!Number.isInteger(p.q)||p.q<1||p.q>20))return bad('Use 1–20 whole copies per picture.');
 const grid=(w,h)=>{const cols=Math.floor((W-2*m+d+1e-8)/(w+d)),rows=Math.floor((H-2*m+d+1e-8)/(h+d));return {w,h,cols,rows,n:cols*rows}};
 const wide=grid(Math.max(a,b),Math.min(a,b)),tall=grid(wide.h,wide.w);
 const {w,h,cols,rows,n}=val('dir')==='wide'?wide:val('dir')==='tall'?tall:wide.n>=tall.n?wide:tall;
 if(!n)return bad('No frame fits. Reduce the size or margin, or choose Auto.');
 const seq=pics.flatMap(p=>Array(p.q).fill(p)),pages=Math.ceil(seq.length/n);
 if(focus)page=Math.floor(seq.indexOf(pics[sel])/n);
 page=Math.max(0,Math.min(page,pages-1));
 const xy=i=>[(W-cols*w-(cols-1)*d)/2+i%cols*(w+d),(H-rows*h-(rows-1)*d)/2+Math.floor(i/cols)*(h+d)];
 plan={W,H,w,h,n,seq,pages,xy,lines:$('lines').checked};
 const c=$('sheet'),r=80;c.hidden=false;c.width=Math.round(W*r);c.height=Math.round(H*r);
 let g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 seq.slice(page*n,(page+1)*n).forEach((p,i)=>{let [x,y]=xy(i);paint(g,p,x,y,w,h,r);if(plan.lines){g.strokeStyle='#787878';g.strokeRect(x*r,y*r,w*r,h*r)}});
 put('stats',seq.length+' print'+(seq.length===1?'':'s')+' · '+n+' per sheet · '+pages+' sheet'+(pages===1?'':'s'));
 put('number',(page+1)+' / '+pages);
 $('all').disabled=$('one').disabled=false;$('prev').disabled=page===0;$('next').disabled=page===pages-1;
 const p=pics[sel],f=geometry(p,w,h),low=pics.filter(pic=>geometry(pic,w,h).ppi<200).length;
 put('quality','Selected #'+(sel+1)+' · '+w+' × '+h+' in frame · '+Math.round(f.ppi)+' source PPI · '+(p.fill?Math.round(f.loss)+'% cropped':+f.W.toFixed(2)+' × '+ +f.H.toFixed(2)+' in image'));
 put('warn',(low?low+' below 200 PPI. Check sharpness. ':'')+(m<.25?'Check edge clearance on your printer.':''));
}
$('files').onchange=async()=>{
 let files=Array.from($('files').files);$('files').value='';if(!files.length)return;
 put('error','');if(files.length+(example?0:pics.length)>20)return put('error','Choose up to 20 photos total.');
 $('maker').inert=true;let list=[],failed=0;
 try{
 for(const file of files){
 let img;
 try{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15000000)throw Error();
 img=await createImageBitmap(file,{imageOrientation:'from-image'});
 if(img.width*img.height>32000000)throw Error();
 const k=Math.min(1,2400/Math.max(img.width,img.height)),c=canvas(Math.max(1,Math.round(img.width*k)),Math.max(1,Math.round(img.height*k)));
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);list.push(photo(c,file.name))
 }catch{failed++}finally{img?.close()}
 }
 if(list.length){if(example)pics=[];example=false;sel=pics.length;pics.push(...list);refresh()}
 if(failed)put('error',failed+' skipped. Check format and size. Review the preview before saving.')
 }finally{$('maker').inert=false}
};
$('demo').onclick=()=>{if(!example&&pics.length&&!confirm('Replace your current pictures with the samples?'))return;put('error','');samples()};
$('clear').onclick=()=>{pics=[];sel=0;example=false;put('error','');refresh()};
$('pick').onchange=()=>{sel=+$('pick').value;refresh()};
$('copies').oninput=()=>{pics[sel].q=num('copies');render(true)};
$('fit').onchange=()=>{pics[sel].fill=val('fit')==='fill';render(true)};
$('pos').oninput=()=>{pics[sel].pos=num('pos');render(true)};
$('rotate').onclick=()=>{pics[sel].turn=(pics[sel].turn+1)%4;render(true)};
$('remove').onclick=()=>{pics.splice(sel,1);sel=Math.max(0,sel-1);refresh()};
for(const [id,k] of [['earlier',-1],['later',1]])$(id).onclick=()=>{pics.splice(sel+k,0,pics.splice(sel,1)[0]);sel+=k;refresh()};
for(const id of ['paper','size','margin','gap','w','h','dir','lines'])$(id).oninput=()=>render(true);
for(const [id,k] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=k;render()};
async function save(single){
 if(!plan)return;
 const {W,H,w,h,n,seq,pages,xy,lines}=plan;
 $('maker').inert=true;put('status','Preparing PDF…');
 try{
 const doc=await PDFLib.PDFDocument.create(),cache=new Map();doc.setAuthor('Paper & Batch');
 for(let k=single?page:0;k<(single?page+1:pages);k++){
 const sheet=doc.addPage([W*72,H*72]);
 for(let i=0;i<n&&k*n+i<seq.length;i++){
 const p=seq[k*n+i],[x,y]=xy(i);
 if(!cache.has(p)){
 const r=Math.min(300,Math.max(72,geometry(p,w,h).ppi)),c=canvas(Math.ceil(w*r),Math.ceil(h*r)),g=c.getContext('2d');
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.scale(c.width/(w*r),c.height/(h*r));paint(g,p,0,0,w,h,r);
 const blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.95));
 cache.set(p,await doc.embedJpg(await blob.arrayBuffer()));c.width=1
 }
 const box={x:x*72,y:(H-y-h)*72,width:w*72,height:h*72};sheet.drawImage(cache.get(p),box);
 if(lines)sheet.drawRectangle({...box,borderWidth:.35,borderColor:PDFLib.grayscale(.55)})
 }
 }
 const url=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'})),link=document.createElement('a');
 link.href=url;link.download='photo-'+(single?'sheet-'+(page+1):'layout')+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);put('status','')
 }catch{put('status','Could not create the PDF. Try fewer photos or reload the page.')}finally{$('maker').inert=false}
}
$('all').onclick=()=>save(false);$('one').onclick=()=>save(true);samples()
})();
