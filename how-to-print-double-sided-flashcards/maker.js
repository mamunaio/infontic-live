'use strict';
const $=id=>document.getElementById(id), val=id=>$(id).value, say=(id,t)=>$(id).textContent=t;
const examples=[['6 × 7','42'],['Capital of France?','Paris'],['Largest planet?','Jupiter'],['H₂O','Water'],['9 × 8','72'],['Days in a week?','Seven'],['Opposite of north?','South']];
let deck=structuredClone(examples), focusCard=0,busy=false;
for(let pt of [10,12,14,16,18,20,24,28,32,36]) $('size').add(new Option(pt+' pt',pt,false,pt===20));
function settings(){
 const a=val('paper')==='A4',W=a?210*72/25.4:612,H=a?297*72/25.4:792,k=+val('layout'),C=k===2?1:2,R=k/C;
 const w=k===4?216:k===2?432:(W-72)/C,h=k===4?360:k===2?288:(H-72)/R;
 return {W,H,k,R,C,w,h,x:(W-w*C)/2,y:(H-h*R)/2,long:val('edge')==='long',rotate:val('edge')!==val('turn'),num:$('nums').checked,lines:$('lines').checked,pt:+val('size'),align:val('align').toLowerCase(),manual:$('method').selectedIndex===1,reverse:$('method').selectedIndex===1&&$('order').selectedIndex===2};
}
function opposite(i,s){
 const r=Math.floor(i/s.C),c=i%s.C;
 return s.long?r*s.C+s.C-1-c:(s.R-1-r)*s.C+c
}
const measure=document.createElement('canvas').getContext('2d');
function wrap(t,s){
 measure.font=s.pt+'px Arial';
 let out=[],line='';
 for(let part of t.trim().split('\n')){
  for(let word of part.trim().split(/\s+/)){
   if(measure.measureText(word).width>s.w-28)return null;
   if(measure.measureText(line+' '+word).width>s.w-28&&line){out.push(line);line=''}
   line+=(line?' ':'')+word
  }
  out.push(line);line=''
 }
 return out.length*s.pt*1.22<=s.h-(s.num?48:24)?out:null
}
function editor(){
 $('rows').replaceChildren();
 deck.forEach((pair,i)=>{
  let el=document.createElement('div');el.className='entry';el.innerHTML='<span>'+(i+1)+'</span><textarea></textarea><textarea></textarea><button title="Duplicate pair">⧉</button><button title="Remove pair">×</button>';
  el.querySelectorAll('textarea').forEach((field,j)=>{
   field.value=pair[j];field.setAttribute('aria-label',(j?'Answer ':'Question ')+(i+1));
   field.oninput=()=>{pair[j]=field.value;focusCard=i;refresh()};
   field.onfocus=()=>{if(focusCard!==i){focusCard=i;refresh()}}
  });
  const [dup,del]=el.querySelectorAll('button');
  dup.setAttribute('aria-label','Duplicate pair '+(i+1));del.setAttribute('aria-label','Remove pair '+(i+1));
  dup.onclick=()=>{deck.splice(i+1,0,[...pair]);focusCard=i+1;editor()};
  del.onclick=()=>{deck.splice(i,1);if(!deck.length)deck.push(['','']);focusCard=Math.min(i,deck.length-1);editor()};
  $('rows').append(el)
 });refresh();reveal()
}
function reveal(){
 let list=$('rows'),row=list.children[focusCard],dy=row.getBoundingClientRect().top-list.getBoundingClientRect().top;
 if(dy<0||dy+row.offsetHeight>list.clientHeight)list.scrollTop+=dy-6
}
function problems(s){
 let errors=[];
 deck.forEach((pair,i)=>pair.forEach((t,j)=>{
 const id=(j?'A':'Q')+(i+1);
 if(!t.trim())errors.push(id+' is empty');
 else if(!wrap(t,s))errors.push(id+' needs more room. Shorten the text or reduce the font size')
 }));
 return errors
}
function refresh(){
 const s=settings(),n=deck.length,P=Math.ceil(n/s.k),p=Math.floor(focusCard/s.k),start=p*s.k;
 say('count',n);say('page',(p+1)+' / '+P);$('prev').disabled=p===0;$('next').disabled=p===P-1;
 Array.from($('rows').children).forEach((e,i)=>e.classList.toggle('active',i===focusCard));
 ['front','back'].forEach((name,b)=>{
 let grid=$(name);grid.replaceChildren();grid.style.gridTemplateColumns='repeat('+s.C+',minmax(0,1fr))';
 for(let j=0;j<s.k;j++){
 const i=start+(b?opposite(j,s):j),d=document.createElement(i<n?'button':'div');d.className='slot';
 if(i>=n){d.classList.add('blank');d.textContent='Blank'}
 else{
 let tag=document.createElement('strong'),txt=document.createElement('span');
 tag.textContent=(b?'A':'Q')+(i+1)+(b&&s.rotate?' ↻ 180°':'');txt.textContent=deck[i][b]||'Missing';
 d.append(tag,txt);d.setAttribute('aria-pressed',i===focusCard);d.onclick=()=>{focusCard=i;refresh();reveal();$(name).children[j].focus({preventScroll:true})}
 }grid.append(d)
 }
 });
 say('pair','Q'+(focusCard+1)+'  →  A'+(focusCard+1)+'   ·   '+deck[focusCard].join('  →  '));
 say('stats',n+(n===1?' card':' cards')+'  ·  '+P+' sheet'+(P>1?'s':'')+'  ·  '+2*P+' PDF pages  ·  '+(P*s.k-n)+(P*s.k-n===1?' blank slot':' blank slots')+'  ·  '+ +(s.w/72).toFixed(3)+' × '+ +(s.h/72).toFixed(3)+' in');
 say('advice',(s.manual?'Turn each sheet over its ':'Print at 100% and flip on the ')+val('edge')+' edge. '+(s.rotate?'Backs rotate 180° in the PDF for your chosen card turn. ':'')+(s.manual?'Use one-sided printing at 100%.':'Use one PDF page per side.'));
 $('manual').hidden=!s.manual;
 say('backs',s.reverse&&P>1?'Backs PDF · reversed':'Backs PDF');
 say('manualText',["Print matching page numbers from Fronts and Backs, one sheet at a time.","Print Fronts, reload the stack, then print Backs in normal order.","Backs PDF starts with sheet "+P+". Print Fronts, reload, then print Backs. Keep printer reverse order off."][$('order').selectedIndex]);
 if(s.manual){
  const backPage=s.reverse?P-p:p+1;
  $('manualText').append(' For this sheet, use Fronts page '+(p+1)+' and Backs page '+backPage+'.');
 }
 const errors=problems(s);
 $('repair').hidden=!errors.length;
 if(errors.length){
  const [,side,index]=errors[0].match(/^([QA])(\d+)/);
  $('repair').onclick=()=>{const field=$('rows').children[index-1].querySelectorAll('textarea')[side==='A'?1:0];field.focus();field.scrollIntoView({block:'center'})}
 }say('warn',errors.slice(0,3).join('. ')+(errors.length>3?' and '+(errors.length-3)+' more.':''));
 document.querySelectorAll('.out').forEach(b=>b.disabled=!!errors.length||busy);
 $('both').hidden=s.manual; say('both',s.manual?'Full PDF (paired) ↓':'Download PDF ↓');$('print').hidden=s.manual;say('status','')
}
document.querySelectorAll('.fields select,.fields input,#order').forEach(el=>el.onchange=refresh);
$('next').onclick=()=>{let k=settings().k;focusCard=(Math.floor(focusCard/k)+1)*k;refresh();reveal()};
$('prev').onclick=()=>{let k=settings().k;focusCard=(Math.floor(focusCard/k)-1)*k;refresh();reveal()};
$('add').onclick=()=>{deck.push(['','']);focusCard=deck.length-1;editor();$('rows').lastChild.querySelector('textarea').focus()};
$('shuffle').onclick=()=>{let old=deck[focusCard];for(let i=deck.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}focusCard=deck.indexOf(old);editor()};
function replace(data){if(deck.some(pair=>pair.some(t=>t))&&!confirm('Replace the current deck? Save a CSV first if you need it.'))return false;deck=data;focusCard=0;editor();return true}
$('sample').onclick=()=>replace(structuredClone(examples));$('clear').onclick=()=>replace([['','']]);
$('importBtn').onclick=()=>{$('importBox').open=true;$('paste').focus()};
$('file').onchange=async e=>{let file=e.target.files[0];if(file)$('paste').value=await file.text()};
function loadRows(append){
 const raw=val('paste').replace(/^\uFEFF/,'');
 const parsed=Papa.parse(raw,{delimiter:raw.split(/\r?\n/)[0].includes('\t')?'\t':',',skipEmptyLines:true});
 const data=parsed.data;
 const encoded=data.length&&data[0].length===2&&data[0][0]==='Question (Paper & Batch)'&&data[0][1]==='Answer (escaped)';
 if(encoded){
  data.shift();
  for(const row of data)for(let i=0;i<row.length;i++)if(row[i].startsWith("'"))row[i]=row[i].slice(1)
 }
 if(!encoded&&data.length&&['question,answer','front,back'].includes(data[0].map(v=>v.trim().toLowerCase()).join(',')))data.shift();
 if(!data.length||parsed.errors.length||data.some(r=>r.length!==2)){const bad=parsed.errors[0]?.row??data.findIndex(r=>r.length!==2);
 say('importMsg',(bad>=0?'Check data row '+(bad+1)+'. ':'')+'Use two columns per row and check the quotes. Your deck is unchanged.');return}
 if(append&&deck.some(p=>p.some(Boolean))){focusCard=deck.length;deck=deck.concat(data);editor()}else if(!replace(data))return;
 say('importMsg','Imported '+data.length+' pairs.');$('paste').value='';$('file').value=''
}
$('append').onclick=()=>loadRows(true);$('replace').onclick=()=>loadRows(false);
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
$('csv').onclick=()=>{
 // Mark protected exports explicitly so reopening them restores signs and apostrophes.
 const protectedText=deck.some(pair=>pair.some(v=>/^['=+@\-\t\r]/.test(v)));
 const rows=protectedText?deck.map(pair=>pair.map(v=>/^['=+@\-\t\r]/.test(v)?"'"+v:v)):deck;
 const header=protectedText?['Question (Paper & Batch)','Answer (escaped)']:['Question','Answer'];
 save(new Blob(['\uFEFF',Papa.unparse([header,...rows],{escapeFormulae:true})],{type:'text/csv;charset=utf-8'}),'flashcards.csv')
};
function draw(data,s,p,b,test=false){
 const cv=document.createElement('canvas'),z=300/72;cv.width=Math.round(s.W*z);cv.height=Math.round(s.H*z);
 const ctx=cv.getContext('2d');ctx.scale(cv.width/s.W,cv.height/s.H);ctx.fillStyle='white';ctx.fillRect(0,0,s.W,s.H);
 ctx.fillStyle='#142f29';ctx.textAlign='center';ctx.textBaseline='middle';
 if(test){ctx.font='bold 10px Arial';ctx.fillText('↑ TOP   /   SHEET '+(p+1)+'   /   '+(b?'BACK':'FRONT')+'   /   '+(s.long?'LONG':'SHORT')+' EDGE',s.W/2,s.y/2)}
 for(let i=0;i<s.k;i++){
 const j=p*s.k+i,dest=b?opposite(i,s):i;
 const x=s.x+dest%s.C*s.w,y=s.y+Math.floor(dest/s.C)*s.h;
 if(s.lines||test){ctx.strokeStyle='#8a9b94';ctx.lineWidth=.4;ctx.strokeRect(x,y,s.w,s.h)}
 if(j>=data.length)continue;
 ctx.save();ctx.translate(x+s.w/2,y+s.h/2);if(b&&s.rotate)ctx.rotate(Math.PI);
 if(s.num||test){ctx.font='bold 10px Arial';ctx.textAlign='left';ctx.fillText((b?'A':'Q')+(j+1),-s.w/2+10,-s.h/2+14)}
 let lines=test?['↑ '+(b?'A':'Q')+(j+1)]:wrap(data[j][b],s);
 ctx.textAlign=test?'center':s.align;ctx.font=(test?24:s.pt)+'px Arial';
 const dx=test||s.align==='center'?0:(s.align==='left'?-1:1)*(s.w/2-14);
 lines.forEach((line,k)=>ctx.fillText(line,dx,(k-(lines.length-1)/2)*s.pt*1.22));ctx.restore()
 }return cv
}
$('proofBtn').onclick=()=>{const s=settings();$('sides').replaceChildren(...[0,1].map(b=>draw(deck,s,Math.floor(focusCard/s.k),b)));$('view').showModal()};
$('closeView').onclick=()=>$('view').close();
async function pdf(mode){
 if(busy)return;
 const s=settings(),test=['one','two'].includes(mode),data=test?Array(mode==='one'?s.k:2*s.k-1).fill(null):structuredClone(deck);
 if(!test&&problems(s).length)return;
 busy=true;refresh();$('maker').inert=true;let message='';
 try{
 const doc=await PDFLib.PDFDocument.create(),P=Math.ceil(data.length/s.k);
 doc.setTitle('Paper & Batch | Flashcards');doc.setAuthor('Paper & Batch');
 for(let i=0;i<P;i++){
 const p=mode==='backs'&&s.reverse?P-1-i:i;
 for(let b of mode==='fronts'?[0]:mode==='backs'?[1]:[0,1]){
 say('status','Preparing sheet '+(i+1)+' of '+P+'…');
 const c=draw(data,s,p,b,test),bytes=await new Promise(ok=>c.toBlob(ok,'image/png'));
 c.width=c.height=1;
 const img=await doc.embedPng(await bytes.arrayBuffer());
 doc.addPage([s.W,s.H]).drawImage(img,{x:0,y:0,width:s.W,height:s.H});await img.embed()
 }}
 const blob=new Blob([await doc.save()],{type:'application/pdf'});
 if(mode==='print'){
 const frame=document.createElement('iframe');frame.style='position:fixed;left:-9999px;width:1px;height:1px';frame.src=URL.createObjectURL(blob);
 frame.onload=()=>{try{frame.contentWindow.print()}catch{save(blob,'flashcards.pdf')}};
 document.body.append(frame);setTimeout(()=>{URL.revokeObjectURL(frame.src);frame.remove()},180000);
 message='If the print dialog stays closed, download the PDF and print it at 100%.'
 }else{save(blob,'cards-'+mode+(mode==='backs'&&s.reverse?'-reversed':'')+'-'+(s.long?'long':'short')+'.pdf');message=mode==='backs'&&s.reverse?'Backs saved in reverse sheet order.':'PDF ready. Use 100% scale.'}
 }catch(err){message='Could not create PDF. Try a smaller deck. '+err.message}
 finally{$('maker').inert=false;busy=false;refresh();say('status',message)}
}
for(let mode of ['both','fronts','backs','one','two','print'])$(mode).onclick=()=>pdf(mode);
$('issue').onchange=()=>say('solution',[
'Compare Q1 with A1 in the map. If the printed answer comes from a different row or column, match the printer flip edge to the PDF. Regenerate the PDF if you change its edge.',
'Keep the printer edge fixed. Change “Turn each cut card” to the direction you actually use, then regenerate and cut one test card.',
'Measure the gap on three sheets at 100%. A steady gap suggests a registration issue. A changing gap calls for a paper feed check.',
'Compare sheet numbers on the two-sheet test. If front 1 gets back 2, reverse the back sheet order once. Leave the order of the cards alone.',
'Check the last sheet map for the blank slot. Confirm the answer is filled in and print the matching back page without rearranging it.',
'Open Actual layout. Reduce the font or use a larger card. If only the outer edges are missing, check the printable area of your printer.',
'Choose the same paper size as the PDF. Select one page per sheet and Actual size or 100%. Measure again before cutting.'
][$('issue').selectedIndex]);
$('issue').onchange();editor();
