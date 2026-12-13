(() => {
  const get = id => document.getElementById('ab-'+id);
  const inputs = [...document.querySelectorAll('.ab-fields input')];
  const svg = (tag,attrs) => {
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for (const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
    return el;
  };
  const sheet=document.querySelector('#sheet-preview svg');
  const quantity=get('quantity'),download=get('download');
  const positions=[];
  const copies=svg('g',{});
  for(let i=0;i<10;i++){
    const x=11.25+(i%2)*301.5, y=36+144*Math.floor(i/2);
    positions.push({x,y});
    sheet.append(svg('rect',{x,y,width:288,height:144,stroke:'#9eada0',fill:'none','stroke-width':0.6}));
    copies.append(svg('use',{href:'#ab-copy',x,y}));
  }
  sheet.append(copies);
  const batch=setupAddressList({id:5163,positions,sheet,quantity:quantity,render,tool:get('tool')});
  function render(){
    const business=document.getElementById('layout1').checked;
    const carton=document.getElementById('layout2').checked;
    get('company').parentElement.hidden=!business;
    get('box').parentElement.hidden=!carton;
    get('lines').replaceChildren();
    const warnings=[],missing=[];
    inputs.forEach(input=>input.removeAttribute('aria-invalid'));
    function line(key,x,y,size,width,bold=false){
      const input=get(key);
      const text=input.value.trim();
      const title=(key==='box'?'':(x===18?'From / ':'To / '))+input.parentElement.textContent;
      if(!text){missing.push(title);return}
      const area=svg('svg',{x,y:y-size,width,height:size+4,overflow:'hidden'});
      const node=svg('text',{x:0,y:size,'font-size':size,'font-weight':bold?700:400});
      node.textContent=text;
      area.append(node);
      get('lines').append(area);
      if(node.getComputedTextLength()>width){
        node.setAttribute('fill','#a52b15');
        input.setAttribute('aria-invalid','true');
        warnings.push(title);
      }
    }
    const w=carton?162:252;
    line('sender',18,20,10,w,true);
    line('origin',18,32,9,w);
    line('return',18,44,9,w);
    if(carton)line('box',190,31,10,80,true);
    line('recipient',36,business?74:82,14,234,true);
    if(business)line('company',36,90,11,234);
    line('street',36,business?106:100,11,234);
    line('city',36,business?122:118,11,234);
    const problems=[];
    const n=quantity.validity.valid ? quantity.valueAsNumber : 0;
    if(!n) problems.push('Enter a whole number from 1 to '+quantity.max+'.');
    quantity.setAttribute('aria-invalid',String(!n));
    [...copies.children].forEach((node,i)=>node.style.display=i>=batch.offset && i<batch.offset+n?'':'none');
    get('message').textContent='';
    if(warnings.length)problems.push('Text overflow. Shorten '+warnings.join(', ')+'.');
    if(missing.length)problems.push('Complete '+missing.join(', ')+'.');
    get('status').textContent=problems.join(' ')||'All lines fit this digital layout.';
    get('status').classList.toggle('warn',!!problems.length);
    copies.style.display=problems.length?'none':'';
    download.disabled=problems.length>0;
    get('note').classList.toggle('warn',!!problems.length);
    get('note').textContent=problems.length?'Sheet paused to avoid incomplete copies. '+problems.join(' '):'Showing '+n+(n===1?' copy.':' copies.');
  }
  get('reset').onclick=()=>{
    batch.reset();
    document.getElementById('layout0').checked=true;
    get('clear').click();
    get('sender').focus();
  };
  // Use the live layout's coordinates in points, at ten pixels per point.
  function drawAddress(){
    const canvas=document.createElement('canvas');
    canvas.width=2880;
    canvas.height=1440;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#bfbfbf';
    ctx.fillRect(180,525,2520,10);
    ctx.fillStyle='black';
    for(const area of get('lines').children){
      const node=area.firstElementChild;
      const x=Number(area.getAttribute('x'))*10;
      const y=(Number(area.getAttribute('y'))+Number(node.getAttribute('y')))*10;
      const width=Number(area.getAttribute('width'))*10;
      const size=Number(node.getAttribute('font-size'))*10;
      ctx.font=node.getAttribute('font-weight')+' '+size+'px Arial, sans-serif';
      const m=ctx.measureText(node.textContent);
      if(m.width>width || m.actualBoundingBoxAscent>size || m.actualBoundingBoxDescent>40){
        throw new Error('Some text exceeds the PDF writing area. Shorten the line or check the characters.');
      }
      ctx.fillText(node.textContent,x,y);
    }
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
      link.download='avery-5163-8163-'+n+(n===1?'-label.pdf':'-labels.pdf');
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
    object('/Type /XObject /Subtype /Image /Width 2880 /Height 1440 /ColorSpace /DeviceGray /BitsPerComponent 8 '+filter+'/Length '+image.length,image);
    const commands = selected.map(({x,y}) =>
      'q 288 0 0 144 '+x.toFixed(2)+' '+(792-y-144)+' cm /Label Do Q'
    ).join('\n');
    object('/Length '+commands.length,commands);
    const start = length;
    write('xref\n0 6\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
  }
  get('tool').hidden=false;
  get('check').hidden=false;
  sheet.parentElement.hidden=false;
  get('tool').addEventListener('input',render);
  for (const id of ['sample','clear'])get(id).onclick=()=>{
    inputs.forEach(input=>input.value=id==='sample'?input.defaultValue:'');
    render();
  };
  const advise=()=>get('advice').textContent=[
    'Check the printer model for laser or inkjet technology and support for US Letter label sheets.',
    'Choose Avery 5163 for a laser printer that supports Letter label sheets.',
    'Choose Avery 8163 for an inkjet printer that supports Letter label sheets.',
    'Neither sheet fits a roll printer. Use roll stock sized for your model.'
  ][get('printer').selectedIndex];
  get('printer').onchange=advise;
  advise();
  render();
  batch.reset();
})();
