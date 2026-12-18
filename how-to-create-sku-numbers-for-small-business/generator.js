(()=>{
'use strict';
const $=id=>document.getElementById(id),skip=new Set();
let batch=[];
function requireInput(ok,message){if(!ok)throw Error(message)}
function options(id,title){
 const raw=$(id).value.trim();
 if(!raw)return [''];
 const codes=raw.split(',').map(c=>c.trim().toUpperCase());
 requireInput(codes.every(c=>/^[A-Z0-9]{1,5}$/.test(c)),title+' must be comma-separated codes of 1–5 letters or digits. Remove empty entries.');
 requireInput(new Set(codes).size===codes.length,title+' contains a duplicate. Use distinct codes even when capitalization differs.');
 return codes;
}
function refresh(){
 batch=[];$('notice').textContent='';$('sample').textContent='';$('total').textContent='';
 $('problem').hidden=true;$('variants').replaceChildren();$('rows').hidden=true;
 try{
  const name=$('product').value.trim(),prefix=$('prefix').value.trim().toUpperCase(),series=$('series').value.trim();
  requireInput(/^[\p{L}\p{N}]/u.test(name)&&name.length<=24&&!/[\x00-\x1f]/.test(name),'Start with a letter or digit and use up to 24 characters for the name.');
  requireInput(/^[A-Z][A-Z0-9]{0,4}$/.test(prefix),'Use a 1–5 character prefix starting with A–Z. Use only letters and digits.');
  requireInput(/^\d{1,6}$/.test(series),'Enter 1–6 digits for the style number.');
  const base=prefix+'-'+series.padStart(3,'0'),colors=options('colors','Color'),sizes=options('sizes','Size');
  requireInput(colors.length*sizes.length<=100,'Use up to 100 combinations at a time.');
  requireInput($('existing').value.length<=100000,'Existing list exceeds 100,000 characters. Check shorter lists before exporting.');
  const existing=new Set($('existing').value.toUpperCase().split(/[\n,\t]/).map(s=>s.trim()).filter(Boolean));
  const qty=Number($('copies').value);
  requireInput(Number.isInteger(qty)&&qty>0&&qty<=500,'Enter 1–500 whole labels per variant.');
  const list=[],conflicts=[];
  for(const color of colors)for(const size of sizes){
   const parts=[color,size].filter(Boolean),sku=[base,...parts].join('-');
   const item={product:[name,...parts].join(' '),sku,quantity:qty};
   const tr=document.createElement('tr'),box=document.createElement('input');
   box.type='checkbox';box.checked=!skip.has(sku);box.setAttribute('aria-label','Include '+sku);
   box.onchange=()=>{if(box.checked)skip.delete(sku);else skip.add(sku);refresh();Array.from($('variants').querySelectorAll('input')).find(el=>el.getAttribute('aria-label')===box.getAttribute('aria-label'))?.focus({preventScroll:true})};
   tr.insertCell().append(box);tr.insertCell().textContent=item.product;
   const code=tr.insertCell();code.textContent=sku;
   if(!box.checked)tr.className='off';
   else{
    list.push(item);
    if(existing.has(sku)){conflicts.push(sku);tr.className='conflict';code.append(' (in use)')}
   }
   $('variants').append(tr);
  }
  $('rows').hidden=false;
  $('sample').textContent=list[0]?.sku||'No selection';
  $('total').textContent=list.length+' selected · '+(list.length*qty)+' labels';
  requireInput(list.length,'Select at least one variant.');
  requireInput(!conflicts.length,'Already in your list: '+conflicts.join(', ')+'. Exclude those rows or choose an unused style number.');
  requireInput(list.length*qty<=500,'Reduce copies or select fewer variants. The label maker accepts 500 labels per batch.');
  batch=list;
 }catch(e){$('problem').hidden=false;$('problem').textContent=e.message}
 for(const id of ['copy','csv','send'])$(id).disabled=!batch.length;
}
function csv(){
 const quote=t=>'"'+String(t).replace(/"/g,'""')+'"';
 return ['product,sku,quantity',...batch.map(r=>[quote(r.product),quote(r.sku),r.quantity].join(','))].join('\r\n');
}
$('fields').oninput=e=>{if(['prefix','series'].includes(e.target.id))skip.clear();refresh()};
$('all').onclick=()=>{skip.clear();refresh()};
$('example').onclick=()=>{$('fields').reset();skip.clear();refresh()};
$('copy').onclick=async()=>{
 const text=batch.map(r=>r.sku).join('\n');
 try{await navigator.clipboard.writeText(text);$('notice').textContent='SKUs copied, one per line.'}
 catch{$('notice').textContent='Clipboard unavailable. Download CSV to copy the SKU column.'}
};
$('csv').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv()],{type:'text/csv;charset=utf-8'}));a.download='sku-labels.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
$('send').onclick=()=>{
 try{sessionStorage.setItem('paperBatchSku',csv());location.assign('/barcode-qr-code-label-generator/#sku-list')}
 catch{$('notice').textContent='Browser storage unavailable. Download your CSV and import it in the barcode maker.'}
};
refresh();
})();
