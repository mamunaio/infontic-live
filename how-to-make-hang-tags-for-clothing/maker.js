(()=>{
'use strict';
const $=id=>document.getElementById(id),str=id=>$(id).value.trim(),num=id=>Number(str(id));
const art=$('art'),paper=$('paper'),container=$('rows');
let logo=null,logoIssue='',token=0,page=0,job=null,sheet=false;
const fail=message=>{throw Error(message)};
function add(size='',qty=1){
 const row=document.createElement('div');
 row.innerHTML='<label>Size<input maxlength="16" placeholder="e.g. XL"></label><label>Copies<input type="number" min="1" max="200"></label><button type="button" aria-label="Remove size">×</button>';
 const [name,count]=row.querySelectorAll('input');
 name.value=size;count.value=qty;
 row.querySelector('button').onclick=()=>{
  const i=Array.from(container.children).indexOf(row);
  if(i<=$('pick').selectedIndex)$('pick').selectedIndex=Math.max(0,$('pick').selectedIndex-1);
  row.remove();page=0;render();
 };
 container.append(row);return name;
}
function lum(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function design(size,w,h){
 const image=document.createElement('canvas'),W=image.width=300*w,H=image.height=300*h;
 const c=image.getContext('2d'),ink=str('ink'),bg=str('bg'),face=str('font');
 const block=str('style')==='Color block',heritage=str('style')==='Heritage';
 function rect(x,y,width,height,col){c.fillStyle=col;c.fillRect(x,y,width,height)}
 function text(label,value,y,cap,width,font='Arial',color=ink){
  if(!value)return;
  let pt=Math.floor(cap);
  for(;pt>=28;pt--){
   c.font='bold '+pt+'px "'+font+'",sans-serif';
   const m=c.measureText(value);
   if(Math.max(m.width,m.actualBoundingBoxRight+m.actualBoundingBoxLeft)<=width)break;
  }
  if(pt<28)fail(label+' is too long. Shorten it or pick a wider tag.');
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(value,W/2,y);
 }
 rect(0,0,W,H,bg);
 if(heritage){
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(22,22,W-44,H-44);
  c.lineWidth=1.5;c.strokeRect(31,31,W-62,H-62);
 }
 if(num('hole')){
  c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.arc(W/2,num('depth')*300,num('hole')*150,0,2*Math.PI);c.stroke();
 }
 const top=num('hole')?(num('depth')+num('hole')/2)*300+24:48;
 const space=H-top-54,at=f=>top+space*f,width=W-94;
 if(logo){
  const scale=Math.min(width*.78/logo.width,space*.138/logo.height);
  const a=logo.width*scale,b=logo.height*scale;
  c.drawImage(logo,(W-a)/2,at(.075)-b/2,a,b);
 }else if(heritage){
  c.save();c.translate(W/2,at(.073));c.strokeStyle=ink;c.lineWidth=3;
  for(let i=0;i<8;i++){
   c.rotate(Math.PI/4);c.beginPath();c.ellipse(0,-16,8,16,0,0,Math.PI*2);c.stroke();
  }
  c.restore();
 }
 text('Brand',str('brand'),at(.225),space*.098,width,face);
 rect(.34*W,at(.315),.32*W,3,ink);
 text('Garment',str('item'),at(.39),space*.063,width);
 text('Note',str('noteLine'),at(.465),space*.046,width);
 if(block)rect(0,at(.53),W,space*.245,ink);
 text('Size '+size,size,at(.655),space*.176,width,face,block?bg:ink);
 text('Price',str('price'),at(.845),space*.08,width);
 text('Style code',str('sku'),at(.95),space*.045,width);
 return image;
}
function preview(){
 const {W,H,w,h,order,per,pages,pos,images}=job;
 page=Math.min(page,pages-1);
 art.width=w*300;art.height=h*300;
 art.getContext('2d').drawImage(images[$('pick').selectedIndex],0,0);
 art.setAttribute('aria-label','Tag for '+$('pick').value);
 paper.width=Math.round(W*100);paper.height=Math.round(H*100);
 const c=paper.getContext('2d');c.fillStyle='white';c.fillRect(0,0,paper.width,paper.height);
 const batch=order.slice(page*per,(page+1)*per);
 batch.forEach((index,i)=>{
  const [x,y]=pos(i);
  c.drawImage(images[index],100*x,100*y,w*100,h*100);
  if($('cut').checked){c.strokeStyle='#888';c.lineWidth=.55;c.strokeRect(100*x,100*y,w*100,h*100)}
 });
 art.hidden=sheet;paper.hidden=!sheet;$('choice').hidden=sheet;
 $('pages').hidden=!sheet||pages===1;
 $('number').textContent=(page+1)+' / '+pages;
 $('prev').disabled=page===0;$('next').disabled=page===pages-1;
 const sizes=batch.map(i=>$('pick').options[i].value);
 paper.setAttribute('aria-label','Sheet '+(page+1)+' · '+sizes.join(', '));
 $('note').textContent=sheet?'This sheet · '+batch.length+' tags. PNG saves size '+$('pick').value+'.':'PNG · '+art.width+' × '+art.height+' pixels · size '+$('pick').value;
}
function render(){
 job=null;
 const rows=[...container.children],pick=$('pick'),index=Math.max(0,pick.selectedIndex);
 const items=rows.map((r,i)=>{
  const [name,count]=r.querySelectorAll('input'),button=r.querySelector('button');
  button.disabled=rows.length===1;button.setAttribute('aria-label','Remove row '+(i+1));
  return {size:name.value.trim(),qty:count.valueAsNumber};
 });
 pick.replaceChildren(...items.map((r,i)=>new Option((i+1)+' · '+r.size,r.size)));
 pick.selectedIndex=Math.min(index,items.length-1);
 $('add').disabled=items.length>=20;$('offset').hidden=!num('hole');
 $('fit').classList.remove('bad');$('plan').textContent=$('note').textContent='';
 try{
  if(logoIssue)fail(logoIssue);
  if(!str('brand')&&!str('item')&&!logo)fail('Add a brand, garment or logo.');
  const ratio=(lum(str('bg'))+.05)/(lum(str('ink'))+.05);
  if(Math.max(ratio,1/ratio)<3)fail('Increase the contrast between ink and background.');
  const order=[];
  items.forEach(({size,qty},i)=>{
   if(!size||!Number.isInteger(qty)||qty<1||qty>200)fail('Row '+(i+1)+' needs a size and 1–200 whole copies.');
   if(order.length+qty>200)fail('Limit this print run to 200 tags.');
   order.push(...Array(qty).fill(i));
  });
  const w=num('size'),h=w+1.5;
  const [W,H]=str('stock')==='A4'?[210/25.4,297/25.4]:[8.5,11];
  const cols=Math.floor((W-.5)/w),rowsDown=Math.floor((H-.5)/h);
  const per=cols*rowsDown,pages=Math.ceil(order.length/per);
  const pos=i=>[(W-w*cols)/2+(i%cols)*w,(H-h*rowsDown)/2+Math.floor(i/cols)*h];
  const images=items.map(r=>design(r.size,w,h));
  job={W,H,w,h,order,per,pages,pos,images};
  $('fit').textContent=order.length+' tags · '+per+' per sheet · '+pages+(pages===1?' page':' pages');
  $('plan').textContent=w+' × '+h+' in · '+(num('hole')?(num('depth')-num('hole')/2)+' in above the hole':'No punch mark');
  preview();
 }catch(e){
  job=null;$('fit').textContent=e.message;$('fit').classList.add('bad');
  art.hidden=paper.hidden=$('pages').hidden=true;
 }
 $('pdf').disabled=$('png').disabled=!job;
}
function view(full){
 sheet=full;$('one').setAttribute('aria-pressed',String(!sheet));$('all').setAttribute('aria-pressed',String(sheet));
 if(job)preview();
}
$('all').onclick=()=>view(true);$('one').onclick=()=>view(false);
$('prev').onclick=()=>{page--;preview()};$('next').onclick=()=>{page++;preview()};
$('add').onclick=()=>{
 const name=add();render();$('pick').selectedIndex=container.children.length-1;
 name.focus();view(false);
};
$('studio').oninput=e=>{
 if(e.target.id==='logo')return;
 if(e.target.id==='pick'){if(job)preview();return}
 if(container.contains(e.target))$('pick').selectedIndex=[...container.children].indexOf(e.target.closest('#rows>div'));
 page=0;render();
};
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
function reset(){
 document.querySelectorAll('#studio input:not([type=file])').forEach(el=>el.value=el.defaultValue);
 document.querySelectorAll('#studio select').forEach(el=>el.selectedIndex=0);
 $('cut').checked=true;page=0;sheet=false;
 container.replaceChildren();add('S',4);add('M',6);add('L',5);
 token++;logo=null;logoIssue='';$('logo').value='';$('remove').hidden=true;
 render();view(false);
}
$('reset').onclick=reset;
const png=canvas=>new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
async function save(pdf){
 if(!job)return;
 $('studio').inert=true;
 try{
  const {W,H,w,h,images,per,pos,order}=job;
  let blob;
  if(pdf){
   const doc=await window.PBCode.PDFDocument.create(),tags=[];
   for(const image of images)tags.push(await doc.embedPng(await (await png(image)).arrayBuffer()));
   let sheetPage;
   order.forEach((index,i)=>{
    if(i%per===0)sheetPage=doc.addPage([W*72,H*72]);
    const [a,b]=pos(i%per),x=a*72,y=(H-b-h)*72;
    sheetPage.drawImage(tags[index],{x,y,width:w*72,height:h*72});
    if($('cut').checked)sheetPage.drawRectangle({x,y,width:w*72,height:h*72,borderWidth:.35,borderColor:{type:'RGB',red:.5,green:.5,blue:.5}});
   });
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }else blob=await png(art);
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download='hang-tag-'+w+'x'+h+(pdf?'-'+order.length+'.pdf':'.png');link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('note').textContent=pdf?'Print on '+str('stock')+' at 100%.':'Saved size '+$('pick').value+'. Set the width to '+w+' inches when placing the image.';
 }catch{$('note').textContent='Export failed. Try a smaller logo or reload the page.'}
 finally{$('studio').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
reset();$('studio').hidden=false;
})();
