// Read values only. Never follow external relationships or evaluate formulas.
async function readMailingWorkbook(file){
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
 if(!sheet||['hidden','veryHidden'].includes(sheet.getAttribute('state')))fail('Put the visible mailing list first.');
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
   if(!/^[A-H]\d+$/.test(addr))fail('Use only columns A–H for your mailing list.');
   const col=addr.charCodeAt(0)-65;
   const key=rows[0]?.[col]?.trim().toLowerCase();
   if(type==='n'&&/^(zip|postal)/.test(key||'')&&!/^\d{5}$/.test(v))fail('Save '+addr+' as text to preserve all identifier digits, or paste the displayed cells.');
   values[col]=v;
  }
  if(!values.length)continue;
  if(rows.length&&values.length>rows[0].length)fail('Add a header for each column.');
  rows.push(Array.from({length:rows[0]?.length||values.length},(_,i)=>values[i]||''));
  if(rows.length>301)fail('Use at most 300 address rows.');
 }
 if(!rows.length)fail('The first worksheet is empty.');
 return window.PBCode.Papa.unparse(rows);
}
