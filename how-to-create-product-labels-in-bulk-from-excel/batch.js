(()=>{
'use strict';
const $=id=>document.getElementById(id),val=id=>$(id).value.trim();
const {stocks,paint}=window.PBProductArt;
const fields={product:'Product Name',variant:'Variant',qty:'Quantity',price:'Price',weight:'Weight',sku:'SKU',payload:'QR'};
const keys=Object.keys(fields),scratch=document.createElement('canvas');
const stock=()=>stocks[val('stock')], capacity=()=>stock().rows*2;
const skip=()=>Number(val('start'))-1;
let importFailed=false,rows=[],page=0,selected=0,job=null,logo=null,logoError='',busy=false;
function fail(message){throw Error(message)}
function readRows(data){
 const headers=data.shift()?.map(v=>String(v??'').trim().toLowerCase())||[];
 const columns=keys.map(k=>fields[k].toLowerCase());
 if(!headers.includes('product name')||new Set(headers).size!==headers.length||
    Array.from(headers).some(h=>!columns.includes(h)))fail('Use Product Name and only the optional headers in the column guide. Remove duplicate or empty headings.');
 const items=[];
 data.forEach((cells,i)=>{
  if(!cells.some(v=>String(v??'').trim()))return;
  if(cells.length>headers.length)fail('Row '+(i+2)+' has extra cells. Check commas in the CSV.');
  const item={line:i+2};
  keys.forEach((k,j)=>{
   const at=headers.indexOf(columns[j]);
   item[k]=at<0&&k==='qty'?'1':String(cells[at]??'').trim().replace(/\s+/g,' ');
   if(item[k].length>500)fail('Shorten '+fields[k]+' in row '+item.line+' to 500 characters or fewer.');
  });
  items.push(item);
 });
 if(!items.length||items.length>100)fail('Use 1–100 product rows per file.');
 return items;
}
function layout(){
 $('start').replaceChildren(...Array.from({length:capacity()},(_,i)=>new Option((i+1)+' · Row '+(Math.floor(i/2)+1)+(i%2?' right':' left'),i+1)));
 page=0;
}
function select(i){
 selected=i;$('row').selectedIndex=i;
 for(const k of keys)$(k).value=rows[i][k];
 page=Math.floor((skip()+rows.slice(0,i).reduce((n,r)=>n+(Number(r.qty)||0),0))/capacity());
 render();
}
function load(items,label){
 importFailed=false;rows=items;
 $('row').replaceChildren(...rows.map((r,i)=>new Option('',i)));
 $('source').textContent=label+' · '+rows.length+' product rows';
 $('source').classList.remove('bad');
 select(0);
}
function sample(){
 $('stock').value='5163';layout();
 $('brand').value='Willow Paper Co.';
 $('code').value='bar';$('logo').value='';logo=null;logoError='';$('remove').hidden=true;
 load(readRows([Object.values(fields),['Note Cards','Sage',5,'$12.00','80 g','NC-001','NC-001'],['Note Cards','Clay',4,'$12.00','80 g','NC-002','NC-002'],['Bookmarks','Fern',3,'$6.00','25 g','BM-003','BM-003']]),'Sample');
}
function draw(canvas,row){
 paint(canvas,stock(),k=>Object.hasOwn(row,k)?row[k].trim():val(k),logo);
}
function note(message,bad=false){
 $('notice').textContent=message;$('notice').classList.toggle('bad',bad);
}
function showSheet(){
 const c=$('paperView').getContext('2d'),from=page*capacity(),counts=new Map();
 c.setTransform(1.5,0,0,1.5,0,0);c.fillStyle='white';c.fillRect(0,0,612,792);
 let last=null;
 for(let i=0;i<capacity();i++){
  const row=job.order[from+i-skip()],x=11.25+(i%2)*301.5,y=stock().top+Math.floor(i/2)*stock().h;
  if(row){
   if(last!==row)draw(scratch,row);
   last=row;c.drawImage(scratch,x,y,288,stock().h);
   counts.set(row,(counts.get(row)||0)+1);
  }
  c.strokeStyle='#acb8ad';c.lineWidth=.55;c.strokeRect(x,y,288,stock().h);
 }
 $('contents').textContent=[...counts].map(([r,n])=>n+' × '+[r.product,r.variant,r.sku].filter(Boolean).join(' ')).join(' · ');
 $('paperView').setAttribute('aria-label','Sheet '+(page+1)+'. '+$('contents').textContent);
 $('page').textContent=(page+1)+' / '+job.pages;
 $('prev').disabled=!page;$('next').disabled=page+1>=job.pages;
}
function render(){
 job=null;
 const order=[];let error='',problem=-1;
 $('selected').textContent='Row '+rows[selected].line+' · '+rows[selected].product;
 $('dimensions').textContent=val('stock')+' · 4 × '+stock().dim+' in';
 $('label').hidden=true;
 rows.forEach((r,i)=>{
  const opt=$('row').options[i];
  opt.textContent=r.line+' · '+[r.product,r.variant,r.sku].filter(Boolean).join(' / ');
  try{
   draw(i===selected?$('label'):scratch,r);
   if(i===selected)$('label').hidden=false;
   if(!/^\d+$/.test(r.qty)||+r.qty<1||+r.qty>500)fail('Quantity must be a whole number from 1 to 500.');
   if(order.length+(+r.qty)>500)fail('This batch exceeds 500 labels. Reduce quantities or split the list.');
   order.push(...Array(+r.qty).fill(r));
  }catch(e){
   opt.textContent+=' · Check';
   if(!error){problem=i;error='Row '+r.line+' · '+e.message}
  }
 });
 $('fix').hidden=problem<0;
 $('fix').onclick=()=>{select(problem);$('product').focus()};
 const issue=importFailed?'Import a valid file or restore the sample before downloading.':logoError||error;
 $('pdf').disabled=!!issue;
 $('paperView').hidden=$('prev').parentElement.hidden=!!issue;
 $('summary').textContent=$('contents').textContent='';
 if(issue){note(issue,true);return}
 job={order,pages:Math.ceil((skip()+order.length)/capacity())};
 page=Math.max(0,Math.min(page,job.pages-1));
 note('All rows fit. Print on US Letter at Actual Size (100%).');
 $('summary').textContent=order.length+' labels · '+job.pages+(job.pages===1?' sheet':' sheets')+' · Start at '+(skip()+1);
 showSheet();
}
async function lock(action){
 if(busy)return;
 busy=true;$('studio').inert=true;
 try{await action()}finally{busy=false;$('studio').inert=false}
}
$('file').onchange=()=>lock(async()=>{
 const file=$('file').files[0];if(!file)return;
 $('file').value='';$('source').textContent='Reading file…';
 try{
  if(file.size>2000000)fail('Reduce the file to 2 MB or less.');
  const {csv,xlsx}=await import('/avery-5395-canva-template/import.js');
  let data;
  if(/\.xlsx$/i.test(file.name)){
   try{data=await xlsx(file,{trim:true})}catch{fail('Save a new unprotected .xlsx or UTF-8 CSV.')}
  }else if(/\.csv$/i.test(file.name)){
   const result=csv.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()),{delimiter:',',skipEmptyLines:false});
   if(result.errors.length)fail('Check the CSV quotation marks.');
   data=result.data;
  }else fail('Choose an .xlsx or .csv file.');
  const items=readRows(data);
  if($('source').dataset.imported!=='yes'){
   if(val('brand')==='Willow Paper Co.')$('brand').value='';
   if(val('code')==='bar'&&!items.every(r=>r.sku))$('code').value='none';
  }
  $('source').dataset.imported='yes';
  load(items,file.name);
 }catch(e){
  $('source').textContent='Not imported. '+e.message+' Previous preview retained.';
  $('source').classList.add('bad');
  importFailed=true;render();
 }
});
$('logo').onchange=()=>lock(async()=>{
 const file=$('logo').files[0];if(!file)return;
 logo=null;logoError='';$('remove').hidden=false;
 const url=URL.createObjectURL(file);
 try{
  if(!['image/png','image/jpeg'].includes(file.type)||file.size>5000000)fail('Use a PNG or JPEG up to 5 MB.');
  const img=new Image();img.src=url;await img.decode();
  if(img.width*img.height>20000000)fail('Use a logo under 20 megapixels.');
  logo=img;
 }catch(e){logoError=e.message+' Remove the logo or try another file.'}
 finally{URL.revokeObjectURL(url);render()}
});
$('remove').onclick=()=>{logo=null;logoError='';$('logo').value='';$('remove').hidden=true;render()};
$('row').onchange=()=>select($('row').selectedIndex);
$('edit').onclick=()=>$('product').focus();
$('sample').onclick=()=>{delete $('source').dataset.imported;sample()};
$('prev').onclick=()=>{page--;showSheet()};
$('next').onclick=()=>{page++;showSheet()};
$('studio').oninput=e=>{
 const id=e.target.id;
 if(['file','logo','row'].includes(id))return;
 if(id==='stock')layout();
 if(id==='start')page=0;
 if(keys.includes(id))rows[selected][id]=val(id);
 render();
};
$('pdf').onclick=()=>lock(async()=>{
 if(!job)return;
 try{
  const doc=await window.PBCode.PDFDocument.create();
  let previous,image,sheet;
  for(const [n,row] of job.order.entries()){
   const slot=(skip()+n)%capacity();
   if(!slot||!n)sheet=doc.addPage([612,792]);
   if(row!==previous){
    note('Preparing row '+row.line+'…');
    draw(scratch,row);
    const blob=await new Promise(resolve=>scratch.toBlob(resolve,'image/png'));
    image=await doc.embedPng(await blob.arrayBuffer());
    previous=row;
   }
   sheet.drawImage(image,{x:11.25+(slot%2)*301.5,y:792-stock().top-(Math.floor(slot/2)+1)*stock().h,width:288,height:stock().h});
  }
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}));
  link.download='products-'+val('stock')+'-'+job.order.length+'.pdf';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);note('PDF ready. Check one plain-paper proof before printing.');
 }catch{note('Export failed. Try fewer products or a smaller logo.',true)}
});
sample();$('studio').hidden=false;
})();
