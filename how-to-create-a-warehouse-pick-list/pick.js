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
  if(['1','true'].includes(row.getAttribute('hidden')))fail('Copy only the rows to ship into a new sheet without hidden rows.');
  const values=[];
  for(const c of all(row,'c')){
   const addr=c.getAttribute('r')||'',type=c.getAttribute('t')||'n';
   if(all(c,'f').length||type==='e')fail('Replace formulas and errors with verified values at '+addr+'.');
   let v=type==='inlineStr'?strings(c):all(c,'v')[0]?.textContent||'';
   if(type==='s')v=pool[+v];
   if(v===undefined)fail('Cannot read shared text. Paste the list instead.');
   if(!v.trim())continue;
   if(!/^[A-E]\d+$/.test(addr))fail('Use only columns A–E for your order list.');
   const col=addr.charCodeAt(0)-65;
   const key=rows[0]?.[col]?.trim().toLowerCase();
   if(type==='n'&&['sku','order','bin'].includes(key))fail('Save '+addr+' as text to preserve all identifier digits, or paste the displayed cells.');
   values[col]=v;
  }
  if(!values.length)continue;
  if(rows.length&&values.length>rows[0].length)fail('Add a header for each column.');
  rows.push(Array.from({length:rows[0]?.length||values.length},(_,i)=>values[i]||''));
  if(rows.length>201)fail('Use at most 200 product rows.');
 }
 if(!rows.length)fail('The first worksheet is empty.');
 return window.PBCode.Papa.unparse(rows);
}

