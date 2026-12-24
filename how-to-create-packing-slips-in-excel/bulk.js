// Read values only. Never follow external relationships or evaluate formulas.
async function readOrders(file){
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
 if(!sheet||['hidden','veryHidden'].includes(sheet.getAttribute('state')))fail('Put the visible order list first.');
 const rid=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value;
 const rel=all(xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===rid);
 const path=(rel?.getAttribute('Target')||'').replace(/^\/?xl\//,'');
 if(!/^worksheets\/[^/]+\.xml$/.test(path))fail('Place a regular worksheet first.');
 const strings=n=>all(n,'t').map(t=>t.textContent).join('');
 const pool=all(xml('xl/sharedStrings.xml',true),'si').map(strings);
 const rows=[];
 for(const row of all(xml('xl/'+path),'row')){
  if(row.getAttribute('hidden')==='1')fail('Copy only the rows to ship into a new sheet without hidden rows.');
  const values=[];
  for(const c of all(row,'c')){
   const addr=c.getAttribute('r')||'',type=c.getAttribute('t')||'n';
   if(all(c,'f').length||type==='e')fail('Replace formulas and errors with verified values at '+addr+'.');
   let v=type==='inlineStr'?strings(c):all(c,'v')[0]?.textContent||'';
   if(type==='s')v=pool[+v];
   if(v===undefined)fail('Cannot read shared text. Paste the list instead.');
   if(!v.trim())continue;
   if(!/^[A-F]\d+$/.test(addr))fail('Use only columns A–F for your order list.');
   const col=addr.charCodeAt(0)-65;
   const key=rows[0]?.[col]?.trim().toLowerCase();
   if(type==='n'&&['sku','order'].includes(key))fail('Save '+addr+' as text to preserve all identifier digits, or paste the displayed cells.');
   values[col]=v;
  }
  if(!values.length)continue;
  if(rows.length&&values.length>rows[0].length)fail('Add a header for each column.');
  rows.push(Array.from({length:rows[0]?.length||values.length},(_,i)=>values[i]||''));
  if(rows.length>501)fail('Use at most 500 product rows.');
 }
 if(!rows.length)fail('The first worksheet is empty.');
 return window.PBCode.Papa.unparse(rows);
}

(()=>{
'use strict'
const $=id=>document.getElementById(id),val=id=>$(id).value.trim()
const {Papa,PDFDocument}=window.PBCode
const sample="Order,Customer,Address,Product,SKU,Quantity\n00142,Alex Reed,12 Example Lane | Boston MA 02108,Amber jar,AJ-04,2\n00143,Kim Lane,45 Sample St | Portland OR 97205,Travel tin,TT-01,1\n00142,Alex Reed,12 Example Lane | Boston MA 02108,\"Lid, brass\",BL-04,2"
const buttons=['pdf','zip','single']
let jobs=[],page=0,busy=false
function check(ok,message){if(!ok)throw Error(message)}
function parse(){
 const raw=val('rows')
 check(raw&&raw.length<=250000,'Enter your list with headers, up to 250,000 characters.')
 const {data,errors}=Papa.parse(raw,{skipEmptyLines:'greedy',delimitersToGuess:[',','\t',';']})
 check(!errors.length,'Check quotes and separators near record '+((errors[0]?.row??0)+1)+'.')
 const keys=data.shift().map(v=>v.trim().toLowerCase())
 const cols=['order','customer','address','product','sku','quantity'].map(k=>keys.indexOf(k))
 check(keys.length===6&&!cols.includes(-1),'Use six headers: Order, Customer, Address, Product, SKU, Quantity.')
 check(data.length&&data.length<=500,'Include 1 to 500 product rows.')
 const orders=new Map()
 data.forEach((row,i)=>{
  const at='Record '+(i+2)+': '
  check(row.length===6,at+'expected six cells. Quote values containing commas.')
  const [id,customer,addr,name,sku,q]=cols.map(k=>row[k].trim())
  const address=addr.replace(/\s*\|\s*/g,'\n')
  check(id&&id.length<=40&&!/[\r\n]/.test(id),at+'use a one-line order number up to 40 characters.')
  check(customer&&customer.length<=80&&address&&address.length<=240,at+'enter a customer (80 characters max) and address (240 max).')
  check(name&&name.length<=90&&sku.length<=32,at+'enter a product (90 characters max) and check SKU length (32 max).')
  check(/^\d+$/.test(q)&&+q>=1&&+q<=9999,at+'quantity must be a whole number from 1 to 9,999.')
  if(!orders.has(id))orders.set(id,{id,customer,address,products:[],total:0,first:i+2})
  const o=orders.get(id)
  check(o.customer===customer&&o.address===address,at+'recipient or address differs from record '+o.first+' for this order. Correct it or use separate parcel IDs.')
  o.products.push([name,sku,+q,''])
  o.total+=+q
 })
 return [...orders.values()]
}
function draw(){
 const job=jobs[$('pick').selectedIndex]
 if(!job)return
 job.paint($('preview'),page)
 $('pages').textContent='Page '+(page+1)+' of '+job.pages.length
 $('prev').disabled=!page
 $('next').disabled=page+1===job.pages.length
}
function render(){
 const last=val('pick')
 jobs=[];page=0
 $('pick').replaceChildren()
 $('error').textContent=$('total').textContent=$('pages').textContent=''
 $('screen').hidden=$('pager').hidden=true
 buttons.forEach(k=>$(k).disabled=true)
 try{
  const orders=parse(),style=val('theme'),pos=$('paper').selectedIndex
  const [w,h]=[[612,792],[210*72/25.4,297*72/25.4],[288,432]][pos]
  check(val('business')&&val('date'),'Fill in the business name and batch date.')
  let pages=0,units=0
  jobs=orders.map(o=>{
   check(pages<40,'Split this list into batches of 40 printed pages or fewer.')
   let job
   try{
    job=window.PBPackingLayout({...o,w,h,thermal:pos===2,style,title:val('business'),contact:val('contact'),date:val('date'),note:val('note'),font:'Arial',accent:style==='Minimal'?'#111':'#245542',ink:'white',price:false,gift:false,code:val('code')})
   }catch(e){throw Error('Record '+o.first+': '+e.message)}
   pages+=job.pages.length;units+=o.total
   check(pages<=40,'Split this list into batches of 40 printed pages or fewer.')
   return job
  })
  orders.forEach(o=>$('pick').add(new Option(o.id+' · '+o.customer+' · Qty '+o.total,o.id)))
  if(orders.some(o=>o.id===last))$('pick').value=last
  $('total').textContent=orders.length+' order(s) · '+units+' units · '+pages+' pages'
  $('screen').hidden=$('pager').hidden=false
  draw()
  buttons.forEach(k=>$(k).disabled=false)
 }catch(e){$('error').textContent=e.message}
}
function lock(state){
 busy=state
 $('fields').inert=state
 buttons.forEach(k=>$(k).disabled=state||!jobs.length)
 $('pick').disabled=state
}
async function pdf(list){
 const doc=await PDFDocument.create(),c=document.createElement('canvas')
 for(const job of list)for(let i=0;i<job.pages.length;i++){
  job.paint(c,i)
  const blob=await new Promise(r=>c.toBlob(r,'image/png'))
  const img=await doc.embedPng(await blob.arrayBuffer())
  doc.addPage([job.w,job.h]).drawImage(img,{x:0,y:0,width:job.w,height:job.h})
  await img.embed()
 }
 c.width=0
 return doc.save()
}
async function save(kind){
 if(busy||!jobs.length)return
 lock(true)
 try{
  $('error').textContent='Building your download…'
  const zip=kind==='zip',files={}
  const name=i=>'slip-'+String(i+1).padStart(2,'0')+'-'+$('pick').options[i].value.replace(/[^a-zA-Z0-9_-]/g,'_')+'.pdf'
  const index=$('pick').selectedIndex
  if(zip)for(const [i,job] of jobs.entries())files[name(i)]=await pdf([job])
  const bytes=zip?fflate.zipSync(files,{level:0}):await pdf(kind==='single'?[jobs[index]]:jobs)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([bytes],{type:zip?'application/zip':'application/pdf'}))
  a.download=kind==='single'?name(index):'packing-slips.'+(zip?'zip':'pdf')
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  $('error').textContent=''
 }catch(e){$('error').textContent='Download failed. Try a smaller batch. '+e.message}
 finally{lock(false)}
}
$('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file||busy)return
 lock(true)
 try{$('rows').value=await readOrders(file);render()}
 catch(err){$('rows').value='';render();$('error').textContent=err.message}
 finally{e.target.value='';lock(false)}
}
$('fields').oninput=e=>{if(e.target.id!=='file')render()}
$('pick').onchange=()=>{page=0;draw()}
$('prev').onclick=()=>{page--;draw()}
$('next').onclick=()=>{page++;draw()}
buttons.forEach(k=>$(k).onclick=()=>save(k))
$('blank').onclick=()=>{$('rows').value=$('contact').value=$('note').value=$('business').value='';$('preview').width=0;render()}
$('sample').onclick=()=>{$('rows').value=sample;$('business').value='Willow Goods';$('contact').value=$('note').value='';render()}
const d=new Date()
$('date').value=new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
$('sample').click()
})()
