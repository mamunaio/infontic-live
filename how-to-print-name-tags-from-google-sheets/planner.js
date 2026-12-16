(() => {
  const get = id => document.getElementById(id);
  const cells=get('roster'), grid=get('layout'), next=get('forward'), prev=get('back');
  const send=get('send'), message=get('count'), first=get('first');
  const sample=get('example').content.textContent.trim();
  let people=[],page=0;
  function draw(){
    const offset=Number(first.value)-1;
    const pages=Math.ceil((people.length+offset)/8);
    grid.replaceChildren();
    get('pager').hidden=grid.hidden=!people.length;
    send.disabled=!people.length;
    if(!people.length)return;
    message.textContent=people.length+(people.length===1?' guest':' guests')+' · '+pages+(pages===1?' sheet':' sheets')+' · '+(pages*8-offset-people.length)+' blank after the last badge';
    get('sheetnum').textContent='Sheet '+(page+1)+' of '+pages;
    prev.disabled=page===0;next.disabled=page===pages-1;
    for(let i=0;i<8;i++){
      const index=page*8+i-offset;
      const box=document.createElement('div');
      const tag=document.createElement('small');
      tag.textContent=String(i+1);
      box.append(tag);
      if(!people[index]){
        box.className='empty';
        box.append(index<0?'Skip':'Blank');
      }else{
        people[index].forEach((value,j)=>{
          if(!value)return;
          const line=document.createElement(j?'span':'strong');
          line.textContent=value;box.append(line);
        });
      }
      grid.append(box);
    }
  }
  function read(){
    page=0;people=[];
    message.classList.remove('problem');
    const rows=cells.value.replace(/^\uFEFF/,'').split(/\r\n?|\n/).map((s,i)=>({n:i+1,v:s.split('\t').map(c=>c.trim())})).filter(row=>row.v.some(Boolean));
    function fail(text){
      message.textContent=text;
      if(rows.length)message.classList.add('problem');
      draw();
    }
    if(!rows.length)return fail('Paste your list with the header row, or try the sample.');
    const keys=['name','job title','company'];
    const head=rows[0].v.map(h=>h.toLowerCase());
    if(!head.includes('name')||new Set(head).size!==head.length||head.some(h=>!keys.includes(h)))
      return fail('Include the Name heading. Company and Job Title are the only other headings allowed. Remove extra or repeated columns.');
    if(rows.length<2||rows.length>251)return fail('Include 1–250 guests below the header. Split longer lists into batches.');
    const parsed=[];
    for(const {n,v} of rows.slice(1)){
      if(v.length>head.length)return fail('Pasted row '+n+' has extra cells. Match the headings above it.');
      const guest=keys.map(k=>v[head.indexOf(k)]||'');
      if(!guest[0])return fail('Enter a name in pasted row '+n+' or remove that row.');
      parsed.push(guest);
    }
    people=parsed;draw();
  }
  cells.value=sample;
  cells.onpaste=()=>{if(cells.value===sample)cells.select()};
  cells.oninput=read;
  get('demo').onclick=()=>{cells.value=sample;first.value='1';read()};
  get('erase').onclick=()=>{cells.value='';first.value='1';read();cells.focus()};
  first.onchange=()=>{page=0;draw()};
  prev.onclick=()=>{page--;draw()};
  next.onclick=()=>{page++;draw()};
  send.onclick=()=>{
    if(!people.length)return;
    try{
      sessionStorage.setItem('pb-guest-list-v1',JSON.stringify({at:Date.now(),people,offset:Number(first.value)-1}));
      location.assign('/avery-5395-canva-template/#sheets-guests');
    }catch{
      message.textContent='Tab storage is unavailable. Use the CSV instructions below.';
    }
  };
  read();
})();
