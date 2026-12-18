(()=>{
'use strict';
const get=id=>document.getElementById(id);
window.validateBarcodeRows=(text,delimiter,make)=>{
 const box=get('checks'),issues=[],items=[],seen=new Map(),codes=new Map();
 let errors=0,count=0;
 function issue(where,message,blocking=true){
  if(blocking)errors++;
  const line=document.createElement('li');
  line.className=blocking?'fix':'check';
  const label=(blocking?'Fix ':'Check ')+where;
  if(/^row \d+$/.test(where)&&singleLine){
   const edit=document.createElement('button');
   edit.type='button';edit.textContent=label;
   edit.onclick=()=>{
    const field=get('csvText'),index=Number(where.slice(4))-1;
    const lines=field.value.split('\n');
    const start=lines.slice(0,index).join('\n').length+(index?1:0);
    field.focus();
    field.setSelectionRange(start,start+(lines[index]||'').length);
    field.scrollTop=Math.max(0,index-1)*parseFloat(getComputedStyle(field).lineHeight);
   };
   line.append(edit);
  }else line.textContent=label;
  line.append(' — '+message);
  issues.push(line);
 }
 function finish(){
  const heading=document.createElement('strong'),list=document.createElement('ul');
  heading.textContent=errors?errors+' blocking issue'+(errors>1?'s':''):'Ready for preview · '+items.length+' products · '+count+' labels';
  list.append(...issues.sort((a,b)=>Number(b.className==='fix')-Number(a.className==='fix')));
  box.replaceChildren(heading);
  if(issues.length)box.append(list);
  if(errors)throw Error('Correct the highlighted CSV issues before downloading.');
  return items;
 }
 const parsed=window.PBCode.Papa.parse(text.replace(/[\r\n]+$/,''),{delimiter,preview:202});
 const rows=parsed.data;
 const singleLine=rows.every(row=>row.every(cell=>!/[\r\n]/.test(cell)));
 for(const e of parsed.errors.slice(0,5))issue('row '+(e.row+1),'Check quotation marks. Double any quotes inside a quoted field.');
 if(errors)return finish();
 const allowed=['product','sku','price','value','quantity'];
 const headers=rows.shift().map(x=>x.trim().toLowerCase().replace(/^product[ _]name$/,'product'));
 if(headers.some(x=>!allowed.includes(x))||new Set(headers).size!==headers.length)
  issue('row 1','Use each heading once. Allowed headings are '+allowed.join(', ')+'.');
 if(!headers.includes('sku')&&!headers.includes('value'))issue('row 1','Include sku or value.');
 if(rows.length>200)issue('file','Remove empty lines and split the list into batches of up to 100 products.');
 if(errors)return finish();
 rows.forEach((cells,i)=>{
  if(cells.length===1&&!cells[0].trim())return;
  const row='row '+(i+2);
  if(cells.length!==headers.length){
   issue(row,'Expected '+headers.length+' fields, found '+cells.length+'. Quote names containing commas and include empty fields.');
   return;
  }
  if(items.length>=100){if(!errors)issue('file','Split into batches of 100 products or fewer.');return}
  const raw=Object.fromEntries(headers.map((key,n)=>[key,cells[n]]));
  const sku=raw.sku?.trim(),value=raw.value?.trim()||sku;
  if(sku&&seen.has(sku))issue(row,'Duplicate SKU also in '+seen.get(sku)+'. Use quantity for identical copies.',false);
  if(sku)seen.set(sku,row);
  if(value&&codes.has(value)&&codes.get(value).sku!==sku)
   issue(row,'Same scan value as '+codes.get(value).row+' under a different SKU.',false);
  if(value)codes.set(value,{row,sku});
  if([sku,value].some(x=>/^0\d/.test(x)))issue(row,'Leading zeros preserved. Compare with the source.',false);
  if([sku,value].some(x=>/^\d+(\.\d+)?e[+-]\d+$/i.test(x)))issue(row,'Possible scientific notation. Verify the original digits.',false);
  if(cells.some(x=>x!==x.trim()))issue(row,'Outer spaces will be removed.',false);
  try{
   const p=make(raw,i);
   items.push(p);count+=p.qty;
  }catch(e){issue(row,e.message.replace(/^Product \d+: /,''))}
 });
 if(!items.length&&!errors)issue('file','Add a product below the headings.');
 if(count>500)issue('quantity',count+' labels exceeds the 500-label limit. Split the batch.');
 return finish();
};
get('broken').onclick=()=>{
 get('csvText').value='product,sku,price,value,quantity\nCandle,00127,$8,,2\nTea,00127,$5,,1\nTin,,$3,,1\nJar,J-4,$6,,0';
 get('csvText').dispatchEvent(new Event('input'));
};
})();
