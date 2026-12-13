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
  const circles=[...sheet.querySelectorAll('circle')];
  const slots=[], grid=document.getElementById('positions');
  let current=0, offset=0, wanted=12, csv=false, rows=[], active=0, error='', version=0;
  const rowSelect=get('row');
  function choose(i){
    offset=i;
    const left=12-i;
    document.getElementById('start-status').textContent='Label '+(i+1)+' · '+left+(left===1?' position available':' positions available');
    document.getElementById('position-detail').textContent='Row '+(1+Math.floor(i/3))+' · Column '+(1+i%3);
    slots.forEach((b,j)=>{
      b.setAttribute('aria-pressed',String(j===i));
      b.classList.toggle('skipped',j<i);
      circles[j].setAttribute('fill',j<i?'#e4e7e6':'none');
    });
    get('max').textContent=left;count.max=left;
    if(Number.isInteger(wanted)&&wanted>0&&wanted<=12)count.value=Math.min(wanted,left);
    render();
  }
  positions.forEach((pos,i)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=i+1;b.setAttribute('aria-label','Start at label '+(i+1));
    b.onclick=()=>choose(i);slots.push(b);grid.append(b);
  });
  document.getElementById('reset-start').onclick=()=>choose(0);
  count.addEventListener('input',()=>{wanted=count.valueAsNumber;render()});
  function parse(text,palette){
    const rows=[];
    let cell='',row=[],quoted=false,closed=false;
    function endCell(){row.push(cell.trim().replace(/\s+/g,' '));cell='';closed=false}
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(quoted){
        if(c!=='"') cell+=c;
        else if(text[i+1]==='"'){cell+='"';i++}
        else {quoted=false;closed=true}
      }else if(c===','||c==='\n'){
        endCell();
        if(c==='\n'){
          if(row.some(Boolean)) rows.push(row);
          if(rows.length>13) throw Error('More than 12 labels. Split the CSV into smaller sheets.');
          row=[];
        }
      }else if(c==='"'&&!cell&&!closed) quoted=true;
      else if(closed && /\s/.test(c)) continue;
      else if(closed||c==='"') throw Error('Check the quotation marks in the CSV.');
      else cell+=c;
    }
    if(quoted) throw Error('An opening quote has no closing quote.');
    if(rows.length<2) throw Error('Include a header and at least one label.');
    const headers=rows.shift().map(h=>h.toLowerCase());
    const keys=['heading','firstline','secondline','background','textcolor'];
    const names=headers.map(h=>h.replace(/[ _-]/g,''));
    if(!names.includes('firstline')||names.some(h=>!keys.includes(h))||new Set(names).size!==names.length)
      throw Error('Use First Line and the optional sample headers without duplicates.');
    return rows.map((r,i)=>{
      if(r.length!==names.length)throw Error('Row '+(i+1)+': check the column count and quote fields with commas.');
      const values=keys.map(key=>r[names.indexOf(key)]||'');
      for(const j of [3,4]){
        const color=values[j]||palette[j-3];
        if(!/^#[a-f0-9]{6}$/i.test(color))throw Error('Row '+(i+1)+': use a color like #214d39.');
        values[j]=color.toLowerCase();
      }
      return values;
    });
  }
  function loadFields(){
    const values=csv?rows[active]:drafts[current];
    fields.forEach((field,i)=>field.value=(values||drafts[current])[i]);
    render();
  }
  function switchMode(useCSV){
    csv=useCSV;
    get('single').setAttribute('aria-pressed',String(!csv));
    get('csv').setAttribute('aria-pressed',String(csv));
    document.getElementById('csv-panel').hidden=!csv;
    get('tool').querySelector('fieldset').hidden=get('reset').hidden=csv;
    count.hidden=count.labels[0].hidden=csv;
    loadFields();
  }
  get('single').onclick=()=>switchMode(false);
  get('csv').onclick=()=>switchMode(true);
  rowSelect.onchange=()=>{active=rowSelect.selectedIndex;loadFields()};
  function replaceRows(next,msg){
    rows=next;active=0;error=msg;
    rowSelect.replaceChildren(...rows.map((_,i)=>new Option('Row '+(i+1),i)));
    loadFields();
  }
  get('clear').onclick=()=>{version++;replaceRows([],'')};
  get('file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    const token=++version;e.target.value='';
    const palette=drafts[current].slice(3);
    replaceRows([],'Reading CSV…');
    try{
      if(file.size>1048576)throw Error('Choose a CSV smaller than 1 MB.');
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if(token===version)replaceRows(parse(text,palette),'');
    }catch(e){
      if(token===version)replaceRows([],e instanceof TypeError?'Save as UTF-8 CSV and try again.':e.message);
    }
  };
  fields.forEach((field,i)=>field.addEventListener('input',()=>{
    (csv?rows[active]:drafts[current])[i]=field.value;render();
  }));
  document.querySelectorAll('#rd-tool fieldset input').forEach(r=>r.onchange=()=>{current=+r.value;loadFields()});
  get('reset').onclick=()=>{drafts[current]=defaults[current].slice();loadFields()};
  get('guide').onchange=()=>get('ring').style.display=get('guide').checked?'':'none';

  function paint(values){
    const [,first,second,bg,ink]=values;
    get('disk').setAttribute('fill',bg);
    get('lettering').setAttribute('fill',ink);
    get('lettering').setAttribute('color',ink);
    const light=luminance(bg),dark=luminance(ink);
    const contrast=(Math.max(light,dark)+0.05)/(Math.min(light,dark)+0.05);
    lines[1].setAttribute('y',second.trim()?1:8);
    lines.forEach((t,i)=>t.textContent=values[i].trim());
    const outside=lines.map(t=>{
      const b=t.getBBox();
      return !!t.textContent && Math.hypot(Math.max(Math.abs(b.x),Math.abs(b.x+b.width)),Math.max(Math.abs(b.y),Math.abs(b.y+b.height)))>60;
    });
    const warnings=[];
    if(!first.trim())warnings.push('Enter a first line.');
    if(outside.some(Boolean))warnings.push('Safe zone warning. Shorten the '+['small heading','first line','second line'].filter((_,i)=>outside[i]).join(', ')+'.');
    if(contrast<3)warnings.push('Low contrast. Choose a darker or lighter text color.');
    return {outside,light,warning:warnings.join(' '),blocked:!first.trim()||outside.some(Boolean)||bg===ink};
  }
  function artwork(){
    const art=get('art').cloneNode(true);
    art.removeAttribute('clip-path');art.removeAttribute('id');
    art.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    return art;
  }
  const layer=svg('g',{});
  sheet.prepend(layer);
  function render(){
    const n=csv?rows.length:count.validity.valid?count.valueAsNumber:0;
    const empty=csv&&!n;
    get('tool').querySelector('.rd-layout').hidden=empty;
    get('choose').hidden=empty;
    count.setAttribute('aria-invalid',String(!csv&&!n));
    const problems=[],notices=[];
    if(!n)problems.push(csv?error||'Choose a CSV file to begin.':'Enter a whole number from 1 to '+(12-offset)+'.');
    if(n>12-offset)problems.push('Only '+(12-offset)+' of '+n+' labels fit. Start at '+(13-n)+' or earlier, or shorten the list.');
    copies.forEach((copy,i)=>copy.style.display=!csv&&i>=offset&&i<offset+n?'':'none');
    layer.replaceChildren();
    if(csv)rows.forEach((row,i)=>{
      const check=paint(row),pos=positions[i+offset];
      rowSelect.options[i].textContent='Row '+(i+1)+(pos?' · Label '+(i+offset+1):' · No space')+(check.warning?' · Check text or colors':'');
      if(check.warning)(check.blocked?problems:notices).push('Row '+(i+1)+': '+check.warning);
      if(!pos||check.blocked)return;
      const art=artwork();
      art.setAttribute('transform','translate('+(pos.x+72)+' '+(pos.y+72)+')');
      layer.insertBefore(art,null);
    });
    if(!empty){
      const values=csv?rows[active]:drafts[current],check=paint(values);
      get('bg-code').textContent=values[3].toUpperCase();
      get('ink-code').textContent=values[4].toUpperCase();
      get('ring').setAttribute('stroke',check.light>0.18?'#182820':'#fff');
      check.outside.forEach((bad,i)=>fields[i].setAttribute('aria-invalid',String(bad)));
      if(!csv&&check.warning)(check.blocked?problems:notices).push(check.warning);
    }
    const warning=problems[0]||notices[0];
    const summary=warning||n+(n===1?' label':' labels')+' ready from position '+(offset+1)+'. All text fits inside the safe zone.';
    for(const key of ['status','note']){
      get(key).textContent=summary;get(key).classList.toggle('warn',!!warning);
    }
    download.disabled=exporting||!!problems.length;
    get('message').textContent='';
    return n;
  }
  // Snapshot only the artwork. The cut outline and safe-zone ring are siblings.
  async function rasterize(art) {
    const size=1440; // 2 inches at 720 dpi
    const root=svg('svg',{width:size,height:size,viewBox:'-72 -72 144 144'});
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
    const n=render();
    if(download.disabled)return;
    const selected=positions.slice(offset,offset+n);
    const sources=csv?[...layer.children].map(node=>{
      const clone=node.cloneNode(true);clone.removeAttribute('transform');return clone;
    }):[artwork()];
    try {
      exporting=true;
      download.disabled=true;
      download.textContent='Preparing PDF…';
      const images=[];
      for(const source of sources){
        let image=await rasterize(source),filter='';
        if(typeof CompressionStream==='function'){
          const deflated=new Blob([image]).stream().pipeThrough(new CompressionStream('deflate'));
          image=new Uint8Array(await new Response(deflated).arrayBuffer());
          filter='/Filter /FlateDecode ';
        }
        images.push({image,filter});
      }
      const link=document.createElement('a');
      const url=URL.createObjectURL(makePDF(images,selected));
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
  // Single designs reuse one image. CSV rows each have their own image.
  function makePDF(images, selected) {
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
    const refs=images.map((_,i)=>'/L'+i+' '+(4+i)+' 0 R').join(' ');
    object('/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << '+refs+' >> >> /Contents '+(4+images.length)+' 0 R');
    for(const {image,filter} of images)object('/Type /XObject /Subtype /Image /Width 1440 /Height 1440 /ColorSpace /DeviceRGB /BitsPerComponent 8 '+filter+'/Length '+image.length,image);
    const commands = selected.map(({x,y},i) =>
      'q 144 0 0 144 '+x.toFixed(2)+' '+(792-y-144)+' cm /L'+(i%images.length)+' Do Q'
    ).join('\n');
    object('/Length '+commands.length,commands);
    const start = length;
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1)) write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
  }
  get('tool').hidden=false;
  document.getElementById('sheet-preview').hidden=false;
  current=+document.querySelector('#rd-tool fieldset input:checked').value;
  choose(0);loadFields();
  document.fonts.ready.then(render);
})();
