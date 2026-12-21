(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {JsBarcode,Papa,PDFDocument}=window.PBCode;
const stocks={5163:[288,144,10],5161:[288,72,20],3:[216,72,1],4:[288,72,1],5:[288,144,1]};
const fail=s=>{throw new Error(s)};
let job,page=0;
const columns=['product','regular','sale','amount','unit','sku','copies'];
function products(){
 if(!$('mode').selectedIndex)return [columns.map(k=>$(k).value)];
 const raw=$('list').value.trim();
 const {data,errors}=Papa.parse(raw,{delimiter:raw.split('\n')[0].includes('\t')?'\t':',',skipEmptyLines:'greedy'});
 if(errors.length||data.length<2||data.length>61)fail('Use a header and 1–60 product rows. Check quotation marks.');
 const head=data.shift().map(v=>v.trim().toLowerCase());
 if(head.length!==7||!columns.every(k=>head.includes(k)))fail('Include product, regular, sale, amount, unit, sku and copies.');
 return data.map((row,i)=>{
 if(row.length!==7)fail('Check the seven columns on row '+(i+2)+'.');
 return columns.map(k=>row[head.indexOf(k)]);
 });
}
function build(){
 const [w,h,cap]=stocks[$('stock').value],roll=cap===1,start=+$('start').value;
 const cash=n=>$('currency').value+Math.floor(n/100)+'.'+String(n%100).padStart(2,'0');
 const order=[],basis=$('basis').selectedIndex;
 const codes=products().map((cells,i)=>{
 const [name,reg,sale,amount,unit,sku,copies]=cells.map(v=>v.trim());
 const bad=m=>fail('Product '+(i+1)+' — '+m);
 if(!name||name.length>45||sku.length>24||/[\r\n\t]/.test(name+sku))bad('Use a short name and a one-line SKU.');
 function price(s){
 if(!/^\d{1,6}(\.\d{1,2})?$/.test(s)||+s<=0)bad('Enter a positive price using up to two decimals.');
 return Math.round(Number(s)*100);
 }
 const full=price(reg),now=sale?price(sale):full;
 if(sale&&now>=full)bad('Sale price must be below the regular price.');
 if(!/^\d{1,6}(\.\d{1,3})?$/.test(amount)||+amount<=0)bad('Enter a positive pack amount with up to three decimals.');
 if(!['g','kg','ml','L','oz','lb','ct'].includes(unit)||unit==='ct'&&!Number.isInteger(+amount))bad('Check the unit. Counts must be whole numbers.');
 if(!/^\d+$/.test(copies)||+copies<1||order.length+Number(copies)>120)bad('Use whole copies and up to 120 labels total.');
 let factor=1,denom=unit==='ct'?'each':unit;
 if(['g','kg','ml','L'].includes(unit)){
 const mass=unit==='g'||unit==='kg';
 factor=basis===1?1000:100;
 denom=basis===1?(mass?'kg':'L'):(mass?'100 g':'100 ml');
 }
 const qty=Math.round(+amount*1000)*(['kg','L'].includes(unit)?1000:1);
 const rate=Math.floor((now*factor*1000+qty/2)/qty);
 const per=basis===2?'':(rate?cash(rate):'<'+cash(1))+' / '+denom;
 let bars='',step=0;
 if(sku&&!$('symbol').selectedIndex){
 if(!/^[ -~]+$/.test(sku))bad('Use ASCII for Code 128 or select text only.');
 const out={};JsBarcode(out,sku,{format:'CODE128',displayValue:false});
 bars=out.encodings.map(e=>e.data).join('');
 step=Math.min(7,Math.floor((w*4*.56-24)/(bars.length+22)));
 if(step<3)bad('SKU too wide for the bars. Choose wider stock or text only.');
 }
 for(let n=0;n<+copies;n++)order.push(i);
 return {name,pack:amount+' '+unit,was:sale?'Was '+cash(full):'',price:cash(now),per,sku,bars,step};
 });
 return {codes,order,cap,start,w,h,roll,pw:roll?w:612,ph:roll?h:792,pages:Math.ceil((order.length+start)/cap),tone:roll?'#111111':$('tone').value};
}
function draw(j,i,c){
 const W=c.width=j.w*4,H=c.height=j.h*4,g=c.getContext('2d'),p=j.codes[i];
 g.fillStyle='white';g.fillRect(0,0,W,H);
 function line(s,x,y,limit,size,color='black',align='left'){
 if(!s)return;
 for(let px=Math.floor(size);px>=25;px--){
 g.font='bold '+px+'px Arial, sans-serif';
 if(g.measureText(s).width<=limit){g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y);return}
 }
 fail('Product '+(i+1)+' — text does not fit. Shorten the name or use a larger label.');
 }
 const pad=22,mid=Math.floor(W*.56),cx=(W+mid)/2,space=W-mid-2*pad;
 line(p.name,pad,H*.16,mid-2*pad,H*.17);
 line(p.pack,pad,H*.35,mid-2*pad,H*.13);
 if(p.bars){
 const x=Math.floor((mid-p.bars.length*p.step)/2);
 g.fillStyle='black';
 for(let k=0;k<p.bars.length;k++)if(p.bars[k]==='1')g.fillRect(x+k*p.step,Math.round(H*.47),p.step,Math.round(H*.28));
 }
 line(p.sku,mid/2,H*.855,mid-2*pad,H*.105,'black','center');
 g.fillStyle=j.tone;g.fillRect(mid,pad,4,H-2*pad);
 if(p.was){
 g.fillRect(mid+pad,pad,space,Math.round(H*.16));
 line('SALE',cx,pad+H*.08,space-10,H*.125,'white','center');
 line(p.was,cx,H*.345,space,H*.105,'black','center');
 }
 line(p.price,cx,p.was?H*.59:H*.435,space,H*.33,j.tone,'center');
 line(p.per,cx,p.was?H*.85:H*.755,space,H*.115,'black','center');
 return c;
}
function refresh(){
 job=null;page=0;$('note').textContent='';
 const batch=$('mode').selectedIndex===1;
 $('manual').hidden=batch;$('bulk').hidden=!batch;$('tone').disabled=stocks[$('stock').value][2]===1;
 try{
 const j=build(),test=document.createElement('canvas');
 j.codes.forEach((p,i)=>draw(j,i,test));
 const prev=$('row').selectedIndex;
 $('row').replaceChildren(...j.codes.map((p,i)=>new Option((i+1)+' · '+p.name+' · '+p.pack,i)));
 $('row').selectedIndex=Math.max(0,Math.min(prev,j.codes.length-1));
 job=j;page=Math.floor((j.start+j.order.indexOf($('row').selectedIndex))/j.cap);single();preview();
 $('summary').textContent=j.order.length+(j.order.length===1?' label · ':' labels · ')+j.pages+(j.pages===1?' PDF page':' PDF pages');
 }catch(e){job=null;$('error').textContent=e.message}
 $('error').hidden=!!job;$('valid').hidden=!job;
}


