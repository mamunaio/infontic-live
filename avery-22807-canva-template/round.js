(() => {
  const get = key => document.getElementById('rd-' + key);
  const defaults = [
    ['PANTRY','All-Purpose','Flour','#edf2e8','#214d39'],
    ['SMALL BATCH','Vanilla','Candle','#f9ebdf','#733d26'],
    ['HANDMADE','Lavender','Soap','#eee8f6','#503767'],
    ['PACKED WITH CARE','Thank','You','#fbeada','#773a33']
  ];
  const drafts = defaults.map(row => row.slice());
  const fields = ['heading','first','second','bg','ink'].map(get);
  const lines = [...get('lettering').querySelectorAll('text')];
  const sheet = document.querySelector('#sheet-preview svg');
  const svg = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    return el;
  };
  // Sheet coordinates in points, relative to the center of each sticker.
  for (let i=0;i<12;i++) {
    const x=117+189*(i%3), y=117+186*Math.floor(i/3);
    sheet.append(svg('use',{href:'#rd-art',x,y}),
      svg('circle',{cx:x,cy:y,r:72,stroke:'#879189','stroke-width':0.7,fill:'none'}));
  }
  function luminance(hex) {
    const [r,g,b]=hex.slice(1).match(/../g).map(pair=>{
      const c=parseInt(pair,16)/255;
      return c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4;
    });
    return 0.2126*r+0.7152*g+0.0722*b;
  }
  let current;
  function render() {
    const values=fields.map(f=>f.value);
    drafts[current]=values;
    const [,first,second,bg,ink]=values;
    get('disk').setAttribute('fill',bg);
    get('lettering').setAttribute('fill',ink);
    get('lettering').setAttribute('color',ink);
    get('bg-code').textContent=bg.toUpperCase();
    get('ink-code').textContent=ink.toUpperCase();
    const light=luminance(bg), dark=luminance(ink);
    const contrast=(Math.max(light,dark)+0.05)/(Math.min(light,dark)+0.05);
    get('ring').setAttribute('stroke',light>0.18?'#182820':'#fff');
    lines[1].setAttribute('y',second.trim()?1:8);
    lines.forEach((t,i)=>t.textContent=values[i].trim());
    const overflow=[];
    lines.forEach((t,i)=>{
      const box=t.getBBox();
      const dx=Math.max(Math.abs(box.x),Math.abs(box.x+box.width));
      const dy=Math.max(Math.abs(box.y),Math.abs(box.y+box.height));
      const outside=!!t.textContent && Math.hypot(dx,dy)>60;
      fields[i].setAttribute('aria-invalid',String(outside));
      if(outside) overflow.push(['small heading','first line','second line'][i]);
    });
    const warnings=[];
    if(overflow.length) warnings.push('Safe zone warning. Shorten or split the text in the following fields: '+overflow.join(', ')+'.');
    if(!first.trim()) warnings.push('Enter a first line.');
    if(contrast<3) warnings.push('Low contrast. Choose a darker or lighter text color.');
    get('status').textContent=warnings.join(' ')||'All text fits inside the safe zone.';
    get('status').classList.toggle('warn',!!warnings.length);
    get('note').textContent=warnings.join(' ');
    get('note').hidden=!warnings.length;
  }
  function select(i) {
    current=i;
    fields.forEach((field,j)=>field.value=drafts[i][j]);
    render();
  }
  document.querySelectorAll('#rd-tool fieldset input').forEach(r=>r.onchange=()=>select(+r.value));
  fields.forEach(field=>field.addEventListener('input',render));
  get('reset').onclick=()=>{ drafts[current]=defaults[current].slice();select(current); };
  get('guide').onchange=()=>get('ring').style.display=get('guide').checked?'':'none';
  get('tool').hidden=false;
  document.getElementById('sheet-preview').hidden=false;
  select(+document.querySelector('#rd-tool input:checked').value);
  document.fonts.ready.then(render);
})();
