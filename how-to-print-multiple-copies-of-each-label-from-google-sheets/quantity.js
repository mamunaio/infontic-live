(() => {
  const $=id=>document.getElementById(id);
  const source=$('source'), sample=$('example').content.textContent.trim();
  const first=$('first'), each=$('each'), method=$('method'), status=$('summary');
  const pages=$('pages'),grid=$('grid'),sheet=$('sheet');
  const keys=['Name','Street','City','State','ZIP'];
  let batches=[];
  function render(){
    const batch=batches[Number(sheet.value)];
    grid.replaceChildren();
    if(!batch)return;
    $('range').textContent=batch.rows.length+' labels · positions '+(batch.offset+1)+'–'+(batch.offset+batch.rows.length);
    for(let i=0;i<30;i++){
      const row=batch.rows[i-batch.offset],cell=document.createElement('div');
      const num=document.createElement('small');
      num.textContent=i+1;cell.append(num);
      if(row){
        cell.className='filled tone'+(row.index%3);
        const label=document.createElement('strong');
        label.textContent=row.values[0];cell.append(label);
        const count=document.createElement('span');
        count.textContent=row.copy+' of '+row.total;cell.append(count);
      }else cell.append(i<batch.offset?'Skip':'Blank');
      grid.append(cell);
    }
    const firstUsed=grid.children[batch.offset];
    grid.scrollTop=firstUsed.getBoundingClientRect().top-grid.getBoundingClientRect().top-12;
  }
  function build(){
    batches=[];pages.hidden=true;grid.replaceChildren();sheet.replaceChildren();
    const same=method.value==='same';
    each.disabled=!same;
    status.classList.add('error');
    function stop(msg){status.textContent=msg}
    if(!first.validity.valid)return stop('Choose a first position from 1 to 30.');
    if(same&&!each.validity.valid)return stop('Enter 1–100 whole copies per address.');
    const rows=source.value.replace(/^\uFEFF/,'').split(/\r\n?|\n/).map((r,i)=>({cells:r.split('\t').map(s=>s.trim()),n:i+1})).filter(r=>r.cells.some(Boolean));
    const head=(rows.shift()?.cells||[]).map(s=>s.toLowerCase());
    const fields=keys.map(k=>k.toLowerCase());
    if(fields.some(h=>!head.includes(h))||new Set(head).size!==head.length||head.some(h=>![...fields,'copies'].includes(h)))return stop('Include Name, Street, City, State and ZIP once each. The only optional heading is Copies.');
    if(!same&&!head.includes('copies'))return stop('Add a Copies column or choose Same for everyone.');
    if(!rows.length||rows.length>500)return stop('Paste 1–500 address rows below the headings.');
    const labels=[];
    for(const [index,{cells,n}] of rows.entries()){
      const error='Pasted row '+n+' — ';
      if(cells.length!==head.length)return stop(error+'copy one cell per heading. Keep each field on a single line.');
      const value=h=>cells[head.indexOf(h)];
      const raw=same?each.value:value('copies');
      if(!/^\d+$/.test(raw)||Number(raw)>100)return stop(error+'use a whole number from 0 to 100 in Copies.');
      const total=Number(raw);
      if(!total)continue;
      const values=fields.map(value);
      const missing=values.indexOf('');
      if(missing>=0)return stop(error+'fill in '+keys[missing]+'.');
      if(values.some(v=>/^[=+@-]/.test(v)))return stop(error+'remove formula prefixes and use plain text.');
      if(!isPostalState(values[3]))return stop(error+'enter a valid State code, such as MA, DC or PR.');
      if(!/^\d{5}(-\d{4})?$/.test(values[4]))return stop(error+'verify leading zeros. Use five ZIP digits or ZIP+4.');
      values[3]=values[3].toUpperCase();
      if(labels.length+total>3000)return stop('Split the list into runs of up to 3,000 labels.');
      for(let copy=1;copy<=total;copy++)labels.push({index,values,copy,total});
    }
    if(!labels.length)return stop('All copy counts are zero. Set at least one positive count.');
    for(let i=0;i<labels.length;){
      const offset=i===0?first.valueAsNumber-1:0;
      const rows=labels.slice(i,i+30-offset);
      batches.push({offset,rows});
      sheet.add(new Option('Sheet '+batches.length+' · '+rows.length+' '+(rows.length===1?'label':'labels'),batches.length-1));
      i+=rows.length;
    }
    status.classList.remove('error');
    status.textContent=labels.length+(labels.length===1?' label':' labels')+' · '+batches.length+(batches.length===1?' sheet':' sheets')+' · '+(batches.length*30-first.valueAsNumber+1-labels.length)+' blank after the last label';
    pages.hidden=false;render();
  }
  $('download').onclick=()=>{
    const b=batches[Number(sheet.value)];
    const csv=[keys,...b.rows.map(row=>row.values)].map(r=>r.map(c=>'"'+c.replace(/"/g,'""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    a.download='labels-sheet-'+(Number(sheet.value)+1)+'-start-'+(b.offset+1)+'.csv';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('open').onclick=()=>{
    const b=batches[Number(sheet.value)];
    const addresses=b.rows.map(({values:[name,street,city,state,zip]})=>[name,street,city+', '+state+' '+zip]);
    try{
      sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses,offset:b.offset}));
      location.assign('/avery-5160-canva-template/#sheets-import');
    }catch{status.textContent='Tab storage unavailable. Download this CSV and import it in the maker.'}
  };
  for(const field of [source,first,method,each])field.oninput=build;
  sheet.onchange=render;
  source.onpaste=()=>{if(source.value===sample)source.select()};
  $('reset').onclick=()=>{source.value=sample;method.value='custom';first.value=1;each.value=2;build()};
  $('clear').onclick=()=>{source.value='';build();source.focus()};
  $('reset').click();
})();
