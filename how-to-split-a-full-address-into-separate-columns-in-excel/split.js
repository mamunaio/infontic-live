(()=>{
  const $=id=>document.getElementById(id);
  const raw=$('addresses'),results=$('results'),status=$('summary'),copy=$('copy'),csv=$('csv'),labels=$('labels');
  const states=new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI AA AE AP FM MH PW'.split(' '));
  const columns=['Name','Street','Apartment','City','State','ZIP'];
  const unit=/^(?:(?:apt|apartment|ste|suite|unit|floor|fl|room|rm|bldg|building)\.?\s+|#\s*)\S.*$/i;
  const safe=s=>!(/^[=+\-@＝＋－＠]/u.test(s.trim())||/[\x00-\x1f]/.test(s));
  let rows=[],revision=0;
  function parse(line){
    const cells=line.split('\t');
    if(cells.length>2)return null;
    const parts=cells.pop().split(',').map(x=>x.trim());
    if(parts.some(x=>!x))return null;
    if(/^\d{5}(?:-\d{4})?$/.test(parts.at(-1))&&parts.length>=4){
      const z=parts.pop();parts[parts.length-1]+=' '+z;
    }
    if(parts.length<3||parts.length>4)return null;
    const tail=parts.pop().match(/^([a-z]{2})\s+(.+)$/i);
    if(!tail)return null;
    const city=parts.pop();
    let [street,apt='']=parts;
    if(apt&&!unit.test(apt))return null;
    if(!apt){
      const match=street.match(/^(.+?)\s+((?:(?:apt|apartment|ste|suite|unit|floor|room|bldg|building)\.?\s+|#\s*)\S.*)$/i);
      if(match)[,street,apt]=match;
    }
    return [(cells[0]||'').trim(),street,apt,city,tail[1].toUpperCase(),tail[2]];
  }
  function validate(){
    revision++;
    let invalid=0,missing=0;
    for(const row of rows){
      const v=row.fields.map(el=>el.value.trim());
      v[4]=v[4].toUpperCase();
      const [name,street,apt,city,state,zip]=v;
      let error='';
      if(!v.every(safe))error='Remove control characters and fields beginning with a formula symbol.';
      else if(!street||!city)error='Enter the street and city. Check the original line above.';
      else if(!states.has(state))error='Check the two-letter US state or territory code.';
      else if(!/^\d{5}(-\d{4})?$/.test(zip))error='Check the ZIP. Use 5 digits or 12345-6789.';
      if(!name)missing++;
      if(error)invalid++;
      row.values=v;row.message.textContent=error;row.box.classList.toggle('issue',!!error);
    }
    const blocked=!rows.length||invalid>0;
    copy.disabled=csv.disabled=blocked;
    labels.disabled=blocked||missing>0||rows.length>30;
    status.textContent=!rows.length?'Enter an address to begin.':invalid?'Review '+invalid+' of '+rows.length+' rows below before exporting.':
      rows.length+(rows.length===1?' row ready.':' rows ready.')+(rows.length>30?' For 5160, split the list into groups of up to 30.':missing?' Add a name to every row to enable the 5160 file.':' Review the columns before exporting.');
  }
  function split(){
    results.replaceChildren();rows=[];
    const lines=raw.value.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n');
    if(raw.value.trim()&&lines.length<=200){
      lines.forEach((line,i)=>{
        const values=parse(line)||columns.map(()=>'');
        const box=document.createElement('fieldset'),legend=document.createElement('legend');
        legend.textContent='Row '+(i+1);box.append(legend);
        const source=document.createElement('p');source.textContent=line||'(blank line)';box.append(source);
        const grid=document.createElement('div');grid.className='fields';box.append(grid);
        const fields=columns.map((col,j)=>{
          const label=document.createElement('label'),input=document.createElement('input');
          label.textContent=col;input.value=values[j];input.autocomplete='off';input.spellcheck=false;
          if(j===4)input.addEventListener('change',()=>{input.value=input.value.trim().toUpperCase();validate()});
          label.append(input);grid.append(label);return input;
        });
        const message=document.createElement('div');message.className='warning';box.append(message);
        results.append(box);rows.push({fields,message,box});
      });
    }
    validate();
    if(lines.length>200)status.textContent='Split up to 200 lines at a time. Divide this list into smaller batches.';
  }
  results.addEventListener('input',validate);
  raw.oninput=()=>{rows=[];results.replaceChildren();validate();if(raw.value.trim())status.textContent='Choose Split addresses to review the new list.'};
  $('split').onclick=split;
  $('sample').onclick=()=>{raw.value=raw.defaultValue;split()};
  $('clear').onclick=()=>{raw.value='';raw.oninput();raw.focus()};
  function matrix(merged){
    if(!merged)return [columns,...rows.map(r=>r.values)];
    return [['Name','Street','City','State','ZIP'],...rows.map(({values:[name,street,apt,...rest]})=>[name,apt?street+', '+apt:street,...rest])];
  }
  function download(merged){
    const data=matrix(merged).map(r=>r.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));
    a.download=merged?'avery-5160-addresses.csv':'split-addresses.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  csv.onclick=()=>download(false);labels.onclick=()=>download(true);
  copy.onclick=async()=>{
    const current=revision;
    try{await navigator.clipboard.writeText(matrix(false).map(r=>r.join('\t')).join('\n'));
      if(current===revision)status.textContent='Copied with headers. Paste into A1 with column F formatted as Text.'}
    catch{if(current===revision)status.textContent='Clipboard access is unavailable. Download the CSV and import ZIP as Text.'}
  };
  split();
})();
