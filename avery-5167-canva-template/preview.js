(() => {
  const tool = document.querySelector('.ra-tool');
  const fields = [...tool.querySelectorAll('.ra-fields input')];
  const lines = [...document.querySelectorAll('#ra-copy text')];
  const status = document.querySelector('#ra-status');
  const sheet = document.querySelector('#sheet-preview svg');
  const svg = (tag, attrs) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    return node;
  };
  const count = document.getElementById('ra-count');
  const download = document.getElementById('ra-download');
  const message = document.getElementById('ra-message');
  const positions = [];
  // US Letter in points. The label pitch is 2.05 inches across and 0.5 inch down.
  for (let row = 0; row < 20; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 21.6 + col * 147.6;
      const y = 36 + row * 36;
      positions.push({x,y});
      sheet.append(svg('rect', {x, y, width:126, height:36, fill:'none', stroke:'#a2b1a7', 'stroke-width':0.55}),
                   svg('use', {x, y, href:'#ra-copy'}));
    }
  }
  const copies = [...sheet.querySelectorAll('use')];
  const batch=setupAddressList({id:5167,positions,sheet,quantity:count,render,tool:tool});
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
    const n = count.validity.valid ? count.valueAsNumber : 0;
    copies.forEach((copy,i) => copy.style.display = i>=batch.offset && i<batch.offset+n ? '' : 'none');
    document.getElementById('ra-total').textContent = n && lines.some(line=>line.textContent)
      ? n + ' of 80 positions selected.' : 'No labels to show.';
    const missing = fields.filter(field=>!field.value.trim());
    const issue = !n ? 'Enter a whole number from 1 to '+count.max+'.' :
      errors.length ? 'Shorten the highlighted lines before downloading.' :
      missing.length ? 'Complete all three address lines before downloading.' : '';
    message.textContent = issue;
    download.disabled = !!issue;
    count.setAttribute('aria-invalid',String(!n));
    status.classList.toggle('warn', errors.length > 0);
    status.textContent = errors.length ? 'Text overflow. Shorten the following before printing: ' + errors.join(' / ') + '.'
      : lines.some(line => line.textContent) ? 'All entered lines fit the preview width.' : 'Enter an address to check the fit.';
  }
  document.getElementById('ra-reset').onclick = () => {
    batch.reset();
    fields.forEach(field=>field.value='');
    render();
    fields[0].focus();
  };
  download.onclick = () => {
    render();
    if (download.disabled) return;
    try {
      const n = count.valueAsNumber;
      const selected=positions.slice(batch.offset,batch.offset+n);
      const image = drawAddress(lines.map(line=>line.textContent));
      const url = URL.createObjectURL(makePDF(image, selected));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'avery-5167-' + n + (n===1 ? '-label.pdf' : '-labels.pdf');
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    } catch (error) {
      message.textContent = error.message;
    }
  };
  // Render once at 720 dpi. Reusing one grayscale image keeps file size
  // independent of address length and preserves the browser's glyph shapes.
  function drawAddress(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 1260;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = 'black';
    text.forEach((value,i) => {
      ctx.font = (i===0 ? 'bold ' : '') + '80px Arial, sans-serif';
      const m = ctx.measureText(value);
      if (m.width > 1140 || m.actualBoundingBoxRight > 1190 ||
          m.actualBoundingBoxAscent > 86 || m.actualBoundingBoxDescent > 45) {
        throw new Error('Line ' + (i+1) + ' exceeds the PDF writing area. Shorten it and try again.');
      }
      ctx.fillText(value,60,110+i*90);
    });
    const rgba = ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const gray = new Uint8Array(canvas.width*canvas.height);
    for(let i=0;i<gray.length;i++) gray[i]=rgba[i*4];
    return gray;
  }

  // Five PDF objects. Only numeric positions enter the page commands.
  function makePDF(image, selected) {
    const chunks = [], offsets = [0], encoder = new TextEncoder();
    let length = 0;
    function write(value) {
      const data = typeof value==='string' ? encoder.encode(value) : value;
      chunks.push(data);
      length += data.byteLength;
    }
    function object(body, stream) {
      offsets.push(length);
      write((offsets.length-1)+' 0 obj\n<< '+body+' >>\n');
      if(stream) {
        write('stream\n');
        write(stream);
        write('\nendstream\n');
      }
      write('endobj\n');
    }
    write('%PDF-1.4\n');
    write(new Uint8Array([37,230,230,230,230,10]));
    object('/Type /Catalog /Pages 2 0 R');
    object('/Type /Pages /Kids [3 0 R] /Count 1');
    object('/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Label 4 0 R >> >> /Contents 5 0 R');
    object('/Type /XObject /Subtype /Image /Width 1260 /Height 360 /ColorSpace /DeviceGray /BitsPerComponent 8 /Length '+image.length,image);
    const commands = selected.map(({x,y}) =>
      'q 126 0 0 36 '+x.toFixed(2)+' '+(792-y-36)+' cm /Label Do Q'
    ).join('\n');
    object('/Length '+commands.length,commands);
    const start = length;
    write('xref\n0 6\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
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
  batch.reset();
})();

document.querySelectorAll('.return-links [data-mode]').forEach(link => {
  link.addEventListener('click', () => {
    const mode = document.getElementById(link.dataset.mode + '-mode');
    if (mode.getAttribute('aria-pressed') !== 'true') mode.click();
  });
});
document.getElementById('ra-box').addEventListener('click', () => {
  document.getElementById('ra-name').value = 'Juniper Paper Co.';
  document.getElementById('ra-street').value = 'PO Box 248';
  const city = document.getElementById('ra-city');
  city.value = 'Portland, OR 97207';
  city.dispatchEvent(new Event('input', { bubbles: true }));
});
