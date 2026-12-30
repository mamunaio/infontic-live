const el=id=>document.getElementById(id);
const unit=el('unit'), flip=el('flip'), panel=el('repeat'), out=el('answer');
const tolerance=0.5, limit=1; // Editorial screening rule in mm, not a printer specification.
const factor=()=>unit.value==='in'?25.4:1;
const format=n=>String(Number(n.toFixed(5)));
const axes=[['Horizontal','Right','Left'],['Vertical','Down','Up']];
for(let i=1;i<=3;i++){
 const block=document.createElement('div');
 block.className='pair';
 block.innerHTML=axes.map(([name,a,b],j)=>{
 const id='s'+i+j, mark='Sheet '+i+' '+name.toLowerCase();
 return '<div><label for="'+id+'">'+name+' shift<span class="measure-unit"></span></label><div class="measure"><input id="'+id+'" type="text" inputmode="decimal" aria-label="'+mark+' distance" placeholder="0" autocomplete="off"><select id="'+id+'d" aria-label="'+mark+' direction"><option value="1">'+a+'</option><option value="-1">'+b+'</option></select></div></div>';
 }).join('');
 if(i>1)el('more').insertAdjacentHTML('beforeend','<b>Sheet '+i+'</b>');
 el(i===1?'first':'more').append(block);
}
function show(msg,arrow='',warn=false){
 out.className=warn?'warn':arrow?'done':'';
 const sign=document.createElement('span');sign.setAttribute('aria-hidden','true');sign.textContent=arrow;
 out.replaceChildren(...(arrow?[sign]:[]),document.createTextNode(msg));
}
const parse=s=>/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s.trim())?Number(s.trim().replace(',','.')):NaN;
function compute(){
 const scale=factor(), rows=[];
 document.querySelectorAll('#calculator input').forEach(field=>{
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
  field.labels[0].querySelector('.measure-unit').textContent=' ('+unit.value+')';
 });
 el('rule').textContent='We use the middle of three readings on each axis. Up to 0.5 mm apart, either direction is fine. Above 0.5 mm and up to 1 mm, we show the largest gap left unless the shift switches sides. Over 1 mm, we stop. These limits are a guide.';
 for(let i=1;i<=(panel.open?3:1);i++){
  const row=[];
  for(let j=0;j<2;j++){
   const id='s'+i+j, field=el(id);
   const where='Sheet '+i+', '+axes[j][0].toLowerCase()+' shift. ';
   const invalid=message=>{
    field.setAttribute('aria-invalid','true');
    field.setAttribute('aria-describedby','answer');
    show(where+message,'',true);
   };
   if(!field.value.trim())return show(where+'Enter a distance in '+unit.value+'. Use 0 for no shift.');
   const size=parse(field.value);
   if(!Number.isFinite(size))return invalid('Use a number without a sign. Choose the direction from the list.');
   const distance=Number(field.dataset.mm ?? size*scale);
   if(distance>10.000001)return invalid('The dot is outside the 10 mm grid. Check the paper size, scale and flip edge first.');
   row.push(distance*Number(el(id+'d').value));
  }
  rows.push(row);
 }
 const values=[0,1].map(j=>rows.map(r=>r[j]).sort((a,b)=>a-b));
 const spread=v=>v[2]-v[0];
 const moderate=v=>spread(v)>tolerance+1e-9;
 if(panel.open){
  const bad=values.findIndex(v=>spread(v)>limit+1e-9 || (moderate(v) && v[0]<0 && v[2]>0));
  if(bad!==-1){
   const v=values[bad];
   const why=spread(v)>limit+1e-9?'are more than 1 mm apart':'switch sides and are more than 0.5 mm apart';
   return show('The sheets disagree. The '+axes[bad][0].toLowerCase()+' readings '+why+'. Check the tray guides and print three fresh sheets before moving the design.', '',true);
  }
 }
 const [x,y]=values.map((v,j)=>v[panel.open?1:0]*(j===(flip.value==='long'?0:1)?1:-1));
 let note='';
 if(panel.open && values.some(moderate)){
  const remaining=Math.max(...rows.map(([a,b])=>Math.hypot(a-values[0][1],b-values[1][1])));
  note=' On these three sheets, the largest gap left would be about '+format(remaining/scale)+' '+unit.value+'.';
 }
 if(!x&&!y)return show('Leave the back design in place and print one proof.'+note, '◎');
 const arrow=['↖','↑','↗','←','•','→','↙','↓','↘'][4+Math.sign(x)+3*Math.sign(y)];
 const phrase=(n,dir)=>format(Math.abs(n)/scale)+' '+unit.value+' '+dir;
 show('Move the back design '+[x&&phrase(x,x>0?'right':'left'),y&&phrase(y,y>0?'down':'up')].filter(Boolean).join(' and ')+'.'+note,arrow);
}
let old=1;
el('calculator').addEventListener('input',e=>{
 if(e.target.matches('input'))delete e.target.dataset.mm;
 if(e.target===unit){
  for(const field of document.querySelectorAll('#calculator input')){
   const value=parse(field.value);
   if(Number.isFinite(value)){
    const mm=Number(field.dataset.mm ?? value*old);
    field.dataset.mm=String(mm);
    field.value=format(mm/factor());
   }
  }
  old=factor();
 }
 compute();
});
panel.addEventListener('toggle',compute);
compute();
