(() => {
  const get=id=>document.getElementById(id);
  const names=['name','street','unit','city','state','zip'];
  const sample='Maya Chen\t18 Sample St\tApt 4B\tBoston\tMA\t02108';
  const cells=get('sender'), copies=get('qty'), start=get('first'), note=get('notice');
  const buttons=[...document.querySelectorAll('#compare button')];
  function read(){
    const rows=cells.value.replace(/^\uFEFF/,'').split(/\r?\n/).map(r=>r.split('\t').map(v=>v.trim())).filter(r=>r.some(Boolean));
    let order=names.slice();
    if(rows.length && rows[0].some(x=>x.toLowerCase()==='zip')){
      order=rows.shift().map(x=>x.toLowerCase());
      if(order.some(h=>!names.includes(h))||new Set(order).size!==order.length||names.some(h=>h!=='unit'&&!order.includes(h)))
        throw Error('Use Name, Street, Unit, City, State and ZIP. Only Unit can be omitted.');
    }else if(rows[0]?.length===5)order.splice(2,1);
    if(rows.length!==1)throw Error('Copy one sender row. Use the maker’s CSV import for multiple senders.');
    if(rows[0].length!==order.length)throw Error('Copy five or six cells across from Sheets. Keep each field on one line.');
    const [name,street,unit,city,state,zip]=names.map(k=>rows[0][order.indexOf(k)]||'');
    if(!name||!street||!city)throw Error('Fill in the sender, street and city.');
    if(!isPostalState(state))throw Error('Enter a valid State code for the sender, such as MA, DC or PR.');
    if(!/^\d{5}(-\d{4})?$/.test(zip))throw Error('Check the ZIP for missing leading zeros. Use five digits or ZIP+4.');
    return [name,unit,street,city+', '+state.toUpperCase()+' '+zip];
  }
  function update(){
    note.textContent='';
    for(const btn of buttons){
      btn.disabled=true;
      btn.parentNode.querySelector('.labelbox').replaceChildren();
      btn.parentNode.querySelector('output').textContent='';
    }
    let lines;
    try{lines=read()}catch(e){note.textContent=e.message;return}
    const [name,unit,street,city]=lines;
    for(const btn of buttons){
      const short=btn.dataset.stock==='5167', max=short?80:60;
      const label=btn.parentNode.querySelector('.labelbox'), output=btn.parentNode.querySelector('output');
      const text=short?[name,[street,unit].filter(Boolean).join(' '),city]:lines.filter(Boolean);
      text.forEach(t=>{const span=document.createElement('span');span.textContent=t;label.append(span)});
      if(!copies.value||!start.value||!copies.validity.valid||!start.validity.valid){
        note.textContent='Use whole numbers from 1 to 80.';continue;
      }
      const first=start.valueAsNumber,n=copies.valueAsNumber,last=first+n-1;
      if(first>max){output.textContent='This sheet ends at '+max+'.';continue}
      if(last>max){output.textContent=(max-first+1)+' fit here. Put the other '+(last-max)+' on a fresh sheet.';continue}
      output.textContent='Positions '+first+'–'+last+' · '+(max-last)+' blank after printing';
      btn.disabled=false;
    }
    return lines;
  }
  buttons.forEach(btn=>btn.onclick=()=>{
    const lines=update();
    if(!lines||btn.disabled)return;
    const stock=btn.dataset.stock;
    try{
      sessionStorage.setItem('pb-return-'+stock,JSON.stringify({lines,at:Date.now(),first:start.valueAsNumber,n:copies.valueAsNumber}));
      location.assign('/avery-'+stock+'-canva-template/#from-sheets');
    }catch{note.textContent='Tab storage unavailable. Open a maker below and enter your address manually.'}
  });
  for(const input of [cells,copies,start])input.oninput=update;
  cells.onpaste=()=>{if(cells.value===sample)cells.select()};
  get('resetDemo').onclick=()=>{cells.value=sample;copies.value=24;start.value=5;update()};
  get('wipe').onclick=()=>{cells.value='';update();cells.focus()};
  get('resetDemo').click();
})();
