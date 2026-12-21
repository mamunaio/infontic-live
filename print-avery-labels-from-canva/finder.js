(() => {
  const root = document.querySelector('#finder');
  const get = selector => root.querySelector(selector);
  const [query, project, shape, size, printer, layout, pack, other] =
    ['query','project','shape','size','printer','layout','pack','other'].map(id => get('#'+id));
  // The accessible downloads table is also the catalogue for the interactive view.
  const catalog = Array.from(document.querySelectorAll('.compare-labels tbody tr'), row => {
    const {name,project,shape,size,cols,rows,maker} = row.dataset;
    const packs = Array.from(row.querySelectorAll('th span'), span => {
      const a = span.querySelector('a');
      return {code:a.textContent, rating:span.textContent.slice(a.textContent.length).trim(), url:a.href};
    });
    return {name,projects:project.split('|'),shape,size,cols,rows,maker,packs,
      id:packs[0].code, count:cols*rows, guide:row.querySelector('th a').pathname,
      files:[...row.querySelectorAll('[download]')]};
  });
  const byCode = new Map(catalog.flatMap(item => item.packs.map(p => [p.code,{item,...p}])));
  const options = (select, values) => {
    for (const v of new Set(values)) select.add(new Option(v,v));
  };
  options(project,catalog.flatMap(x=>x.projects));
  options(shape,catalog.map(x=>x.shape));
  options(size,catalog.map(x=>x.size));
  const description = x => x.code+' · '+x.item.name;
  const dimensions = x => x.id==='5302' ? '3½ × 4 in flat · 3½ × 2 in folded' :
    x.size+(x.shape==='Round'?'':' in');
  function draw(el,x) {
    el.className='paper '+x.shape.toLowerCase().split(' ')[0];
    el.dataset.code=x.id;
    el.style.gridTemplate='repeat('+x.rows+',1fr) / repeat('+x.cols+',1fr)';
    el.replaceChildren(...Array.from({length:x.count},()=>document.createElement('i')));
  }
  function link(text,url) {
    const a=document.createElement('a');
    a.textContent=text; a.href=url;
    return a;
  }
  function compare() {
    const duo=get('#duo'), a=byCode.get(pack.value), b=byCode.get(other.value);
    duo.replaceChildren(); duo.hidden=!b;
    if(b) {
      for(const entry of [a,b]) {
        const x=entry.item, card=document.createElement('div'), sheet=document.createElement('div');
        draw(sheet,x); sheet.setAttribute('aria-hidden','true');
        card.append(link('Avery '+entry.code,entry.url),sheet);
        for(const line of [x.name, dimensions(x),x.cols+' × '+x.rows+' · '+x.count+' per sheet',entry.rating]) {
          const label=document.createElement('div'); label.textContent=line;card.append(label);
        }
        duo.append(card);
      }
      const note=document.createElement('p');
      note.textContent=a.item===b.item?'Shared file. Match your printer to the specific pack.':
        'Use each pack’s own template. Check the cut lines even when the dimensions match.';
      duo.append(note);
    }
    const url=new URL(location.pathname,location.origin);
    url.searchParams.set('avery',a.code);
    if(b) url.searchParams.set('compare',b.code);
    url.hash='templates';
    get('#permalink').href=url.href;
    get('#notice').textContent='';
  }
  function show() {
    const {item:x,code,rating,url}=byCode.get(pack.value);
    draw(get('.paper'),x);
    get('.caption').textContent=x.cols+' across × '+x.rows+' down';
    get('.selection h3').textContent='Avery '+code+' · '+x.name;
    get('.spec').textContent=dimensions(x)+' · '+x.count+' per US Letter sheet';
    get('#stock').replaceChildren(rating+' · ',link('Verify pack '+code+' on Avery',url));
    const links=get('.actions');
    links.replaceChildren(...x.files.map(a=>a.cloneNode(true)));
    links.firstChild.className='button';
    links.firstChild.textContent='Download Canva PPTX';
    links.children[2].textContent='Alignment test PDF';
    if(x.maker) links.append(link('Open label maker →',x.guide+'#'+x.maker));
    links.append(link('Template guide',x.guide));
    if(x.id==='5160') links.append(link('8160 inkjet guide',x.guide+'#avery-8160'),
      link('18660 clear labels','/print-avery-18660-clear-labels-from-canva/'));
    const previous=other.value;
    other.options.length=1;
    for(const entry of byCode.values()) if(entry.code!==code) other.add(new Option(description(entry),entry.code));
    if(previous!==code) other.value=previous;
    compare();
  }
  let hits=[];
  function choose(preferred) {
    const hit=hits.find(h=>h.item.id===layout.value);
    pack.replaceChildren(...hit.packs.map(p=>new Option(p.code+' · '+p.rating,p.code)));
    if(hit.packs.some(p=>p.code===preferred)) pack.value=preferred;
    show();
  }
  function filter() {
    const raw=query.value.toLowerCase().replace(/\bavery/gi,'').replace(/\b(labels?|templates?|canva|for|and|or)\b/g,' ');
    const codes=[...new Set(raw.match(/\d+/g)||[])];
    const words=(raw.match(/[a-z]+/g)||[]).map(w=>w.replace(/s$/,''));
    const matches=catalog.map(item=>{
      const text=[item.name,item.shape,...item.projects].join(' ').toLowerCase();
      return {item,packs:item.packs.filter(p=>(!codes.length||codes.some(c=>p.code.startsWith(c)))&&
        words.every(w=>(text+' '+p.rating.toLowerCase()).includes(w)))};
    }).filter(h=>h.packs.length);
    hits=matches.filter(({item:x})=>(!project.value||x.projects.includes(project.value))&&
      (!shape.value||x.shape===shape.value)&&(!size.value||x.size===size.value))
      .map(h=>({...h,packs:h.packs.filter(p=>p.rating.includes(printer.value))})).filter(h=>h.packs.length);
    const previous=pack.value;
    layout.replaceChildren(...hits.map(({item:x,packs})=>new Option(packs.map(p=>p.code).join(' / ')+' · '+x.name+' ('+x.count+')',x.id)));
    get('#matches').hidden=!hits.length;get('#missing').hidden=!!hits.length;
    const valid=codes.filter(c=>hits.some(h=>h.packs.some(p=>p.code===c)));
    const missing=codes.filter(c=>!hits.some(h=>h.packs.some(p=>p.code.startsWith(c))));
    get('[role=status]').textContent=hits.length?hits.length+' matching layout'+(hits.length===1?'':'s')+
      (missing.length?' · No match with these filters for '+missing.join(', '):''):'No matching layout';
    if(!hits.length) {
      get('#reason').textContent=matches.length?'The filters conflict. Clear them to see matches for your search.':
        'Check the number on the pack or try a project such as shipping.';
      get('#relax').hidden=!matches.length;
      return;
    }
    const selected=valid[0]||previous;
    if(hits.some(h=>h.packs.some(p=>p.code===selected))) layout.value=byCode.get(selected).item.id;
    choose(selected);
    if(valid.length===2) {other.value=valid[1];compare();}
  }
  function clearFilters() {
    for(const el of [shape,size,printer,project]) el.value='';
    filter();
  }
  query.oninput=()=>{other.value="";filter();};
  for(const el of [project,shape,size,printer]) el.onchange=filter;
  layout.onchange=()=>choose();
  pack.onchange=show; other.onchange=compare;
  get('#relax').onclick=()=>{clearFilters();layout.focus();};
  get('#reset').onclick=()=>{
    query.value=other.value=pack.value='';clearFilters();query.focus();
    if(new URLSearchParams(location.search).has('avery')) history.replaceState(null,'',location.pathname+'#templates');
  };
  get('#copy').onclick=async()=>{
    const href=get('#permalink').href;
    try {await navigator.clipboard.writeText(href);get('#notice').textContent='Copied';}
    catch {get('#notice').textContent='Copy this link: '+href;}
  };
  const dialog=get('dialog');
  get('#zoom').onclick=()=>{
    const x=byCode.get(pack.value).item;
    get('#zoomtitle').textContent='Avery '+pack.value+' · '+x.count+' per sheet';
    draw(get('#large'),x);dialog.showModal();
  };
  get('#close').onclick=()=>dialog.close();
  const params=new URLSearchParams(location.search), first=params.get('avery'), second=params.get('compare');
  filter();
  if(byCode.has(first)){
    layout.value=byCode.get(first).item.id;choose(first);
    if(byCode.has(second)&&first!==second){other.value=second;compare();}
  }
  root.hidden=false;
})();
