(() => {
  'use strict';
  const root = document.getElementById('helper');
  const picks = [...root.querySelectorAll('[data-pick]')];
  if (picks.length) {
    function show(active) {
      picks.forEach(button => {
        const selected = button === active;
        button.setAttribute('aria-pressed', String(selected));
        document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
      });
    }
    picks.forEach(button => button.onclick = () => show(button));
    show(picks[0]);
    root.querySelector('.picks').hidden = false;
    return;
  }

  const $ = id => root.querySelector('#'+id);
  const fields = ['device','medium','cut','use'].map($);
  const examples = [...root.querySelectorAll('[data-example]')];
  function link(id, url, text) {
    $(id).href = '/'+url;
    $(id).textContent = text+' →';
  }
  const tips = {
    'ink paper hand dry': 'Try six 1 inch squares for a planner. Measure one printed square before cutting, then check that it fits inside a day box.',
    'laser film machine damp': 'Try a 2 inch circle on a bottle. Apply one to the straight part of the bottle and check the edges after a cold refill.',
    'ink film hand outside': 'Try a 3 × 2 inch decal. Round the corners and compare a weather-exposed copy with a spare kept indoors.'
  };
  function plan() {
    const values = fields.map(field => field.value);
    const [device, medium, cut, use] = values;
    examples.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.example === values.join(' '))));
    const tip = tips[values.join(' ')];
    $('project-tip').hidden = !tip;
    $('project-tip').textContent = tip || '';
    const outdoor = use === 'outside';
    const wet = use !== 'dry';
    const change = wet && medium === 'paper';
    const film = wet || medium === 'film';
    const printer = device === 'laser' ? 'laser' : 'inkjet';
    $('verdict').textContent = change ? 'Change stock before printing' : medium === 'unsure' ? 'Suggested stock' : 'Check the pack';
    $('material').textContent = (outdoor ? 'Outdoor-rated film' : film ? 'Printable film' : 'Sticker paper')+' for '+printer+' printers';
    const deviceNote = printer === 'laser' ? 'Use only stock rated for your laser printer and its fuser heat.' : 'Choose an inkjet coating and let the print dry as directed before handling.';
    const test = outdoor ? 'Check the ink, adhesive and any overlay for UV and rain exposure. Test a spare outdoors for color loss and lifting.' :
      wet ? 'Check the adhesive and print for water resistance. Try a damp rub on a spare after curing. A splash test cannot establish dishwasher suitability.' :
      film ? 'Test adhesion and rub a dry cloth over the print to check for smearing.' : 'Use a plain-paper proof to check size before printing a sheet.';
    $('stock-note').textContent = (change ? 'Ordinary paper can absorb water at the edges. ' : '')+deviceNote+' '+test;
    if (wet) link('stock-link','how-to-make-waterproof-stickers-at-home/#work','Check material compatibility');
    else link('stock-link','how-to-print-stickers-on-sticker-paper/#work','Find paper settings');
    if (cut === 'pre') {
      $('cut-title').textContent = 'Match the pre-cut grid';
      $('cut-note').textContent = 'Match the product number and sheet size. Hold a plain-paper test behind the stock and check the first and last rows at 100% scale.';
      link('cut-link','templates/','Browse templates');
    } else if (cut === 'machine') {
      $('cut-title').textContent = 'Test one contour';
      $('cut-note').textContent = 'Create the outline, then add registration marks in your cutter software. Check that the sensor reads the surface and test the depth on a corner.'+(wet ? ' Include any compatible overlay in the test.' : '');
      link('cut-link','how-to-make-die-cut-stickers-at-home/#work','Create an outline');
    } else {
      $('cut-title').textContent = 'Leave a trimming gap';
      $('cut-note').textContent = 'Arrange copies with space between them. Try one cut along a guide before trimming a whole row.'+(wet ? ' Apply any required overlay after printing and drying, before cutting.' : '');
      link('cut-link','how-to-print-stickers-without-a-cricut/#work','Make cutting guides');
    }
  }
  examples.forEach(button => button.onclick = () => {
    const values = button.dataset.example.split(' ');
    fields.forEach((field,i) => field.value = values[i]);
    plan();
  });
  fields.forEach(field => field.onchange = plan);
  window.addEventListener('pageshow',plan);
  plan();
  root.hidden = document.querySelector('a[href="#helper"]').hidden = false;
})();
