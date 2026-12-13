(() => {
  const tool = document.querySelector('.ra-tool');
  const fields = [...tool.querySelectorAll('input')];
  const lines = [...document.querySelectorAll('#ra-copy text')];
  const status = document.querySelector('#ra-status');
  const sheet = document.querySelector('#sheet-preview svg');
  const svg = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  // US Letter in points. The label pitch is 2.05 inches across and 0.5 inch down.
  for (let row = 0; row < 20; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 21.6 + col * 147.6;
      const y = 36 + row * 36;
      sheet.append(svg('rect', {x, y, width:126, height:36, fill:'none', stroke:'#a2b1a7', 'stroke-width':0.55}),
                   svg('use', {x, y, href:'#ra-copy'}));
    }
  }
  function render() {
    const errors = [];
    fields.forEach((field, i) => {
      lines[i].textContent = field.value.trim();
    });
    lines.forEach((line, i) => {
      const over = line.getComputedTextLength() > 114;
      fields[i].setAttribute('aria-invalid', String(over));
      line.setAttribute('fill', over ? '#932e16' : '#182820');
      if (over) errors.push(fields[i].labels[0].textContent);
    });
    status.classList.toggle('warn', errors.length > 0);
    status.textContent = errors.length ? 'Text overflow. Shorten the following before printing: ' + errors.join(' / ') + '.'
      : lines.some(line => line.textContent) ? 'All entered lines fit the preview width.' : 'Enter an address to check the fit.';
  }
  tool.hidden = false;
  sheet.parentElement.hidden = false;
  tool.addEventListener('input', render);
  for (const action of ['sample','clear']) {
    document.getElementById('ra-' + action).onclick = () => {
      fields.forEach(field => field.value = action === 'sample' ? field.defaultValue : '');
      render();
      fields[0].focus();
    };
  }
  window.addEventListener('pageshow', render);
  render();
})();
