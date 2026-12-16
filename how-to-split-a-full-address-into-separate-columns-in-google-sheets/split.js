(() => {
  const $ = id => document.getElementById(id);
  const raw = $('raw'), status = $('status'), sample = raw.defaultValue;
  const mode = $('layout'), table = $('grid');
  const fields = ['Name','Street','Unit','City','State','ZIP'];
  const unit = /^(?:(?:apt|apartment|suite|ste|unit|floor|room|rm|bldg)\.?\s+|#\s*)\S.*$/i;
  const zip = /^\d{5}(?:-\d{4})?$/;
  let current = [], revision = 0;
  function parse(line) {
    const cells = line.split('\t').map(v=>v.trim());
    if (!line.trim()) return 'Blank row. Fill it or remove the entire row.';
    if (cells.length > 2) return 'Copy only Full Address, or Name and Full Address.';
    const full = cells.pop(), name = cells[0] || '';
    if (/^full address$|^address$/i.test(full)) return 'Remove the header row.';
    if (/[“”"]/.test(line)) return 'Paste cells from Sheets without CSV quotes.';
    const parts = full.split(',').map(v=>v.trim());
    if (parts.some(v=>!v)) return 'Remove the extra comma or fill the missing field.';
    if (parts.length >= 4 && zip.test(parts.at(-1))) {
      const z = parts.pop();
      parts[parts.length-1] += ' '+z;
    }
    if (parts.length < 3 || parts.length > 4) return 'Use Street, City, ST ZIP. Keep each address on one line.';
    const end = parts.pop().match(/^(\S+)\s+(\S+)$/);
    if (!end || !isPostalState(end[1])) return 'End with a two-letter US state code and ZIP, like MA 02108.';
    if (!zip.test(end[2])) return 'Check ZIP digits against your source. Use 02108 or 02108-1234.';
    const city = parts.pop();
    let [street,apt=''] = parts;
    if (apt && !unit.test(apt)) return 'Check the extra field. Use a unit such as Apt 4B or put the name in its own cell.';
    if (!apt) {
      const match = street.match(/^(.+?)\s+((?:(?:apt|apartment|suite|ste|unit|floor|room|rm|bldg)\.?\s+|#\s*)\S+)$/i);
      if (match) [,street,apt] = match;
    }
    const values = [name,street,apt,city,end[1].toUpperCase(),end[2]];
    if (values.some(v=>/^[=+\-@＝＋－＠]|[\x00-\x1f]/.test(v))) return 'Remove formula prefixes or control characters.';
    return values;
  }
  function update() {
    revision++;
    current = [];
    $('copy').disabled = $('csv').disabled = $('open').disabled = true;
    $('message').textContent = '';
    $('manual').hidden = true;
    $('manual').value = '';
    table.replaceChildren();
    const lines = raw.value.replace(/\n$/,'').split('\n');
    if (!raw.value.trim()) {status.textContent='Paste addresses to begin.';return}
    if (lines.length>200) {status.textContent='Split the list into batches of 200 rows or fewer.';return}
    const separate = mode.value === 'six';
    const header = separate ? fields : fields.filter(x=>x!=='Unit');
    const add = (tr,tag,v) => {const cell=document.createElement(tag);cell.textContent=v;tr.append(cell);return cell};
    const head = table.createTHead().insertRow();
    ['Row',...header].forEach(v=>add(head,'th',v).scope='col');
    const body = table.createTBody();
    let errors=0, missing=0;
    const addresses = [], matrix=[header];
    lines.forEach((line,i)=>{
      const tr = body.insertRow(), parsed = parse(line);
      add(tr,'th',i+1).scope='row';
      if (typeof parsed === 'string') {
        errors++;
        tr.className='invalid';
        add(tr,'td',parsed).colSpan=header.length;
        return;
      }
      const [name,street,apt,city,state,z] = parsed;
      if (!name) missing++;
      const combined = [street,apt].filter(Boolean).join(' ');
      const values = separate ? parsed : [name,combined,city,state,z];
      matrix.push(values);
      values.forEach((v,j)=>{add(tr,'td',v).dataset.label=header[j]});
      addresses.push([name,combined,city+', '+state+' '+z]);
    });
    if (errors) {status.textContent='Review '+errors+' of '+lines.length+' rows. Edit the original lines above to unlock export.';return}
    current=matrix;
    $('copy').disabled=$('csv').disabled=false;
    $('open').disabled=!!missing||addresses.length>30;
    status.textContent=lines.length+(lines.length===1?' row ready. ':' rows ready. ')+(missing?'Add a name in a separate cell for each 5160 label.':lines.length>30?'For 5160, use groups of 30 or fewer.':'Check the columns before exporting.');
    return addresses;
  }
  raw.oninput=mode.onchange=update;
  raw.onpaste=()=>{if(raw.value===sample)raw.select()};
  $('clear').onclick=()=>{raw.value='';update();raw.focus()};
  $('demo').onclick=()=>{raw.value=sample;mode.value='six';update()};
  $('copy').onclick=async()=>{
    const id=revision, value=current.map(row=>row.join('\t')).join('\n');
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      if(id===revision)$('message').textContent='Copied with headings. Paste into A1 on a blank tab formatted as Plain text.';
    } catch {
      if(id!==revision)return;
      const m=$('manual');m.value=value;m.hidden=false;m.select();
      $('message').textContent='Press Ctrl+C or ⌘C to copy the selected cells.';
    }
  };
  $('csv').onclick=()=>{
    if (!current.length) return;
    const text=current.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
    a.download='addresses-'+mode.value+'-columns.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('open').onclick=()=>{
    const addresses=update();
    if ($('open').disabled) return;
    try {
      sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses}));
      location.assign('/avery-5160-canva-template/#sheets-import');
    } catch { $('message').textContent='Storage unavailable. Choose five columns and download the CSV.' }
  };
  update();
})();
