(() => {
  const get = key => document.getElementById('rd-' + key);
  const defaults = [
    ['PANTRY','All-Purpose','Flour','#edf2e8','#214d39'],
    ['SMALL BATCH','Vanilla','Candle','#f9ebdf','#733d26'],
    ['HANDMADE','Lavender','Soap','#eee8f6','#503767'],
    ['PACKED WITH CARE','Thank','You','#fbeada','#773a33']
  ];
  const drafts = defaults.map(row => row.slice());
  const fields = ['heading','first','second','bg','ink'].map(get);
  const lines = [...get('lettering').querySelectorAll('text')];
  const sheet = document.querySelector('#sheet-preview svg');
  const svg = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    return el;
  };
  const count=get('count'), download=get('download');
  const positions=[];
  let exporting=false;
  // Sheet coordinates in points, relative to the center of each sticker.
  for (let i=0;i<12;i++) {
    const x=117+189*(i%3), y=117+186*Math.floor(i/3);
    positions.push({x:x-72,y:y-72});
    sheet.append(svg('use',{href:'#rd-art',x,y}),
      svg('circle',{cx:x,cy:y,r:72,stroke:'#879189','stroke-width':0.7,fill:'none'}));
  }
  const copies=[...sheet.querySelectorAll('use')];
  function luminance(hex) {
    const [r,g,b]=hex.slice(1).match(/../g).map(pair=>{
      const c=parseInt(pair,16)/255;
      return c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4;
    });
    return 0.2126*r+0.7152*g+0.0722*b;
  }
  let current;
  function render() {
    const values=fields.map(f=>f.value);
    drafts[current]=values;
    const [,first,second,bg,ink]=values;
    get('disk').setAttribute('fill',bg);
    get('lettering').setAttribute('fill',ink);
    get('lettering').setAttribute('color',ink);
    get('bg-code').textContent=bg.toUpperCase();
    get('ink-code').textContent=ink.toUpperCase();
    const light=luminance(bg), dark=luminance(ink);
    const contrast=(Math.max(light,dark)+0.05)/(Math.min(light,dark)+0.05);
    get('ring').setAttribute('stroke',light>0.18?'#182820':'#fff');
    lines[1].setAttribute('y',second.trim()?1:8);
    lines.forEach((t,i)=>t.textContent=values[i].trim());
    const overflow=[];
    lines.forEach((t,i)=>{
      const box=t.getBBox();
      const dx=Math.max(Math.abs(box.x),Math.abs(box.x+box.width));
      const dy=Math.max(Math.abs(box.y),Math.abs(box.y+box.height));
      const outside=!!t.textContent && Math.hypot(dx,dy)>60;
      fields[i].setAttribute('aria-invalid',String(outside));
      if(outside) overflow.push(['small heading','first line','second line'][i]);
    });
    const n=count.validity.valid ? count.valueAsNumber : 0;
    copies.forEach((copy,i)=>copy.style.display=i<n?'':'none');
    count.setAttribute('aria-invalid',String(!n));
    const warnings=[];
    if (!n) warnings.push('Enter a whole number from 1 to 12.');
    if(overflow.length) warnings.push('Safe zone warning. Shorten or split the text in the following fields: '+overflow.join(', ')+'.');
    if(!first.trim()) warnings.push('Enter a first line.');
    if(contrast<3) warnings.push('Low contrast. Choose a darker or lighter text color.');
    get('status').textContent=warnings.join(' ')||'All text fits inside the safe zone.';
    get('status').classList.toggle('warn',!!warnings.length);
    download.disabled=exporting || !n || !!overflow.length || !first.trim() || bg===ink;
    get('note').classList.toggle('warn',!!warnings.length);
    get('note').textContent=warnings.join(' ') || 'Showing '+n+(n===1?' copy':' copies')+' on US Letter.';
    get('message').textContent='';
  }
  function select(i) {
    current=i;
    fields.forEach((field,j)=>field.value=drafts[i][j]);
    render();
  }
  document.querySelectorAll('#rd-tool fieldset input').forEach(r=>r.onchange=()=>select(+r.value));
  fields.forEach(field=>field.addEventListener('input',render));
  get('reset').onclick=()=>{ drafts[current]=defaults[current].slice();select(current); };
  get('guide').onchange=()=>get('ring').style.display=get('guide').checked?'':'none';
  count.addEventListener('input',render);
  // Snapshot only the artwork. The cut outline and safe-zone ring are siblings.
  async function rasterize() {
    const size=1440; // 2 inches at 720 dpi
    const root=svg('svg',{width:size,height:size,viewBox:'-72 -72 144 144'});
    const art=get('art').cloneNode(true);
    art.removeAttribute('clip-path');
    root.append(art);
    const source=new XMLSerializer().serializeToString(root);
    const url=URL.createObjectURL(new Blob([source],{type:'image/svg+xml;charset=utf-8'}));
    try {
      const img=new Image();
      img.src=url;
      await img.decode();
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#fff';
      ctx.fillRect(0,0,size,size);
      ctx.drawImage(img,0,0);
      const rgba=ctx.getImageData(0,0,size,size).data;
      const rgb=new Uint8Array(size*size*3);
      for(let i=0,j=0;i<rgba.length;i+=4){
        rgb[j++]=rgba[i];
        rgb[j++]=rgba[i+1];
        rgb[j++]=rgba[i+2];
      }
      return rgb;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  download.onclick=async()=>{
    render();
    if(download.disabled) return;
    const n=count.valueAsNumber;
    try {
      exporting=true;
      download.disabled=true;
      download.textContent='Preparing PDF…';
      let image=await rasterize();
      let filter='';
      if(typeof CompressionStream==='function'){
        const deflated=new Blob([image]).stream().pipeThrough(new CompressionStream('deflate'));
        image=new Uint8Array(await new Response(deflated).arrayBuffer());
        filter='/Filter /FlateDecode ';
      }
      const link=document.createElement('a');
      const url=URL.createObjectURL(makePDF(image,positions.slice(0,n),filter));
      link.href=url;
      link.download='avery-22807-'+n+(n===1?'-label.pdf':'-labels.pdf');
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    } catch(error) {
      get('message').textContent='Could not create this PDF. Please try again in a current browser.';
    } finally {
      exporting=false;
      download.textContent='Download PDF';
      const message=get('message').textContent;
      render();
      get('message').textContent=message;
    }
  };
  // Five PDF objects. Only numeric positions enter the page commands.
  function makePDF(image, selected, filter) {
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
    object('/Type /XObject /Subtype /Image /Width 1440 /Height 1440 /ColorSpace /DeviceRGB /BitsPerComponent 8 '+filter+'/Length '+image.length,image);
    const commands = selected.map(({x,y}) =>
      'q 144 0 0 144 '+x.toFixed(2)+' '+(792-y-144)+' cm /Label Do Q'
    ).join('\n');
    object('/Length '+commands.length,commands);
    const start = length;
    write('xref\n0 6\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
  }
  get('tool').hidden=false;
  document.getElementById('sheet-preview').hidden=false;
  select(+document.querySelector('#rd-tool input:checked').value);
  document.fonts.ready.then(render);
})();
