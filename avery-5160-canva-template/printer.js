(() => {
  const el = id => document.getElementById(id);
  const machine = el('machine'), stock = el('stock-code');
  const names = {'5160':'laser', '8160':'inkjet'};
  const symptom = el('symptom'), proof = el('proof');
  const mismatch = () => machine.value && stock.value && machine.value !== stock.value;
  const advice = {
    wet: {
      yes:'Check that the media selection matches the plain paper and run a printer test page. If ink still transfers after drying, follow the model’s ink and maintenance checks before using more stock.',
      no:'Confirm the printable face of the 8160 sheet. Check the supported label media setting, feed one fresh sheet and let it dry flat. If only the logo stays wet, compare with a smaller, lighter logo on the next proof.'
    },
    streak: {
      yes:'Run the printer’s built-in test. If the same track repeats, follow the manual for roller cleaning or printhead maintenance. Check another plain sheet before resuming.',
      no:'Inspect the sheet for curl or lifted edges. Use a fresh, flat sheet in the supported tray, one at a time. Check the media setting and stop if the printhead touches the stock.'
    },
    blur: {
      yes:'Zoom in on the PDF. If the logo is fuzzy there, replace the low-resolution artwork and export PDF Print again. If the file is crisp, use the printer’s quality check on plain paper.',
      no:'Check the coated face and media setting. Compare plain black text with a dense color logo on a single fresh sheet. If only the color edges spread, simplify the artwork and allow it to dry.'
    }
  };
  function diagnose() {
    let text;
    if (mismatch()) text='Stop before printing. This pack does not match the printer. Check the selector above and switch to the correct stock first.';
    else if (symptom.value==='shift') text='Check alignment first. Compare the four corners of a 100% Letter proof with the test grid. Increasing drift suggests scaling. A uniform offset suggests feed or position.';
    else if ((stock.value || machine.value)==='5160') text='5160 uses toner. Check the laser printer’s supported label setting and feed path. If toner rubs off or streaks persist, run a plain-paper test and follow the printer maker’s toner troubleshooting steps.';
    else {
      const prefix = stock.value || machine.value ? '' : 'For an inkjet, confirm 8160 stock first. ';
      text=prefix+(advice[symptom.value][proof.value] || 'Print the same PDF on plain paper using the correct plain-paper setting. Let it dry. Compare the same address, then select Yes or No above.');
    }
    el('diagnosis').textContent=text;
  }
  function update() {
    const code=stock.value || machine.value;
    const warning=!!mismatch();
    const note=el('match-note');
    note.classList.toggle('warning',warning);
    note.textContent=warning ? 'Do not load '+stock.value+' in this printer. Choose '+machine.value+' stock or switch to a '+names[stock.value]+' printer. The Canva file stays the same.'
      : !code ? 'Look for ink tanks or a toner cartridge, or check the printer model in its manual.'
      : (machine.value && stock.value ? 'Match confirmed. ' : '')+'Use Avery '+code+' with '+(code==='5160'?'a laser':'an inkjet')+' printer. One US Letter page holds 30 addresses.';
    document.querySelectorAll('.pack-art [data-code]').forEach(card=>card.classList.toggle('chosen',!warning && card.dataset.code===code));
    el('pack-result').hidden=!code || warning;
    el('pack-feedback').textContent='';
    if(code && !warning){
      el('get-pack').textContent='Download '+code+' Canva PPTX';
      el('stock-help').href=code==='8160'?'#inkjet-settings':'#print';
      const url=new URL(location.pathname,location.origin);
      url.searchParams.set('avery',code);url.hash='printer-selector';
      el('pack-url').href=url.href;
      el('pack-url').textContent='Avery '+code+' template link';
    }
    diagnose();
  }
  machine.onchange=stock.onchange=update;
  symptom.onchange=proof.onchange=diagnose;
  el('ink-reset').onclick=()=>{symptom.selectedIndex=proof.selectedIndex=0;diagnose();};
  el('pack-copy').onclick=async()=>{
    const href=el('pack-url').href;
    try{await navigator.clipboard.writeText(href);el('pack-feedback').textContent='Copied';}
    catch{el('pack-feedback').textContent='Copy this URL: '+href;}
  };
  const initial=new URLSearchParams(location.search).get('avery');
  if(['5160','8160'].includes(initial))stock.value=initial;
  else if(location.hash==='#avery-8160')stock.value='8160';
  update();
  el('pack-ui').hidden=el('ink-ui').hidden=false;
})();
