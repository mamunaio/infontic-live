(()=>{
 const $=id=>document.getElementById(id),input=$('raw'),file=$('upload'),out=$('preview'),status=$('status'),batch=$('batch'),layout=$('layout'),start=$('first');
 const required=['Name','Street','City','State','ZIP'];
 const extras={'5160':[],'5167':[],'5161':['Company'],'5163':['Company','Carton']};
 const aliases=new Map(Object.entries({'full name':'Name','recipient':'Name','recipient name':'Name','address':'Street','street address':'Street','address 1':'Street','address line 1':'Street','zip code':'ZIP','zipcode':'ZIP','postal code':'ZIP','apartment':'Unit','apt':'Unit','unit':'Unit','address 2':'Unit','address line 2':'Unit','carton id':'Carton'}));
 for(const h of [...required,'Company','Carton'])aliases.set(h.toLowerCase(),h);
 let generation=0,groups=[],headers=[];
 function reset(){
   generation++;groups=[];batch.replaceChildren();out.value='';$('report').hidden=true;
   status.textContent='';$('copyStatus').textContent='';$('changes').textContent='';
 }
 function positions(){
   start.replaceChildren();
   for(let i=1;i<=Number(layout.selectedOptions[0].dataset.capacity);i++)start.add(new Option(String(i),String(i)));
 }
 function parseLine(line,sep,n){
   const cells=[];let field='',inQuote=false,closed=false;
   const end=()=>{cells.push(field.trim());field='';closed=false};
   for(let i=0;i<line.length;i++){
     const c=line[i];
     if(inQuote){
       if(c!=='"')field+=c;
       else if(line[i+1]==='"'){field+='"';i++}
       else{inQuote=false;closed=true}
     }else if(c===sep)end();
     else if(c==='"'&&!closed&&!field.trim()){field='';inQuote=true}
     else if(closed&&/\s/.test(c))continue;
     else if(closed||c==='"')throw Error('Row '+n+' has a misplaced quote. Double quotes inside a quoted field.');
     else field+=c;
   }
   if(inQuote)throw Error('Row '+n+' has an unclosed quote. Close the field and keep each address on one line.');
   end();return cells;
 }
 function check(){
   reset();
   try{
     const text=input.value.replace(/^\uFEFF/,'');
     if(new Blob([text]).size>1000000)throw Error('Use a UTF-8 file under 1 MB.');
     if(/[\uFFFD\x00]/.test(text))throw Error('Unreadable characters detected. Export from Excel as CSV UTF-8.');
     const lines=text.split(/\r?\n/).map((line,i)=>({line,n:i+1})).filter(r=>r.line.trim());
     if(lines.length<2)throw Error('Include a header and at least one address.');
     if(lines.length>1001)throw Error('Check up to 1,000 addresses at a time.');
     const head=lines.shift(),delims=[',',';','\t'].filter(c=>head.line.includes(c));
     if(delims.length!==1)throw Error('Use commas, semicolons or tabs consistently across the header.');
     const sep=delims[0],original=parseLine(head.line,sep,head.n),keys=original.map(v=>aliases.get(v.toLowerCase().replace(/[_\s]+/g,' ')));
     const allowed=[...required,'Unit',...extras[layout.value]];
     for(const [i,key] of keys.entries()){
       if(!allowed.includes(key))throw Error('Header '+(i+1)+' ('+(original[i]||'empty')+') is unsupported for '+layout.value+'. Choose the matching layout or remove the extra column from a copy.');
       if(keys.indexOf(key)!==i)throw Error('Two columns map to '+key+'. Keep one or rename the other before checking again.');
     }
     const missing=required.filter(h=>!keys.includes(h));
     if(missing.length)throw Error('Missing required headers: '+missing.join(', ')+'.');
     headers=[...required,...extras[layout.value].filter(h=>keys.includes(h))];
     const rows=lines.map(({line,n})=>{
       const fields=parseLine(line,sep,n);
       if(fields.length!==keys.length)throw Error('Row '+n+' has '+fields.length+' fields. Expected '+keys.length+'. Quote a street containing a comma or check for missing separators.');
       if(fields.some(v=>/^[=+\-@＝＋－＠]|[\x00-\x1f]/u.test(v)))throw Error('Row '+n+' contains a formula prefix or control character. Check the source and export plain values.');
       const get=k=>fields[keys.indexOf(k)]||'';
       const blanks=required.filter(k=>!get(k));
       if(blanks.length)throw Error('Row '+n+' needs a value for '+blanks.join(', ')+'.');
       if(!/^\d{5}(-\d{4})?$/.test(get('ZIP')))throw Error('Row '+n+' needs a five-digit ZIP or ZIP+4. Verify missing zeros against the original address.');
       const row=headers.map(get);
       if(get('Unit'))row[1]+=', '+get('Unit');
       return row;
     });
     const cap=start.options.length,first=Number(start.value);
     for(let i=0;i<rows.length;){
       const size=groups.length?cap:cap-first+1,part=rows.slice(i,i+size);
       groups.push(part);batch.add(new Option('File '+groups.length+' · addresses '+(i+1)+'–'+(i+part.length)+' · start at '+(i?1:first),String(groups.length-1)));
       i+=part.length;
     }
     const changes=original.map((v,i)=>keys[i]==='Unit'?v+' joined to Street':v===keys[i]?'':v+' → '+keys[i]).filter(Boolean);
     if(sep!==',')changes.unshift((sep===';'?'Semicolons':'Tabs')+' converted to commas');
     $('changes').textContent=changes.length?changes.join('. ')+'.':'Headers and delimiter match. Check the preview before importing.';
     status.textContent=rows.length+(rows.length===1?' address':' addresses')+' ready in '+groups.length+(groups.length===1?' file.':' files.');
     $('report').hidden=false;preview();
   }catch(e){status.textContent=e.message}
 }
 function matrix(){return [headers,...groups[batch.selectedIndex]]}
 function preview(){
   $('copyStatus').textContent='';
   out.value=matrix().map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
 }
 batch.onchange=preview;
 layout.onchange=()=>{positions();check()};start.onchange=check;
 input.oninput=()=>{file.value='';reset();status.textContent='Choose Check CSV to refresh the preview.'};
 file.onchange=async()=>{
   const f=file.files[0];if(!f)return;
   reset();const token=generation;input.value='';
   if(f.size>1000000){status.textContent='Choose a file under 1 MB.';return}
   try{const data=await f.text();if(token===generation){input.value=data;check()}}
   catch{if(token===generation)status.textContent='Unable to read this file. Paste the rows instead.'}
 };
 $('run').onclick=check;
 $('sample').onclick=()=>{file.value='';input.value=input.defaultValue;layout.value='5160';positions();check()};
 $('clear').onclick=()=>{reset();input.value='';file.value='';input.focus()};
 $('download').onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out.value.replace(/\r?\n/g,'\r\n')],{type:'text/csv;charset=utf-8'}));
   a.download='avery-'+layout.value+'-batch-'+(batch.selectedIndex+1)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 $('copy').onclick=async()=>{
   const id=generation,index=batch.selectedIndex;
   try{await navigator.clipboard.writeText(matrix().map(r=>r.join('\t')).join('\n'));if(id===generation&&index===batch.selectedIndex)$('copyStatus').textContent='Copied with headers. Paste into A1 with column E formatted as Text.'}
   catch{if(id===generation)$('copyStatus').textContent='Clipboard unavailable. Download the CSV instead.'}
 };
 positions();check();
})();
