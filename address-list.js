// Sheet geometry is shared with the single-address designer, in PDF points.
function setupAddressList({id, positions, sheet, quantity, render, tool}){
  const $=key=>document.getElementById(key);
  const total=positions.length, compact=id===5167, shipping=id===5163;
  const cols=compact?4:2, width=compact?126:288, height=compact?36:shipping?144:72;
  const outlines=Array.from(sheet.children).filter(el=>el.tagName==='rect');
  const single=$('single-mode'), list=$('csv-mode'), save=$('csv-save');
  const preview=$('csv-paper'), ctx=preview.getContext('2d');
  const label=document.createElement('canvas');
  label.width=width*10;label.height=height*10;
  let rows=[], busy=false, version=0, offset=0, wanted=total, error='';
  const slots=[];
  function start(i){
    offset=i;
    const left=total-i;
    $('start-status').textContent='Label '+(i+1)+' · '+left+(left===1?' position available':' positions available');
    $('position-detail').textContent='Row '+(Math.floor(i/cols)+1)+' · Column '+(i%cols+1);
    quantity.max=left;
    $('capacity').textContent=left;
    if(Number.isInteger(wanted)&&wanted>=1&&wanted<=total) quantity.value=Math.min(left,wanted);
    slots.forEach((b,j)=>{
      b.classList.toggle('skipped',j<i);
      b.setAttribute('aria-pressed',String(i===j));
      outlines[j].setAttribute('fill',j<i?'#e4e7e6':'none');
    });
    if(single.getAttribute('aria-pressed')==='true')render();
    else refresh();
  }
  for(let i=0;i<total;i++){
    const b=document.createElement('button');
    b.type='button';b.textContent=i+1;b.setAttribute('aria-label','Start at label '+(i+1));
    b.onclick=()=>start(i);slots.push(b);$('positions').append(b);
  }
  $('reset-start').onclick=()=>start(0);
  quantity.addEventListener('input',()=>wanted=quantity.valueAsNumber);
  const sheetLinks=document.querySelectorAll('a[href="#sheet-preview"]');
  function switchMode(csv){
    single.setAttribute('aria-pressed',String(!csv));list.setAttribute('aria-pressed',String(csv));
    tool.hidden=$('sheet-preview').hidden=csv;
    $('csv-panel').hidden=!csv;
    sheetLinks.forEach(link=>link.setAttribute('href',csv?'#csv-paper':'#sheet-preview'));
    if(csv)refresh();else render();
  }
  single.onclick=()=>switchMode(false);
  list.onclick=()=>switchMode(true);

  // Quoted commas, double quotes, embedded newlines, BOM and CRLF.
  function parse(text){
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
          if(rows.length>total+1) throw Error('More than '+total+' addresses. Split the CSV into smaller sheets.');
          row=[];
        }
      }else if(c==='"'&&!cell&&!closed) quoted=true;
      else if(closed && /\s/.test(c)) continue;
      else if(closed||c==='"') throw Error('Check the quotation marks in the CSV.');
      else cell+=c;
    }
    if(quoted) throw Error('An opening quote has no closing quote.');
    if(rows.length<2) throw Error('Include a header and at least one address.');
    const headers=rows.shift().map(h=>h.toLowerCase());
    const order=['name','street','city','state','zip'].map(h=>headers.indexOf(h));
    if(order.includes(-1)||new Set(headers).size!==headers.length)
      throw Error('Use the sample headers Name, Street, City, State, ZIP without duplicates.');
    return normalize(headers,rows,order);
  }
  const extras=compact?[]:shipping?['company','carton']:['company'];
  function normalize(headers,records,order){
    const unknown=headers.filter(h=>!extras.includes(h)&&!['name','street','city','state','zip'].includes(h));
    if(unknown.length)throw Error('Unexpected column. Use the sample CSV headers for this sheet.');
    return records.map((r,i)=>{
      if(r.length!==headers.length)throw Error('Address '+(i+1)+': check the column count. Quote values containing commas.');
      const [name,street,city,state,zip]=order.map(j=>r[j]);
      if(!name||!street||!city||!state||!zip)throw Error('Address '+(i+1)+': complete Name, Street, City, State and ZIP.');
      return {name,street,city:city+', '+state+' '+zip,company:r[headers.indexOf('company')]||'',carton:r[headers.indexOf('carton')]||''};
    });
  }
  // Use the same font metrics for the sheet and exported document.
  function draw(row,canvas){
    const c=canvas.getContext('2d');
    c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);
    c.fillStyle='#111';
    function line(text,x,y,size,limit,bold=false){
      c.font=(bold?'bold ':'')+size*10+'px Arial, sans-serif';
      const m=c.measureText(text);
      if(Math.max(m.width,m.actualBoundingBoxRight)>limit*10||m.actualBoundingBoxAscent>size*11||m.actualBoundingBoxDescent>size*4)
        throw Error('Text does not fit. Shorten the line “'+text.slice(0,32)+'”.');
      c.fillText(text,x*10,y*10);
    }
    if(shipping){
      const w=row.carton?162:252;
      if(row.sender.every(Boolean)){
        row.sender.forEach((s,i)=>line(s,18,20+12*i,i?9:10,w,!i));
        c.fillStyle='#bfbfbf';c.fillRect(180,525,2520,10);c.fillStyle='#111';
      }
      if(row.carton)line(row.carton,190,31,10,80,true);
      line(row.name,36,row.company?74:82,14,234,true);
      if(row.company)line(row.company,36,90,11,234);
      line(row.street,36,row.company?106:100,11,234);
      line(row.city,36,row.company?122:118,11,234);
    }else{
      const lines=[row.name,row.company,row.street,row.city].filter(Boolean);
      lines.forEach((s,i)=>compact?line(s,6,11+i*9,8,114,!i):
        line(s,18,39.5+(i-(lines.length-1)/2)*(lines.length===4?12:14),i?10:12,252,!i));
    }
  }
  function refresh(){
    const sender=Array.from(document.querySelectorAll('#csv-sender input'),el=>el.value.trim());
    const batch=rows.map(row=>({...row,sender}));
    let issue=error;
    if(batch.length>total-offset)issue='Only '+(total-offset)+' of '+batch.length+' labels fit. Start at '+(total-batch.length+1)+' or earlier, or shorten your CSV.';
    if(sender.some(Boolean)&&!sender.every(Boolean))issue='Complete all three sender lines or leave them all blank.';
    ctx.fillStyle='white';ctx.fillRect(0,0,1224,1584);
    positions.forEach(({x,y},i)=>{
      const box=[2*x,2*y,2*width,2*height];
      if(i<offset){ctx.fillStyle='#e4e7e6';ctx.fillRect(...box)}
      const row=batch[i-offset];
      if(row){
        try{draw(row,label);ctx.drawImage(label,...box)}
        catch(e){issue ||= 'Address '+(i-offset+1)+': '+e.message;ctx.fillStyle='#fce1d7';ctx.fillRect(...box)}
      }
      ctx.strokeStyle='#98a79b';ctx.strokeRect(...box);
    });
    save.disabled=busy||!!issue||!batch.length;
    $('csv-status').classList.toggle('warn',!!issue);
    $('csv-status').textContent=issue||(batch.length?'Ready: '+batch.length+(batch.length===1?' label':' labels')+', starting at '+(offset+1)+'.':'Select a CSV to preview the sheet.');
    return batch;
  }
  $('csv-sender')?.addEventListener('input',refresh);
  $('csv-file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    const token=++version;e.target.value='';rows=[];error='Reading CSV…';refresh();
    try{
      if(file.size>1048576)throw Error('Use a CSV smaller than 1 MB.');
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if(token!==version)return;
      rows=parse(text);error='';
    }catch(e){if(token!==version)return;error=e instanceof TypeError?'Save as UTF-8 CSV and try again.':e.message}
    refresh();
  };
  function reset(){
    version++;rows=[];error='';wanted=total;
    document.querySelectorAll('#csv-sender input').forEach(el=>el.value='');
    start(0);refresh();
  }
  $('csv-clear').onclick=reset;
  async function buildPDF(rows,first){
    const chunks=[], offsets=[0], encoder=new TextEncoder();
    let length=0;
    function write(value){
      const bytes=typeof value==='string'?encoder.encode(value):value;
      chunks.push(bytes);length+=bytes.length;
    }
    function object(body,stream){
      offsets.push(length);
      write((offsets.length-1)+' 0 obj\n<< '+body+' >>\n');
      if(stream){write('stream\n');write(stream);write('\nendstream\n')}
      write('endobj\n');
    }
    write('%PDF-1.4\n');
    write(new Uint8Array([37,230,230,230,230,10]));
    object('/Type /Catalog /Pages 2 0 R');
    object('/Type /Pages /Kids [3 0 R] /Count 1');
    const refs=rows.map((_,i)=>'/L'+i+' '+(i+4)+' 0 R').join(' ');
    object('/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << '+refs+' >> >> /Contents '+(4+rows.length)+' 0 R');
    const canvas=document.createElement('canvas');
    canvas.width=label.width;canvas.height=label.height;
    for(const row of rows){
      draw(row,canvas);
      const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      let gray=new Uint8Array(canvas.width*canvas.height);
      for(let i=0;i<gray.length;i++)gray[i]=rgba[i*4];
      let filter='';
      if(typeof CompressionStream==='function'){
        const compressed=new Blob([gray]).stream().pipeThrough(new CompressionStream('deflate'));
        gray=new Uint8Array(await new Response(compressed).arrayBuffer());
        filter='/Filter /FlateDecode ';
      }
      object('/Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceGray /BitsPerComponent 8 '+filter+'/Length '+gray.length,gray);
    }
    const commands=rows.map((_,i)=>{
      const {x,y}=positions[first+i];
      return 'q '+width+' 0 0 '+height+' '+x.toFixed(2)+' '+(792-height-y).toFixed(2)+' cm /L'+i+' Do Q';
    }).join('\n');
    object('/Length '+commands.length,commands);
    const start=length;
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1))write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
  }

  save.onclick=async()=>{
    const batch=refresh();if(save.disabled)return;
    busy=true;save.disabled=true;save.textContent='Preparing PDF…';
    try{
      const pdf=await buildPDF(batch,offset);
      const a=document.createElement('a');
      a.href=URL.createObjectURL(pdf);
      a.download='avery-'+(shipping?'5163-8163':id)+'-csv-'+batch.length+'.pdf';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    }catch(e){error='Could not export. Please reload your CSV and try again.'}
    finally{busy=false;save.textContent='Download PDF';refresh()}
  };
  $('batch-controls').hidden=false;
  return {get offset(){return offset},reset};
}
