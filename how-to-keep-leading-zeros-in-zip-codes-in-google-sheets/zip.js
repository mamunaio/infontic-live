(() => {
  const byId = id => document.getElementById(id);
  const input = byId('raw'), output = byId('result'), rows = byId('rows');
  const status = byId('status'), copy = byId('copy');
  const sample = input.defaultValue;
  let list = [];
  function refresh() {
    const missing = list.filter(row => !row.value).length;
    copy.disabled = !list.length || missing > 0;
    output.value = copy.disabled ? '' : list.map(row => row.value).join('\n');
    status.textContent = !list.length ? 'Paste a ZIP column to begin.' : missing ?
      missing + ' of ' + list.length + ' need review. Check the highlighted rows before copying.' :
      list.length + (list.length === 1 ? ' ZIP ready' : ' ZIPs ready') + ' in the original order.';
    byId('message').textContent = '';
  }
  function render() {
    rows.replaceChildren();
    list = [];
    refresh();
    if (!input.value) return;
    const lines = input.value.replace(/\n$/, '').split('\n');
    if (lines.length > 500) {
      status.textContent = 'Paste up to 500 rows at a time.';
      return;
    }
    const fragment = document.createDocumentFragment();
    lines.forEach((line, index) => {
      const v = line.trim();
      const valid = !line.includes('\t') && /^\d{5}(-\d{4})?$/.test(v);
      const entry = {value: valid ? v : ''};
      list.push(entry);
      const tr = document.createElement('tr');
      for (const part of [index+1, v.length>16 ? v.slice(0,16)+'…' : v || '(blank)']) {
        const cell = tr.insertCell();
        cell.textContent = part;
      }
      const action = tr.insertCell();
      tr.classList.toggle('review', !valid);
      if (valid) action.textContent = 'Keep';
      else if (line.includes('\t')) action.textContent = 'Paste only one column.';
      else if (/^\d{1,4}$|^\d{9}$/.test(v)) {
        const proposal = v.length === 9 ? v.slice(0,5)+'-'+v.slice(5) : v.padStart(5,'0');
        const label = document.createElement('label');
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.setAttribute('aria-label','Row '+(index+1)+': confirm '+proposal);
        box.onchange = () => {
          entry.value = box.checked ? proposal : '';
          tr.classList.toggle('review', !box.checked);
          refresh();
        };
        label.append(box, ' Use '+proposal);
        action.append(label);
      } else action.textContent = !v ? 'Fill this row.' : /^zip( code)?$/i.test(v) ? 'Remove header.' : 'Check source.';
      fragment.append(tr);
    });
    rows.append(fragment);
    refresh();
  }
  input.oninput = render;
  byId('sample').onclick = () => { input.value = sample; render(); };
  byId('clear').onclick = () => { input.value = ''; render(); input.focus(); };
  copy.onclick = async () => {
    const value = output.value;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      if (value === output.value) byId('message').textContent = 'Copied. Paste into a Plain text column starting at the first data row.';
    } catch {
      output.focus(); output.select();
      byId('message').textContent = 'Copy the selected text with Ctrl+C or ⌘C.';
    }
  };
  render();
})();
