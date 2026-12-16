(() => {
  const el = id => document.getElementById(id);
  const input=el('cells'), status=el('review'), cards=el('labels'), open=el('transfer');
  const headers=['name','street','city','state','zip'];
  const sample=el('example').content.textContent.trim();
  let addresses=[];
  function update(){
    addresses=[];
    cards.replaceChildren();
    open.disabled=true;
    const lines=input.value.replace(/^\uFEFF/,'').split(/\r\n?|\n/).map((line,i)=>({cells:line.split('\t').map(v=>v.trim()),number:i+1})).filter(r=>r.cells.some(Boolean));
    status.classList.remove('problem');
    function warn(msg){status.classList.add('problem');status.textContent=msg}
    if(!lines.length){status.textContent='Paste a range or try the sample list.';return}
    let order=[0,1,2,3,4];
    const first=lines[0].cells.map(v=>v.toLowerCase());
    if(first.includes('zip')||first.includes('street')||first[0]==='name'){
      order=headers.map(h=>first.indexOf(h));
      if(first.length!==5||order.includes(-1))return warn('Check the header row. Use Name, Street, City, State and ZIP once each.');
      lines.shift();
    }
    if(!lines.length)return warn('Include at least one address below the headings.');
    if(lines.length>30)return warn(lines.length+' addresses selected. Copy the first 30, then start another sheet with the rest.');
    for(const {cells,number} of lines){
      const row='Pasted row '+number+' — ';
      if(cells.length!==5)return warn(row+'copy five cells across directly from Sheets. Keep each address field on one line.');
      const values=order.map(i=>cells[i]);
      const missing=values.indexOf('');
      if(missing!==-1)return warn(row+'fill in '+headers[missing].toUpperCase()+'.');
      const [name,street,city,state,zip]=values;
      if(!isPostalState(state))return warn(row+'enter a valid State code, such as MA, DC or PR.');
      if(!/^\d{5}(-\d{4})?$/.test(zip))return warn(row+'check the ZIP for missing leading zeros. Use 5 digits or ZIP+4.');
      addresses.push([name,street,city+', '+state.toUpperCase()+' '+zip]);
    }
    addresses.forEach(lines=>{
      const card=document.createElement('div');
      lines.forEach((v,i)=>{const line=document.createElement(i?'span':'strong');line.textContent=v;card.append(line)});
      cards.append(card);
    });
    status.textContent=addresses.length+' of 30 labels used · '+(30-addresses.length)+' blank when starting at position 1';
    open.disabled=false;
  }
  input.addEventListener('paste',()=>{
    if(input.value===sample)input.select();
  });
  input.addEventListener('input',update);
  el('demo').onclick=()=>{input.value=sample;update()};
  el('erase').onclick=()=>{input.value='';update();input.focus()};
  open.onclick=()=>{
    update();
    if(open.disabled)return;
    try{
      sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses}));
      location.assign('/avery-5160-canva-template/#sheets-import');
    }catch(e){status.textContent='Browser storage is unavailable. Use the CSV option below.'}
  };
  input.value=sample;update();
})();
