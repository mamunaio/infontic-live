(() => {
  const el = id => document.getElementById(id);
  const rows = el('rows');
  let saved, data;
  function add(name='', price=0, pack=1, perOrder=false) {
    const row = document.createElement('fieldset');
    row.innerHTML = '<legend>Supply</legend><div class="supply"><label>Name<input maxlength="50" required pattern=".*\\S.*"></label><button type="button">Remove</button></div><div class="fields"><label>Pack price<input type="number" min="0" step="any" required></label><label>Pack units<input type="number" min="0.000001" step="any" required></label><label>Units used<input type="number" min="0" step="any" value="1" required></label><label>Use per<select><option>Product</option><option>Order</option></select></label></div><output></output>';
    const inputs = row.querySelectorAll('input');
    inputs[0].value = name;
    inputs[1].value = price;
    inputs[2].value = pack;
    row.querySelector('select').selectedIndex = Number(perOrder);
    row.querySelector('button').onclick = () => { row.remove(); render(); el('add').focus(); };
    rows.append(row);
    return inputs[0];
  }
  function reset() {
    rows.replaceChildren();
    saved = null;
    el('currency').selectedIndex = 0;
    document.querySelectorAll('#inputs input').forEach(i => i.value = i.defaultValue);
    add('Paper sleeve',20,100);
    add('Seal',10,200);
    add('Mailer',40,50,true);
    add('Thank you card',10,100,true);
    render();
  }
  function render() {
    const currency = el('currency').value;
    const money = n => Number(n.toPrecision(14)).toLocaleString('en-US',{style:'currency',currency,maximumFractionDigits:n && Math.abs(n)<0.01?6:2});
    const val = id => el(id).valueAsNumber;
    const units = val('units'), volume = val('orders');
    const result = el('result');
    const inputs = [...document.querySelectorAll('#inputs input')];
    inputs.forEach(i => {
      if(i.type==='number' && !i.max) i.max=10000000;
      i.setAttribute('aria-invalid',!i.validity.valid);
    });
    el('save').disabled = el('csv').disabled = true;
    rows.querySelectorAll('output').forEach(o => o.textContent='');
    if (!rows.children.length || inputs.some(i=>!i.validity.valid)) {
      el('quick').textContent='Check inputs below';
      result.textContent = rows.children.length ? 'Check the highlighted fields. Enter a name, positive pack size and whole product and order counts. Waste must be 0–99%. Other amounts must be 0–10,000,000.' : 'Add a supply to start.';
      return;
    }
    let materials=0;
    const lines = [...rows.children].map(row => {
      const [name,price,pack,qty] = [...row.querySelectorAll('input')].map(i=>i.value);
      const per = row.querySelector('select').value;
      const cost = price / pack * qty * (per==='Product'?units:1);
      materials += cost;
      row.querySelector('output').textContent = money(cost)+' per order before waste';
      return [name,price,pack,qty,per,cost];
    });
    const waste = materials*val('waste')/(100-val('waste'));
    const labor = val('minutes')*val('rate')/60;
    const order = materials+waste+labor;
    const each = order/units;
    el('quick').textContent = money(each)+' each · View breakdown ↓';
    const parts = [['Supplies',materials],['Waste allowance',waste],['Packing time',labor]];
    const totals = [...parts,['Per order',order],['Per product',each],['Monthly total',order*volume]];
    const line = ([label,n]) => '<div class="line"><span>'+label+'</span><strong>'+money(n)+'</strong></div>';
    result.innerHTML = '<small>PACKAGING COST PER PRODUCT</small><div class="amount">'+money(each)+'</div><p>'+money(order)+' per order of '+units+'</p><div class="strip">'+parts.map(([,n])=>'<i style="width:'+(order?n/order*100:0)+'%"></i>').join('')+'</div>'+parts.map(line).join('')+'<hr>'+line(['Monthly total',order*volume])+'<small>'+volume+' orders · '+volume*units+' products</small>';
    if (saved) {
      const diff = each-saved.each;
      const change = Math.abs(diff)<1e-9?'Same cost per product':money(Math.abs(diff))+(diff<0?' less':' more')+' per product';
      result.innerHTML += '<div class="compare">Saved · '+money(saved.each)+' each ('+saved.units+' per order)<br><b>'+change+'</b></div>';
    }
    data = [['Currency',currency],['Products per order',units],['Orders per month',volume],['Waste %',val('waste')],['Minutes per order',val('minutes')],['Hourly rate',val('rate')],[],['Supply','Pack price','Pack units','Units used','Per','Order cost before waste'],...lines,[],...totals];
    if(saved)data.push(['Saved per product',saved.each],['Change per product',each-saved.each]);
    el('save').disabled = el('csv').disabled = false;
    el('save').textContent = saved?'Replace saved estimate':'Save for comparison';
    el('save').onclick = () => { saved={each,units}; render(); };
  }
  el('inputs').oninput = e => { if(e.target.id==='currency') saved=null; render(); };
  el('reset').onclick = reset;
  el('add').onclick = () => { const input=add(); render(); input.focus(); };
  el('csv').onclick = () => {
    const quote = x => {
      if(typeof x==='number')return String(+x.toFixed(8));
      const value = /^[\s]*[=+@-]/.test(x)?"'"+x:x;
      return '"'+value.replaceAll('"','""')+'"';
    };
    const csv = data.map(row=>row.map(quote).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    link.download='packaging-cost.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  reset();
  el('app').hidden=false;
})();
