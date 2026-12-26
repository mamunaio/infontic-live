(() => {
  const root = document.querySelector('#designer[data-stock]');
  if (!root) return;
  const stock = root.dataset.stock;
  // All positions in PDF points from the top left of Letter, matching the alignment proofs.
  const [w,h,left,top,dx,dy,cols,rows] = {
    5168:[252,360,36,36,288,360,2,2],
    5126:[612,396,0,0,612,396,1,2],
    22806:[144,144,45,45,189,186,3,4],
    22830:[180,180,18,90,198,216,3,3],
    5294:[180,180,18,31.5,198,182.25,3,4]
  }[stock];
  const circle = w===180, neon=stock==='5294', total=cols*rows;
  const $ = id=>root.querySelector('#ls-'+id);
  const start=$('start'), qty=$('qty'), edit=$('edit'), fields=['top','name','bottom'].map($);
  const initial=fields.map(f=>f.value);
  let common=initial.slice(), overrides={}, active=0, jobs=[];
  const options=(el,count,prefix='')=>{
    el.replaceChildren();
    for(let i=1;i<=count;i++) el.add(new Option(prefix+i,i));
  };
  options(start,total); options(qty,total); qty.value=total;
  const slot = i=>[left+(i%cols)*dx,top+Math.floor(i/cols)*dy];
  function sync(){
    const limit=total-Number(start.value)+1;
    const count=Math.min(Number(qty.value),limit);
    options(qty,limit); qty.value=count;
    edit.replaceChildren(new Option('Shared text','0'));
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
    const color=neon?'#111111':$('color').value;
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
    const sizes=w===612?[25,55,26]:w===252?[16,28,15]:[10,19,10];
    const width=w===612?540:w===252?188:circle?122:108;
    const boldFirst=mode==='id';
    const y=w===612?70:w===252?57:32;
    c.textAlign='center';c.textBaseline='middle';
    let error='',small=false;
    if(!lines[1].trim())error='Enter a main heading';
    const order=boldFirst?[1,0,2]:[0,1,2];
    if(boldFirst&&!lines[0].trim())error='Enter the box ID';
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
        if(neon){c.fillStyle=$('paper').value;c.beginPath();c.arc(x+90,y+90,90,0,Math.PI*2);c.fill();}
        c.drawImage(canvas,x-bleed,y-bleed,w+2*bleed,h+2*bleed);
        if(i===focus){
          canvas.style.background=neon?$('paper').value:'white';
          canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Position '+i+' — '+lines.join(', '));
          $('zoom').replaceChildren(canvas);
          $('zoom').classList.toggle('round',circle);
          $('caption').textContent='Position '+i+(bleed?' · Includes 1/16″ extra color beyond the cut':' · Finished shape');
        }
      }
      c.strokeStyle='#929c96';c.lineWidth=1;c.beginPath();
      if(circle)c.arc(x+90,y+90,90,0,Math.PI*2);else c.rect(x,y,w,h);
      c.stroke();
    }
    const custom=jobs.filter(j=>j.lines!==common).length;
    $('status').textContent=error||('Positions '+first+'–'+last+' of '+total+' · '+custom+' custom.'+
      (custom===jobs.length?' All selected positions have their own text.':'')+(small?' Check small type on paper.':''));
    $('status').classList.toggle('invalid',!!error);
    $('pdf').disabled=!!error;
  }
  root.querySelector('form').onsubmit=e=>e.preventDefault();
  root.addEventListener('input',e=>{
    const target=e.target;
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
    root.querySelector('form').reset();common=initial.slice();overrides={};active=0;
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
