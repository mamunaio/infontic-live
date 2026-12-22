(()=>{
  const $=id=>document.getElementById(id);
  const fields=['person','role','company'].map($);
  const example=()=>['Jordan Lee','Workshop host','Cedar Studio'];
  let single=example(),list=[],batch=false,index=0,start=0,page=0,busy=false,version=0;
  const style=()=>({color:$('accent').value,design:$('design').selectedIndex});
  const current=()=>batch?list[index]:single;
  const slot=i=>({x:49.5+270*(i%2),y:40.5+181.44*Math.floor(i/2)});
  const canvas=document.createElement('canvas');
  canvas.width=1215;canvas.height=840;
  const ctx=canvas.getContext('2d');
  ctx.scale(5,5);
  function draw(row,{design,color},paint=true){
    const [name,role,company]=row.map(v=>v.trim());
    const dark='#192b27';
    const rgb=color.match(/\w\w/g).map(v=>parseInt(v,16));
    const contrast=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>150?'#111111':'#ffffff';
    function rect(x,y,w,h,fill){if(paint){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)}}
    function font(pt,bold){ctx.font=(bold?'bold ':'')+pt+'px Arial, sans-serif'}
    function text(str,x,y,pt,bold=true,fill=dark,align='center'){
      if(!paint)return;
      font(pt,bold);ctx.fillStyle=fill;ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillText(str,x,y);
    }
    const fits=(s,w)=>{const m=ctx.measureText(s);return Math.max(m.width,m.actualBoundingBoxRight+m.actualBoundingBoxLeft)<=w};
    const width=design===3?188:207;
    function error(message){rect(0,0,243,168,'#fff4ed');text('Check badge',121.5,84,14,true,'#913921');return {error:message}}
    if(!name)return error('Enter a name.');
    if(row.some(s=>s.length>160))return error('Shorten the entry to 160 characters or fewer.');
    let lines=[name],size=30;
    const words=name.split(/\s+/);
    for(;size>=12;size--){
      font(size,true);
      if(fits(name,width))break;
      if(size>22)continue;
      let best=Infinity;
      for(let i=1;i<words.length;i++){
        const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
        const max=Math.max(ctx.measureText(a).width,ctx.measureText(b).width);
        if(max<best&&fits(a,width)&&fits(b,width)){best=max;lines=[a,b]}
      }
      if(lines.length===2)break;
    }
    if(size<12)return error('Shorten the name or add a space between names.');
    const left=design===3, x=left?37:121.5,align=left?'left':'center';
    rect(0,0,243,168,'white');
    if(design===0){
      rect(8,8,227,37,color);text('HELLO',121.5,23,17,true,contrast);
      text('my name is',121.5,37,8,false,contrast);rect(8,153,227,7,color);
    }else if(design===1){
      rect(9,9,225,150,color);rect(13,13,217,142,'white');rect(94,26,55,4,color);
    }else if(design===2){
      rect(92,100,59,2,color);
    }else{
      rect(10,10,15,148,color);rect(37,23,38,5,color);rect(80,23,9,5,color);
    }
    const mid=design===0?79:design===2?65:69;
    lines.forEach((s,i)=>text(s,x,mid+(i-(lines.length-1)/2)*(size+3),size,true,dark,align));
    for(const [i,s] of [role,company].entries()){
      let pt=i?11:13;
      for(;pt>=9;pt--){font(pt,!i);if(fits(s,width))break}
      if(pt<9)return error('Shorten the '+(i?'company':'job title')+'.');
      text(s,x,115+i*18,pt,!i,dark,align);
    }
    return {size,lines:lines.length};
  }
  function records(){
    return batch?list:$('copies').validity.valid?Array($('copies').valueAsNumber).fill(single):[];
  }
  function render(){
    const data=records(),look=style(),pages=Math.max(1,Math.ceil((start+data.length)/8));
    page=Math.min(page,pages-1);
    $('try-list').hidden=$('example-note').hidden=!!list.length;
    $('edit-list').hidden=$('review-list').hidden=!batch||!list.length;
    $('review-list').textContent='Preview '+list.length+(list.length===1?' badge':' badges')+' on '+pages+(pages===1?' sheet':' sheets')+' ↓';
    const active=current();
    $('identity').hidden=!active;$('pick').hidden=!batch||!list.length;
    $('hex').textContent=look.color.toUpperCase();
    const preview=$('badge').getContext('2d');
    preview.clearRect(0,0,1215,840);
    if(active){
      const info=draw(active,look);
      preview.drawImage(canvas,0,0);
      $('fit').textContent=info.error||'Name: '+info.size+' pt · '+(info.lines===1?'one line':'two lines')+' · fitted automatically';
      $('fit').classList.toggle('warn',!!info.error);
    }else $('fit').textContent='Choose a file to preview the first guest.';
    $('badge').hidden=!active;
    let problem=data.length?'':batch?'Choose a guest list.':'Enter 1–250 whole copies.';
    const check=batch?list: [single];
    check.forEach((row,i)=>{
      const result=draw(row,look,false);
      if(batch)$('guest').options[i].textContent=(i+1)+' · '+(row[0].trim()||'Missing name')+(result.error?' — check':'');
      if(result.error&&!problem)problem=(batch?'Guest '+(i+1)+': ':'')+result.error;
    });
    $('status').textContent=problem||data.length+(data.length===1?' badge':' badges')+' · '+pages+(pages===1?' sheet':' sheets')+' · starting at position '+(start+1);
    $('status').classList.toggle('warn',!!problem);
    $('export').disabled=!!problem||busy;
    $('page').textContent=(page+1)+' / '+pages;
    $('prev').disabled=!page;$('next').disabled=page+1>=pages;
    const c=$('sheet').getContext('2d');
    c.fillStyle='white';c.fillRect(0,0,1224,1584);
    for(let i=0;i<8;i++){
      const j=page*8+i-start,{x,y}=slot(i),box=[2*x,2*y,486,336];
      if(j<0){c.fillStyle='#e1e6e1';c.fillRect(...box)}
      if(data[j]){draw(data[j],look);c.drawImage(canvas,...box)}
      c.strokeStyle=(batch&&index===j&&data[j])?'#214d39':'#abbcad';c.lineWidth=batch&&index===j&&data[j]?4:1;c.strokeRect(...box);
    }
  }
  function selectGuest(i){
    index=i;page=batch&&list.length?Math.floor((start+i)/8):0;
    $('guest').selectedIndex=i;
    fields.forEach((el,k)=>el.value=current()?.[k]||'');
    render();
  }
  function mode(useList){
    batch=useList;
    $('manual').setAttribute('aria-pressed',String(!batch));$('batch').setAttribute('aria-pressed',String(batch));
    $('imports').hidden=!batch;$('quantity').hidden=batch;selectGuest(0);
  }
  function position(n){
    start=n;
    Array.from($('positions').children).forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===n));b.classList.toggle('skipped',i<n);
    });
    $('place').textContent='Badge '+(n+1)+' · '+(8-n)+' available on page 1';
    selectGuest(index);
  }
  for(let i=0;i<8;i++){
    const b=document.createElement('button');b.type='button';b.textContent=i+1;b.onclick=()=>position(i);$('positions').append(b);
  }
  fields.forEach((f,i)=>f.oninput=()=>{current()[i]=f.value;render()});
  $('copies').oninput=$('design').onchange=$('accent').oninput=render;
  $('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};
  $('manual').onclick=()=>mode(false);$('batch').onclick=()=>mode(true);
  $('guest').onchange=()=>selectGuest($('guest').selectedIndex);
  $('reset').onclick=()=>{
    version++;$('try-list').disabled=false;single=['','',''];list=[];$('guest').replaceChildren();$('upload-note').textContent='';
    $('copies').value=1;$('design').selectedIndex=0;$('accent').value='#214d39';mode(false);position(0);
  };
  async function parse(file){
    if(file.size>2*1024*1024)throw Error('Choose a file no larger than 2 MB.');
    const {csv,xlsx}=await import('./import.js');
    let rows;
    if(/\.xlsx$/i.test(file.name)){
      try{rows=await xlsx(file,{trim:true})}catch{throw Error('Cannot read this workbook. Save an unprotected .xlsx or UTF-8 CSV.')}
    }else if(/\.csv$/i.test(file.name)){
      const result=csv.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()),{skipEmptyLines:'greedy',delimiter:','});
      if(result.errors.length)throw Error('Check the CSV quotation marks.');
      rows=result.data;
    }else throw Error('Choose a .csv or .xlsx file. Convert older .xls files first.');
    const clean=v=>String(v??'').trim().replace(/\s+/g,' ');
    const headers=(rows.shift()||[]).map(s=>clean(s).toLowerCase());
    if(!headers.includes('name')||new Set(headers).size!==headers.length||headers.some(h=>!['name','company','job title'].includes(h)))
      throw Error('Use Name, Company and Job Title as headers. Only Name is required. Remove other columns.');
    const guests=rows.filter(row=>row.some(cell=>clean(cell)));
    if(!guests.length||guests.length>250)throw Error('Include 1–250 guests. Split longer lists into separate files.');
    return guests.map((row,i)=>{
      if(row.length>headers.length)throw Error('Check guest '+(i+1)+' for extra columns. Quote names containing commas.');
      return ['name','job title','company'].map(key=>clean(row[headers.indexOf(key)]));
    });
  }
  async function loadGuests(file){
    const token=++version;
    list=[];$('guest').replaceChildren();selectGuest(0);
    $('try-list').disabled=true;
    $('upload-note').textContent='Reading list…';
    try{
      if(!file){
        const response=await fetch($('sample-book').href);
        if(!response.ok)throw Error('Sample unavailable. Download the workbook and choose the file.');
        file=new File([await response.blob()],'guests.xlsx');
      }
      const guests=await parse(file);if(token!==version)return;
      list=guests;$('upload-note').textContent='';
      $('guest').replaceChildren(...list.map((r,i)=>new Option(r[0],i)));
      selectGuest(0);
    }catch(err){if(token===version)$('upload-note').textContent=err instanceof TypeError?'Use UTF-8 CSV or save as .xlsx.':err.message}
    finally{if(token===version)$('try-list').disabled=false}
  }
  $('guest-file').onchange=e=>{
    const file=e.target.files[0];e.target.value='';
    if(file)loadGuests(file);
  };
  $('try-list').onclick=()=>{if(!list.length)loadGuests()};
  $('one-name').onclick=()=>mode(false);
  $('many-names').onclick=$('excel-link').onclick=()=>mode(true);
  for(const button of document.querySelectorAll('[data-style]')){
    const design=Number(button.dataset.style);
    const color=design===1?'#214d39':'#a74626';
    const guest=design===1?['Priya Shah','Speaker','Juniper Labs']:['Sam Taylor','Check-in','North Studio'];
    draw(guest,{design,color});
    button.querySelector('canvas').getContext('2d').drawImage(canvas,0,0,486,336);
    button.onclick=()=>{
      $('design').selectedIndex=design;$('accent').value=color;render();
      $('design').focus();
    };
  }
  $('style-samples').hidden=false;
  document.querySelector('.badge-shortcuts').hidden=false;
  $('export').onclick=async()=>{
    render();if($('export').disabled)return;
    const data=records().map(r=>r.slice()),first=start,look=style();
    busy=true;$('export').disabled=true;$('export').textContent='Preparing PDF…';
    let failure=false;
    try{
      const {PDFDocument}=await import('./pdf.js');
      const doc=await PDFDocument.create(),images=new Map();
      let paper;
      for(let i=0;i<data.length;i++){
        if(i%8===0){
          $('export').textContent='Preparing '+(i+1)+' / '+data.length;
          await new Promise(resolve=>setTimeout(resolve,0));
        }
        const j=(first+i)%8;
        if(!i||!j)paper=doc.addPage([612,792]);
        const key=JSON.stringify(data[i]);
        if(!images.has(key)){
          draw(data[i],look);
          images.set(key,await doc.embedJpg(canvas.toDataURL('image/jpeg',.96)));
        }
        const {x,y}=slot(j);
        paper.drawImage(images.get(key),{x,y:792-y-168,width:243,height:168});
      }
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}));
      link.download='avery-5395-'+data.length+'-badges.pdf';
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
    }catch{failure=true}
    finally{
      busy=false;$('export').textContent='Download PDF';render();
      if(failure)$('status').textContent='PDF could not be created. Check your connection and try a smaller list.';
    }
  };
  $('badges').hidden=false;mode(false);position(0);
  if(location.hash==='#sheets-guests'){
    try{
      const key='pb-guest-list-v1', pending=JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      const {people,offset,at}=pending;
      if(!Number.isInteger(offset)||offset<0||offset>7||!Number.isFinite(at)||Date.now()-at>300000||
        !Array.isArray(people)||!people.length||people.length>250||
        !people.every(row=>Array.isArray(row)&&row.length===3&&row.every(s=>typeof s==='string')&&row[0].trim()))
        throw Error('Invalid guest list');
      list=people;
      $('guest').replaceChildren(...list.map((row,i)=>new Option(row[0],i)));
      mode(true);position(offset);
      $('upload-note').textContent='Guest list loaded from the Google Sheets planner.';
    }catch{
      mode(true);
      $('upload-note').textContent='Guest list unavailable. Return to the planner and send it again or choose a CSV file.';
    }
    history.replaceState(null,'','#badge-maker');
    $('badge-maker').scrollIntoView();
  }
})();
