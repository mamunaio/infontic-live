(() => {
  // Label sizes in PDF points (72 per inch), from the site's US Letter alignment sheets.
  const labels = [
    ['5160','5160 / 8160 / 5260 / 18660 · Address',189,72],
    ['5161','5161 / 8161 · Wide address',288,72],
    ['5162','5162 / 8162 · Tall address',288,96],
    ['5163','5163 / 8163 · Shipping',288,144],
    ['5164','5164 · Shipping & product',288,240],
    ['5167','5167 / 8167 · Return address',126,36],
    ['5168','5168 · Large shipping',252,360],
    ['5195','5195 · Return address',126,47.52],
    ['5126','5126 · Half sheet',612,396],
    ['5266','5266 / 5366 · File folder',247.5,48],
    ['5395','5395 · Name badge',243,168],
    ['22806','22806 · 2-inch square',144,144],
    ['22807','22807 · 2-inch round',144,144,true],
    ['5294','5294 · 2½-inch round',180,180,true],
    ['22830','22830 · 2½-inch round',180,180,true]
  ];
  const MAX_BYTES = 20 * 1024 * 1024, MAX_PIXELS = 40e6, MM = 25.4;
  const $ = id => document.getElementById(id);
  const stock = $('stock'), unit = $('unit'), wIn = $('label-w'), hIn = $('label-h');
  const fit = $('fit'), zoom = $('zoom'), panX = $('pan-x'), panY = $('pan-y');
  let revision = 0, baseline = null;
  let image = null, url = '', name = '', tagDpi = '';

  for (const [id, text] of labels) stock.add(new Option('Avery ' + text, id));
  stock.add(new Option('Custom size', 'custom'));

  const num = (n, d = 2) => String(Number(n.toFixed(d)));
  const inches = () => {
    const item = labels.find(l => l[0] === stock.value);
    if (item) return {w: item[2] / 72, h: item[3] / 72, round: !!item[4]};
    const k = unit.value === 'mm' ? 1 / MM : 1;
    return {w: parseFloat(wIn.value) * k, h: parseFloat(hIn.value) * k, round: false};
  };
  function showSize() {
    const item = labels.find(l => l[0] === stock.value);
    $('custom-size').hidden = !!item;
    if (item) {
      const k = unit.value === 'mm' ? MM : 1;
      wIn.value = num(item[2] / 72 * k, 3); hIn.value = num(item[3] / 72 * k, 3);
    }
  }
  let lastUnit = unit.value;
  unit.onchange = () => {
    if (unit.value === lastUnit) return;
    lastUnit = unit.value;
    const k = unit.value === 'mm' ? MM : 1 / MM;
    for (const f of [wIn, hIn]) if (f.value && isFinite(f.value)) f.value = num(parseFloat(f.value) * k, 8);
    update();
  };

  // Read the DPI tag only to show that it does not change the result.
  function readTag(bytes) {
    const v = new DataView(bytes);
    if (v.getUint32(0) === 0x89504e47) {
      for (let p = 8; p + 12 <= v.byteLength;) {
        const len = v.getUint32(p), type = v.getUint32(p + 4);
        if (type === 0x70485973 && len >= 9 && p + 17 <= v.byteLength)
          return v.getUint8(p + 16) === 1 ? Math.round(v.getUint32(p + 8) * .0254) + ' ppi' : '';
        if (type === 0x49444154) break;
        p += len + 12;
      }
    } else if (v.getUint16(0) === 0xffd8 && v.byteLength > 18 && v.getUint32(6) === 0x4a464946) {
      const units = v.getUint8(13), x = v.getUint16(14);
      return units === 1 ? x + ' ppi' : units === 2 ? Math.round(x * 2.54) + ' ppi' : '';
    }
    return '';
  }
  function kind(bytes) {
    const b = new Uint8Array(bytes.slice(0, 4));
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
    return '';
  }
  function fail(message) {
    if (url) URL.revokeObjectURL(url);
    url = ''; image = null; name = ''; tagDpi = '';
    $('error').textContent = message;
    $('file').value = '';
    update();
  }
  async function load(file) {
    $('error').textContent = '';
    if (!file) return;
    const ticket = ++revision;
    if (file.size === 0) return fail('That file is empty. Choose a PNG or JPG image.');
    if (file.size > MAX_BYTES) return fail('Choose an image under 20 MB. This file is ' + (file.size / 1048576).toFixed(1) + ' MB.');
    let head;
    try { head = await file.slice(0, 65536).arrayBuffer(); } catch { return ticket === revision && fail('This file could not be read.'); }
    if (ticket !== revision) return;
    const type = kind(head);
    if (!type) return fail('Only PNG and JPG files are supported. Save a copy as PNG or JPG, or download the design from Canva in one of those formats.');
    // A download that stopped early can still decode, so look for the end marker.
    let tail;
    try { tail = new Uint8Array(await file.slice(Math.max(0, file.size - 65536)).arrayBuffer()); } catch { return ticket === revision && fail('This file could not be read.'); }
    if (ticket !== revision) return;
    const mark = type === 'png' ? [0x49, 0x45, 0x4e, 0x44] : [0xff, 0xd9];
    let ends = false;
    for (let i = tail.length - mark.length; i >= 0 && !ends; i--) ends = mark.every((m, j) => tail[i + j] === m);
    if (!ends) return fail('This ' + type.toUpperCase() + ' file looks incomplete. Download or export it again, then try once more.');
    const next = new Image(), link = URL.createObjectURL(file);
    next.src = link;
    try { await next.decode(); } catch { URL.revokeObjectURL(link); return ticket === revision && fail('This image could not be opened. It may be damaged or only partly downloaded.'); }
    if (ticket !== revision) { URL.revokeObjectURL(link); return; }
    if (next.naturalWidth * next.naturalHeight > MAX_PIXELS) { URL.revokeObjectURL(link); return fail('Use an image under 40 megapixels.'); }
    if (url) URL.revokeObjectURL(url);
    baseline = null; url = link; image = next; name = file.name; tagDpi = readTag(head);
    resetCrop(); update();
  }
  function sample(id = 'round') {
    const ticket = ++revision;
    const [w,h,title,line] = ({
      '5160':[394,150,'Morgan Chen','14 Elm St  ·  Portland, ME 04101'],
      '5163':[1080,1080,'Grove Market','SHIP TO   /   STUDIO 07'],
      '22807':[1000,400,'Grove','M A R M A L A D E']
    })[id] || [400,400];
    // A deliberately small 400 × 400 pixel label made in this browser.
    const c = document.createElement('canvas'); c.width = c.height = 400;
    const g = c.getContext('2d');
    g.fillStyle = '#f6e7b8'; g.fillRect(0, 0, 400, 400);
    g.fillStyle = '#214d39'; g.beginPath(); g.arc(200, 200, 182, 0, 7); g.fill();
    g.fillStyle = '#fbf6e6'; g.beginPath(); g.arc(200, 200, 168, 0, 7); g.fill();
    g.fillStyle = '#d6a12c'; g.beginPath(); g.arc(200, 128, 40, 0, 7); g.fill();
    g.fillStyle = '#3f7a4f'; g.beginPath(); g.ellipse(232, 88, 22, 10, -.6, 0, 7); g.fill();
    g.textAlign = 'center'; g.fillStyle = '#182820';
    g.font = '600 15px system-ui,sans-serif'; g.fillText('GROVE  07', 200, 205);
    g.font = 'italic 44px Georgia,serif'; g.fillText('Lemon', 200, 250);
    g.font = '600 19px system-ui,sans-serif'; g.fillText('MARMALADE', 200, 280);
    g.font = '11px system-ui,sans-serif'; g.fillText('Net wt 8 oz · Batch 2611', 200, 312);
    if (title) {
      c.width=w; c.height=h;
      g.fillStyle='#fff4d6'; g.fillRect(0,0,w,h);
      g.fillStyle='#214d39'; g.textAlign='center';
      g.font='bold '+Math.round(w*.105)+'px Georgia'; g.fillText(title,w/2,h/2,w*.94);
      g.font=Math.round(w*.047)+'px Arial'; g.fillText(line,w/2,h/2+w*.08,w*.94);
      g.strokeStyle='#bb772b'; g.lineWidth=w*.01; g.strokeRect(w*.022,w*.022,w*.956,h-w*.044);
    }
    const next = new Image();
    next.onload = () => {
      if (ticket !== revision) return;
      if (url) URL.revokeObjectURL(url);
      url = ''; image = next; name = 'Sample label'; tagDpi = ''; baseline = null;
      $('error').textContent = ''; $('file').value = '';
      stock.value = id === 'round' ? '22807' : id;
      fit.value = id === '22807' ? 'contain' : 'cover';
      resetCrop(); if (id === '22806') zoom.value = 150;
      showSize(); update();
    };
    next.src = c.toDataURL('image/png');
  }
  function resetCrop() { zoom.value = 100; panX.value = panY.value = 0; }

  // Place the image on the label. Returns inches per source pixel and the image box on the label.
  function place(L) {
    const iw = image.naturalWidth, ih = image.naturalHeight;
    const base = (fit.value === 'cover' ? Math.max : Math.min)(L.w / iw, L.h / ih);
    const s = base * zoom.value / 100, pw = iw * s, ph = ih * s;
    const x = (L.w - pw) / 2 + panX.value / 100 * Math.abs(L.w - pw) / 2;
    const y = (L.h - ph) / 2 + panY.value / 100 * Math.abs(L.h - ph) / 2;
    return {s, pw, ph, x, y, iw, ih};
  }
  const levels = [
    [300, 'good', 'Meets the 300 PPI target', 'The image supplies enough pixels for this printed size. Sharpness still depends on the source image, printer, paper and print settings.'],
    [200, 'fair', 'Usable, below 300 PPI', 'Photos and bold shapes often look acceptable. Small text, thin lines and sharp logo edges may look softer than they do on screen.'],
    [150, 'low', 'Low resolution', 'This is the bottom of the 150–300 PPI range Avery describes. Expect visible softness in fine detail. Use a larger export or print the image smaller.'],
    [0, 'poor', 'Too low for sharp printing', 'Edges will probably look soft or blocky at this size. Replace the image with a larger original or a vector version of the artwork.']
  ];
  function update() {
    const L = inches(), mm = unit.value === 'mm';
    for (const input of [wIn,hIn]) {
      input.min = mm ? '2.54' : '0.1';
      input.max = mm ? '508' : '20';
    }
    const ok = stock.value !== 'custom' || [wIn,hIn].every(f => f.value && f.validity.valid);
    $('size-error').textContent = ok ? '' : 'Enter a width and height between 0.1 and 20 inches (2.54–508 mm).';
    const target = ok ? Math.ceil(L.w * 300 - 1e-9) + ' × ' + Math.ceil(L.h * 300 - 1e-9) + ' px' : '–';
    const bleed = ok ? Math.ceil((L.w + .125) * 300 - 1e-9) + ' × ' + Math.ceil((L.h + .125) * 300 - 1e-9) + ' px' : '–';
    $('target').textContent = target; $('bleed').textContent = bleed;
    $('label-size').textContent = ok ? num(L.w, 3) + ' × ' + num(L.h, 3) + ' in (' + num(L.w * MM, 1) + ' × ' + num(L.h * MM, 1) + ' mm)' + (L.round ? ', round' : '') : '–';
    for (const k of ['zoom', 'pan-x', 'pan-y']) $(k + '-value').textContent = $(k).value + '%';
    $('empty').hidden = !!image; $('report').hidden = !image || !ok;
    $('history').hidden = !image || !ok;
    if (!image || !ok) {
      $('ppi').textContent = '';
      for (const id of ['saved','current']) $(id).width = 1;
      draw(null, L, ok); return;
    }
    const p = place(L), ppi = Math.floor(1 / p.s + 1e-6);
    const [, cls, head, text] = levels.find(l => ppi >= l[0]);
    $('ppi').textContent = ppi;
    const badge = $('grade'); badge.className = 'grade ' + cls; badge.textContent = head;
    $('advice').textContent = text;
    $('source').textContent = p.iw + ' × ' + p.ih + ' px' + (name ? ' · ' + name : '');
    $('tag').textContent = tagDpi ? 'The file is tagged ' + tagDpi + '. That tag does not change the result. Pixel count and printed size do.' : '';
    $('printed').textContent = num(p.pw, 3) + ' × ' + num(p.ph, 3) + ' in';
    const area = overlap(L,p);
    const keep = area / (p.pw*p.ph);
    const blank = 1 - area / (L.round ? Math.PI*L.w*L.w/4 : L.w*L.h);
    $('visible').textContent = percent(keep);
    $('blank').textContent = percent(blank);
    $('needed').textContent = Math.ceil(p.pw * 300 - 1e-9) + ' × ' + Math.ceil(p.ph * 300 - 1e-9) + ' px';
    const notes = [], tips = [];
    if (Math.abs(Math.log((p.iw/p.ih)/(L.w/L.h))) > Math.log(1.02))
      notes.push('The image and label have different proportions.');
    if (keep < 1-1e-8) {
      notes.push(percent(1-keep)+' of the image falls outside the '+(L.round?'circle.':'label.'));
      if (L.round) {
        const limit = Math.floor(100*L.w*Number(zoom.value)/100/Math.hypot(p.pw,p.ph)+1e-8);
        tips.push(limit >= 50 ? 'To keep all four corners, center the image and set zoom to '+Math.min(300,limit)+'% or less.' : 'Choose Fit the whole image and center it at 70% zoom to keep the corners inside the circle.');
      } else tips.push('If text is cut off, choose Fit the whole image and reset the crop.');
    }
    if (blank > 1e-8) {
      notes.push(percent(blank)+' of the label is outside the image.');
      tips.push('For a full background, choose Fill the label and crop, then reset the crop. Check the edges for lost text.');
    }
    if (ppi < 300) {
      tips.push('For this placement, export from the original design at '+$('needed').textContent+' or larger. Enlarging a blurry file cannot restore detail.');
      const limit = Math.floor(Number(zoom.value)/(300*p.s)+1e-8);
      if (limit >= 50) tips.push('For 300 PPI with this file, reduce zoom to '+limit+'% or less and check the margins.');
    } else tips.push('Pixel count meets the target. Inspect fine lettering at full size and print a plain-paper proof at 100% scale.');
    for (const [key,items] of [['warnings',notes],['tips',tips]]) {
      $(key).replaceChildren(...items.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
      $(key).hidden = !items.length;
    }
    draw(p, L, ok);
    compare(ppi,keep,L);
  }

  function percent(f) {
    if (f > 1e-8 && f < .0005) return '<0.1%';
    if (f < 1-1e-8 && f > .9995) return '>99.9%';
    return num(100*Math.max(0,Math.min(1,f)),1)+'%';
  }

  // Integrate a disk from its center to each rectangle corner, then use inclusion-exclusion.
  function overlap(L,p) {
    if (!L.round) return Math.max(0,Math.min(L.w,p.x+p.pw)-Math.max(0,p.x)) *
      Math.max(0,Math.min(L.h,p.y+p.ph)-Math.max(0,p.y));
    const r=L.w/2;
    const edge=t=>Math.sqrt(Math.max(0,r*r-t*t));
    const integral=t=>(t*edge(t)+r*r*Math.asin(t/r))/2;
    function quadrant(x,y) {
      const a=Math.min(r,Math.abs(x)), b=Math.min(r,Math.abs(y));
      const split=Math.min(a,edge(b));
      return Math.sign(x*y)*(b*split+integral(a)-integral(split));
    }
    const x=p.x-r,y=p.y-r,X=x+p.pw,Y=y+p.ph;
    return quadrant(X,Y)-quadrant(x,Y)-quadrant(X,y)+quadrant(x,y);
  }

  function compare(ppi,keep,L) {
    const description = ppi+' PPI · '+percent(keep)+' visible · '+zoom.value+'% zoom · '+num(L.w,3)+' × '+num(L.h,3)+' in';
    if (!baseline) {
      const copy=document.createElement('canvas');
      copy.width=view.width; copy.height=view.height;
      copy.getContext('2d').drawImage(view,0,0);
      baseline={copy,description,ppi};
    }
    for (const [id,source] of [['saved',baseline.copy],['current',view]]) {
      $(id).width=source.width; $(id).height=source.height;
      $(id).getContext('2d').drawImage(source,0,0);
    }
    $('before').textContent='Before · '+baseline.description;
    $('after').textContent='After · '+description;
    const change=ppi-baseline.ppi;
    $('delta').textContent=change ? (change>0?'+':'')+change+' PPI from the starting layout.' : 'Effective PPI is unchanged.';
  }

  const view = $('label-view'), detail = $('detail-view'), original = $('original-view');
  function shape(g, L, x, y, k) {
    g.beginPath();
    if (L.round) g.arc(x + L.w * k / 2, y + L.h * k / 2, L.w * k / 2, 0, 7); else g.rect(x, y, L.w * k, L.h * k);
  }
  function draw(p, L, ok) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const css = view.clientWidth || 320, cssH = Math.round(css * .62);
    view.width = Math.round(css * dpr); view.height = Math.round(cssH * dpr);
    view.style.height = cssH + 'px';
    const g = view.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#eef2e8'; g.fillRect(0, 0, view.width, view.height);
    const og = original.getContext('2d');
    og.fillStyle = '#ffffff'; og.fillRect(0, 0, original.width, original.height);
    if (p) {
      const q = Math.min(original.width / p.iw, original.height / p.ih), qx = (original.width - p.iw * q) / 2, qy = (original.height - p.ih * q) / 2;
      og.imageSmoothingQuality = 'high'; og.drawImage(image, qx, qy, p.iw * q, p.ih * q);
      og.save(); og.beginPath(); og.rect(qx,qy,p.iw*q,p.ih*q); og.clip();
      og.setLineDash([6,4]); og.lineWidth=2; og.strokeStyle='#a46732';
      shape(og,L,qx-p.x*q/p.s,qy-p.y*q/p.s,q/p.s); og.stroke(); og.restore();
    }
    const dg = detail.getContext('2d');
    dg.fillStyle = '#ffffff'; dg.fillRect(0, 0, detail.width, detail.height);
    if (!ok) return;
    const pad = 28 * dpr, k = Math.min((view.width - 2 * pad) / L.w, (view.height - 2 * pad) / L.h);
    const ox = (view.width - L.w * k) / 2, oy = (view.height - L.h * k) / 2;
    if (p) {
      g.imageSmoothingQuality = 'high';
      g.globalAlpha = .28; g.drawImage(image, ox + p.x * k, oy + p.y * k, p.pw * k, p.ph * k); g.globalAlpha = 1;
    }
    g.save(); shape(g, L, ox, oy, k); g.fillStyle = '#fff'; g.fill(); g.clip();
    if (p) g.drawImage(image, ox + p.x * k, oy + p.y * k, p.pw * k, p.ph * k);
    g.restore();
    shape(g, L, ox, oy, k); g.lineWidth = 1.5 * dpr; g.strokeStyle = '#214d39'; g.stroke();
    if (!p) return;
    // Detail: a 0.4-inch square from the label center, enlarged so 1 inch spans 900 canvas pixels.
    const span = Math.min(.4, L.w, L.h), cx = L.w / 2, cy = L.h / 2;
    g.setLineDash([4 * dpr, 3 * dpr]); g.strokeStyle = '#a46732';
    g.strokeRect(ox + (cx - span / 2) * k, oy + (cy - span / 2) * k, span * k, span * k); g.setLineDash([]);
    const D = detail.width / span;
    dg.imageSmoothingEnabled = !$('pixels').checked; dg.imageSmoothingQuality = 'high';
    dg.save(); dg.translate(-(cx - span / 2) * D, -(cy - span / 2) * D);
    dg.beginPath(); if (L.round) dg.arc(L.w / 2 * D, L.h / 2 * D, L.w / 2 * D, 0, 7); else dg.rect(0, 0, L.w * D, L.h * D); dg.clip();
    dg.drawImage(image, p.x * D, p.y * D, p.pw * D, p.ph * D);
    dg.restore();
  }

  $('file').onchange = e => load(e.target.files[0]);
  const drop = $('drop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => {
    e.preventDefault(); drop.classList.remove('over');
    const files = e.dataTransfer.files;
    load(files[0]);
    if (files.length > 1) setTimeout(() => { if (!$('error').textContent) $('error').textContent = 'Only the first file was checked.'; }, 0);
  };
  stock.onchange = () => { showSize(); update(); };
  for (const el of [wIn, hIn, fit, zoom, panX, panY, $('pixels')]) el.oninput = el.onchange = update;
  $('sample').onclick = () => sample();
  for (const id of ['5160','5163','22806','22807']) $('try-'+id).onclick = () => sample(id);
  $('pin').onclick = () => { baseline = null; update(); };
  $('center').onclick = () => { resetCrop(); update(); };
  $('reset').onclick = () => {
    revision++; baseline = null; $('pixels').checked = false;
    if (url) URL.revokeObjectURL(url);
    url = ''; image = null; name = ''; tagDpi = ''; $('file').value = ''; $('error').textContent = '';
    stock.value = '5160'; lastUnit = unit.value = 'in'; fit.value = 'cover'; resetCrop(); showSize(); update(); $('file').focus();
  };
  let wait; window.addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(update, 120); });
  stock.value = '5160'; showSize();
  function renderText() {
    const word = $('test-word').value.trim() || 'Batch 07';
    for (const canvas of [$('low'), $('high')]) {
      const g = canvas.getContext('2d');
      g.setTransform(canvas.width / 300,0,0,canvas.width / 300,0,0);
      g.fillStyle='#fff4d6'; g.fillRect(0,0,300,120);
      g.textAlign='center'; g.textBaseline='middle';
      g.fillStyle='#193f35'; g.font='bold 54px Georgia';
      g.fillText(word,150,60,272);
    }
  }
  $('test-word').oninput = renderText;
  $('type-test').hidden = false;
  renderText();
  $('checker').hidden = false; update();
})();
