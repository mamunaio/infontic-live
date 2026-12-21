(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {JsBarcode,Papa,QR,PDFDocument}=window.PBCode;
const stocks={hang:[252,144,10],5163:[288,144,10],3:[216,144,1],4:[288,144,1]};
const fail=s=>{throw new Error(s)};
let job,page=0;
const columns=['product','size','color','regular','sale','sku','copies'];
function products(){
 if(!$('mode').selectedIndex)return [columns.map(k=>$(k).value)];
 const raw=$('list').value.trim();
 const {data,errors}=Papa.parse(raw,{delimiter:raw.split('\n')[0].includes('\t')?'\t':',',skipEmptyLines:'greedy'});
 if(errors.length||data.length<2||data.length>61)fail('Use a header and 1–60 product rows. Check quotation marks.');
 const head=data.shift().map(v=>v.trim().toLowerCase());
 if(head.length!==7||!columns.every(k=>head.includes(k)))fail('Include product, size, color, regular, sale, sku and copies.');
 return data.map((row,i)=>{
 if(row.length!==7)fail('Check the seven columns on row '+(i+2)+'.');
 return columns.map(k=>row[head.indexOf(k)]);
 });
}
let logo=null,loading='',problem='',version=0;
function build(){
 if(loading||problem)fail(loading||problem);
 const [w,h,cap]=stocks[$('stock').value],roll=cap===1,start=+$('start').value,hang=$('stock').value==='hang';
 const cash=n=>$('currency').value+(n/100).toFixed(2);
 const order=[],mode=$('symbol').selectedIndex;
 const codes=products().map((cells,i)=>{
  const [name,size,color,reg,sale,sku,copies]=cells.map(v=>v.trim());
  const bad=m=>fail('Product '+(i+1)+' — '+m);
  if(!name||name.length>45||size.length>20||color.length>24||sku.length>36||/[\r\n\t]/.test(name+size+color+sku))bad('Check the name, size, color and SKU lengths. Use one line per field.');
  function price(s){
   if(!/^\d{1,6}(\.\d{1,2})?$/.test(s)||+s<=0)bad('Enter a positive price with up to two decimals.');
   return Math.round(Number(s)*100);
  }
  const full=price(reg),now=sale?price(sale):full;
  if(sale&&now>=full)bad('Sale price must be below regular price.');
  const off=Math.floor(100*(full-now)/full);
  if(!/^\d+$/.test(copies)||+copies<1||order.length+Number(copies)>120)bad('Use whole copies and up to 120 tags total.');
  const item={name,variant:[size,color].filter(Boolean).join('  /  '),sku,price:cash(now),was:sale?'Was '+cash(full):'',badge:sale?(off?off+'% OFF':'SALE'):'',copies:+copies};
  if(mode!==2&&!sku)bad('Enter a SKU or choose Text only.');
  if(mode===0){
   if(!/^[ -~]+$/.test(sku))bad('Use ASCII for Code 128 or choose QR.');
   const out={};JsBarcode(out,sku,{format:'CODE128',displayValue:false});
   item.bars=out.encodings.map(e=>e.data).join('');
   item.step=Math.min(6,Math.floor(((w*4-(hang?100:32)-32)*.59-16)/(item.bars.length+22)));
   if(item.step<3)bad('Barcode too wide. Choose QR, text only or wider stock.');
  }else if(mode===1)item.matrix=QR.create(sku,{errorCorrectionLevel:'M'}).modules;
  for(let n=0;n<+copies;n++)order.push(i);
  return item;
 });
 return {codes,order,cap,start,w,h,roll,hang,pw:roll?w:612,ph:roll?h:792,pages:Math.ceil((order.length+start)/cap),tone:roll?'#111111':$('tone').value,design:$('design').selectedIndex,font:$('font').value,brand:$('brand').value.trim(),logo};
}
function draw(j,i,c){
 const W=c.width=j.w*4,H=c.height=j.h*4,g=c.getContext('2d'),p=j.codes[i];
 g.fillStyle='white';g.fillRect(0,0,W,H);
 const left=j.hang?100:32,width=W-left-32,split=left+Math.floor(width*.59),a=(left+split)/2,b=(split+W-32)/2,L=split-left-20,R=W-32-split-28;
 const rgb=j.tone.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 const dark=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]<.18;
 const ink=dark?j.tone:'#161616',reverse=dark?'white':'black';
 function line(s,x,y,limit,size,color='black',font=j.font){
  if(!s)return;
  for(let px=size;px>=26;px--){
   g.font='bold '+px+'px "'+font+'",sans-serif';
   if(g.measureText(s).width<=limit){g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y);return}
  }
  fail('Product '+(i+1)+' — shorten the text, use a narrower font or select wider stock.');
 }
 if(j.hang){
  g.strokeStyle='#aaa';g.lineWidth=2;g.strokeRect(1,1,W-2,H-2);
  g.beginPath();g.arc(65,H/2,22,0,Math.PI*2);g.stroke();
 }
 if(j.design===0){g.strokeStyle=j.tone;g.lineWidth=4;g.strokeRect(23,23,W-46,H-46)}
 const bold=j.design===1;
 g.fillStyle=j.tone;g.fillRect(split,48,bold?W-split-38:4,H-96);
 if(j.logo){
  const scale=Math.min((j.brand?90:L)/j.logo.width,86/j.logo.height),w=j.logo.width*scale,h=j.logo.height*scale;
  g.drawImage(j.logo,(j.brand?left+55:a)-w/2,94-h/2,w,h);
 }
 const shift=j.logo?104:0;
 line(j.brand,a+shift/2,94,L-shift,46,ink);
 const top=j.logo||j.brand?160:60;
 const bottom=p.bars?321:p.matrix?274:p.sku?430:525;
 const cy=(top+bottom)/2;
 line(p.name,a,cy-(p.variant?28:0),L,p.matrix&&p.variant?54:68);
 line(p.variant,a,cy+36,L,40,'#303030','Arial');
 if(p.bars){
  const x=Math.floor(a-p.bars.length*p.step/2);
  g.fillStyle='black';
  for(let k=0;k<p.bars.length;k++)if(p.bars[k]==='1')g.fillRect(x+k*p.step,338,p.step,112);
 }else if(p.matrix){
  const m=p.matrix,k=Math.floor(208/(m.size+8)),x=Math.floor(a-m.size*k/2),y=Math.floor(378-m.size*k/2);
  g.fillStyle='black';
  for(let r=0;r<m.size;r++)for(let t=0;t<m.size;t++)if(m.get(r,t))g.fillRect(x+t*k,y+r*k,k,k);
 }
 line(p.sku,a,501,L,36,'black','Arial');
 if(p.badge){
  if(!bold&&j.design===0){g.fillStyle=j.tone;g.fillRect(b-R/2,108,R,82)}
  line(p.badge,b,150,R-16,52,j.design===2?ink:reverse,'Arial');
  line(p.was,b,243,R,41,bold?reverse:'black','Arial');
 }
 line(p.price,b,p.was?367:288,R,132,bold?reverse:ink,'Arial');
 return c;
}
async function importFile(el){
 const file=el.files[0];
 if(!file)return;
 const token=++version,isLogo=el.id==='logo';
 loading='Reading file…';problem='';refresh();
 try{
  if(isLogo){
   if(file.size>2000000||!['image/png','image/jpeg'].includes(file.type))fail('Choose a PNG or JPEG up to 2 MB.');
   const image=await createImageBitmap(file);
   if(token!==version){image.close();return}
   logo?.close();logo=image;
  }else{
   if(file.size>100000)fail('Choose a CSV up to 100 KB.');
   const raw=await file.text();
   if(token!==version)return;
   if(raw.includes('\uFFFD'))fail('Save the CSV as UTF-8.');
   $('list').value=raw;
  }
 }catch(e){if(token===version)problem=e.message+' Choose another file or reset.'}
 finally{if(token===version){el.value='';loading='';refresh()}}
}
$('logo').onchange=e=>importFile(e.target);
$('csv').onchange=e=>importFile(e.target);
$('remove').onclick=()=>{logo?.close();logo=null;problem='';refresh()};
$('sample').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('list').defaultValue],{type:'text/csv'}));
 a.download='price-tags-sample.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};


