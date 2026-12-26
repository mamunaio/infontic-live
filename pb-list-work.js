(()=>{
'use strict';
const root=document.querySelector('#workbench'),excel=root.dataset.kind==='excel-tools';
const $=id=>root.querySelector('#wb-'+id), papa=window.PBCode.Papa;
const source=$('source'),file=$('file'),status=$('status'),actions=$('actions');
const headings=excel?['Name','Street','City','State','ZIP']:['Name','Company','Job Title'];
const demo=excel?[
 headings,['Maya Reed','12 Grove St','Boston','MA','02108'],['Ari Park','18 Lake Rd, Apt 3','Portland','OR','97205'],['Maya Reed','12 Grove St','Boston','MA','02108']
]:[['First Name','Last Name','Company','Job Title','Copies'],['Maya','Reed','Grove Works','Host','2'],['Ari','Park','Cedar Studio','Speaker','1'],['Jo','Lee','West Hall','Volunteer','6']];
const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
const fail=msg=>{throw new Error(msg)};
const button=(text,fn)=>{const el=node('button',text);el.onclick=fn;actions.append(el)};
function download(rows,name){
 const data=papa.unparse([headings,...rows],{escapeFormulae:true});
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob(['\uFEFF',data],{type:'text/csv;charset=utf-8'}));
 link.download=name+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function clearResult(){
 for(const id of ['actions','review','card','count','status'])$(id).replaceChildren();
 status.classList.remove('wb-error');
}
function update(){
 clearResult();
 try{
 const raw=source.value.replace(/^\uFEFF/,'');
 if(!raw.trim()){status.textContent='Paste your list or load the sample to begin.';return}
 if(raw.length>250000)fail('Split this list into smaller groups first.');
 const parsed=papa.parse(raw,{delimiter:raw.split(/\r?\n/)[0].includes('\t')?'\t':',',skipEmptyLines:'greedy',preview:302});
 if(parsed.errors.length)fail('Check the quotes and separators in your list.');
 const [headers,...data]=parsed.data;
 if(!data.length||data.length>(excel?300:250))fail('Include a header and 1–'+(excel?300:250)+' rows.');
 const aliases={'first':'firstname','last':'lastname','fullname':'name','address':'street','streetaddress':'street','zipcode':'zip','postalcode':'zip','role':'jobtitle','title':'jobtitle','quantity':'copies','qty':'copies'};
 const keys=headers.map(v=>v.toLowerCase().replace(/[\s_-]/g,'')).map(k=>Object.hasOwn(aliases,k)?aliases[k]:k);
 const allowed=excel?['name','street','city','state','zip','firstname','lastname']:['name','company','jobtitle','copies','firstname','lastname'];
 if(new Set(keys).size!==keys.length||keys.some(k=>!allowed.includes(k)))fail('Use only the headings shown above, once each. Check for extra columns.');
 const named=keys.includes('name');
 if(named?(keys.includes('firstname')||keys.includes('lastname')):!(keys.includes('firstname')&&keys.includes('lastname')))fail('Use either Name or both First Name and Last Name.');
 if(excel&&!['street','city','state','zip'].every(k=>keys.includes(k)))fail('Include Street, City, State and ZIP.');
 if(!excel)$('order').disabled=named;
 const errors=[],seen=new Map(),output=[],duplicates=[];
 let repeats=0;
 data.forEach((cells,i)=>{
 const problem=msg=>errors.push('Row '+(i+2)+' · '+msg);
 if(cells.length!==keys.length)return problem('Check column count. Quote commas inside CSV values.');
 if(cells.some(v=>/[\r\n\t]/.test(v)||/^[=+@-]/.test(v.trim())))return problem('Use plain text without formulas or line breaks.');
 const row=Object.fromEntries(keys.map((k,j)=>[k,cells[j].trim().replace(/ +/g,' ')]));
 const name=named?row.name:(!excel&&$('order').selectedIndex?[row.lastname,row.firstname].filter(Boolean).join(', '):[row.firstname,row.lastname].filter(Boolean).join(' '));
 if(!name)return problem('Missing name.');
 if(excel){
 const state=row.state.toUpperCase();
 if(!row.street||!row.city)return problem('Enter street and city.');
 if(!isPostalState(state))return problem('Check the two-letter US state code.');
 if(!/^\d{5}(-\d{4})?$/.test(row.zip))return problem('Check ZIP or ZIP+4. Preserve leading zeros.');
 const values=[name,row.street,row.city,state,row.zip],key=JSON.stringify(values).toLowerCase();
 if(seen.has(key)){duplicates.push((i+2)+' matches '+seen.get(key));repeats++;if($('dedupe').checked)return}
 else seen.set(key,i+2);
 output.push(values);
 }else{
 const copies=row.copies||'1';
 if(!/^[1-9]\d{0,2}$/.test(copies)||output.length+Number(copies)>250)return problem('Use whole copies from 1 to 250, up to 250 badges total.');
 for(let j=0;j<Number(copies);j++)output.push([name,row.company||'',row.jobtitle||'']);
 }
 });
 if(errors.length)fail(errors.slice(0,4).join(' • ')+(errors.length>4?' and '+(errors.length-4)+' more.':''));
 if(!excel&&$('sort').selectedIndex){
 const k=$('sort').selectedIndex===1?0:1;output.sort((a,b)=>a[k].localeCompare(b[k],'en'));
 }
 const size=excel?30:8,pages=Math.ceil(output.length/size);
 $('count').textContent=output.length+(excel?' addresses':' badges')+' · '+pages+' sheet'+(pages===1?'':'s');
 const preview=$('card');
 const map=node('div','');
 map.className='wb-map';
 const show=i=>{
 const [a,b,c,d,e]=output[i];
 preview.replaceChildren(node('strong',a),node('span',excel?b:c),node('span',excel?c+', '+d+' '+e:b),node('small','Sheet '+(1+Math.floor(i/size))+' · Position '+(1+i%size)));
 const start=i-i%size;
 map.replaceChildren();
 for(let n=0;n<size;n++){
  const row=output[start+n];
  const cell=node('span',String(n+1));
  if(row)cell.className=n===i%size?'wb-focus':'wb-filled';
  cell.title=row?row[0]:'Unused position';
  map.append(cell);
 }
 preview.append(map,node('small','Position map · '+Math.min(size,output.length-start)+' of '+size+' used on this sheet'));
 };
 show(0);
 $('review').append(node('small','Preview a row in the exported list'));
 const pick=node('select','');pick.setAttribute('aria-label','Preview output row');
 output.forEach((v,i)=>pick.add(new Option((i+1)+' · '+v[0],i)));
 pick.onchange=()=>show(+pick.value);$('review').append(pick);
 status.textContent=excel?(repeats?('Repeated rows '+($('dedupe').checked?'removed':'kept')+' ('+repeats+'). Row '+duplicates.slice(0,3).join(', row ')+(repeats>3?'…':'.')):'No repeated names with the same full address.'):data.length+' guest rows · '+(pages*8-output.length)+' unused badge positions.'+(named?' Name column kept as supplied.':'');
 if(excel){
 for(let j=0;j<pages;j++)button('Sheet '+(j+1)+' CSV',()=>download(output.slice(j*30,j*30+30),'5160-sheet-'+(j+1)));
 }else{
 button('Download badge CSV',()=>download(output,'5395-badges'));
 button('Copy for Sheets',async()=>{try{
 await navigator.clipboard.writeText([headings,...output].map(v=>v.join('\t')).join('\n'));
 status.textContent='Copied with headings. Paste into cell A1 of a blank sheet.';
 }catch{status.textContent='Clipboard unavailable. Download the CSV and import it in Sheets.'}});
 }
 }catch(e){status.classList.add('wb-error');status.textContent=e.message}
}
let revision=0;
source.oninput=()=>{revision++;file.value='';update()};
file.onchange=async()=>{
 const f=file.files[0];if(!f)return;
 const token=++revision;
 clearResult();source.value='';status.textContent='Reading list…';
 try{
 const xlsx=excel&&/\.xlsx$/i.test(f.name);
 if(!xlsx&&(!/\.csv$/i.test(f.name)||f.size>250000))fail('Choose a UTF-8 CSV up to 250 KB.');
 const text=xlsx?await readMailingWorkbook(f):new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
 if(token===revision){source.value=text;update()}
 }catch(e){if(token===revision){status.textContent=e.message;status.classList.add('wb-error')}}
};
for(const el of root.querySelectorAll('.wb-options select,.wb-options input'))el.onchange=update;
function reset(sample){
 revision++;file.value='';source.value=sample?papa.unparse(demo,{delimiter:'\t'}):'';
 if(excel)$('dedupe').checked=false;
 else{$('order').disabled=false;$('order').selectedIndex=$('sort').selectedIndex=0}
 update();
}
$('clear').onclick=()=>reset(false);$('example').onclick=()=>reset(true);
reset(true);
})();
