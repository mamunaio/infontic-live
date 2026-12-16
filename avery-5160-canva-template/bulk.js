(() => {
  const $=id=>document.getElementById(id);
  const blank=()=>['','',''];
  const sample=['Jordan Lee','123 Example St Apt 4B','Sample City, ZZ 00000'];
  const data={one:[sample.slice()],many:[blank()],csv:[]};
  const names=['Recipient','Street and unit','City, state and ZIP'];
  const preview=$('label-preview'), paper=$('paper'), save=$('save-pdf');
  const temp=document.createElement('canvas');
  temp.width=1512; temp.height=576;
  let mode='one', active=0, busy=false, importId=0, importError='';
  const position=i=>[13.5+198*(i%3),36+72*Math.floor(i/3)];
  let offset=0, requestedCopies=30;
  const slots=[];
  function chooseStart(index){
    offset=index;
    const available=30-offset;
    $('start-status').textContent='Label '+(index+1)+' · '+available+(available===1?' position available':' positions available');
    $('position-detail').textContent='Row '+(Math.floor(index/3)+1)+' · Column '+(index%3+1);
    $('copies').max=available;
    $('capacity').textContent=available;
    if(Number.isInteger(requestedCopies)&&requestedCopies>=1&&requestedCopies<=30)
      $('copies').value=Math.min(requestedCopies,available);
    slots.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===index));
      button.classList.toggle('skipped',i<index);
    });
    render();
  }
  for(let i=0;i<30;i++){
    const button=document.createElement('button');
    button.type='button';button.textContent=i+1;
    button.setAttribute('aria-label','Start at label '+(i+1));
    button.onclick=()=>chooseStart(i);
    slots.push(button);$('positions').append(button);
  }
  $('reset-start').onclick=()=>chooseStart(0);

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
          if(rows.length>31) throw Error('More than 30 addresses. Split the CSV into smaller sheets.');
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
    const columns=['name','street','city','state','zip'];
    if(headers.some(h=>!columns.includes(h)))
      throw Error('Unrecognized CSV column. Include apartment or unit numbers in Street and use only Name, Street, City, State, ZIP.');
    const order=columns.map(h=>headers.indexOf(h));
    if(order.includes(-1)||new Set(headers).size!==headers.length)
      throw Error('Use the sample headers Name, Street, City, State, ZIP without duplicates.');
    return rows.map((r,i)=>{
      if(r.length!==headers.length) throw Error('Check the column count in address '+(i+1)+'. Quote fields that contain commas.');
      const [name,street,city,state,zip]=order.map(j=>r[j]);
      if(!city||!state||!zip) throw Error('Fill in City, State and ZIP for address '+(i+1)+'.');
      return [name,street,city+', '+state+' '+zip];
    });
  }

  function editor(){
    const rows=data[mode];
    if(mode==='csv') $('file-info').textContent=rows.length
      ? rows.length+(rows.length===1?' address':' addresses')+' in this list. Review or edit below.'
      : '';
    active=Math.max(0,Math.min(active,rows.length-1));
    $('quantity').hidden=$('sample').hidden=mode!=='one';
    $('import-tools').hidden=mode!=='csv';
    $('add').hidden=mode==='one'||(mode==='csv'&&!rows.length);
    $('entries').replaceChildren();
    rows.forEach((row,i)=>{
      const item=document.createElement('div');
      if(mode!=='one'){
        const title=document.createElement('strong');
        title.textContent='Address '+(i+1);
        item.append(title);
        if(rows.length>1){
          const remove=document.createElement('button');
          remove.type='button';remove.textContent='Remove';
          remove.setAttribute('aria-label','Remove address '+(i+1));
          remove.onclick=()=>{rows.splice(i,1);active=i;editor()};
          item.append(remove);
        }
      }
      row.forEach((value,j)=>{
        const label=document.createElement('label'), input=document.createElement('input');
        label.textContent=names[j];
        input.autocomplete='off';input.spellcheck=false;input.value=value;
        input.onfocus=()=>{active=i;render()};
        input.oninput=()=>{row[j]=input.value;active=i;render()};
        label.append(input);item.append(label);
      });
      $('entries').append(item);
    });
    render();
  }

  // Identical measurements and typography for the previews and PDF.
  function draw(row,canvas){
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    const issues=[];
    row.forEach((value,j)=>{
      const text=value.trim();
      ctx.font=(j===0?'bold ':'')+'80px Arial, sans-serif';
      const m=ctx.measureText(text);
      const invalid=!text||m.width>169*8||m.actualBoundingBoxAscent>90||m.actualBoundingBoxDescent>32;
      if(invalid)issues.push({index:j,msg:names[j]+(!text?' is empty.':' does not fit. Shorten this line.')});
      ctx.fillStyle=invalid?'#992f16':'#111';
      ctx.fillText(text,80,208+j*112);
    });
    return issues;
  }
  function render(){
    const rows=data[mode], qty=$('copies');
    const n=mode==='one'?(qty.validity.valid?qty.valueAsNumber:0):rows.length;
    const ctx=paper.getContext('2d');
    ctx.fillStyle='white';ctx.fillRect(0,0,1224,1584);
    const errors=[], available=30-offset;
    $('add').disabled=rows.length>=available;
    if(n>available)errors.push(n+' addresses exceed the '+available+' available. Start at label '+(31-n)+' or earlier, or shorten the list.');
    if(!n)errors.push(mode==='one'?'Enter a whole number from 1 to '+available+'.':importError||'Choose a CSV file to begin.');
    if(!rows.length)preview.getContext('2d').clearRect(0,0,1512,576);
    rows.forEach((row,i)=>{
      const canvas=i===active?preview:temp;
      const issues=draw(row,canvas);
      if(issues.length)errors.push('Address '+(i+1)+' — '+issues[0].msg);
      $('entries').children[i].querySelectorAll('input').forEach((input,j)=>{
        input.setAttribute('aria-invalid',String(issues.some(e=>e.index===j)));
      });
      for(let k=i;k<Math.min(n,available);k+=rows.length){
        const [x,y]=position(offset+k);
        ctx.drawImage(canvas,x*2,y*2,378,144);
      }
    });
    ctx.strokeStyle='#abbcad';
    for(let i=0;i<30;i++){
      const [x,y]=position(i);
      if(i<offset){ctx.fillStyle='#e4e7e6';ctx.fillRect(x*2,y*2,378,144)}
      ctx.strokeRect(x*2,y*2,378,144);
    }
    $('current').textContent=rows.length?'Address '+(active+1)+' preview':'Label preview';
    $('feedback').textContent=errors[0]||n+(n===1?' label':' labels')+' ready from position '+(offset+1)+' on one US Letter sheet.';
    $('feedback').classList.toggle('warn',!!errors.length);
    save.disabled=busy||!!errors.length;
    return n;
  }
  document.querySelectorAll('#bulk-tool fieldset input').forEach(r=>r.onchange=()=>{
    mode=r.id;active=0;editor();
  });
  $('copies').oninput=()=>{requestedCopies=$('copies').valueAsNumber;render()};
  $('sample').onclick=()=>{data.one=[sample.slice()];editor()};
  $('add').onclick=()=>{
    if(data[mode].length>=30-offset)return;
    active=data[mode].push(blank())-1;
    editor();$('entries').lastElementChild.querySelector('input').focus();
  };
  $('clear').onclick=()=>{
    importId++;importError='';$('file').value='';$('file-info').textContent='';
    data.one=[blank()];data.many=[blank()];data.csv=[];active=0;
    requestedCopies=30;editor();chooseStart(0);
  };
  $('file').onchange=async()=>{
    const file=$('file').files[0];
    if(!file)return;
    const id=++importId;
    $('file').value='';
    importError='Reading CSV…';data.csv=[];$('file-info').textContent='';editor();
    try{
      if(file.size>1024*1024)throw Error('Use a CSV smaller than 1 MB.');
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if(id!==importId)return;
      data.csv=parse(text);importError='';
    }catch(e){
      if(id!==importId)return;
      importError=e instanceof TypeError?'Save the file as UTF-8 CSV and try again.':e.message;
    }
    if(mode==='csv'){active=0;editor()}
  };
  async function buildPDF(rows,n,first){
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
    canvas.width=1512;canvas.height=576;
    for(const row of rows){
      draw(row,canvas);
      const rgba=canvas.getContext('2d').getImageData(0,0,1512,576).data;
      let gray=new Uint8Array(1512*576);
      for(let i=0;i<gray.length;i++)gray[i]=rgba[i*4];
      let filter='';
      if(typeof CompressionStream==='function'){
        const compressed=new Blob([gray]).stream().pipeThrough(new CompressionStream('deflate'));
        gray=new Uint8Array(await new Response(compressed).arrayBuffer());
        filter='/Filter /FlateDecode ';
      }
      object('/Type /XObject /Subtype /Image /Width 1512 /Height 576 /ColorSpace /DeviceGray /BitsPerComponent 8 '+filter+'/Length '+gray.length,gray);
    }
    const commands=Array.from({length:n},(_,i)=>{
      const [x,y]=position(first+i);
      return 'q 189 0 0 72 '+x+' '+(720-y)+' cm /L'+(i%rows.length)+' Do Q';
    }).join('\n');
    object('/Length '+commands.length,commands);
    const start=length;
    write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
    for(const offset of offsets.slice(1))write(String(offset).padStart(10,'0')+' 00000 n \n');
    write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n');
    return new Blob(chunks,{type:'application/pdf'});
  }
  save.onclick=async()=>{
    const n=render();
    if(save.disabled)return;
    busy=true;save.disabled=true;save.textContent='Preparing PDF…';
    let failed=false;
    try{
      const pdf=await buildPDF(data[mode].map(row=>row.slice()),n,offset);
      const link=document.createElement('a');
      link.href=URL.createObjectURL(pdf);
      link.download='avery-5160-'+n+(n===1?'-label.pdf':'-labels.pdf');
      document.body.append(link);link.click();link.remove();
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    }catch(error){failed=true}
    finally{
      busy=false;save.textContent='Download PDF';render();
      if(failed)$('feedback').textContent='PDF creation failed. Try a smaller batch or a current browser.';
    }
  };
  $('bulk-tool').hidden=false;
  $('bulk-sheet').hidden=false;
  mode=document.querySelector('#bulk-tool input:checked').id;
  let sheetOffset=0;
  if(location.hash==='#sheets-import'){
    try{
      const key='pb-sheets-v1', payload=JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if(!payload || !(Date.now()-payload.at<300000) || !Array.isArray(payload.addresses) ||
         !payload.addresses.length || payload.addresses.length>30 ||
         !payload.addresses.every(row=>Array.isArray(row)&&row.length===3&&row.every(v=>typeof v==='string'&&v.trim())))
        throw Error('Invalid list');
      const first=payload.offset??0;
      if(!Number.isInteger(first)||first<0||first+payload.addresses.length>30)throw Error('Invalid start');
      sheetOffset=first;
      data.csv=payload.addresses;
    }catch(e){importError='List unavailable. Return to the Google Sheets preview and send it again, or choose a CSV file.'}
    mode='csv';$('csv').checked=true;
    history.replaceState(null,'','#bulk-maker');
    $('bulk-maker').scrollIntoView();
  }
  editor();chooseStart(sheetOffset);
})();
