(() => {
  const $=id=>document.getElementById(id);
  const cells=$('orders'), stock=$('stock'), start=$('start'), notice=$('notice'), send=$('send'), sheet=$('sheet');
  const sample=$('sample').content.textContent.trim();
  let transfer;
  function update(){
    send.disabled=true;transfer=null;sheet.replaceChildren();
    const large=stock.value==='5164',max=large?6:10,first=start.valueAsNumber;
    start.max=max;
    const extra=large?'department':'carton';
    const required=['name','street','city','state','zip'];
    const allowed=[...required,'company',extra];
    const rows=cells.value.replace(/^\uFEFF/,'').split(/\r\n?|\n/).map((s,i)=>({v:s.split('\t').map(v=>v.trim()),n:i+1})).filter(row=>row.v.some(Boolean));
    const headers=(rows.shift()?.v||[]).map(h=>h.toLowerCase());
    notice.classList.add('warn');
    function stop(msg){notice.textContent=msg}
    if(!start.validity.valid)return stop('Choose a starting position from 1 to '+max+'.');
    if(required.some(h=>!headers.includes(h))||new Set(headers).size!==headers.length)
      return stop('Include the header row with Name, Street, City, State and ZIP. Use each heading once.');
    const unknown=headers.findIndex(h=>!allowed.includes(h));
    if(unknown>=0)return stop('Check column '+(unknown+1)+'. Optional headings for this sheet are Company and '+(large?'Department':'Carton')+'.');
    if(!rows.length)return stop('Add at least one delivery address below the headings.');
    const room=max-first+1;
    if(rows.length>room)return stop('Only '+room+' fit from position '+first+'. Copy the first '+room+' addresses with headings, then print the remaining '+(rows.length-room)+' on a new sheet or sheets.');
    const items=[];
    for(const {v,n} of rows){
      const row='Pasted row '+n+' — ';
      if(v.length!==headers.length)return stop(row+'copy every column and keep each cell on a single line.');
      const get=key=>v[headers.indexOf(key)]||'';
      const missing=required.find(k=>!get(k));
      if(missing)return stop(row+'fill in '+missing.toUpperCase()+'.');
      if(!isPostalState(get('state')))return stop(row+'enter a valid State code, such as MA, DC or PR.');
      if(!/^\d{5}(-\d{4})?$/.test(get('zip')))return stop(row+'check for missing leading zeros. Use five digits or ZIP+4.');
      items.push([get('name'),get('company'),get(extra),get('street'),get('city')+', '+get('state').toUpperCase()+' '+get('zip')].filter(Boolean));
    }
    sheet.classList.toggle('large',large);
    for(let i=1;i<=max;i++){
      const box=document.createElement('div'),num=document.createElement('small');
      num.textContent=i;box.append(num);
      const item=items[i-first];
      if(item)item.forEach((v,k)=>{const line=document.createElement(k?'span':'strong');line.textContent=v;box.append(line)});
      else{box.className='empty';box.append(i<first?'Skip':'Blank')}
      sheet.append(box);
    }
    notice.classList.remove('warn');
    notice.textContent=items.length+(items.length===1?' package':' packages')+' · Positions '+first+'–'+(first+items.length-1)+' · '+(room-items.length)+' left';
    const csv=[headers,...rows.map(row=>row.v)].map(r=>r.map(c=>'"'+c.replace(/"/g,'""')+'"').join(',')).join('\r\n');
    transfer={csv,first,at:Date.now()};send.disabled=false;
  }
  cells.onpaste=()=>{if(cells.value===sample)cells.select()};
  for(const input of [cells,stock,start])input.oninput=update;
  $('demo').onclick=()=>{cells.value=sample;start.value=3;update()};
  $('clear').onclick=()=>{cells.value='';update();cells.focus()};
  send.onclick=()=>{
    update();if(!transfer)return;
    try{
      sessionStorage.setItem('pb-shipping-'+stock.value,JSON.stringify(transfer));
      location.assign('/avery-'+(stock.value==='5164'?'5164':'5163-8163')+'-canva-template/#sheets-shipping');
    }catch{notice.textContent='Tab storage is unavailable. Use the CSV steps below.'}
  };
  $('demo').click();
})();
