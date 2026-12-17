(() => {
  const el = id => document.getElementById(id);
  const input = el('addresses'), message = el('merge-status'), save = el('save-merge');
  const sample = input.value;
  let pages = [];
  const field = n => String(n).padStart(2,'0');
  function parse(raw) {
    if (raw.length > 500000) throw Error('Paste a smaller batch of up to 1,500 addresses.');
    const rows = raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n+$/,'').split('\n');
    if (!raw.trim()) throw Error('Paste the five columns including the header, or load the example.');
    if (rows.shift().split('\t').map(x=>x.trim().toLowerCase()).join('|') !== 'name|street|city|state|zip')
      throw Error('Copy five cells across, starting with Name, Street, City, State and ZIP. Paste from the spreadsheet grid, not a CSV text file.');
    if (!rows.length || rows.length>1500) throw Error('Use 1 to 1,500 address rows under the header.');
    return rows.map((line,i)=>{
      const row = line.split('\t').map(x=>x.trim());
      const fail = why => {throw Error('Row '+(i+2)+' · '+why)};
      if(row.length!==5 || row.some(x=>!x))fail('Supply five nonempty cells on one line. Remove empty rows.');
      if(row.some(x=>/^[=+@-]|[\u0000-\u001f]/.test(x)))fail('Use plain values without formula prefixes or control characters.');
      const [name,street,city,state,zip] = row;
      if(!isPostalState(state))fail('Use a two-letter US state or territory code.');
      if(!/^\d{5}(-\d{4})?$/.test(zip))fail('Check the ZIP. Keep all five digits or use ZIP+4.');
      return [name,street,city+', '+state.toUpperCase()+' '+zip];
    });
  }
  function view(){
    const batch = pages[Number(el('page').value)];
    if(!batch)return;
    const cells = batch.map((address,i)=>{
      const box=document.createElement('div');
      const label=document.createElement('b');
      label.textContent=field(i+1);
      box.append(label,document.createTextNode(address.join('\n')));
      return box;
    });
    el('slots').replaceChildren(...cells);
  }
  function update(){
    pages=[];save.disabled=true;
    el('merge-preview').hidden=true;el('page').replaceChildren();el('slots').replaceChildren();
    message.classList.remove('problem');
    try {
      const records=parse(input.value);
      for(let i=0;i<records.length;i+=30){
        el('page').add(new Option('Sheet '+(pages.length+1)+' · addresses '+(i+1)+'–'+Math.min(i+30,records.length), String(pages.length)));
        pages.push(records.slice(i,i+30));
      }
      message.textContent=records.length+' address'+(records.length===1?'':'es')+' → '+pages.length+' sheet row'+(pages.length===1?'':'s')+' in the CSV. Last sheet uses '+pages.at(-1).length+' of 30 positions.';
      el('merge-preview').hidden=false;view();save.disabled=false;
    }catch(e){message.textContent=e.message;message.classList.add('problem')}
  }
  save.onclick=()=>{
    if(!pages.length)return;
    const headers=Array.from({length:30},(_,i)=>['Name','Street','CityStateZIP'].map(key=>key+field(i+1))).flat();
    const rows=pages.map(batch=>batch.flat().concat(Array((30-batch.length)*3).fill('')));
    const csv=[headers,...rows].map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    a.download='canva-5160-sheet-rows.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  };
  input.oninput=update;el('page').onchange=view;
  el('load-example').onclick=()=>{input.value=sample;update()};
  el('clear-list').onclick=()=>{input.value='';update();input.focus()};
  el('merge-tool').hidden=false;update();
})();
