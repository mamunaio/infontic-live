(() => {
  const get = id => document.getElementById('ab-'+id);
  const inputs = [...document.querySelectorAll('.ab-fields input')];
  const svg = (tag,attrs) => {
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
    return el;
  };
  const sheet=document.querySelector('#sheet-preview svg');
  const copies=svg('g',{});
  for(let i=0;i<10;i++){
    const x=11.25+(i%2)*301.5, y=36+144*Math.floor(i/2);
    sheet.append(svg('rect',{x,y,width:288,height:144,stroke:'#9eada0',fill:'none','stroke-width':0.6}));
    copies.append(svg('use',{href:'#ab-copy',x,y}));
  }
  sheet.append(copies);
  function render(){
    const business=document.getElementById('layout1').checked;
    const carton=document.getElementById('layout2').checked;
    get('company').parentElement.hidden=!business;
    get('box').parentElement.hidden=!carton;
    get('lines').replaceChildren();
    const warnings=[],missing=[];
    inputs.forEach(input=>input.removeAttribute('aria-invalid'));
    function line(key,x,y,size,width,bold=false){
      const input=get(key);
      const text=input.value.trim();
      const title=(key==='box'?'':(x===18?'From / ':'To / '))+input.parentElement.textContent;
      if(!text){missing.push(title);return}
      const area=svg('svg',{x,y:y-size,width,height:size+4,overflow:'hidden'});
      const node=svg('text',{x:0,y:size,'font-size':size,'font-weight':bold?700:400});
      node.textContent=text;
      area.append(node);
      get('lines').append(area);
      if(node.getComputedTextLength()>width){
        node.setAttribute('fill','#a52b15');
        input.setAttribute('aria-invalid','true');
        warnings.push(title);
      }
    }
    const w=carton?162:252;
    line('sender',18,20,10,w,true);
    line('origin',18,32,9,w);
    line('return',18,44,9,w);
    if(carton)line('box',190,31,10,80,true);
    line('recipient',36,business?74:82,14,234,true);
    if(business)line('company',36,90,11,234);
    line('street',36,business?106:100,11,234);
    line('city',36,business?122:118,11,234);
    const problems=[];
    if(warnings.length)problems.push('Text overflow. Shorten '+warnings.join(', ')+'.');
    if(missing.length)problems.push('Complete '+missing.join(', ')+'.');
    get('status').textContent=problems.join(' ')||'All lines fit this digital layout.';
    get('status').classList.toggle('warn',!!problems.length);
    copies.style.display=problems.length?'none':'';
    get('note').hidden=!problems.length;
    get('note').textContent=problems.length?'Sheet paused to avoid incomplete copies. '+problems.join(' '):'';
  }
  get('tool').hidden=false;
  get('check').hidden=false;
  sheet.parentElement.hidden=false;
  get('tool').addEventListener('input',render);
  for (const id of ['sample','clear'])get(id).onclick=()=>{
    inputs.forEach(input=>input.value=id==='sample'?input.defaultValue:'');
    render();
  };
  const advise=()=>get('advice').textContent=[
    'Check the printer model for laser or inkjet technology and support for US Letter label sheets.',
    'Choose Avery 5163 for a laser printer that supports Letter label sheets.',
    'Choose Avery 8163 for an inkjet printer that supports Letter label sheets.',
    'Neither sheet fits a roll printer. Use roll stock sized for your model.'
  ][get('printer').selectedIndex];
  get('printer').onchange=advise;
  advise();
  render();
})();
