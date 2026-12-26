(() => {
  const $ = id => document.getElementById(id);
  const fields = ['number','size','printer','kind'].map($);
  const cards = [...document.querySelectorAll('.tpl')];
  const dialog = $('proof');
  for (const card of cards) {
    const button = card.querySelector('button');
    button.hidden = false;
    button.onclick = () => {
      $('sheet-title').textContent = card.querySelector('h3').textContent;
      dialog.querySelector('p').textContent = card.querySelector('p').textContent +
        ' · US Letter · Page 1 of ' + card.dataset.pages;
      dialog.querySelector('img').src = button.querySelector('img').src;
      dialog.querySelector('a').href = card.querySelector('.files a:nth-child(2)').href;
      dialog.showModal();
    };
  }
  function update() {
    const [query,size,printer,kind] = fields.map(el => el.value);
    const terms = query.toLowerCase().replace(/avery\s*#?/g,'').trim().split(/\s+/);
    let count = 0;
    for (const card of cards) {
      const packs = [...card.querySelectorAll('[data-pack]')];
      const words = card.querySelector('small').textContent.toLowerCase();
      const matches = packs.some(p => (!printer || p.textContent.includes(printer)) &&
        terms.every(t => words.includes(t) || p.dataset.pack.includes(t)));
      card.hidden = !matches || (!!size && size !== card.dataset.size) || !card.textContent.includes(kind);
      if (!card.hidden) count++;
    }
    document.querySelectorAll('.catalog-section').forEach(s => {
      s.hidden = !s.querySelector('.tpl:not([hidden])');
      document.querySelector('.catalog-nav a[href="#'+s.id+'"]').hidden = s.hidden;
    });
    document.querySelector('.catalog-nav').hidden = !count;
    $('results').textContent = count ? count+' of '+cards.length+' templates' : 'No matches. Try another size or printer.';
  }
  fields.forEach(el => el.addEventListener(el === fields[0] ? 'input' : 'change',update));
  $('reset').onclick = () => { fields.forEach(el => el.value = ''); update(); fields[0].focus(); };
  $('filters').hidden = false;
  window.addEventListener('pageshow',update);
  update();
})();
