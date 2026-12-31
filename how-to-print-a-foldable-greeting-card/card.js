(()=>{
const $=id=>document.getElementById(id),v=id=>$(id).value,put=(id,t)=>$(id).textContent=t;
const ids=['front','left','right','back'],names=['Front cover','Inside left','Inside right','Back cover'];
let photo=null,issues=[];
function spec(){
 const q=v('foldtype')==='quarter',a=v('paper')==='a4';
 const [x,y]=a?[210/25.4,297/25.4]:[8.5,11];
 return {q,a,W:q?x:y,H:q?y:x,w:(q?x:y)/2,h:q?y/2:x}
}
function panel(g,i,w,h,proof){
 g.fillStyle='white';g.fillRect(0,0,w,h);
 g.textAlign='center';g.textBaseline='middle';
 if(proof){
 g.fillStyle='#163e34';g.font='bold 22px Arial';g.fillText('TOP',w/2,56);
 g.beginPath();g.moveTo(w/2,22);g.lineTo(w/2-10,36);g.lineTo(w/2+10,36);g.fill();
 g.font='bold 80px Georgia';g.fillText(i+1,w/2,h*.45);g.font='bold 21px Arial';g.fillText(names[i],w/2,h*.65);return
 }
 const accent=v('accent'),cover=i===0,s=v(ids[i]).trim();
 if(!cover&&!s)return;
 if(cover){
 g.fillStyle='#fffbf2';g.fillRect(19,19,w-38,h-38);g.strokeStyle=accent;g.lineWidth=.8;g.strokeRect(25,25,w-50,h-50);
 function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 for(let side=0;side<2;side++){
 g.save();if(side){g.translate(w,h);g.rotate(Math.PI)}
 if(v('theme')==='Wildflowers'){
 for(let j=0;j<5;j++){
 const x=w/2+(j-2)*28,y=54+Math.abs(j-2)*6;
 g.save();g.translate(x,y);g.rotate((j-2)*.35);g.strokeStyle='#447259';g.beginPath();g.moveTo(0,0);g.lineTo(0,24);g.stroke();
 g.fillStyle='#477860';g.beginPath();g.ellipse(4,15,7,3,-.65,0,7);g.fill();
 for(let k=0;k<6;k++)dot(7*Math.cos(k*Math.PI/3),7*Math.sin(k*Math.PI/3),4,j%2?'#de9178':accent);
 dot(0,0,3,'#edc062');g.restore()
 }
 }else if(v('theme')==='Confetti'){
 for(let j=0;j<19;j++)dot(40+j*(w-80)/18,45+23*Math.sin(j*5)**2,2+j%4,[accent,'#da9133','#408271'][j%3])
 }else{g.fillStyle=accent;g.fillRect(w/2-32,56,64,2)}
 g.restore()
 }
 }
 let top=cover?90:35,bottom=h-top,span=w-(cover?82:66);
 if(cover&&photo){
 const area=(bottom-top)*(s?.54:1),r=Math.min(span/photo.width,area/photo.height);
 g.drawImage(photo,(w-photo.width*r)/2,top+(area-photo.height*r)/2,photo.width*r,photo.height*r);top+=area+10
 }
 if(!s)return;
 g.fillStyle='#163e34';
 for(let pt=cover?Math.round(w*.115):i===3?14:19;pt>=10;pt--){
 g.font=(cover?'bold ':'')+pt+'px '+v('font');
 const lines=[];let ok=true;
 for(const row of s.split('\n')){
 let line='';
 for(const word of row.trim().split(/\s+/)){
 if(g.measureText(word).width>span){ok=false;break}
 const next=line?line+' '+word:word;
 if(g.measureText(next).width>span){lines.push(line);line=word}else line=next
 }
 lines.push(line)
 }
 if(!ok||lines.length*pt*1.3>bottom-top)continue;
 lines.forEach((t,k)=>g.fillText(t,w/2,(bottom+top)/2+(k-(lines.length-1)/2)*pt*1.3));return
 }
 issues.push(names[i]);g.font='14px Arial';g.fillText('Shorten this text',w/2,(top+bottom)/2)
}
function draw(c,mode,dpi,proof=false){
 const {W,H,w,h,q}=spec(),single=mode<4;
 const a=(single?w:W)*72,b=(single?h:H)*72;
 c.width=Math.round(a*dpi/72);c.height=Math.round(b*dpi/72);
 const g=c.getContext('2d');g.scale(c.width/a,c.height/b);
 function place(i,x,y,flip=false){
 g.save();g.translate(x*w*72,y*h*72);if(flip){g.translate(w*72,h*72);g.rotate(Math.PI)}
 panel(g,i,w*72,h*72,proof);g.restore()
 }
 if(single)return place(mode,0,0);
 if(q){place(2,0,0,true);place(1,1,0,true);place(3,0,1);place(0,1,1)}
 else{place(mode===4?3:1,0,0);place(mode===4?0:2,1,0)}
 if(proof||$('marks').checked){
 g.strokeStyle='#555';g.lineWidth=.55;g.beginPath();
 for(const e of [1,-1]){
 let x=e===1?0:a,y=e===1?0:b;
 g.moveTo(a/2,y+10*e);g.lineTo(a/2,y+22*e);
 if(q){g.moveTo(x+10*e,b/2);g.lineTo(x+22*e,b/2)}
 }
 g.stroke()
 }
}
function preview(){
 const {a,q,w,h}=spec();$('second').hidden=q;if(q&&v('view')==='5')$('view').value=4;
 issues=[];const scratch=document.createElement('canvas');draw(scratch,4,40);if(!q)draw(scratch,5,40);
 draw($('sheet'),+v('view'),110);
 put('dims','Folded size · '+(a?Math.round(w*254)/10+' × '+Math.round(h*254)/10+' mm':w+' × '+h+' in'));
 put('tip',q?'Print one side. Top row upside down is correct. Fold top behind bottom, then left behind right.':'Print two sides. Flip on the short edge. Fold the back cover behind the front.');
 $('save').disabled=issues.length>0;put('error',issues.length?'Shorten the text or split a long word on '+[...new Set(issues)].join(', ')+'.':'')
}
for(const id of ['paper','foldtype','theme','accent','font','view','marks'])$(id).oninput=preview;
ids.forEach((id,i)=>{$(id).onfocus=$(id).oninput=()=>{$('view').value=i;preview()}});
$('blank').onclick=()=>{ids.forEach(id=>$(id).value='');preview()};
$('remove').onclick=()=>{photo=null;$('remove').hidden=true;put('filemsg','');preview()};
$('photo').onchange=async()=>{
 const f=$('photo').files[0];if(!f)return;
 $('photo').value='';$('maker').inert=true;let img;
 try{
 if(f.size>12000000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error();
 img=await createImageBitmap(f,{imageOrientation:'from-image'});
 const c=document.createElement('canvas'),k=Math.min(1,2000/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 photo=c;$('remove').hidden=false;$('view').value=0;put('filemsg','Photo added.');preview()
 }catch{put('filemsg','Photo not added. Choose a valid JPG, PNG or WebP up to 12 MB.')}finally{img?.close();$('maker').inert=false}
};
async function save(proof){
 const {W,H,q}=spec();$('maker').inert=true;put('status','Preparing PDF…');
 try{
 const pdf=await PDFLib.PDFDocument.create();pdf.setAuthor('Paper & Batch');
 for(let i=4;i<=(q?4:5);i++){
 const c=document.createElement('canvas');draw(c,i,300,proof);
 const blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.96));
 const image=await pdf.embedJpg(await blob.arrayBuffer());const width=W*72,height=H*72;
 pdf.addPage([width,height]).drawImage(image,{x:0,y:0,width,height});c.width=1
 }
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}));
 link.href=url;link.download=v('paper')+'-'+v('foldtype')+(proof?'-test':'-card')+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);put('status','')
 }catch{put('status','Could not build PDF. Try a smaller image or reload.')}finally{$('maker').inert=false}
}
$('proof').onclick=()=>save(true);$('save').onclick=()=>save(false);preview()
})();