(()=>{
'use strict'
const $=id=>document.getElementById(id),{Papa,PDFDocument}=window.PBCode
const sample="Order,Bin,SKU,Product,Quantity\n1042,A-02,JAR-08,Amber jar 8 oz,2\n1042,B-03,LID-B,Brass lid,2\n1043,A-02,JAR-08,Amber jar 8 oz,3\n1043,A-10,WCK-12,Cotton wick pack,1\n1043,B-03,LID-B,Brass lid,3"
const keys=['Order','Bin','SKU','Product','Quantity']
let rows=[],source='',busy=false
function check(ok,message){if(!ok)throw Error(message)}
function parse(raw){
 check(raw.length&&raw.length<=250000,'Paste your five columns including the header. Maximum 250,000 characters.')
 const {data,errors}=Papa.parse(raw,{delimitersToGuess:[',','\t',';'],skipEmptyLines:'greedy'})
 check(!errors.length,'Check the separators and quotes in the list.')
 const heads=data.shift().map(s=>s.trim().toLowerCase()),ix=keys.map(k=>heads.indexOf(k.toLowerCase()))
 check(heads.length===5&&!ix.includes(-1),'Use five headings: '+keys.join(', ')+'.')
 check(data.length&&data.length<=200,'Use 1–200 lines per batch.')
 const names=new Map(),seen=new Set()
 return data.map((row,i)=>{
  const at='Record '+(i+2)+': '
  check(row.length===5,at+'expected five columns. Quote any names containing commas.')
  const [order,bin,sku,product,q]=ix.map((x,n)=>{
   const v=row[x].trim(),max=[30,25,32,72,5][n]
   check(v&&v.length<=max&&!/[\r\n\t]/.test(v),at+'enter '+keys[n]+' on one line, up to '+max+' characters.')
   return v
  })
  check(/^\d+$/.test(q)&&+q>=1&&+q<=9999,at+'quantity must be a whole number from 1 to 9,999.')
  const id=JSON.stringify([order,bin,sku])
  check(!seen.has(id),at+'duplicate order, bin and SKU. Verify and combine the quantities first.')
  seen.add(id)
  check(!names.has(sku)||names.get(sku)===product,at+'the product name differs for the same SKU. Check the variant.')
  names.set(sku,product)
  return {order,bin,sku,product,qty:+q,picked:null}
 })
}
const collator=new Intl.Collator('en',{numeric:true})
function groups(){
 const mode=$('mode').value,map=new Map()
 rows.forEach((r,i)=>{
  const key=mode==='bin'?JSON.stringify([r.bin,r.sku]):mode==='order'?r.order:i
  if(!map.has(key))map.set(key,[])
  map.get(key).push(r)
 })
 const g=[...map.values()]
 const byBin=(a,b)=>collator.compare(a.bin,b.bin)||collator.compare(a.sku,b.sku)
 if(mode==='bin')g.sort((a,b)=>byBin(a[0],b[0]))
 if(mode==='order')g.forEach(a=>a.sort(byBin))
 return g
}
const sum=(rs,k)=>rs.reduce((n,r)=>n+(r[k]||0),0)
const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el}
function stats(){
 const total=sum(rows,'qty'),done=sum(rows,'picked')
 const count=(key,label)=>{const n=new Set(rows.map(r=>r[key])).size;return n+' '+label+(n===1?'':'s')}
 $('metrics').textContent=rows.length?count('order','order')+' · '+count('bin','bin')+' · '+done+' of '+total+' units picked · '+(total-done)+' left':'Build a list to start picking.'
 $('progress').max=total||1;$('progress').value=done
 for(const id of ['pdf','csv','reset','remaining'])$(id).disabled=!rows.length
}
function render(){
 $('tip').textContent=['Visit each bin in alphanumeric order. Split the quantity across the listed totes.','Keep each order together and sort its items by bin.','Walk the rows in the same sequence as your source file.'][$('mode').selectedIndex]
 const list=$('list');list.replaceChildren();stats()
 for(const group of groups()){
  const visible=group.filter(r=>!$('remaining').checked||r.picked!==r.qty)
  if(!visible.length)continue
  const card=node('div','');card.className='stop'
  const first=group[0],mode=$('mode').value
  const title=mode==='order'?'Order '+first.order:first.bin+' · '+first.sku+' · '+first.product
  const header=node('h4',title),badge=node('span','')
  const count=()=>badge.textContent=(sum(group,'qty')-sum(group,'picked'))+' left / '+sum(group,'qty')
  count();header.append(badge);card.append(header)
  for(const r of visible){
   const line=node('div','');line.className='pick'
   const title=mode==='order'?r.bin+' · '+r.sku+' · '+r.product:'Order '+r.order
   const input=node('input',''),box=node('input','')
   input.type='number';input.min=0;input.max=r.qty;input.step=1;input.placeholder='—';input.value=r.picked??''
   const ref=r.order+' '+r.bin+' '+r.sku
   input.setAttribute('aria-label','Picked for '+ref)
   box.type='checkbox';box.checked=r.picked===r.qty;box.setAttribute('aria-label','Complete '+ref)
   function update(){
    r.picked=input.value===''?null:+input.value
    box.checked=r.picked===r.qty;count();stats()
    line.classList.toggle('done',box.checked)
   }
   box.onchange=()=>{$('feedback').textContent='';input.value=box.checked?r.qty:'';update();if($('remaining').checked)render()}
   input.oninput=()=>{
    if(input.validity.badInput||input.value!==''&&(!/^\d+$/.test(input.value)||+input.value>r.qty)){
     input.value=r.picked??'';$('feedback').textContent='Enter a whole number from 0 to '+r.qty+' for '+ref+'.';return
    }
    $('feedback').textContent='';update()
   }
   input.onchange=()=>{if($('remaining').checked&&box.checked)render()}
   line.classList.toggle('done',box.checked)
   line.append(box,node('span',title),input,node('b','/ '+r.qty));card.append(line)
  }
  list.append(card)
 }
 if(rows.length&&!list.children.length)list.append(node('p','All units picked. Check each tote before packing.'))
}
function build(text){
 try{
  const parsed=parse(text)
  if(text!==source||!rows.length){rows=parsed;source=text}
  $('data').value=text;$('error').textContent=$('feedback').textContent=''
  $('remaining').checked=false;render()
 }catch(e){$('error').textContent=e.message;invalidate()}
}
function invalidate(){
 $('list').replaceChildren();$('metrics').textContent='Build the edited list before downloading.';$('progress').value=0
 for(const id of ['pdf','csv','mode','reset','remaining'])$(id).disabled=true
}
function commit(text){$('mode').disabled=false;build(text)}
$('data').oninput=()=>{$('error').textContent='';invalidate()}
$('apply').onclick=()=>commit($('data').value)
$('sample').onclick=()=>commit(sample)
$('clear').onclick=()=>{rows=[];source='';$('data').value=$('error').textContent=$('feedback').textContent=$('picker').value=$('batch').value='';$('mode').disabled=false;$('remaining').checked=false;render()}
$('mode').onchange=$('remaining').onchange=render
$('reset').onclick=()=>{rows.forEach(r=>r.picked=null);$('feedback').textContent='';render()}
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 $('generator').inert=true
 try{
  const raw=await readOrders(file)
  parse(raw);commit(raw)
 }catch(err){$('error').textContent='Import failed. Existing rows unchanged. '+err.message}
 finally{e.target.value='';$('generator').inert=false}
}
function download(bytes,type,ext){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download='warehouse-pick-list.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('csv').onclick=()=>{
 const safe=v=>/^[=+\-@\t\r]/.test(v)?"'"+v:v
 const out=[['Batch','Picker',...keys,'Picked','Remaining']]
 for(const r of groups().flat())out.push([$('batch').value,$('picker').value,r.order,r.bin,r.sku,r.product,r.qty,r.picked??'',r.qty-r.picked].map(safe))
 download('\uFEFF'+Papa.unparse(out),'text/csv;charset=utf-8','csv')
}
$('pdf').onclick=async()=>{
 if(busy)return
 busy=true;$('generator').inert=true;$('error').textContent='Preparing PDF…'
 try{
 const [w,h]=$('paper').selectedIndex?[595.276,841.89]:[612,792]
 const doc=await PDFDocument.create(),canvas=node('canvas','')
 canvas.width=Math.round(w*3);canvas.height=Math.round(h*3)
 const c=canvas.getContext('2d');c.scale(3,3)
 const green='#214d39',cols=[32,62,150,232,w-155,w-104,w-56],labels=['OK','Bin','SKU','Product','Order','Need','Picked']
 const font=(size,bold=false)=>c.font=(bold?'bold ':'')+size+'px Arial'
 function wrap(v,width){
  const lines=[];let line=''
  for(const ch of v){
   if(line&&c.measureText(line+ch).width>width){lines.push(line);line=''}
   line+=ch
  }
  lines.push(line);return lines
 }
 font(10)
 const pages=[[]];let y=133
 for(const r of groups().flat()){
  const cells=[r.bin,r.sku,r.product,r.order].map((v,i)=>wrap(v,cols[i+2]-cols[i+1]-9))
  const height=Math.max(32,16+13*Math.max(...cells.map(x=>x.length)))
  if(y+height>h-48){pages.push([]);y=133}
  pages.at(-1).push({cells,r,y,height});y+=height
 }
 for(const [i,items] of pages.entries()){
  c.fillStyle='white';c.fillRect(0,0,w,h)
  c.fillStyle=green;font(21,true);c.fillText('Warehouse pick list',32,43)
  font(10,true);c.fillText('Page '+(i+1)+' / '+pages.length,w-101,42)
  font(11);c.fillText('Batch   '+($('batch').value||'________________'),32,68,w/2-43)
  c.fillText('Picker   '+($('picker').value||'________________'),w/2,68,w/2-32)
  c.fillText($('mode').selectedOptions[0].text+'   |   Batch total   '+sum(rows,'qty')+' units   ·   '+sum(rows,'picked')+' picked',32,89,w-64)
  c.fillRect(26,106,w-52,26);c.fillStyle='white';font(9,true);labels.forEach((v,k)=>c.fillText(v,cols[k],123))
  for(const {cells,r,y,height} of items){
   c.strokeStyle='#bccac0';c.beginPath();c.moveTo(26,y+height);c.lineTo(w-26,y+height);c.stroke()
   c.strokeStyle=green;c.strokeRect(33,y+10,11,11);c.fillStyle='#162e25'
   font(10);cells.forEach((v,k)=>v.forEach((line,l)=>c.fillText(line,cols[k+1],y+18+l*13)))
   font(11,true);c.fillText(String(r.qty),cols[5],y+18)
   if(r.picked!==null)c.fillText(String(r.picked),cols[6],y+18)
   else c.fillText('____',cols[6],y+18)
   if(r.picked===r.qty)c.fillText('X',35,y+20)
  }
  font(10);c.fillText('Check the bin and SKU before filling each tote. Record shortages against the order.',32,h-26)
  const blob=await new Promise(done=>canvas.toBlob(done))
  const img=await doc.embedPng(await blob.arrayBuffer())
  doc.addPage([w,h]).drawImage(img,{x:0,y:0,width:w,height:h});await img.embed()
 }
 download(await doc.save(),'application/pdf','pdf');$('error').textContent=''
 }catch(e){$('error').textContent='Unable to create PDF. Try a smaller batch.'}
 finally{busy=false;$('generator').inert=false}
}
commit(sample)
})()
