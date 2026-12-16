(() => {
  const $ = id => document.getElementById(id);
  const raw = $('names'), format = $('format'), preview = $('preview'), sample = raw.defaultValue;
  let people = [], revision = 0;
  function combine(first,middle,last) {
    const given = [first,middle].filter(Boolean).join(' ');
    if (format.value==='last') return [last,given].filter(Boolean).join(', ');
    if (format.value==='initial' && first && last) {
      return first+' '+Array.from(last)[0]+'.';
    }
    return [given,last].filter(Boolean).join(' ');
  }
  function update() {
    revision++;
    people=[];
    preview.value='';
    $('copy').disabled=$('csv').disabled=$('open').disabled=true;
    $('message').textContent='';
    function fail(text){$('status').textContent=text}
    if(!raw.value.trim())return fail('Paste first and last names to start.');
    const lines=raw.value.replace(/^\uFEFF/,'').replace(/\n$/,'').split('\n');
    const rows=lines.map(line=>line.split('\t').map(v=>v.trim().replace(/\s+/g,' ')));
    const keys=['first name','middle name','last name','company','job title'];
    const top=rows[0].map(s=>s.toLowerCase());
    const header=top.includes('first name')||top.includes('last name');
    const columns=header ? top : ['first name','last name'];
    if(header)rows.shift();
    if(!columns.includes('first name')||!columns.includes('last name')||
       columns.some(k=>!keys.includes(k))||new Set(columns).size!==columns.length)
      return fail('Use First Name and Last Name once each. Optional headings are Middle Name, Company and Job Title.');
    if(!rows.length||rows.length>1000)return fail('Include 1–1,000 people per batch.');
    const list=[];
    let single=0, shortened=0;
    for(const [i,cells] of rows.entries()){
      const row='Pasted row '+(i+(header?2:1))+' — ';
      if(cells.length!==columns.length)return fail(row+'copy the same columns on each line. Use a tab between cells, even for a blank last name.');
      if(cells.some(s=>/^[=+@\-＝＋＠－]|[\x00-\x1f]/.test(s)))return fail(row+'check for formula prefixes or control characters.');
      const [first,middle,last,company,title]=keys.map(k=>cells[columns.indexOf(k)]||'');
      if(!first&&!last)return fail(row+'enter a first or last name. Blank names would shift the list.');
      if(!first||!last)single++;
      const name=combine(first,middle,last);
      if(format.value==='initial'&&first&&last)shortened++;
      list.push([name,title,company]);
    }
    people=list;
    preview.value=list.map(row=>row[0]).join('\n');
    $('copy').disabled=$('csv').disabled=false;
    $('open').disabled=list.length>250;
    $('status').textContent=list.length+(list.length===1?' name ready.':' names ready.')+
      (single?' Check '+single+' with a blank first or last name.':'')+
      (shortened?' Short form uses the first letter of the surname and omits middle names.':'')+
      (list.length>250?' Send 250 or fewer guests to the badge maker.':'');
  }
  raw.oninput=format.onchange=update;
  raw.onpaste=()=>{if(raw.value===sample)raw.select()};
  $('sample').onclick=()=>{raw.value=sample;format.value='first';update()};
  $('clear').onclick=()=>{raw.value='';update();raw.focus()};
  $('copy').onclick=async()=>{
    const value=preview.value, id=revision;
    if(!value)return;
    try{
      await navigator.clipboard.writeText(value);
      if(id===revision)$('message').textContent='Names copied without a heading. Paste below Name in your first data row.';
    }catch{
      if(id!==revision)return;
      preview.focus();preview.select();
      $('message').textContent='Press Ctrl+C or ⌘C to copy the selected names.';
    }
  };
  $('csv').onclick=()=>{
    if(!people.length)return;
    const rows=[['Name','Company','Job Title'],...people.map(([name,title,company])=>[name,company,title])];
    const text=rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));
    a.download='combined-badge-names.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('open').onclick=()=>{
    if(!people.length||people.length>250)return;
    try{
      sessionStorage.setItem('pb-guest-list-v1',JSON.stringify({people,offset:0,at:Date.now()}));
      location.assign('/avery-5395-canva-template/#sheets-guests');
    }catch{$('message').textContent='Tab storage unavailable. Download the badge CSV instead.'}
  };
  update();
})();
