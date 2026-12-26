(() => {
  const box = document.querySelector('#practice .practice-cells');
  if (!box) return;
  const cells = box.querySelector('textarea');
  const button = box.querySelector('button');
  const status = box.querySelector('[role="status"]');
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(cells.value);
      status.textContent = 'Copied. Paste into the tool above.';
    } catch {
      cells.focus();
      cells.select();
      status.textContent = 'Sample selected. Use Copy on your device.';
    }
  });
})();
