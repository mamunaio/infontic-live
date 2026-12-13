(() => {
  const get = key => document.getElementById('ab-' + key);
  const fields = ['name','company','dept','street','box','city'];
  const city = 'Sample City, ZZ 00000';
  const examples = {
    business: {name:'Jordan Lee',company:'Cedar Paper Studio',dept:'',street:'123 Example St Ste 4B',city},
    personal: {name:'Taylor Reed',street:'42 Example Ave Apt 7',city},
    po: {name:'Casey Park',box:'204',city}
  };
  const drafts = structuredClone(examples);
  const svg = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    return el;
  };
  const sheet = document.querySelector('#sheet-preview svg');
  const quantity=get('quantity');
  const download=get('download');
  const positions=[];
  const copies = svg('g',{});
  for (let i=0;i<20;i++) {
    const x = 11.25 + (i%2)*301.5;
    const y = 36 + Math.floor(i/2)*72;
    positions.push({x,y});
    sheet.append(svg('rect',{x,y,width:288,height:72,fill:'none',stroke:'#98a79b','stroke-width':0.6}));
    copies.append(svg('use',{x,y,href:'#ab-copy'}));
  }
  sheet.append(copies);
  function draw(target, lines, center, pitch) {
    target.replaceChildren();
    lines.forEach(({text},i) => {
      const node = svg('text',{x:18,y:center+(i-(lines.length-1)/2)*pitch+3.5,
        'font-size':i ? 10 : 12,'font-weight':i ? 400 : 700,fill:'#182820'});
      node.textContent=text;
      target.append(node);
    });
  }
  let mode;
  const batch=setupAddressList({id:5161,positions,sheet,quantity:quantity,render,tool:get('tool')});
  function render() {
    const lines=[];
    const missing=[];
    for (const key of fields) {
      const input=get(key);
      input.removeAttribute('aria-invalid');
      if (input.parentElement.hidden) continue;
      drafts[mode][key]=input.value;
      let text=input.value.trim();
      if (!text) {
        if (key!=='dept' && key!=='company') missing.push(input.parentElement.textContent);
        continue;
      }
      if (key==='box' && !/^p\.?\s*o\.?\s*box\b/i.test(text)) text='PO Box '+text;
      lines.push({text,key});
    }
    const count=lines.length;
    draw(get('copy'),lines.slice(0,4),36,count>=4 ? 12 : 14);
    draw(get('other'),lines,48,13);
    const long=[];
    [...get('other').children].forEach((node,i)=>{
      if (node.getComputedTextLength()<=252) return;
      const input=get(lines[i].key);
      input.setAttribute('aria-invalid','true');
      long.push(input.parentElement.textContent);
      node.setAttribute('fill','#a53516');
      get('copy').children[i]?.setAttribute('fill','#a53516');
    });
    const ready=!missing.length && !long.length;
    const n=quantity.validity.valid ? quantity.valueAsNumber : 0;
    const show=ready && count<=4 && n>0;
    quantity.setAttribute('aria-invalid',String(!n));
    [...copies.children].forEach((copy,i)=>copy.style.display=i>=batch.offset && i<batch.offset+n?'':'none');
    download.disabled=!show;
    copies.style.display=show ? '' : 'none';
    const result=get('answer');
    result.parentElement.classList.toggle('warn',!ready);
    if (long.length) result.textContent='Too wide for both layouts. Shorten the highlighted text or split it across lines. Clipped fields: '+long.join(', ')+'.';
    else if (missing.length) result.textContent='Complete these fields for a recommendation: '+missing.join(', ')+'.';
    else if (count===5) result.textContent='Choose 5162 for all five lines. The compact 5161 preview shows only the first four and omits the city line.';
    else if (count===4) result.textContent='Both fit. Choose 5162 for more space between four lines or 5161 for 20 compact labels per sheet.';
    else result.textContent='Choose 5161. All '+count+' lines fit and you get 20 labels per sheet.';
    const warning=!n ? 'Enter a whole number from 1 to '+quantity.max+'.' :
      !ready ? 'Complete the address and resolve any width warnings above.' :
      count>4 ? 'The 5161 PDF allows four lines. Combine two short lines or use the 5162 template.' : '';
    get('message').textContent=warning;
    get('note').textContent=warning || 'Showing '+n+(n===1?' copy':' copies')+' of your '+(mode==='po'?'PO Box':mode)+' address.';
  }
  function select(next) {
    mode=next;
    for (const key of fields) {
      const input=get(key);
      input.parentElement.hidden=!(key in drafts[mode]);
      input.value=drafts[mode][key] ?? '';
    }
    render();
  }
  for (const key of fields) {
    get(key).autocomplete='off';
    get(key).spellcheck=false;
    get(key).addEventListener('input',render);
  }
  document.querySelectorAll('.ab-types input').forEach(radio=>radio.onchange=()=>select(radio.value));
  get('sample').onclick=()=>{drafts[mode]={...examples[mode]};select(mode)};
  get('clear').onclick=()=>{
    for(const draft of Object.values(drafts)) for(const k in draft) draft[k]='';
    select(mode);
    get('name').focus();
  };
  quantity.addEventListener('input',render);
  get('reset').onclick=()=>{
    batch.reset();
    get('clear').click();
  };

  // Rasterize the actual 5161 preview once at 720 dpi, without its guides.
  function drawAddress() {
    const canvas=document.createElement('canvas');
    canvas.width=2880;
    canvas.height=720;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='black';
    const nodes=[...get('copy').children];
    let bottom=0;
    nodes.forEach((line,i)=>{
      const y=Number(line.getAttribute('y'))*10;
      ctx.font=line.getAttribute('font-weight')+' '+Number(line.getAttribute('font-size'))*10+'px Arial, sans-serif';
      const text=line.textContent;
      const metrics=ctx.measureText(text);
      if(metrics.width>2520 || y-metrics.actualBoundingBoxAscent<bottom || y+metrics.actualBoundingBoxDescent>720){
        throw new Error('Check the width and spacing on line '+(i+1)+' before downloading.');
      }
      bottom=y+metrics.actualBoundingBoxDescent;
      ctx.fillText(text,180,y);
    });
    const rgba=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const gray=new Uint8Array(canvas.width*canvas.height);
    for(let i=0;i<gray.length;i++) gray[i]=rgba[i*4];
    return gray;
  }
  download.onclick=async()=>{
    render();
    if(download.disabled) return;
    const n=quantity.valueAsNumber;
      const selected=positions.slice(batch.offset,batch.offset+n);
    try {
      let image=drawAddress();
      let filter='';
      if(typeof CompressionStream==='function'){
        const deflated=new Blob([image]).stream().pipeThrough(new CompressionStream('deflate'));
        image=new Uint8Array(await new Response(deflated).arrayBuffer());
        filter='/Filter /FlateDecode ';
      }
      const link=document.createElement('a');
      const url=URL.createObjectURL(makePDF(image,selected,filter));
      link.href=url;
      link.download='avery-5161-'+n+(n===1?'-label.pdf':'-labels.pdf');
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    } catch(error) {
      get('message').textContent=error.message;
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
    object('/Type /XObject /Subtype /Image /Width 2880 /Height 720 /ColorSpace /DeviceGray /BitsPerComponent 8 '+filter+'/Length '+image.length,image);
    const commands = selected.map(({x,y}) =>
      'q 288 0 0 72 '+x.toFixed(2)+' '+(792-y-72)+' cm /Label Do Q'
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
  select(document.querySelector('.ab-types input:checked').value);
  batch.reset();
})();
