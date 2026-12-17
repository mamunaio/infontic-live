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
  unit.onchange = () => {
    const k = unit.value === 'mm' ? MM : 1 / MM;
    for (const f of [wIn, hIn]) if (f.value && isFinite(f.value)) f.value = num(parseFloat(f.value) * k, 3);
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
    if (file.size === 0) return fail('That file is empty. Choose a PNG or JPG image.');
    if (file.size > MAX_BYTES) return fail('Choose an image under 20 MB. This file is ' + (file.size / 1048576).toFixed(1) + ' MB.');
    let head;
    try { head = await file.slice(0, 65536).arrayBuffer(); } catch { return fail('This file could not be read.'); }
    const type = kind(head);
    if (!type) return fail('Only PNG and JPG files are supported. Save a copy as PNG or JPG, or download the design from Canva in one of those formats.');
    // A download that stopped early can still decode, so look for the end marker.
    let tail;
    try { tail = new Uint8Array(await file.slice(Math.max(0, file.size - 65536)).arrayBuffer()); } catch { return fail('This file could not be read.'); }
    const mark = type === 'png' ? [0x49, 0x45, 0x4e, 0x44] : [0xff, 0xd9];
    let ends = false;
    for (let i = tail.length - mark.length; i >= 0 && !ends; i--) ends = mark.every((m, j) => tail[i + j] === m);
    if (!ends) return fail('This ' + type.toUpperCase() + ' file looks incomplete. Download or export it again, then try once more.');
    const next = new Image(), link = URL.createObjectURL(file);
    next.src = link;
    try { await next.decode(); } catch { URL.revokeObjectURL(link); return fail('This image could not be opened. It may be damaged or only partly downloaded.'); }
    if (next.naturalWidth * next.naturalHeight > MAX_PIXELS) { URL.revokeObjectURL(link); return fail('Use an image under 40 megapixels.'); }
    if (url) URL.revokeObjectURL(url);
    url = link; image = next; name = file.name; tagDpi = readTag(head);
    resetCrop(); update();
  }
  function sample() {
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
    const next = new Image();
    next.onload = () => { if (url) URL.revokeObjectURL(url); url = ''; image = next; name = 'Sample label'; tagDpi = ''; resetCrop(); update(); };
    next.src = c.toDataURL('image/png');
    $('error').textContent = ''; $('file').value = '';
    stock.value = '22807'; showSize();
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
    const L = inches(), ok = L.w > 0 && L.h > 0 && L.w <= 20 && L.h <= 20;
    $('size-error').textContent = ok ? '' : 'Enter a width and height between 0.1 and 20 inches (2.54–508 mm).';
    const target = ok ? Math.ceil(L.w * 300 - 1e-9) + ' × ' + Math.ceil(L.h * 300 - 1e-9) + ' px' : '–';
    const bleed = ok ? Math.ceil((L.w + .125) * 300 - 1e-9) + ' × ' + Math.ceil((L.h + .125) * 300 - 1e-9) + ' px' : '–';
    $('target').textContent = target; $('bleed').textContent = bleed;
    $('label-size').textContent = ok ? num(L.w, 3) + ' × ' + num(L.h, 3) + ' in (' + num(L.w * MM, 1) + ' × ' + num(L.h * MM, 1) + ' mm)' + (L.round ? ', round' : '') : '–';
    for (const k of ['zoom', 'pan-x', 'pan-y']) $(k + '-value').textContent = $(k).value + '%';
    $('empty').hidden = !!image; $('report').hidden = !image || !ok;
    if (!image || !ok) { draw(null, L, ok); return; }
    const p = place(L), ppi = Math.floor(1 / p.s + 1e-6);
    const [, cls, head, text] = levels.find(l => ppi >= l[0]);
    $('ppi').textContent = ppi;
    const badge = $('grade'); badge.className = 'grade ' + cls; badge.textContent = head;
    $('advice').textContent = text;
    $('source').textContent = p.iw + ' × ' + p.ih + ' px' + (name ? ' · ' + name : '');
    $('tag').textContent = tagDpi ? 'The file is tagged ' + tagDpi + '. That tag does not change the result. Pixel count and printed size do.' : '';
    $('printed').textContent = num(p.pw, 3) + ' × ' + num(p.ph, 3) + ' in';
    // The part of the source that falls inside the label rectangle.
    const vw = Math.min(p.pw, p.x + p.pw, L.w, L.w - p.x) / p.s, vh = Math.min(p.ph, p.y + p.ph, L.h, L.h - p.y) / p.s;
    const keep = Math.max(0, vw) * Math.max(0, vh) / (p.iw * p.ih);
    $('visible').textContent = Math.round(Math.max(0, vw)) + ' × ' + Math.round(Math.max(0, vh)) + ' px (' + Math.round(keep * 100) + '% of the image)';
    $('needed').textContent = Math.ceil(p.pw * 300 - 1e-9) + ' × ' + Math.ceil(p.ph * 300 - 1e-9) + ' px';
    warn(L, p, keep);
    draw(p, L, ok);
  }
  function warn(L, p, keep) {
    const notes = [];
    const ra = p.iw / p.ih, rl = L.w / L.h, diff = Math.abs(Math.log(ra / rl));
    if (diff > Math.log(1.02)) {
      const what = 'The image is ' + num(ra, 2) + ':1 and the label is ' + num(rl, 2) + ':1. ';
      if (fit.value === 'cover') notes.push(what + 'Filling the label trims ' + Math.round((1 - keep) * 100) + '% of the image. Check that no text near the edges is lost.');
      else {
        const cover = (p.pw * p.ph) / (L.w * L.h);
        notes.push(what + 'Fitting the whole image leaves ' + Math.max(0, Math.round((1 - Math.min(cover, 1)) * 100)) + '% of the label blank. Resize the Canva design to the label proportions to avoid empty bands.');
      }
    }
    if (L.round) {
      const r = L.w / 2, cx = p.x + p.pw / 2 - r, cy = p.y + p.ph / 2 - r;
      const far = Math.hypot(Math.abs(cx) + p.pw / 2, Math.abs(cy) + p.ph / 2);
      if (far > r + 1e-6) notes.push('On a round label, the image corners fall outside the circle and will be cut off. Keep text and logos inside the circle.');
    }
    if (zoom.value > 100) notes.push('Zooming in to ' + zoom.value + '% spreads the same pixels over a larger area, which lowers the effective PPI.');
    const box = $('warnings'); box.replaceChildren();
    for (const n of notes) { const li = document.createElement('li'); li.textContent = n; box.append(li); }
    box.hidden = !notes.length;
  }

  const view = $('label-view'), detail = $('detail-view'), original = $('original-view');
  function shape(g, L, x, y, k) {
    g.beginPath();
    if (L.round) g.arc(x + L.w * k / 2, y + L.h * k / 2, L.w * k / 2, 0, 7); else g.rect(x, y, L.w * k, L.h * k);
  }
  function draw(p, L, ok) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const css = view.parentElement.clientWidth || 320, cssH = Math.round(css * .62);
    view.width = Math.round(css * dpr); view.height = Math.round(cssH * dpr);
    view.style.height = cssH + 'px';
    const g = view.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#eef2e8'; g.fillRect(0, 0, view.width, view.height);
    const og = original.getContext('2d');
    og.fillStyle = '#ffffff'; og.fillRect(0, 0, original.width, original.height);
    if (p) {
      const q = Math.min(original.width / p.iw, original.height / p.ih), qx = (original.width - p.iw * q) / 2, qy = (original.height - p.ih * q) / 2;
      og.imageSmoothingQuality = 'high'; og.drawImage(image, qx, qy, p.iw * q, p.ih * q);
      // Outline the part of the source that lands inside the label rectangle.
      const sx = Math.max(0, -p.x) / p.s, sy = Math.max(0, -p.y) / p.s;
      const sw = Math.min(p.iw - sx, L.w / p.s), sh = Math.min(p.ih - sy, L.h / p.s);
      og.setLineDash([6, 4]); og.lineWidth = 2; og.strokeStyle = '#a46732';
      og.strokeRect(qx + sx * q + 1, qy + sy * q + 1, Math.max(0, sw * q - 2), Math.max(0, sh * q - 2)); og.setLineDash([]);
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
  $('sample').onclick = sample;
  $('center').onclick = () => { resetCrop(); update(); };
  $('reset').onclick = () => {
    if (url) URL.revokeObjectURL(url);
    url = ''; image = null; name = ''; tagDpi = ''; $('file').value = ''; $('error').textContent = '';
    stock.value = '5160'; unit.value = 'in'; fit.value = 'cover'; resetCrop(); showSize(); update(); $('file').focus();
  };
  let wait; window.addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(update, 120); });
  stock.value = '5160'; showSize();
  $('checker').hidden = false; update();
})();