function slots(j,n,fn){
 for(let s=0;s<j.cap;s++){
  const ix=j.order[n*j.cap+s-j.start];
  if(ix>=0&&ix<j.codes.length)fn(ix,j.roll?0:11.25+s%2*301.5,j.roll?0:36+Math.floor(s/2)*j.h);
 }
}
function preview(){
 const j=job,c=$('sheet'),g=c.getContext('2d'),tmp=document.createElement('canvas');
 c.width=j.pw*2;c.height=j.ph*2;
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 if(!j.roll){g.strokeStyle='#9aac9c';for(let i=0;i<j.cap;i++)g.strokeRect(22.5+i%2*603,72+Math.floor(i/2)*j.h*2,576,j.h*2)}
 slots(j,page,(i,x,y)=>g.drawImage(draw(j,i,tmp),x*2+1,y*2+1,j.w*2-2,j.h*2-2));
 $('page').textContent='Page '+(page+1)+' of '+j.pages;
 $('prev').disabled=!page;$('next').disabled=page===j.pages-1;
}
function single(){
 const i=$('row').selectedIndex;
 draw(job,i,$('label'));const p=job.codes[i];$('encoded').textContent=[p.price,p.was,p.per,p.bars?'Scan value · '+p.sku:''].filter(Boolean).join(' · ');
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
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=pdf?'shelf-labels.pdf':'shelf-label.png';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='File ready. Test a sample at actual size.';
 }catch{$('note').textContent='Export failed. Try a smaller batch.'}finally{$('work').inert=false}
}
$('settings').oninput=e=>e.target.id==='stock'?layout():refresh();
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(()=>{$("row").selectedIndex=0;layout()},0);
$('row').onchange=()=>{page=Math.floor((job.start+job.order.indexOf($('row').selectedIndex))/job.cap);single();preview()};
$('prev').onclick=()=>{if(page>0){page--;preview()}};
$('next').onclick=()=>{if(page<job.pages-1){page++;preview()}};
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
layout();
})();
