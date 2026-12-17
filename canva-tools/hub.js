(()=>{
  const toolbar=document.getElementById('toolbar');
  const buttons=[...toolbar.querySelectorAll('button')];
  const tools=[...document.querySelectorAll('[data-group]')];
  const field=document.getElementById('search');
  const normalize=value=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const entries=tools.map(tool=>[tool,normalize(tool.textContent+' '+tool.dataset.tags)]);
  let selected='all';
  function update(){
    const terms=normalize(field.value).split(' ');
    let count=0;
    for(const [tool,text] of entries){
      tool.hidden=(selected!=='all'&&tool.dataset.group!==selected)||!terms.every(term=>text.includes(term));
      if(!tool.hidden)count++;
    }
    for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.filter===selected);
    document.getElementById('total').textContent=count+' of '+tools.length+' tools';
    document.getElementById('empty').hidden=count>0;
    document.getElementById('extra').hidden=selected!=='all'||!!field.value.trim();
  }
  for(const button of buttons)button.onclick=()=>{selected=button.dataset.filter;update()};
  field.oninput=update;
  document.getElementById('clear').onclick=()=>{selected='all';field.value='';update();field.focus()};
  toolbar.hidden=false;
  update();
})();
