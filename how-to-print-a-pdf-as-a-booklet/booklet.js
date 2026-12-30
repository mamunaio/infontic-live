(()=>{
'use strict';
const $=id=>document.getElementById(id),text=(id,t)=>$(id).textContent=t;
let active=null,doc=null,n=10,fold=false,pos=0,version=0,loading=false;
const controls=['first','last','paper','method','order','find'];
const seq=len=>Array.from({length:len},(_,i)=>i+1);
function setup(){
 const pages=seq(n);
 for(const id of ['first','last','find']){
 const el=$(id);el.replaceChildren();
 if(id==='last')el.add(new Option('No back cover',0));
 for(const p of pages)el.add(new Option('Page '+p,p));
 el.value=id==='last'?(n>1?n:0):1
 }
 pos=0;fold=false;refresh()
}
function plan(){
 const f=+$('first').value,b=+$('last').value;
 const a=[f,...seq(n).filter(i=>i!==f&&i!==b)];
 const blanks=(4-n%4)%4;
 a.push(...Array(blanks).fill(0));if(b)a.push(b);
 const k=a.length;
 const sheets=seq(k/4).map(i=>{const j=2*(i-1);return [[a[k-1-j],a[j]],[a[j+1],a[k-2-j]]]});
 const spreads=[[null,a[0]]];for(let i=1;i<k-1;i+=2)spreads.push(a.slice(i,i+2));spreads.push([a[k-1],null]);
 return {sheets,spreads,blanks}
}
function geometry(){return $('paper').value==='letter'?[792,612]:[297*72/25.4,210*72/25.4]}
const label=x=>x===0?'Blank':'Page '+x;
function busy(on){loading=on;for(let el of $('maker').querySelectorAll('button,select,input')){if(on){el.dataset.was=String(el.disabled);el.disabled=true}else el.disabled=el.dataset.was==='true'}}
async function draw(pair,dpi,test=false,source=doc){
 const [w,h]=geometry(),scale=dpi/72;
 const cv=document.createElement('canvas');cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);
 const c=cv.getContext('2d');c.fillStyle='white';c.fillRect(0,0,cv.width,cv.height);
 for(const [j,p] of pair.entries()){
 if(!p)continue;
 const x=j*w/2;
 if(source&&!test){
 const page=await source.getPage(p),base=page.getViewport({scale:1});
 const z=Math.min((w/2-36)/base.width,(h-36)/base.height)*scale;
 const vp=page.getViewport({scale:z});
 const tile=document.createElement('canvas');tile.width=Math.ceil(vp.width);tile.height=Math.ceil(vp.height);
 await page.render({canvasContext:tile.getContext('2d'),viewport:vp,intent:'print'}).promise;
 c.drawImage(tile,Math.round((x+w/4)*scale-vp.width/2),Math.round(h*scale/2-vp.height/2));tile.width=tile.height=1;
 }else{
 c.save();c.scale(scale,scale);c.translate(x+w/4,h/2);
 c.fillStyle=test?'white':p%2?'#f9e7ce':'#e0eee5';c.fillRect(-w/4+20,-h/2+20,w/2-40,h-40);
 c.fillStyle='#174c40';c.textAlign='center';c.font='bold 23px Arial';c.fillText('↑  TOP',0,-h*.32);
 c.font='bold 152px Georgia';c.fillText(String(p),0,35);c.font='bold 22px Arial';
 c.fillText(test?['','Front cover','Inside left','Inside right','Back cover'][p]:p===1?'Craft fair':p===10?'Sponsors':'Program',0,99);
 c.font='16px Arial';c.fillText('Paper & Batch',0,h*.34);c.restore()
 }}
 return cv
}
async function refresh(){
 const v=++version;
 if($('first').value===$('last').value)$('last').value=0;
 for(let opt of $('last').options)opt.disabled=opt.value===$('first').value;
 const {sheets,spreads,blanks}=plan(),m=sheets.length,limit=fold?spreads.length:m;
 pos=Math.max(0,Math.min(pos,limit-1));
 const man=$('method').value==='manual',rev=man&&$('order').value==='reverse';
 $('stack').hidden=$('fronts').hidden=$('backs').hidden=!man;$('all').hidden=man;
 text('backs',rev?'Backs PDF · reversed':'Backs PDF');
 text('stats',n+' source page'+(n===1?'':'s')+'  ·  '+m+' sheet'+(m===1?'':'s')+'  ·  '+blanks+' blank'+(blanks===1?'':'s')+'  ·  '+2*m+' print sides');
 text('hint',man?'Print one-sided, landscape, at 100%. '+(rev?'Feed sheet '+m+' first for the backs.':'Use matching page numbers in both files.'):'Landscape · 100% · Short-edge duplex. Leave Booklet off in the print dialog.');
 text('position',fold?(pos===0?'Front cover':pos===limit-1?'Back cover':'Spread '+pos+' of '+(limit-2)):'Sheet '+(pos+1)+' of '+m);
 $('prev').disabled=pos===0;$('next').disabled=pos===limit-1;
 $('flat').setAttribute('aria-pressed',!fold);$('fold').setAttribute('aria-pressed',fold);
 const idx=sheets.findIndex(sheet=>sheet.flat().includes(+$('find').value));
 text('match','Sheet '+(idx+1)+' of '+m+' · '+sheets[idx].flat().map(label).join(' / '));
 text('single','Download sheet '+(idx+1)+' ↓');text('status','');
 const pairs=fold?[spreads[pos]]:sheets[pos];const box=$('preview');box.replaceChildren();
 try{
 for(const [i,pair] of pairs.entries()){
 const fig=document.createElement('figure'),cap=document.createElement('figcaption');
 cap.textContent=(fold?'':i?'Back · ':'Front · ')+pair.filter(x=>x!==null).map(label).join('  |  ');
 const image=await draw(pair,72);if(v!==version)return;
 image.setAttribute('aria-label',cap.textContent);fig.append(image,cap);
 if(fold){fig.className='spread';if(pair.includes(null))fig.classList.add(!pos?'cover':'end')}
 box.append(fig)
 }
 }catch{if(v===version)text('status','Preview failed. Check this page in your original PDF or try a simpler file.')}
}
for(const id of controls)$(id).onchange=()=>{if(id==='find'){fold=false;pos=plan().sheets.findIndex(s=>s.flat().includes(+$('find').value))}refresh()};
$('prev').onclick=()=>{pos--;refresh()};$('next').onclick=()=>{pos++;refresh()};
for(const id of ['flat','fold'])$(id).onclick=()=>{fold=id==='fold';pos=0;refresh()};
async function use(file){
 if(loading||!file)return;
 if(file.size>30000000){text('status','Choose a file under 30 MB. The current preview is unchanged.');return}
 busy(true);text('status','Opening PDF…');let task;
 try{
 const lib=await import('/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs.js');
 lib.GlobalWorkerOptions.workerSrc='/how-to-print-canva-labels-at-actual-size-without-scaling/pdfjs-worker.js';
 task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),useWasm:false,useWorkerFetch:false,isEvalSupported:false});
 const next=await task.promise;if(next.numPages>100||!next.numPages)throw Error('limit');
 const prev=active;active=task;doc=next;n=doc.numPages;prev?.destroy().catch(()=>{});text('name',file.name);busy(false);setup();
 }catch(e){task?.destroy().catch(()=>{});busy(false);text('status',(e.message==='limit'?'Choose 1–100 pages.':'Could not read this file. Try an unlocked PDF in an updated browser.')+' The preview is unchanged.')}
 $('file').value=''
}
$('file').onchange=e=>use(e.target.files[0]);
$('drop').ondragover=e=>e.preventDefault();$('drop').ondrop=e=>{e.preventDefault();use(e.dataTransfer.files[0])};
$('demo').onclick=$('reset').onclick=()=>{active?.destroy().catch(()=>{});active=null;doc=null;n=10;text('name','10-page example · Craft fair');setup()};
async function save(id){
 if(loading)return;
 const {sheets}=plan(),test=id==='test',selected=sheets.findIndex(s=>s.flat().includes(+$('find').value));
 const rev=id==='backs'&&$('order').value==='reverse';
 const pairs=test?[[4,1],[2,3]]:id==='single'?sheets[selected]:id==='fronts'?sheets.map(s=>s[0]):id==='backs'?(rev?sheets.slice().reverse():sheets).map(s=>s[1]):sheets.flat();
 busy(true);
 try{
 const out=await PDFLib.PDFDocument.create();out.setAuthor('Paper & Batch');out.setTitle('Booklet · '+(test?'Fold test':doc?'Print copy':'Example'));
 const [width,height]=geometry();
 for(const [i,pair] of pairs.entries()){
 text('status','Preparing print side '+(i+1)+' of '+pairs.length+'…');
 const canvas=await draw(pair,240,test);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));canvas.width=canvas.height=1;
 const img=await out.embedJpg(await blob.arrayBuffer());
 out.addPage([width,height]).drawImage(img,{x:0,y:0,width,height});await img.embed()
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await out.save()],{type:'application/pdf'}));
 a.download='booklet-'+(id==='single'?'sheet-'+(selected+1):id)+(rev?'-reversed':'')+'-'+$('paper').value+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 text('status','PDF ready · '+pairs.length+' print sides. '+(id==='single'||test?'Print both sides on one sheet.':'Use one PDF page per side.'))
 }catch{ text('status','PDF creation failed. Check the file, reload the page and try a smaller document.') }finally{busy(false)}
}
for(const id of ['test','all','fronts','backs','single'])$(id).onclick=()=>save(id);
setup();
})();
