(()=>{
 const $=id=>document.getElementById(id),raw=$('list'),source=$('upload'),note=$('message'),report=$('report');
 const header=['Name','Street','City','State','ZIP'];
 const norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
 let records=[],version=0;
 function parse(text){
   text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'');
   if(!text.trim())throw Error('Paste a list with headers or choose a CSV file.');
   if(text.length>1000000)throw Error('Use a list under 1 MB.');
   const lines=text.split('\n');
   if(lines.length>1001)throw Error('Use up to 1,000 names per batch.');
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
     if(quoted)throw Error('Check quotes in row '+n+'. Use one line per person.');
     out.push(value.trim());return out;
   }
   const keys=fields(lines[0],1).map(norm).map(k=>k.replace(/ name$/,''));
   const mail=['street','city','state','zip'];
   if(!keys.includes('first')||!keys.includes('last')||keys.some(k=>!['first','middle','last',...mail].includes(k))||new Set(keys).size!==keys.length)
     throw Error('Include First Name and Last Name headers. Use Middle Name if needed. For mailing, add only Street, City, State and ZIP.');
   if(keys.some(k=>mail.includes(k))&&!mail.every(k=>keys.includes(k)))throw Error('Include all four mailing columns or paste just the name columns.');
   if(lines.length<2)throw Error('Add a row of names below the headers.');
   return lines.slice(1).map((line,i)=>{
     const n=i+2,v=fields(line,n).map(s=>s.replace(/\s+/g,' '));
     if(v.length!==keys.length)throw Error('Row '+n+' has the wrong column count. Keep empty middle cells and quote CSV fields containing commas.');
     if(v.some(s=>/^[=+\-@＝＋－＠]|[\x00-\x1f\uFFFD]/u.test(s)))throw Error('Check row '+n+' for a formula prefix or unreadable text.');
     const get=k=>v[keys.indexOf(k)]||'';
     if(!get('first')&&!get('last'))throw Error('Add a first or last name in row '+n+'.');
     const address=keys.includes('street')?mail.map(get):[];
     if(address.includes('')||(address.length&&!/^\d{5}(-\d{4})?$/.test(address[3])))throw Error('Check all address fields and the five-digit ZIP or ZIP+4 in row '+n+'.');
     return {first:get('first'),middle:get('middle'),last:get('last'),address};
   });
 }
 function join(...parts){return parts.filter(Boolean).join(' ')}
 function combine({first,middle,last}){
   switch($('format').value){
     case 'reverse':return [last,join(first,middle)].filter(Boolean).join(', ');
     case 'short':return join(first,last);
     case 'initial':return join(first,middle?Array.from(middle)[0]+'.':'',last);
     default:return join(first,middle,last);
   }
 }
 function matrix(){
   const full=records[0].address.length>0;
   return [full?header:['Name'],...records.map(r=>[combine(r),...r.address])];
 }
 function draw(){
   version++;if(!records.length)return;
   const list=$('names');list.replaceChildren();
   for(const r of records){
     const li=document.createElement('li');li.textContent=combine(r);list.append(li);
   }
   const single=records.filter(r=>!r.first||!r.last).length;
   note.textContent=records.length+(records.length===1?' name ready.':' names ready.')+(single?' Check '+single+' with a missing first or last name.':'')+(records[0].address.length?' CSV includes mailing columns.':' CSV includes the Name column only.');
   $('notice').textContent='';report.hidden=false;
 }
 function reset(){
   version++;records=[];report.hidden=true;$('names').replaceChildren();note.textContent='';
 }
 function check(){
   reset();try{records=parse(raw.value);draw()}catch(e){note.textContent=e.message}
 }
 $('format').onchange=draw;
 raw.oninput=()=>{reset();source.value='';note.textContent='Choose Combine names to update the list.'};
 source.onchange=async()=>{
   const file=source.files[0];if(!file)return;
   reset();const current=version;raw.value='';
   if(file.size>1000000){note.textContent='Choose a UTF-8 CSV under 1 MB.';return}
   try{const data=await file.text();if(current===version){raw.value=data;check()}}
   catch{if(current===version)note.textContent='Could not read this file. Paste the columns instead.'}
 };
 $('run').onclick=check;
 $('example').onclick=()=>{source.value='';raw.value=raw.defaultValue;$('format').value='full';check()};
 $('clear').onclick=()=>{reset();raw.value='';source.value='';raw.focus()};
 $('download').onclick=()=>{
   const csv=matrix().map(r=>r.map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\r\n');
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
   a.download='combined-names.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 $('copy').onclick=async()=>{
   const v=version;
   try{await navigator.clipboard.writeText(records.map(combine).join('\n'));
     if(v===version)$('notice').textContent='Copied names only. Paste below the Name header in Excel.'}
   catch{if(v===version)$('notice').textContent='Clipboard unavailable. Download the CSV instead.'}
 };
 check();
})();