function refresh(){
 $('remove').hidden=!logo;job=null;page=0;$('note').textContent='';
 const batch=$('mode').selectedIndex===1;
 $('manual').hidden=batch;$('bulk').hidden=!batch;$('tone').disabled=stocks[$('stock').value][2]===1;
 try{
 const j=build(),test=document.createElement('canvas');
 j.codes.forEach((p,i)=>draw(j,i,test));
 const prev=$('row').selectedIndex;
 $('row').replaceChildren(...j.codes.map((p,i)=>new Option((i+1)+' · '+[p.name,p.variant,p.sku,p.copies+' copies'].filter(Boolean).join(' · '),i)));
 $('row').selectedIndex=Math.max(0,Math.min(prev,j.codes.length-1));
 job=j;page=Math.floor((j.start+j.order.indexOf($('row').selectedIndex))/j.cap);single();preview();
 $('summary').textContent=j.order.length+(j.order.length===1?' label · ':' labels · ')+j.pages+(j.pages===1?' PDF page':' PDF pages');
 }catch(e){job=null;$('error').textContent=e.message}
 $('error').hidden=!!job;$('valid').hidden=!job;
}


function slots(j,n,fn){
 for(let s=0;s<j.cap;s++){
  const ix=j.order[n*j.cap+s-j.start];
  if(ix>=0&&ix<j.codes.length)fn(ix,j.roll?0:j.hang?36+s%2*288:11.25+s%2*301.5,j.roll?0:36+Math.floor(s/2)*j.h);
 }
}
function preview(){
 const j=job,c=$('sheet'),g=c.getContext('2d'),tmp=document.createElement('canvas');
 c.width=j.pw*2;c.height=j.ph*2;
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 if(!j.roll){g.strokeStyle='#9aac9c';for(let i=0;i<j.cap;i++)g.strokeRect(j.hang?72+i%2*576:22.5+i%2*603,72+Math.floor(i/2)*j.h*2,j.w*2,j.h*2)}
 slots(j,page,(i,x,y)=>g.drawImage(draw(j,i,tmp),x*2+1,y*2+1,j.w*2-2,j.h*2-2));
 $('page').textContent='Page '+(page+1)+' of '+j.pages;
 $('prev').disabled=!page;$('next').disabled=page===j.pages-1;
}
function single(){
 const i=$('row').selectedIndex;
 draw(job,i,$('label'));const p=job.codes[i];$('encoded').textContent=[p.price,p.was,p.badge,p.bars||p.matrix?'Scan value · '+p.sku:''].filter(Boolean).join(' · ');
}
function layout(){
 const cap=stocks[$('stock').value][2];
 $('position').hidden=cap===1;
 $('start').replaceChildren(...Array.from({length:cap},(_,i)=>new Option((i+1)+' · Row '+(Math.floor(i/2)+1)+(i%2?', right':', left'),i)));
 refresh();
}
const png=c=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),'image/png'));
async function save(pdf){
 if(!job)return;
 const j=job;$('work').inert=true;$('note').textContent='Preparing download…';
 try{
 let blob;
 if(pdf){
 const doc=await PDFDocument.create(),tmp=document.createElement('canvas');
 let last=-1,img;
 for(let n=0;n<j.pages;n++){
 const sheet=doc.addPage([j.pw,j.ph]),parts=[];
 slots(j,n,(...args)=>parts.push(args));
 for(const [i,x,y] of parts){
 if(last!==i){img=await doc.embedPng(await (await png(draw(j,i,tmp))).arrayBuffer());last=i}
 sheet.drawImage(img,{x,y:j.ph-y-j.h,width:j.w,height:j.h});
 }
 $('note').textContent='Preparing page '+(n+1)+' of '+j.pages;
 }
 blob=new Blob([await doc.save()],{type:'application/pdf'});
 }else blob=await png($('label'));
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=pdf?'price-tags.pdf':'price-tag.png';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready. Test a sample at actual size.';
 }catch{$('note').textContent='Export failed. Try a smaller batch.'}finally{$('work').inert=false}
}
$('settings').oninput=e=>{
 if(e.target.type==='file')return;
 if(e.target.id==='list'||e.target.id==='mode')problem='';
 e.target.id==='stock'?layout():refresh();
};
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(()=>{version++;loading=problem="";logo?.close();logo=null;$("row").selectedIndex=0;layout()},0);
$('row').onchange=()=>{page=Math.floor((job.start+job.order.indexOf($('row').selectedIndex))/job.cap);single();preview()};
$('prev').onclick=()=>{if(page>0){page--;preview()}};
$('next').onclick=()=>{if(page<job.pages-1){page++;preview()}};
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
layout();
})();
