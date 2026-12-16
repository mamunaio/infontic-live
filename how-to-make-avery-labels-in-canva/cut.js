(() => {
  const demo = document.querySelector('.cut-demo');
  const [name, range, split] = demo.querySelectorAll('input');
  const [long, reset, save] = demo.querySelectorAll('button');
  const [square, circle] = [...demo.querySelectorAll('canvas')].map(el => el.getContext('2d'));
  const status = demo.querySelector('[role=status]');
  const art = document.createElement('canvas');
  art.width = art.height = 600;
  const ctx = art.getContext('2d');
  function cut(c) {
    c.beginPath();
    c.arc(300,300,299,0,2*Math.PI);
  }
  function draw() {
    const text = name.value.trim().replace(/\s+/g,' ');
    const pt = Number(range.value);
    const px = pt * 300 / 72;
    demo.querySelector('output').textContent = pt + ' pt';
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,600,600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#183F32';
    ctx.font = 'bold 37.5px Arial, sans-serif';
    ctx.fillText('PANTRY',300,114);
    ctx.fillText('500 g',300,486);
    ctx.font = 'bold ' + px + 'px Georgia, serif';
    let lines = [text];
    if (split.checked && text.includes(' ')) {
      const words = text.split(' ');
      let best = Infinity;
      for (let i=1; i<words.length; i++) {
        const pair = [words.slice(0,i).join(' '), words.slice(i).join(' ')];
        const widest = Math.max(...pair.map(line => ctx.measureText(line).width));
        if (widest < best) { lines = pair; best = widest; }
      }
    }
    // Use the furthest corner of each text box as a conservative fit estimate.
    let radius = 0;
    lines.forEach((line,i) => {
      const y = lines.length === 1 ? 300 : 300 + (i ? 1 : -1)*px*.56;
      const m = ctx.measureText(line);
      radius = Math.max(radius,Math.hypot(Math.max(m.actualBoundingBoxLeft,m.actualBoundingBoxRight),
        Math.max(Math.abs(y-300-m.actualBoundingBoxAscent),Math.abs(y-300+m.actualBoundingBoxDescent))));
      ctx.fillText(line,300,y);
    });
    square.drawImage(art,0,0);
    square.setLineDash([9,7]);
    square.lineWidth = 3;
    square.strokeStyle = '#a35b26';
    cut(square);
    square.stroke();
    circle.clearRect(0,0,600,600);
    circle.save();
    cut(circle);
    circle.clip();
    circle.drawImage(art,0,0);
    circle.restore();
    save.disabled = !text || radius >= 299;
    status.classList.toggle('warning', !text || radius > 270);
    status.textContent = !text ? 'Enter an ingredient name.' :
      radius >= 299 ? 'The name may be cut off. Try two lines, smaller type or a shorter name.' :
      radius > 270 ? 'Close to the cut. Reduce the size for more white space.' :
      'The name fits with room around it in this preview.';
  }
  demo.addEventListener('input',draw);
  long.onclick = () => { name.value = 'Old Fashioned Rolled Oats'; range.value = 18; split.checked = false; draw(); };
  reset.onclick = () => { name.value = name.defaultValue; range.value = 16; split.checked = false; draw(); };
  save.onclick = () => {
    const a = document.createElement('a');
    a.href = art.toDataURL();
    a.download = 'pantry-label-2in.png';
    a.click();
  };
  draw();
  demo.hidden = false;
})();
