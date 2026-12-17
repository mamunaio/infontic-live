(()=>{
const $=id=>document.getElementById(id);
const stock=$('stock'),entries=$('entries'),places=$('places'),example=entries.defaultValue;
let cols,total,chosen=new Set(),plan='';
const blocks=()=>entries.value.trim().split(/\n(?:[ \t]*\n)+/).map(s=>s.trim()).filter(Boolean);
const locationOf=n=>'Row '+Math.ceil(n/cols)+' · Column '+((n-1)%cols+1);
function build(){
 const [c,r]=stock.selectedOptions[0].dataset.grid.split(',').map(Number);
 cols=c;total=c*r;chosen.clear();
 $('gridTitle').textContent=c+' across × '+r+' down · '+total+' labels';
 places.replaceChildren();places.style.gridTemplateColumns='repeat('+cols+',1fr)';
 for(let n=1;n<=total;n++){
  const b=document.createElement('button');
  b.textContent=n;b.setAttribute('aria-label','Position '+n+', '+locationOf(n));
  b.onclick=()=>{if(chosen.has(n))chosen.delete(n);else chosen.add(n);render()};
  places.append(b);
 }
 render();
}
function render(){
 const list=blocks(),spots=[...chosen].sort((a,b)=>a-b),diff=list.length-spots.length;
 $('feedback').textContent='';
 [...places.children].forEach((b,i)=>b.setAttribute('aria-pressed',chosen.has(i+1)));
 $('count').textContent=list.length+' entries · '+spots.length+' selected. '+(list.length>total?'Too many entries. Split the list into sheets of '+total+' or fewer.':!list.length?'Enter label text to begin.':diff>0?'Select '+diff+' more.':diff<0?'Deselect '+(-diff)+' extra.':'Ready to copy.');
 $('save').disabled=!list.length||diff!==0;
 $('checklist').replaceChildren();
 plan=stock.selectedOptions[0].textContent+'\n';
 spots.forEach((n,i)=>{
  const addr=list[i],title='#'+n+' · '+locationOf(n);
  const card=document.createElement('div'),heading=document.createElement('strong'),text=document.createElement('div');
  heading.textContent=title;text.textContent=addr||'No entry assigned';
  card.append(heading,text);
  if(addr){
   plan+='\n'+title+'\n'+addr+'\n';
   const copy=document.createElement('button');copy.textContent=copy.dataset.label='Copy label '+n;
   copy.onclick=async()=>{
    $('checklist').querySelectorAll('button').forEach(b=>b.textContent=b.dataset.label);

    try{await navigator.clipboard.writeText(addr);copy.textContent='Copied'}
    catch{const range=document.createRange();range.selectNodeContents(text);const s=getSelection();s.removeAllRanges();s.addRange(range);copy.textContent='Text selected — copy manually'}
   };
   card.append(copy);
  }
  $('checklist').append(card);
 });
}
entries.oninput=render;
stock.onchange=build;
$('blank').onclick=()=>{
 if(entries.value.trim()&&entries.value!==example&&!confirm('Clear label text and positions?'))return;
 entries.value='';chosen.clear();render();entries.focus();
};
$('clear').onclick=()=>{chosen.clear();render()};
$('auto').onclick=()=>{chosen=new Set(Array.from({length:Math.min(total,blocks().length)},(_,i)=>i+1));render()};
$('sample').onclick=()=>{
 if(entries.value.trim()&&entries.value!==example&&!confirm('Replace your label text with the example?'))return;
 stock.value='5160';entries.value=example;build();chosen=new Set([2,3,5]);render();
};
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([plan],{type:'text/plain;charset=utf-8'}));
 a.download='avery-'+stock.value+'-plan.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);
 $('feedback').textContent='Plan prepared. Keep the file private if it contains addresses.';
};
build();if(stock.value==='5160'&&entries.value===example){chosen=new Set([2,3,5]);render()}
})();
