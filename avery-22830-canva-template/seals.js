(() => {
  const root = document.querySelector('#designer[data-stock]');
  if (!root) return;
  const stock = root.dataset.stock;
  // All positions in PDF points from the top left of Letter, matching the alignment proofs.
  const [w,h,left,top,dx,dy,cols,rows]=[180,180,18,90,198,216,3,3];
  const total=cols*rows, circle=true;
  const $ = id=>root.querySelector('#ls-'+id);
  const start=$('start'), qty=$('qty'), edit=$('edit'), fields=['top','name','bottom','color'].map($);
  const initial=fields.map(f=>f.value);
  let common=initial.slice(), overrides={}, active=0, jobs=[];
  const options=(el,count,prefix='')=>{
    el.replaceChildren();
    for(let i=1;i<=count;i++) el.add(new Option(prefix+i,i));
  };
  options(start,total); options(qty,total); qty.value=total;
  const slot = i=>[left+(i%cols)*dx,top+Math.floor(i/cols)*dy];
  const designs={
    Soap:initial, Candle:['GLOW','Sea Salt','Soy candle','#173759'], Jar:['ORCHARD','Fig Jam','Small batch','#51294c'],
    Gift:['JUST FOR','You','With love','#873920'], Bakery:['BAKE SHOP','Cocoa','Fresh today','#111111']
  };
  let logo=null;
  function removeLogo(){
    logo=null;$('logo').value='';$('remove').hidden=true;$('logostatus').textContent='Choose a square logo for the best fit.';
  }
  $('remove').onclick=()=>{removeLogo();render()};
  $('logo').onchange=async()=>{
    const file=$('logo').files[0], group=root.querySelector('fieldset');
    if(!file)return;
    group.disabled=true;
    try{
      if(file.size>5000000||!['image/png','image/jpeg'].includes(file.type))throw Error();
      const img=await createImageBitmap(file);
      const ratio=Math.min(1,512/Math.max(img.width,img.height));
      logo=document.createElement('canvas');
      logo.width=Math.max(1,Math.round(img.width*ratio));logo.height=Math.max(1,Math.round(img.height*ratio));
      logo.getContext('2d').drawImage(img,0,0,logo.width,logo.height);img.close();
      $('remove').hidden=false;$('logostatus').textContent='Logo applied to all selected labels.'+(Math.max(logo.width,logo.height)<100?' Check this small image on a proof.':'');
    }catch{removeLogo();$('logostatus').textContent='No logo applied. Choose a valid PNG or JPEG up to 5 MB.'}
    finally{group.disabled=false;render()}
  };
  function mapLabels(){
    $('row').disabled=!active;
    $('map').replaceChildren();
    for(let i=1;i<=total;i++){
      const button=document.createElement('button');
      button.type='button';
      button.disabled=i<+start.value||i>=+start.value + +qty.value;
      button.textContent=i+' · '+(button.disabled?'—':(overrides[i]||common)[1]);
      button.title=button.textContent;if(!button.disabled)button.style.setProperty('--swatch',(overrides[i]||common)[3]);
      button.setAttribute('aria-pressed',String(active===i));
      button.onclick=()=>{active=i;sync();render();$('map').children[i-1].focus({preventScroll:true});$('name').focus()};
      $('map').append(button);
    }
  }
  $('preset').onchange=()=>{
    const lines=designs[$('preset').value];
    if(!lines)return;
    if(active)overrides[active]=lines.slice();else common=lines.slice();
    sync();render();
  };
  $('row').onclick=()=>{
    if(!active)return;
    const first=1+3*Math.floor((active-1)/3), lines=overrides[active]||common;
    for(let i=first;i<first+3;i++)if(i>=+start.value&&i<+start.value + +qty.value)overrides[i]=lines.slice();
    sync();render();
  };
  function parse(text,limit){
    const rows=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/).filter(line=>line.trim());
    if(!rows.length||rows.shift().replace(/["\s]/g,'').toLowerCase()!=='brand,product,detail,color,copies'||!rows.length)
      throw Error('Use the example header and at least one data row.');
    const labels=[];
    rows.forEach((row,k)=>{
      const fail=msg=>{throw Error('Row '+(k+2)+': '+msg)};
      const parts=[], token=/("(?:[^"]|"")*"|[^",]*),/gy;
      let pos=0,match;
      while((match=token.exec(row+','))){
        parts.push(match[1].replace(/^"|"$/g,'').replace(/""/g,'"').trim());pos=token.lastIndex;
      }
      if(pos!==row.length+1||parts.length!==5)fail('Use five fields. Quote text containing a comma.');
      const count=parts.pop();
      const ink=Array.from($('color').options).find(o=>o.text.toLowerCase()===parts[3].toLowerCase());
      if(!ink)fail('Choose a listed ink color.');
      parts[3]=ink.value;
      if(!/^[1-9]\d*$/.test(count))fail('Copies must be a positive whole number.');
      if(labels.length+Number(count)>limit)fail('Only '+limit+' labels fit from this start. Reduce copies or split the file.');
      if(parts.some(s=>s.length>72))fail('Use at most 72 characters per field.');
      const issue=draw(parts,2).error;
      if(issue)fail(issue+'.');
      for(let j=0;j<+count;j++)labels.push(parts.slice());
    });
    return labels;
  }
  $('load').onclick=async()=>{
    $('msg').classList.remove('success');
    const file=$('csv').files[0],group=root.querySelector('fieldset');
    group.disabled=true;
    try{
      if(!file||file.size>50000)throw Error('Choose a CSV under 50 KB.');
      const batch=parse(await file.text(),total+1-start.value);
      overrides={};active=+start.value;qty.value=batch.length;
      batch.forEach((lines,i)=>overrides[active+i]=lines);
      sync();render();$('msg').classList.add('success');$('msg').textContent='Imported '+batch.length+' labels. Choose a position to edit it.';
    }catch(err){$('msg').textContent=err.message+' Your labels are unchanged.'}
    finally{group.disabled=false;}
  };

  function sync(){
    $('preset').value='';
    const limit=total-Number(start.value)+1;
    const count=Math.min(Number(qty.value),limit);
    options(qty,limit); qty.value=count;
    const full=Array.from({length:count},(_,i)=>+start.value+i).every(i=>overrides[i]);
    if(full&&!active)active=+start.value;
    edit.replaceChildren(new Option('Shared design','0'));
    edit.options[0].disabled=full;
    for(let i=+start.value;i<+start.value+count;i++)
      edit.add(new Option('Position '+i+(overrides[i]?' • custom':''),i));
    edit.value=String(active);
    if(!edit.value){ active=0; edit.value='0'; }
    fields.forEach((f,i)=>f.value=(overrides[active]||common)[i]);
    $('inherit').hidden=!active;
  }
  // Render the same bitmap for the preview and the downloaded sheet.
  function draw(lines,scale){
    const mode=$('mode').value, bleed=mode==='bleed'?4.5:0;
    const color=lines[3];
    const canvas=document.createElement('canvas');
    canvas.width=Math.round((w+2*bleed)*scale);
    canvas.height=Math.round((h+2*bleed)*scale);
    const c=canvas.getContext('2d');
    c.scale(canvas.width/(w+2*bleed),canvas.height/(h+2*bleed));
    c.translate(bleed+w/2,bleed+h/2);
    const frame=inset=>{
      c.beginPath();
      if(circle)c.arc(0,0,w/2-inset,0,2*Math.PI);
      else c.rect(-w/2+inset,-h/2+inset,w-2*inset,h-2*inset);
    };
    const rim=mode==='wide'?12:mode==='thin'?6:mode==='ink'?10:9;
    c.fillStyle=color;c.strokeStyle=color;
    if(bleed || mode==='fill'){frame(bleed?-bleed:rim);c.fill();c.fillStyle='#fff';}
    else if(mode!=='plain'){
      frame(w>200?24:rim);c.lineWidth=w>200?2:1.3;c.stroke();
      if(mode==='double'){frame(14);c.stroke();}
    }
    const font=$('font').value;
    const sizes=[10,19,10], width=122, y=32;
    c.textAlign='center';c.textBaseline='middle';
    if(logo){
      const ratio=21/Math.max(logo.width,logo.height);
      const a=logo.width*ratio,b=logo.height*ratio;
      c.save();c.fillStyle='#fff';c.beginPath();c.arc(0,-56,15,0,Math.PI*2);c.fill();
      c.drawImage(logo,-a/2,-56-b/2,a,b);c.restore();
    }
    let error='',small=false;
    if(!lines[1].trim())error='Enter a main heading';
    const order=[0,1,2];
    for(let i=0;i<3;i++){
      const text=lines[order[i]].trim();
      if(!text)continue;
      let size=sizes[i];
      const max=circle&&i!==1?102:width;
      for(;;){
        c.font=(i===1?'bold ':'')+size+'px '+font;
        if(c.measureText(text).width<=max)break;
        if(size<=8){error='Shorten the '+fields[order[i]].parentElement.firstChild.textContent.trim().toLowerCase();break;}
        size-=0.5;
      }
      if(size<10)small=true;
      c.fillText(text,0,(i-1)*y,max);
    }
    if(mode!=='plain'){
      c.strokeStyle=c.fillStyle;c.lineWidth=0.8;
      for(const sign of [-1,1]){
        c.beginPath();c.moveTo(-width*.22,sign*y*.52);c.lineTo(width*.22,sign*y*.52);c.stroke();
      }
    }
    return {canvas,bleed,error,small};
  }
  function render(){
    mapLabels();
    const sheet=$('sheet'), c=sheet.getContext('2d');
    c.clearRect(0,0,612,792);
    jobs=[];let error='',small=false;
    const first=+start.value, last=first+Number(qty.value)-1;
    const focus=active||Array.from({length:+qty.value},(_,i)=>first+i).find(i=>!overrides[i])||first;
    for(let i=1;i<=total;i++){
      const [x,y]=slot(i-1);
      if(i>=first&&i<=last){
        const lines=overrides[i]||common;
        const {canvas,bleed,error:issue,small:tiny}=draw(lines,2);
        if(issue&&!error)error=issue+' at position '+i+'.';
        small ||= tiny;
        jobs.push({lines,x,y});
        c.drawImage(canvas,x-bleed,y-bleed,w+2*bleed,h+2*bleed);
        if(i===focus){
          const guide=$('view').value==='guide';
          const view=document.createElement('canvas'), v=view.getContext('2d');
          const radius=90+(guide?bleed:0);
          view.width=view.height=radius*4;
          v.translate(2*radius,2*radius);
          v.drawImage(canvas,-canvas.width/2,-canvas.height/2);
          if(guide){
            for(const r of [90,81]){
              v.setLineDash(r===90?[]:[8,5]);v.beginPath();v.arc(0,0,r*2,0,2*Math.PI);
              v.lineWidth=3;v.strokeStyle='white';v.stroke();v.lineWidth=1.5;v.strokeStyle='#111';v.stroke();
            }
          }
          view.setAttribute('role','img');view.setAttribute('aria-label','Position '+i+' — '+lines.slice(0,3).join(', '));
          $('zoom').replaceChildren(view);
          $('caption').textContent='Position '+i+(guide?' · Solid cut / dashed safe area':' · Finished 2½″ label');
        }
      }
      c.strokeStyle='#929c96';c.lineWidth=1;c.beginPath();
      if(circle)c.arc(x+90,y+90,90,0,Math.PI*2);else c.rect(x,y,w,h);
      c.stroke();
    }
    const custom=jobs.filter(j=>j.lines!==common).length;
    $('status').textContent=error||('Positions '+first+'–'+last+' of '+total+' · '+custom+' custom.'+
      (custom===jobs.length?' All selected positions have their own design.':'')+(small?' Check small type on paper.':''));
    $('status').classList.toggle('invalid',!!error);
    $('pdf').disabled=!!error;
  }
  root.querySelector('form').onsubmit=e=>e.preventDefault();
  root.addEventListener('input',e=>{
    const target=e.target;
    if(target===$('preset')||target===$('logo'))return;
    if(target===$('csv')){$('msg').textContent='';return;}
    $('msg').textContent='';
    if(fields.includes(target))$('preset').value='';
    if(target===edit)active=+edit.value;
    if(fields.includes(target)){
      const values=fields.map(f=>f.value);
      if(active){ overrides[active]=values;edit.selectedOptions[0].text='Position '+active+' • custom'; }
      else common=values;
    }
    if([start,qty,edit].includes(target))sync();
    render();
  });
  $('inherit').onclick=()=>{delete overrides[active];sync();render();};
  $('reset').onclick=()=>{
    $('msg').textContent='';removeLogo();root.querySelector('form').reset();common=initial.slice();overrides={};active=0;
    start.value='1';options(qty,total);qty.value=total;sync();render();
  };
  $('pdf').onclick=async()=>{
    const group=root.querySelector('fieldset');
    group.disabled=true;$('pdf').textContent='Building PDF…';
    try{
      const {PDFDocument}=await import('/avery-5395-canva-template/pdf.js');
      const pdf=await PDFDocument.create(), page=pdf.addPage([612,792]), cache=new Map();
      for(const {lines,x,y} of jobs){
        const key=JSON.stringify(lines);
        if(!cache.has(key)){
          const {canvas,bleed}=draw(lines,300/72);
          const blob=await new Promise(done=>canvas.toBlob(done,'image/png'));
          cache.set(key,{image:await pdf.embedPng(await blob.arrayBuffer()),bleed});
        }
        const {image,bleed}=cache.get(key);
        page.drawImage(image,{x:x-bleed,y:792-y-h-bleed,width:w+2*bleed,height:h+2*bleed});
      }
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}));
      link.download='avery-'+stock+'-'+jobs.length+'-labels.pdf';
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    }catch(e){$('status').textContent='Could not build this PDF. Check your connection and try again.';console.error(e);}
    finally{group.disabled=false;$('pdf').textContent='Download custom PDF';}
  };
  sync();render();
})();
