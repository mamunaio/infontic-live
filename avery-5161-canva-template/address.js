(() => {
  const get = key => document.getElementById('ab-' + key);
  const fields = ['name','company','dept','street','box','city'];
  const city = 'Sample City, ZZ 00000';
  const examples = {
    business: {name:'Jordan Lee',company:'Cedar Paper Studio',dept:'',street:'123 Example St Ste 4B',city},
    personal: {name:'Taylor Reed',street:'42 Example Ave Apt 7',city},
    po: {name:'Casey Park',box:'204',city}
  };
  const drafts = structuredClone(examples);
  const svg = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    return el;
  };
  const sheet = document.querySelector('#sheet-preview svg');
  const copies = svg('g',{});
  for (let i=0;i<20;i++) {
    const x = 11.25 + (i%2)*301.5;
    const y = 36 + Math.floor(i/2)*72;
    sheet.append(svg('rect',{x,y,width:288,height:72,fill:'none',stroke:'#98a79b','stroke-width':0.6}));
    copies.append(svg('use',{x,y,href:'#ab-copy'}));
  }
  sheet.append(copies);
  function draw(target, lines, center, pitch) {
    target.replaceChildren();
    lines.forEach(({text},i) => {
      const node = svg('text',{x:18,y:center+(i-(lines.length-1)/2)*pitch+3.5,
        'font-size':i ? 10 : 12,'font-weight':i ? 400 : 700,fill:'#182820'});
      node.textContent=text;
      target.append(node);
    });
  }
  let mode;
  function render() {
    const lines=[];
    const missing=[];
    for (const key of fields) {
      const input=get(key);
      input.removeAttribute('aria-invalid');
      if (input.parentElement.hidden) continue;
      drafts[mode][key]=input.value;
      let text=input.value.trim();
      if (!text) {
        if (key!=='dept' && key!=='company') missing.push(input.parentElement.textContent);
        continue;
      }
      if (key==='box' && !/^p\.?\s*o\.?\s*box\b/i.test(text)) text='PO Box '+text;
      lines.push({text,key});
    }
    const count=lines.length;
    draw(get('copy'),lines.slice(0,4),36,count>=4 ? 12 : 14);
    draw(get('other'),lines,48,13);
    const long=[];
    [...get('other').children].forEach((node,i)=>{
      if (node.getComputedTextLength()<=252) return;
      const input=get(lines[i].key);
      input.setAttribute('aria-invalid','true');
      long.push(input.parentElement.textContent);
      node.setAttribute('fill','#a53516');
      get('copy').children[i]?.setAttribute('fill','#a53516');
    });
    const ready=!missing.length && !long.length;
    const show=ready && count<=4;
    copies.style.display=show ? '' : 'none';
    const result=get('answer');
    result.parentElement.classList.toggle('warn',!ready);
    if (long.length) result.textContent='Too wide for both layouts. Shorten the highlighted text or split it across lines. Clipped fields: '+long.join(', ')+'.';
    else if (missing.length) result.textContent='Complete these fields for a recommendation: '+missing.join(', ')+'.';
    else if (count===5) result.textContent='Choose 5162 for all five lines. The compact 5161 preview shows only the first four and omits the city line.';
    else if (count===4) result.textContent='Both fit. Choose 5162 for more space between four lines or 5161 for 20 compact labels per sheet.';
    else result.textContent='Choose 5161. All '+count+' lines fit and you get 20 labels per sheet.';
    get('note').textContent=show ? 'Showing 20 copies of your '+(mode==='po'?'PO Box':mode)+' address.' :
      !ready ? 'Complete the address and resolve any width warnings above.' : 'Five lines need the 5162 layout. Combine two short lines to try 5161.';
  }
  function select(next) {
    mode=next;
    for (const key of fields) {
      const input=get(key);
      input.parentElement.hidden=!(key in drafts[mode]);
      input.value=drafts[mode][key] ?? '';
    }
    render();
  }
  for (const key of fields) {
    get(key).autocomplete='off';
    get(key).spellcheck=false;
    get(key).addEventListener('input',render);
  }
  document.querySelectorAll('.ab-types input').forEach(radio=>radio.onchange=()=>select(radio.value));
  get('sample').onclick=()=>{drafts[mode]={...examples[mode]};select(mode)};
  get('clear').onclick=()=>{
    for(const draft of Object.values(drafts)) for(const k in draft) draft[k]='';
    select(mode);
    get('name').focus();
  };
  get('tool').hidden=false;
  document.getElementById('sheet-preview').hidden=false;
  select(document.querySelector('.ab-types input:checked').value);
})();
