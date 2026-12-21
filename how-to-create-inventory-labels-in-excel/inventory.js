// Read values only. Never follow external relationships or evaluate formulas.
async function readInventory(file){
 const fail=m=>{throw new Error(m)};
 if(!/\.xlsx$/i.test(file.name)){
  if(file.size>250000)fail('CSV files must be under 250 KB.');
  return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
 }
 if(file.size>2000000)fail('Use an XLSX under 2 MB or paste the cells.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 const xml=(path,optional=false)=>{
  let data;
  try{
   data=fflate.unzipSync(bytes,{filter:f=>f.name===path&&f.originalSize<=4000000})[path];
  }catch{fail('Cannot open this workbook. Use an unprotected .xlsx or UTF-8 CSV.')}
  if(!data){if(optional)return null;fail('Missing or oversized worksheet data. Try copying cells from Excel.')}
  const text=new TextDecoder().decode(data);
  if(/<!DOCTYPE/i.test(text))fail('Unsupported XML in workbook.');
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.querySelector('parsererror'))fail('Invalid worksheet XML.');
  return doc;
 };
 const all=(node,tag)=>node?Array.from(node.getElementsByTagNameNS('*',tag)):[];
 const sheet=all(xml('xl/workbook.xml'),'sheet')[0];
 if(!sheet||['hidden','veryHidden'].includes(sheet.getAttribute('state')))fail('Put the visible product list first.');
 const rid=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value;
 const rel=all(xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===rid);
 const path=(rel?.getAttribute('Target')||'').replace(/^\/?xl\//,'');
 if(!/^worksheets\/[^/]+\.xml$/.test(path))fail('Place a regular worksheet first.');
 const strings=n=>all(n,'t').map(t=>t.textContent).join('');
 const pool=all(xml('xl/sharedStrings.xml',true),'si').map(strings);
 const rows=[];
 for(const row of all(xml('xl/'+path),'row')){
  const values=[];
  for(const c of all(row,'c')){
   const addr=c.getAttribute('r')||'',type=c.getAttribute('t')||'n';
   if(all(c,'f').length||type==='e')fail('Replace formulas and errors with verified values at '+addr+'.');
   let v=type==='inlineStr'?strings(c):all(c,'v')[0]?.textContent||'';
   if(type==='s')v=pool[+v];
   if(v===undefined)fail('Cannot read shared text. Paste the list instead.');
   if(!v.trim())continue;
   if(!/^[A-E]\d+$/.test(addr))fail('Use only columns A–E for your inventory list.');
   const col=addr.charCodeAt(0)-65;
   const key=rows[0]?.[col]?.trim().toLowerCase();
   if(type==='n'&&['sku','value'].includes(key))fail('Save '+addr+' as text to preserve all identifier digits, or paste the displayed cells.');
   if(type==='n'&&key==='price'&&/^\d+(\.\d{1,2})?$/.test(v))v=Number(v).toFixed(2);
   values[col]=v;
  }
  if(!values.length)continue;
  if(rows.length&&values.length>rows[0].length)fail('Add a header for each column.');
  rows.push(Array.from({length:rows[0]?.length||values.length},(_,i)=>values[i]||''));
  if(rows.length>101)fail('Use at most 100 product rows.');
 }
 if(!rows.length)fail('The first worksheet is empty.');
 return window.PBCode.Papa.unparse(rows);
}

