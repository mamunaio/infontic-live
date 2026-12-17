// Avery cut positions in PDF points, shared geometry with the Label Size Calculator.
const catalog = [
['5160 / 8160 / 5260 / 18660',189,72,3,10,13.5,36,9,0],
    ['5161 / 8161',288,72,2,10,11.25,36,13.5,0],
    ['5162 / 8162',288,96,2,7,11.25,60,13.5,0],
    ['5163 / 8163',288,144,2,5,11.25,36,13.5,0],
    ['5164',288,240,2,3,11.25,36,13.5,0],
    ['5167 / 8167',126,36,4,20,21.6,36,21.6,0],
    ['5168',252,360,2,2,36,36,36,0],
    ['5195',126,47.52,4,15,21.6,39.6,21.6,0],
    ['5126',612,396,1,2,0,0,0,0],
    ['5266',247.5,48,2,15,38.25,36,40.5,0],
    ['5366',247.5,48,2,15,38.25,36,40.5,0],
    ['5395',243,168,2,4,49.5,40.5,27,13.44],
    ['22806',144,144,3,4,45,45,45,42,'square'],
    ['22807',144,144,3,4,45,45,45,42,'round'],
    ['5294',180,180,3,4,18,31.5,18,2.25,'round'],
    ['22830',180,180,3,3,18,90,18,0,'round']
];
const $ = id => document.getElementById(id);
const stock = $('stock'), paper = $('paper'), scale = $('scale'), sheet = $('sheet');
const letter = [612,792], a4 = [210*72/25.4,297*72/25.4];
const fmt = value => Number(value.toFixed(3));
const size = (w,h) => fmt(w/72)+' × '+fmt(h/72)+' in · '+fmt(w*25.4/72)+' × '+fmt(h*25.4/72)+' mm';
const matches = (w,h,[a,b]) => Math.abs(w-a)<=1 && Math.abs(h-b)<=1;
const kind = (w,h) => matches(w,h,letter) ? 'US Letter' : matches(h,w,letter) ? 'Letter landscape' :
  matches(w,h,a4) ? 'A4' : matches(h,w,a4) ? 'A4 landscape' : 'Custom size';
