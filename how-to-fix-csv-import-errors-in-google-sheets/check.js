(() => {
  const $=id=>document.getElementById(id);
  const raw=$('raw'), file=$('file'), sep=$('separator'), status=$('status');
  const samples={
    broken:raw.defaultValue,
    fixed:'Name,Street,City,State,ZIP\nMaya Chen,"18 Sample St, Apt 4B",Boston,MA,02108\nNoor Lee,7 Demo Rd,Newark,NJ,07102-1234',
    semi:'Name;Street;City;State;ZIP\nMaya Chen;18 Sample St, Apt 4B;Boston;MA;02108\nNoor Lee;7 Demo Rd;Newark;NJ;07102-1234',
    quote:'Name,Company,Job Title\nAna,"Studio One,Speaker',
    zip:'Name,Street,City,State,ZIP\nMaya Chen,18 Sample St,Boston,MA,2108'
  };
  const separators={comma:',',semi:';',tab:'\t',pipe:'|'};
  const labels={comma:'Comma',semi:'Semicolon',tab:'Tab',pipe:'Pipe'};
  let ready=[],version=0,loadId=0;
  function detect(line){
    const counts={comma:0,semi:0,tab:0,pipe:0};
    let quoted=false;
    for(const ch of line){
      if(ch==='"')quoted=!quoted;
      if(!quoted)for(const key in separators)if(ch===separators[key])counts[key]++;
    }
    const candidates=Object.keys(counts).filter(k=>counts[k]>0);
    if(candidates.length!==1)throw Error('Choose a separator manually. Check that the header has at least two fields and balanced quotes.');
    return candidates[0];
  }
  function parse(text,delimiter){
    const rows=[];
    let fields=[],field='',inside=false,closed=false,line=1,start=1;
    function endCell(){
      fields.push(field);field='';closed=false;
      if(fields.length>50)throw Error('Line '+start+' exceeds 50 columns. Check the separator.');
    }
    function endRow(){
      endCell();rows.push({fields,start});fields=[];
      if(rows.length>1001)throw Error('Use up to 1,000 data rows plus one header.');
    }
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(inside){
        if(c==='"'){
          if(text[i+1]==='"'){field+='"';i++}
          else{inside=false;closed=true}
        }else{field+=c;if(c==='\n')line++}
      }else if(c===delimiter)endCell();
      else if(c==='\n'){endRow();start=++line}
      else if(closed)throw Error('Line '+line+' — unexpected text after a closing quote. Put the separator immediately after it.');
      else if(c==='"'){
        if(field)throw Error('Line '+line+' — quote inside an unquoted field. Quote the whole field and double any inner quotes.');
        inside=true;
      }else field+=c;
    }
    if(inside)throw Error('Line '+start+' — missing closing quote. Check where this field ends.');
    endRow();return rows;
  }
  function reset(){
    version++;ready=[];$('preview').replaceChildren();$('issues').replaceChildren();
    $('save').disabled=$('copy').disabled=true;$('message').textContent='';
    $('manual').hidden=true;$('manual').value='';status.textContent='';
  }
  function check(){
    reset();
    const text=raw.value.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n$/,'');
    if(!text.trim()){status.textContent='Paste data with a header row or choose a file.';return}
    try{
      if(text.length>1000000)throw Error('Use up to 1 MB of text.');
      const key=sep.value==='auto'?detect(text.split('\n',1)[0]):sep.value;
      const rows=parse(text,separators[key]), header=rows[0].fields.map(v=>v.trim().toLowerCase());
      if(header.length<2)throw Error('Only one column found. Try another separator or check the header.');
      if(rows.length<2)throw Error('Add a data row below the headings.');
      let errors=0,multiline=false;
      function issue(msg){
        if(++errors>10)return;
        const li=document.createElement('li');li.textContent=msg;$('issues').append(li);
      }
      if(header.some(h=>!h)||new Set(header).size!==header.length)issue('Line 1 — give each column a distinct, nonempty heading.');
      const zip=header.findIndex(h=>/^(zip|zip code|zipcode|zip\+4)$/.test(h));
      const head=$('preview').createTHead(),body=$('preview').createTBody();
      rows.forEach(({fields,start},i)=>{
        const loc='Line '+start+' — ';
        if(fields.some(s=>/^[=+@\-＝＋＠－]/u.test(s.trim())||/[\x00-\x08\x0b-\x1f\uFFFD]/.test(s)))issue(loc+'review formula-like prefixes or invalid characters before exporting.');
        if(fields.some(s=>/[\t\n]/.test(s)))multiline=true;
        if(fields.every(s=>!s.trim()))issue(loc+'empty record. Check your original list.');
        else if(fields.length!==header.length)issue(loc+'expected '+header.length+' columns, found '+fields.length+'. Check missing separators and commas inside text.');
        else if(i&&zip>=0&&!/^\d{5}(-\d{4})?$/.test(fields[zip]))issue(loc+'check the US ZIP against your source. Use five digits or ZIP+4.');
        if(i<=5){
          const tr=(i?body:head).insertRow();
          for(const value of [String(start),...fields]){
            const cell=document.createElement(i?'td':'th');cell.textContent=value;tr.append(cell);
          }
          if(!i)tr.firstChild.textContent='Line';
        }
      });
      const info=labels[key]+' · '+header.length+' columns · '+(rows.length-1)+' data rows. ';
      status.textContent=info+(errors?errors+(errors===1?' issue found.':' issues found.')+(errors>10?' First 10 shown.':''):'Ready for import.'+(multiline?' Download CSV to preserve tabs or line breaks.':''));
      if(!errors){ready=rows.map(r=>r.fields);$('save').disabled=false;$('copy').disabled=multiline}
    }catch(e){status.textContent=e.message}
  }
  raw.oninput=()=>{loadId++;file.value='';check()};
  sep.onchange=check;
  $('clear').onclick=()=>{raw.value='';raw.oninput();raw.focus()};
  for(const btn of document.querySelectorAll('[data-sample]'))btn.onclick=()=>{
    sep.value='auto';raw.value=samples[btn.dataset.sample];raw.oninput();
  };
  file.onchange=async()=>{
    const f=file.files[0];if(!f)return;
    const id=++loadId;raw.value='';reset();
    if(f.size>1000000){status.textContent='Choose a file up to 1 MB.';return}
    try{
      const value=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
      if(id!==loadId)return;
      raw.value=value;check();
    }catch{if(id===loadId)status.textContent='Cannot read this file as UTF-8. Export a UTF-8 CSV and try again.'}
  };
  $('copy').onclick=async()=>{
    const id=version,value=ready.map(row=>row.join('\t')).join('\n');
    if(!value)return;
    try{await navigator.clipboard.writeText(value);if(id===version)$('message').textContent='Copied with headers. Paste at A1 in a blank tab formatted as Plain text.'}
    catch{if(id!==version)return;const m=$('manual');m.hidden=false;m.value=value;m.select();$('message').textContent='Press Ctrl+C or ⌘C to copy the selected text.'}
  };
  $('save').onclick=()=>{
    if(!ready.length)return;
    const csv=ready.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download='checked-google-sheets.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  check();
})();
