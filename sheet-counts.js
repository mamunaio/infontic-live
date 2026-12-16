document.querySelectorAll('[data-counts]').forEach(panel => {
  const input = panel.querySelector('input');
  const rows = panel.querySelectorAll('tbody tr');
  const sizes = panel.dataset.counts.split(',').map(Number);
  const status = panel.querySelector('[role=status]');
  function update() {
    const n = input.valueAsNumber;
    const valid = Number.isInteger(n) && input.validity.valid;
    input.setAttribute('aria-invalid', String(!valid));
    const results = [];
    sizes.forEach((size, i) => {
      const sheets = Math.ceil(n / size);
      const cells = rows[i].cells;
      cells[1].textContent = valid ? sheets : '—';
      cells[2].textContent = valid ? sheets * size - n : '—';
      results.push(cells[0].textContent + ' takes ' + sheets + (sheets === 1 ? ' sheet' : ' sheets'));
    });
    status.textContent = valid ? results.join('. ') + '. Start at position 1 on fresh sheets.' : 'Enter a whole number from 1 to 99,999.';
  }
  input.addEventListener('input', update);
  update();
});
