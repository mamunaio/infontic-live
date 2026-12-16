(() => {
  const $=id=>document.getElementById(id);
  const input=$('list'), sample=input.defaultValue, status=$('status'), review=$('review');
  const header=['Name','Street','City','State','ZIP'];
  const norm=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
  let records=[], revision=0;
 function parse(text){
   text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'');
   if(!text.trim())throw Error('Paste a list with headers or paste CSV text.');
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
     if(!isPostalState(data[3]))throw Error('Check the two-letter US state code in row '+n+'.');
     data[3]=data[3].toUpperCase();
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

  function selected(){return records.filter(r=>r.keep)}
  function update(){
    revision++;
    $('message').textContent='';
    $('fallback').hidden=true;
    $('fallback').value='';
    const kept=selected();
    const skipped=records.length-kept.length;
    $('total').textContent=records.length;
    $('kept').textContent=kept.length;
    $('skipped').textContent=skipped;
    $('copy').disabled=$('save').disabled=!kept.length;
    $('open').disabled=!kept.length||kept.length>30;
    const shared=new Set(records.filter(r=>r.shared).map(r=>r.address)).size;
    const repeats=records.filter(r=>r.duplicate).length;
    status.textContent=repeats+' repeat'+(repeats===1?'':'s')+' found · '+shared+' shared address'+(shared===1?'':'es')+' · '+kept.length+' selected.'+(kept.length>30?' Send up to 30 selected rows to the maker at a time.':'');
  }
  function scan(){
    review.replaceChildren();
    records=[];
    update();
    $('output').hidden=true;
    if(!input.value.trim()){status.textContent='Paste your list with the header row.';return}
    try {records=parse(input.value)}
    catch(e){status.textContent=e.message;return}
    const fragment=document.createDocumentFragment();
    for(const r of records){
      const row=document.createElement('li');
      const [name,street,city,state,zip]=r.data;
      const title=document.createElement('strong'), address=document.createElement('div');
      title.textContent='Row '+r.n+' · '+name;
      address.textContent=street+' · '+city+', '+state+' '+zip;
      row.append(title,address);
      if(r.shared){
        const note=document.createElement('small');
        note.textContent='Shared address · different names';
        row.append(note);
      }
      if(r.duplicate){
        const box=document.createElement('input'),label=document.createElement('label');
        box.type='checkbox';
        box.onchange=()=>{r.keep=box.checked;row.classList.toggle('skip',!r.keep);update()};
        label.append(box,' Include row '+r.n+' (repeat of row '+r.duplicate+')');
        row.className='skip';
        row.append(label);
      }
      fragment.append(row);
    }
    review.append(fragment);
    $('output').hidden=false;
    review.scrollTop=0;
    update();
  }
  input.onpaste=()=>{if(input.value===sample)input.select()};
  input.oninput=scan;
  $('demo').onclick=()=>{input.value=sample;scan()};
  $('clear').onclick=()=>{input.value='';scan();input.focus()};
  function matrix(){return [header,...selected().map(r=>r.data)]}
  $('copy').onclick=async()=>{
    const version=revision,value=matrix().map(row=>row.join('\t')).join('\n');
    try{
      await navigator.clipboard.writeText(value);
      if(version===revision)$('message').textContent='Copied with headings. Paste into A1 on a blank tab formatted as Plain text.';
    }catch{
      if(version!==revision)return;
      const field=$('fallback');
      field.hidden=false;field.value=value;field.select();
      $('message').textContent='Press Ctrl+C or ⌘C to copy the selected cells.';
    }
  };
  $('save').onclick=()=>{
    const csv=matrix().map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download='reviewed-addresses.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('open').onclick=()=>{
    const addresses=selected().map(({data:[name,street,city,state,zip]})=>[name,street,city+', '+state+' '+zip]);
    if(!addresses.length||addresses.length>30)return;
    try{
      sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses}));
      location.assign('/avery-5160-canva-template/#sheets-import');
    }catch{$('message').textContent='Storage unavailable. Download the reviewed CSV instead.'}
  };
  scan();
})();
