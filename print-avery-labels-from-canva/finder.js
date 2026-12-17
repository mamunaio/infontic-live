(() => {
  const root = document.querySelector('#finder');
  const get = selector => root.querySelector(selector);
  const input = get('input'), shape = get('#shape'), size = get('#size'), layout = get('#layout');
  // Package numbers, use, dimensions, columns, rows, optional maker anchor.
  const catalog = [
    ['5160 8160 5260 18660','Address','2⅝ × 1',3,10,'bulk-maker'],
    ['5161 8161','Wide address','4 × 1',2,10,'address-preview'],
    ['5162 8162','Tall address','4 × 1⅓',2,7,'bulk-maker'],
    ['5167 8167','Return address','1¾ × ½',4,20,'address-preview'],
    ['5195','Return address','1¾ × ≈⅔',4,15,'bulk-maker'],
    ['5163 8163','Shipping','4 × 2',2,5,'shipping-preview'],
    ['5164','Shipping & product','4 × 3⅓',2,3,'bulk-maker'],
    ['5168','Large shipping','3½ × 5',2,2],
    ['5126','Half sheet','8½ × 5½',1,2],
    ['5302','Tent cards','3½ × 4 flat',2,2],
    ['5395','Name badge','3⅜ × 2⅓',2,4,'badge-maker'],
    ['5266','Striped file folder','3 7⁄16 × ⅔',2,15],
    ['5366','File folder','3 7⁄16 × ⅔',2,15],
    ['22806','Square product','2 × 2',3,4],
    ['22807','Round product','2″ diameter',3,4,'round-designer'],
    ['5294','Round sticker','2½″ diameter',3,4],
    ['22830','Round edge-to-edge','2½″ diameter',3,3]
  ].map(([numbers,name,dimensions,cols,rows,maker]) => {
    const codes = numbers.split(' ');
    const kind = numbers === '5302' ? 'Tent card' : dimensions.includes('diameter') ? 'Round' : dimensions === '2 × 2' ? 'Square' : 'Rectangle';
    return {codes,id:codes[0],name,dimensions,cols,rows,maker,kind};
  });
  for (const kind of new Set(catalog.map(x => x.kind))) shape.add(new Option(kind,kind));
  function sizes() {
    const old = size.value;
    size.options.length = 1;
    const choices = catalog.filter(x => !shape.value || shape.value === x.kind);
    for (const dim of new Set(choices.map(x => x.dimensions))) size.add(new Option(dim,dim));
    size.value = choices.some(x => x.dimensions === old) ? old : '';
  }
  function show() {
    const {id,codes,name,dimensions,cols,rows,maker,kind} = catalog.find(x => x.id === layout.value);
    const key = id === '5163' ? '5163-8163' : id;
    const guide = '/avery-' + key + '-canva-template/';
    const stem = '/downloads/avery-' + (id === '5160' ? 'address-labels' : key);
    const pdf = {'5160':'fillable','5366':'color-coded-folder-labels','22807':'pantry-product-labels'}[id] || 'print';
    const sheet = get('.paper');
    sheet.dataset.code = id;
    sheet.classList.toggle('square',kind === 'Square');
    sheet.classList.toggle('round',kind === 'Round');
    sheet.style.gridTemplate = 'repeat(' + rows + ',1fr) / repeat(' + cols + ',1fr)';
    sheet.replaceChildren(...Array.from({length:cols*rows}, () => document.createElement('i')));
    get('.caption').textContent = id === '5302' ? 'Fold each card in half' : cols + ' across × ' + rows + ' down';
    get('h3').textContent = name + ' · ' + codes.join(' / ');
    get('.spec').textContent = id === '5302' ? '3½ × 2 in folded · 4 per sheet' : dimensions + (kind === 'Round' ? '' : ' in') + ' · ' + cols*rows + ' per US Letter sheet';
    const links = get('.actions');
    links.replaceChildren();
    function link(text,url,download=false) {
      const a = document.createElement('a');
      a.href = url;
      a.textContent = text;
      if (download) a.download = '';
      links.append(a);
      return a;
    }
    link('Download Canva PPTX',stem+'-canva.pptx',true).className = 'button';
    link(['5160','5161','5162','5163','5167'].includes(id) ? 'Fillable PDF' : 'Sample PDF',stem+'-'+pdf+'.pdf',true);
    link('Alignment test PDF',stem+'-alignment.pdf',true);
    if (maker) link('Open label maker →',guide+'#'+maker);
    link('Template guide',guide);
    if (id === '5160') link('8160 inkjet guide',guide+'#avery-8160');
    if (id === '5160') link('18660 clear labels','/print-avery-18660-clear-labels-from-canva/');
  }
  function filter() {
    const query = input.value.trim().replace(/^avery\s*/i,'').replace(/^#\s*/,'');
    const hits = catalog.filter(x => x.codes.some(code => code.startsWith(query)) &&
      (!shape.value || x.kind === shape.value) && (!size.value || x.dimensions === size.value));
    const previous = layout.value;
    layout.replaceChildren();
    for (const x of hits) layout.add(new Option(x.codes.join(' / ') + ' · ' + x.name + ' (' + x.cols*x.rows + ')',x.id));
    if (hits.some(x => x.id === previous)) layout.value = previous;
    get('#matches').hidden = !hits.length;
    get('#missing').hidden = !!hits.length;
    get('[role=status]').textContent = hits.length === 0 ? 'No matching layout' :
      hits.length === 1 ? '1 matching layout' : hits.length + ' layouts · Choose one to preview';
    if (hits.length) show();
  }
  input.oninput = filter;
  shape.onchange = () => { sizes(); filter(); };
  size.onchange = filter;
  layout.onchange = show;
  get('button').onclick = () => {
    input.value = shape.value = size.value = layout.value = '';
    sizes(); filter(); input.focus();
  };
  sizes(); filter();
  root.hidden = false;
})();