(()=>{
'use strict';
const $=id=>document.getElementById(id);
const {JsBarcode,QR,Papa,PDFDocument}=window.PBCode;
// US Letter geometry in points: columns, rows, width, height, left, top, pitch X, pitch Y.
const sheets={
 5160:[3,10,189,72,13.5,36,198,72],
 5161:[2,10,288,72,11.25,36,301.5,72],
 5162:[2,7,288,96,11.25,60,301.5,96],
 5163:[2,5,288,144,11.25,36,301.5,144],
 5164:[2,3,288,240,11.25,36,301.5,240]
};
for(const [w,h] of [[2,1],[3,2],[4,2],[4,3],[4,6]])sheets['roll'+w+'x'+h]=[1,1,72*w,72*h,0,0,0,0];
let csv=false,current=0,job=null,busy=false,loading=false,fileError='',token=0;
const error=message=>{throw new Error(message)};
function product(raw,i){
 const clean=k=>String(raw[k]??'').trim();
 const name=clean('product'),sku=clean('sku'),price=clean('price'),value=clean('value')||sku;
 const qty=clean('quantity')||(csv?'1':'');
 const prefix=csv?'Product '+(i+1)+': ':'';
 if(!sku)error(prefix+'Enter a SKU.');
 if(!/^\d+$/.test(qty)||+qty<1||+qty>500)error(prefix+'Quantity must be a whole number from 1 to 500.');
 if([name,sku,price,value].some(t=>/[\u0000-\u001f\u007f]/.test(t)))error(prefix+'Use one line per field.');
 if(value.length>400||[name,sku,price].some(t=>t.length>150))error(prefix+'Shorten the code or product details.');
 return {name,sku,price,value,qty:+qty,prefix};
}
function parse(qr,w,h){
 if(!csv)return [product({product:$('product').value,sku:$('sku').value,price:$('price').value,value:$('value').value,quantity:$('qty').value},0)];
 if(loading)error('Reading CSV…');
 if(fileError)error(fileError);
 const text=$('csvText').value.replace(/^\uFEFF/,'');
 if(!text.trim())error('Choose a CSV or paste the sample data to preview labels.');
 if(text.length>250000)error('Use a CSV of up to 250 KB.');
 const delimiter=text.split(/\r?\n/,1)[0].includes('\t')?'\t':',';
 if($('checks')){
  if(!window.validateBarcodeRows)error('Reload the page to load the CSV validator.');
  const test=document.createElement('canvas');
  return window.validateBarcodeRows(text,delimiter,(raw,index)=>{
   const item=product(raw,index);
   prepare(item,w,h,qr);
   paint(item,w,h,qr,test);
   return item;
  });
 }
 const {data,errors}=Papa.parse(text,{delimiter,skipEmptyLines:'greedy',preview:102});
 if(errors.length)error('Check the CSV quotes and delimiters.');
 const headers=(data.shift()||[]).map(s=>s.trim().toLowerCase().replace(/product[ _]name/,'product'));
 if(!headers.includes('sku'))error('Include a SKU column.');
 if(headers.some(h=>!['product','sku','price','value','quantity'].includes(h))||new Set(headers).size!==headers.length)error('Use unique columns: product, sku, price, value, quantity.');
 if(!data.length||data.length>100)error('Provide 1 to 100 product rows.');
 return data.map((cells,i)=>{
  if(cells.length!==headers.length)error('Product '+(i+1)+': column count differs from the header.');
  return product(Object.fromEntries(headers.map((k,n)=>[k,cells[n]])),i);
 });
}
function prepare(p,w,h,qr){
 if(qr){
  let m;
  try{m=QR.create(p.value,{errorCorrectionLevel:'M'}).modules}catch{error(p.prefix+'Unable to encode QR data.')}
  const side=Math.min(h-10,(p.name||p.sku||p.price)?w*.49:w-10);
  const step=Math.floor(side*4/(m.size+8));
  if(step<6)error(p.prefix+'QR too dense. Shorten the value or use a taller label.');
  p.code=m;p.step=step;p.side=side;
 }else{
  if(!/^[ -~]+$/.test(p.value))error(p.prefix+'Code 128 needs printable ASCII. Use QR for other characters.');
  const obj={};
  JsBarcode(obj,p.value,{format:'CODE128',displayValue:false});
  p.code=obj.encodings.map(e=>e.data).join('');
  p.step=Math.min(8,Math.floor((w-10)*4/(p.code.length+22)));
  if(p.step<3)error(p.prefix+'Barcode too wide. Use a shorter value, a 4-inch label or QR.');
 }
}
function paint(p,w,h,qr,target=document.createElement('canvas')){
 const W=target.width=w*4,H=target.height=h*4,ctx=target.getContext('2d');
 ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.fillStyle='black';
 function line(text,x,y,width,max,bold=false,align='center'){
  if(!text)return;
  let size=max;
  for(;size>=28;size--){
   ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
   if(ctx.measureText(text).width<=width)break;
  }
  if(size<28)error(p.prefix+'Text is too long: '+text.slice(0,22)+'… Shorten it or use wider stock.');
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(text,x,y);
 }
 const {step,code}=p;
 if(qr){
  const size=code.size,side=Math.round(p.side*4),x=Math.floor((p.name||p.sku||p.price)?20+(side-step*size)/2:(W-step*size)/2),y=Math.floor((H-step*size)/2);
  for(let r=0;r<size;r++)for(let c=0;c<size;c++)if(code.get(r,c))ctx.fillRect(x+c*step,y+r*step,step,step);
  const fields=[p.name,p.sku,p.price].filter(Boolean),gap=Math.min(78,Math.floor((H-48)/Math.max(1,fields.length)));
  fields.forEach((t,i)=>line(t,side+32,H/2+(i-(fields.length-1)/2)*gap,W-side-60,Math.min(gap-5,i===0?60:46),i===0,'left'));
 }else{
  const top=Math.min(86,Math.floor(H*.26)),bottom=Math.min(74,Math.floor(H*.22)),offset=Math.max(0,Math.floor((H-576)/2));
  line([p.name,p.price].filter(Boolean).join('   '),W/2,offset+top/2+4,W-56,Math.min(58,top-26),true);
  const x=Math.floor((W-code.length*step)/2);
  for(let i=0;i<code.length;i++)if(code[i]==='1')ctx.fillRect(x+i*step,top+offset,step,H-top-bottom-2*offset);
  line(p.sku&&p.sku!==p.value?p.sku+'  /  '+p.value:p.value,W/2,H-offset-bottom/2-3,W-56,Math.min(44,bottom-16));
 }
 return target;
}
function layout(){
 const stock=$('stock').value,roll=stock.startsWith('roll');
 $('positions').hidden=roll;
 $('sheet').width=roll?sheets[stock][2]*2:1224;
 $('sheet').height=roll?sheets[stock][3]*2:1584;
 const [cols,rows]=$('stock').value in sheets?sheets[$('stock').value]:sheets[5160];
 const grid=$('grid');grid.replaceChildren();$('start').replaceChildren();
 grid.style.gridTemplateColumns='repeat('+cols+',1fr)';
 for(let n=0;n<cols*rows;n++){
  const title=(n+1)+' · Row '+(Math.floor(n/cols)+1)+', column '+(n%cols+1);
  $('start').add(new Option(title,n));
  const b=document.createElement('button');b.textContent=n+1;b.setAttribute('aria-label','Start at '+title);
  b.onclick=()=>{$('start').value=n;refresh()};grid.append(b);
 }
 refresh();
}
function each(j,page,fn){
 const [cols,,w,h,x,y,dx,dy]=j.geometry;
 for(let slot=0;slot<j.capacity;slot++){
  const index=j.order[page*j.capacity+slot-j.start];
  if(index===undefined)continue;
  fn(index,x+slot%cols*dx,y+Math.floor(slot/cols)*dy,w,h);
 }
}
function drawPage(j,page,canvas,preview){
 const ctx=canvas.getContext('2d'),scale=canvas.width/j.pw;
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
 const [cols,rows,w,h,x,y,dx,dy]=j.geometry;
 if(preview){
  ctx.strokeStyle='#a0aca2';ctx.lineWidth=2;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)ctx.strokeRect((x+c*dx)*scale,(y+r*dy)*scale,w*scale,h*scale);
 }
 let previous=-1,img;
 each(j,page,(i,left,top)=>{
  if(i!==previous){img=paint(j.items[i],w,h,j.qr,img);previous=i}
  const inset=preview?2:0;
  ctx.drawImage(img,left*scale+inset,top*scale+inset,w*scale-inset*2,h*scale-inset*2);
 });
}

function showRow(){
 if(!job)return;
 const p=job.items[$('row').selectedIndex];
 paint(p,job.geometry[2],job.geometry[3],job.qr,$('label'));
 $('encoded').textContent='Scan value · '+p.value;
}
function showPage(){
 if(!job)return;
 drawPage(job,current,$('sheet'),true);
 $('page').textContent='Page '+(current+1)+' of '+job.pages;
 $('prev').disabled=current===0;$('next').disabled=current+1===job.pages;
}
function review(items){
 const box=$('review');
 if(!box)return;
 box.replaceChildren();
 const seen=new Map(),zeros=[],duplicates=[],scientific=[];
 items.forEach(({sku,value},i)=>{
  const row=i+2;
  if([sku,value].some(v=>/^0\d/.test(v)))zeros.push(row);
  if([sku,value].some(v=>/^\d+(\.\d+)?e[+-]\d+$/i.test(v)))scientific.push(row);
  if(!sku)return;
  if(seen.has(sku))duplicates.push(seen.get(sku)+' and '+row);
  else seen.set(sku,row);
 });
 function note(message){
  const p=document.createElement('p');p.textContent=message;box.append(p);
 }
 if(duplicates.length)note('Duplicate SKU in rows '+duplicates.join(', ')+'. Check the products or combine copies using quantity.');
 if(zeros.length)note('Leading zeros preserved'+(csv?' in row(s) '+zeros.join(', '):'')+'. Keep identifiers as Text in Excel and check the scan value.');
 if(scientific.length)note('Possible scientific notation. Check the original identifier before printing.');
}
function refresh(){
 const qr=$('type').value==='qr',start=+$('start').value,stock=$('stock').value,geometry=sheets[stock];
 const [cols,rows,w,h]=geometry,capacity=cols*rows;
 current=0;job=null;
 $('error').hidden=true;$('note').textContent='';
 $('typeHelp').textContent=qr?'Encode a URL, text or SKU. Include https:// for web links.':'Encode a short SKU or other printable ASCII text.';
 try{
  if($('checks'))$('checks').replaceChildren();
  const items=parse(qr,w,h),order=[],scratch=document.createElement('canvas');
  items.forEach((p,i)=>{
   if(order.length+p.qty>500)error('Choose no more than 500 labels in total.');
   if(!p.code){prepare(p,w,h,qr);paint(p,w,h,qr,scratch)}
   for(let k=0;k<p.qty;k++)order.push(i);
  });
  const pages=Math.ceil((start+order.length)/capacity);
  const previous=$('row').selectedIndex;
  $('row').replaceChildren(...items.map((p,i)=>new Option((i+1)+' · '+(p.name||p.sku||p.value).slice(0,40)+' × '+p.qty,i)));
  $('row').selectedIndex=Math.max(0,Math.min(previous,items.length-1));
  const roll=stock.startsWith("roll");
  job={pw:roll?w:612,ph:roll?h:792,roll,items,geometry,stock,qr,order,pages,start,capacity};
  $('summary').textContent=roll?order.length+' labels · '+pages+' thermal PDF pages':order.length+(order.length===1?' label · ':' labels · ')+pages+(pages===1?' sheet':' sheets')+' · Start at '+(start+1);
  review(items);showRow();showPage();
 }catch(e){
  review([]);job=null;$('error').textContent=e.message||'Check your product details.';$('error').hidden=false;
 }
 $('rowPicker').hidden=!csv||!job;
 for(const id of ['art','encoded','summary','sheet','paging'])$(id).hidden=!job;
 for(const id of ['pdf','png','sheetPng'])$(id).disabled=busy||!job;
 [...$('grid').children].forEach((el,i)=>{
  el.setAttribute('aria-pressed',i===start);
  el.classList.toggle('used',!!job&&i>=start&&i<start+job.order.length);
 });
}
function mode(batch){
 csv=batch;
 $('manual').hidden=batch;$('bulk').hidden=!batch;
 $('single').setAttribute('aria-pressed',!batch);$('batch').setAttribute('aria-pressed',batch);
 refresh();
}
$('single').onclick=()=>mode(false);$('batch').onclick=()=>mode(true);
$('start').onchange=$('type').onchange=refresh;
$('stock').onchange=layout;$('row').onchange=showRow;
$('prev').onclick=()=>{if(current>0){current--;showPage()}};
$('next').onclick=()=>{if(job&&current+1<job.pages){current++;showPage()}};
for(const id of ['product','sku','price','value','qty'])$(id).oninput=refresh;
$('csvText').oninput=()=>{token++;loading=false;fileError='';$('upload').value='';$('row').selectedIndex=0;refresh()};
$('upload').onchange=async()=>{
 const file=$('upload').files[0];if(!file)return;
 const id=++token;
 loading=true;fileError='';$('csvText').value='';$('row').selectedIndex=0;refresh();
 try{
  const text=await readInventory(file);
  if(id!==token)return;
  $('csvText').value=text;
 }catch(e){if(id!==token)return;fileError=e instanceof TypeError?'Save as UTF-8 CSV and retry.':e.message}
 loading=false;refresh();
};
$('clear').onclick=()=>{
 token++;loading=false;fileError='';
 for(const id of ['product','sku','price','value','upload','csvText','encoded','row']){
  if(['row','encoded'].includes(id))$(id).replaceChildren();else $(id).value='';
 }
 for(const id of ['label','sheet'])$(id).width=$(id).width;
 $('qty').value=1;refresh();
};
function png(canvas){
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG failed.')),'image/png'));
}
async function pdf(j){
 const doc=await PDFDocument.create(),images=[],scratch=document.createElement('canvas');
 for(const p of j.items){
  paint(p,j.geometry[2],j.geometry[3],j.qr,scratch);
  images.push(await doc.embedPng(await (await png(scratch)).arrayBuffer()));
 }
 for(let n=0;n<j.pages;n++){
  const page=doc.addPage([j.pw,j.ph]);
  each(j,n,(i,x,y,width,height)=>page.drawImage(images[i],{x,y:j.ph-y-height,width,height}));
 }
 return new Blob([await doc.save()],{type:'application/pdf'});
}
async function save(kind){
 if(!job||busy)return;
 const j=job,number=current;
 busy=true;
 $('work').inert=true;$('note').textContent='Preparing file…';
 try{
  let blob;
  if(kind==='pdf')blob=await pdf(j);
  else if(kind==='label')blob=await png($('label'));
  else{
   const c=document.createElement('canvas');c.width=j.pw*4;c.height=j.ph*4;drawPage(j,number,c,false);blob=await png(c);
  }
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);
  link.download=(j.qr?'qr':'code128')+'-'+j.stock+(kind==='pdf'?'.pdf':kind==='label'?'-label.png':'-sheet-'+(number+1)+'.png');
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('note').textContent='File prepared. Test a printed sample before making a batch.';
 }catch(e){$('note').textContent='Export failed. Try a smaller batch or a different browser.'}
 finally{busy=false;$('work').inert=false}
}
$('pdf').onclick=()=>save('pdf');$('png').onclick=()=>save('label');$('sheetPng').onclick=()=>save('sheet');
layout();
if($('restore')){
 $('restore').onclick=()=>{
  $('csvText').value=$('csvText').defaultValue;
  $('csvText').dispatchEvent(new Event('input'));
 };
 mode(true);
}
})();
