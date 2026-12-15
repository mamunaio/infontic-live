(()=>{
 const $=id=>document.getElementById(id),raw=$('list'),source=$('upload'),note=$('message'),report=$('report');
 const header=['Name','Street','City','State','ZIP'];
 const norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
 let records=[],version=0;
 function reset(){
   version++;records=[];report.hidden=true;note.textContent='';
   $('before').replaceChildren();$('after').replaceChildren();
 }
 function parse(text){
   text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'');
   if(!text.trim())throw Error('Paste a list with headers or choose a CSV file.');
   if(text.length>1000000)throw Error('Use a list under 1 MB.');
   const lines=text.split('\n');
   if(lines.length>1001)throw Error('Use up to 1,000 addresses per batch.');
   const tab=lines[0].includes('\t');
   function fields(line,n){
     if(tab)return line.split('\t').map(s=>s.trim());
     const out=[];let value='',quoted=false,closed=false;
     for(let i=0;i<line.length;i++){
       const ch=line[i];
       if(quoted){
         if(ch!=='"')value+=ch;
         else if(line[i+1]==='"'){value+='"';i++}
         else{quoted=false;closed=true}
       }else if(ch===','){out.push(value.trim());value='';closed=false}
       else if(ch==='"'&&!value&&!closed)quoted=true;
       else if(ch==='"'||(closed&&ch!==' '))throw Error('Check quotation marks in row '+n+'.');
       else value+=ch;
     }
     if(quoted)throw Error('Check quotes in row '+n+'. Use one line per address.');
     out.push(value.trim());return out;
   }
   const keys=fields(lines[0],1).map(norm).map(k=>k==='unit'?'apartment':k);
   const order=header.map(k=>keys.indexOf(norm(k))),unit=keys.indexOf('apartment');
   if(new Set(keys).size!==keys.length||order.includes(-1)||keys.length!==(unit<0?5:6))
     throw Error('Use Name, Street, City, State, ZIP and optionally Apartment or Unit. Remove other columns and duplicate headers.');
   if(lines.length<2)throw Error('Add at least one address below the header.');
   const first=new Map(),people=new Map();
   const list=lines.slice(1).map((line,i)=>{
     const n=i+2,values=fields(line,n);
     if(values.length!==keys.length)throw Error('Row '+n+' has the wrong column count. Check blank rows and put CSV fields containing commas in quotes.');
     if(values.some(s=>/^[=+\-@＝＋－＠]|[\x00-\x1f\uFFFD]/u.test(s)))throw Error('Check row '+n+' for formula symbols, control characters or invalid UTF-8.');
     const data=order.map(j=>values[j]);
     if(data.includes(''))throw Error('Complete all five required fields in row '+n+'.');
     if(!/^\d{5}(-\d{4})?$/.test(data[4]))throw Error('Check the ZIP in row '+n+'. Use five digits or ZIP+4 and preserve leading zeros.');
     if(unit>=0&&values[unit])data[1]+=', '+values[unit];
     const address=JSON.stringify(data.slice(1).map(norm)),key=JSON.stringify(data.map(norm));
     if(!people.has(address))people.set(address,new Set());
     people.get(address).add(norm(data[0]));
     const duplicate=first.get(key);
     if(!duplicate)first.set(key,n);
     return {n,data,duplicate,address,keep:!duplicate};
   });
   for(const row of list)row.shared=people.get(row.address).size>1;
   return list;
 }
 function item(row,review){
   const line=document.createElement('li'),text=document.createElement('span');
   text.textContent='Row '+row.n+' · '+row.data.join(', ');line.append(text);
   if(review&&row.shared){
     const warn=document.createElement('strong');warn.textContent='Different names at this address. Check before mailing.';line.append(warn);
   }
   if(review&&row.duplicate){
     const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';
     box.onchange=()=>{row.keep=box.checked;draw()};
     label.append(box,' Keep this repeat of row '+row.duplicate);line.append(label);
   }
   return line;
 }
 function draw(){
   version++;
   const kept=records.filter(r=>r.keep),saved=records.length-kept.length;
   $('total').textContent=records.length;$('remaining').textContent=kept.length;$('saved').textContent=saved;
   $('after').replaceChildren(...kept.map(row=>item(row,false)));
   const repeats=records.filter(r=>r.duplicate).length,shared=new Set(records.filter(r=>r.shared).map(r=>r.address)).size;
   note.textContent=repeats+(repeats===1?' repeat':' repeats')+' found. '+shared+(shared===1?' shared address.':' shared addresses.')+' Review the original list below.';
   $('notice').textContent=kept.length>30?'Split the cleaned list into groups of up to 30 for Avery 5160.':'Ready for one Avery 5160 sheet starting at position 1.';
 }
 function check(){
   reset();
   try{records=parse(raw.value);$('before').replaceChildren(...records.map(row=>item(row,true)));report.hidden=false;draw()}
   catch(e){note.textContent=e.message}
 }
 function matrix(){return [header,...records.filter(r=>r.keep).map(r=>r.data)]}
 raw.oninput=()=>{reset();source.value='';note.textContent='Choose Check duplicates to update the results.'};
 source.onchange=async()=>{
   const file=source.files[0];if(!file)return;
   reset();const current=version;raw.value='';
   if(file.size>1000000){note.textContent='Choose a UTF-8 CSV under 1 MB.';return}
   try{const data=await file.text();if(current===version){raw.value=data;check()}}
   catch{if(current===version)note.textContent='Could not read the file. Paste the rows instead.'}
 };
 $('run').onclick=check;
 $('example').onclick=()=>{source.value='';raw.value=raw.defaultValue;check()};
 $('clear').onclick=()=>{reset();raw.value='';source.value='';raw.focus()};
 $('download').onclick=()=>{
   const csv=matrix().map(r=>r.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\r\n');
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
   a.download='cleaned-addresses.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 $('copy').onclick=async()=>{
   const v=version;
   try{await navigator.clipboard.writeText(matrix().map(r=>r.join('\t')).join('\n'));
     if(v===version)$('notice').textContent='Copied with headers. Paste into A1 after formatting column E as Text.'}
   catch{if(v===version)$('notice').textContent='Clipboard unavailable. Download the CSV and import the ZIP column as Text.'}
 };
 check();
})();