for(const [codes] of catalog) stock.add(new Option('Avery '+codes,codes.split(' ')[0]));
let task, doc, pages=[], num=0, run=0, paint=0, render, art;
function grid(g,layout,color,dash){
  const [,w,h,cols,rows,x,y,gx,gy,shape]=layout;
  g.strokeStyle=color; g.lineWidth=1.7; g.setLineDash(dash);
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
    const left=x+c*(w+gx),top=y+r*(h+gy);
    g.beginPath();
    if(shape==='round') g.arc(left+w/2,top+h/2,w/2,0,Math.PI*2);
    else g.rect(left,top,w,h);
    g.stroke();
  }
}
function update(){
  const [W,H] = paper.value==='A4'?a4:letter;
  const [w,h]=pages[num]||letter, f=Number(scale.value)/100;
  const layout=catalog.find(row=>row[0].split(' ')[0]===stock.value);
  const same=matches(w,h,[W,H]), spills=(w*f>W+1||h*f>H+1);
  $('format').textContent=kind(w,h);
  $('size').textContent=size(w,h);
  $('scaled').textContent=size(w*f,h*f);
  $('rate').textContent=scale.value+'%';
  document.querySelectorAll('[data-rate]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rate===scale.value));
  const issues=[];
  if(!same) issues.push(w>h?'Landscape page. Check rotation and re-export the full portrait sheet.':'Page and paper differ. Match the design to the paper before printing.');
  if(layout && paper.value==='A4') issues.push('These Avery layouts require US Letter. Select Letter or choose a general A4 check.');
  if(spills) issues.push('Some of the page falls beyond the sheet.');
  if(f!==1) issues.push('A 10-inch span becomes '+fmt(10*f)+' in. Choose Actual size (100%) for a pre-spaced sheet.');
  $('overlay').disabled=!layout||paper.value!=='Letter';
  $('status').classList.toggle('warn',!!issues.length);
  $('verdict').textContent=(pages.length?'':'Demo · ')+(issues.length?'Check before printing':'Page size and scale match');
  $('advice').textContent=issues.join(' ')|| (layout?'Compare the design with the dashed cuts.':'Verify the label positions against your template.')+' Printer margins still apply.';
  $('legend').textContent=layout && paper.value==='Letter'?'Orange dashes show Avery '+stock.value+' cuts on Letter.':'The outline shows your selected sheet.';
  const z=Number($('zoom').value)/100;
  sheet.width=Math.round(W*2); sheet.height=Math.round(H*2); sheet.style.width=(z*100)+'%';
  const g=sheet.getContext('2d');
  g.scale(sheet.width/W,sheet.height/H);
  g.fillStyle='#d8ded7'; g.fillRect(0,0,W,H);
  g.save();g.translate((W-w*f)/2,(H-h*f)/2);g.scale(f,f);
  g.fillStyle='white';g.fillRect(0,0,w,h);
  if(art) g.drawImage(art,0,0,w,h);
  else if(!pages.length) grid(g,catalog[0],'#235644',[]);
  g.restore();
  if(layout && paper.value==='Letter' && $('overlay').checked) grid(g,layout,'#bc521e',[7,5]);
  else $('legend').textContent='The outline shows your selected sheet. Cut guides are off.';
  sheet.setAttribute('aria-label',kind(w,h)+' at '+scale.value+'% on '+paper.value+'. '+$('legend').textContent);
}
function reset(){
  run++; paint++; render?.cancel(); task?.destroy().catch(()=>{});
  task=doc=render=art=null;pages=[];num=0;
  $('file').value='';$('message').textContent='';$('pager').hidden=true;
  $('which').textContent='Demo · 5160 grid';$('summary').textContent='';
  $('overlay').checked=true;scale.value=100;stock.value='5160';paper.value='Letter';$('zoom').value=100;
  $('frame').hidden=false;update();
}
async function show(index){
  const token=++paint;render?.cancel();num=index;art=null;
  $('page').textContent='Page '+(index+1)+' of '+pages.length;
  $('prev').disabled=index===0;$('next').disabled=index===pages.length-1;
  $('message').textContent='Drawing page…';$('frame').hidden=true;update();
  try{
    const page=await doc.getPage(index+1);
    if(token!==paint)return;
    const factor=Math.min(3,2100/Math.max(...pages[index]));
    const viewport=page.getViewport({scale:factor});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    render=page.render({canvas,canvasContext:canvas.getContext('2d'),viewport});
    await render.promise;
    if(token!==paint)return;
    art=canvas; $('frame').hidden=false; $('message').textContent='';update();
  }catch(e){
    if(token===paint)$('message').textContent='Preview unavailable. The page dimensions are still shown. Inspect the original PDF in Acrobat.';
  }
}
async function openPDF(file,sample=false){
  if(!file&&!sample)return;
  const previous=[paper.value,stock.value];
  reset();
  if(!sample){ [paper.value,stock.value]=previous; update(); }
  const token=run;
  try{
    if(sample){
      const response=await fetch('/downloads/avery-address-labels-alignment.pdf');
      if(!response.ok)throw Error();
      file=await response.blob();
    }
    if(token!==run)return;
    if(!file.size||file.size>25*1024*1024)throw Error('limit');
    $('message').textContent='Reading PDF on this device…';
    const data=new Uint8Array(await file.arrayBuffer());
    if(!new TextDecoder().decode(data.subarray(0,1024)).includes('%PDF-'))throw Error('format');
    const pdf=await import('./pdfjs.js');
    if(token!==run)return;
    pdf.GlobalWorkerOptions.workerSrc=new URL('./pdfjs-worker.js',import.meta.url).href;
    task=pdf.getDocument({data,useWasm:false,useWorkerFetch:false,isEvalSupported:false,maxImageSize:40000000});
    const loaded=await task.promise;
    if(token!==run)return;
    if(loaded.numPages>100)throw Error('pages');
    const sizes=[];
    for(let i=1;i<=loaded.numPages;i++){
      const page=await loaded.getPage(i);
      if(token!==run)return;
      const {width,height}=page.getViewport({scale:1});
      if(![width,height].every(n=>Number.isFinite(n)&&n>0))throw Error();
      sizes.push([width,height]);
    }
    pages=sizes; doc=loaded;
    $('which').textContent=sample?'5160 alignment PDF':file.name;
    $('pager').hidden=false;
    $('summary').textContent=sizes.some(([w,h])=>!matches(w,h,sizes[0]))?
      'Mixed sizes or rotations. Check each page before printing.':sizes.length>1?'All pages have the same dimensions within 1 point.':'';
    await show(0);
  }catch(e){
    if(token!==run)return;
    reset();
    $('message').textContent=(e.name==='PasswordException'?'Choose an unlocked PDF.':e.message==='limit'?'Choose a nonempty PDF up to 25 MB.':e.message==='pages'?'Use a PDF of 100 pages or fewer.':e.message==='format'?'Choose a PDF file.':'Could not read this PDF. Try a fresh export or a current browser.')+' Showing the demo.';
  }
}
$('file').onchange=e=>openPDF(e.target.files[0]);
$('sample').onclick=()=>openPDF(null,true);$('reset').onclick=reset;
$('prev').onclick=()=>show(num-1);$('next').onclick=()=>show(num+1);
for(const control of [paper,stock,scale,$('overlay'),$('zoom')])control.oninput=control.onchange=update;
document.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>{scale.value=b.dataset.rate;update()});
$('drop').ondragover=e=>e.preventDefault();
$('drop').ondrop=e=>{e.preventDefault();openPDF(e.dataTransfer.files[0])};
reset();
