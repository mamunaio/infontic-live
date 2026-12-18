(()=>{
'use strict';
const $=id=>document.getElementById(id);
const stock=[
 [5160,3,10,'2⅝ × 1'],[5260,3,10,'2⅝ × 1'],[8160,3,10,'2⅝ × 1'],
 [5161,2,10,'4 × 1'],[8161,2,10,'4 × 1'],
 [5162,2,7,'4 × 1⅓'],[8162,2,7,'4 × 1⅓'],
 [5163,2,5,'4 × 2'],[8163,2,5,'4 × 2'],[5164,2,3,'4 × 3⅓']
].map(([id,cols,rows,dim])=>({id:String(id),cols,rows,dim,total:cols*rows,printer:id>8000?'Inkjet':'Laser'}));
let selected;
function position(index){
 const {id,cols} = selected;
 $('where').textContent='Position '+(index+1)+' · Row '+(Math.floor(index/cols)+1)+', column '+(index%cols+1);
 [...$('grid').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
 $('guide').href='/how-to-print-avery-labels-in-word/?avery='+id+'&position='+(index+1)+'#finder';
}
function barcode(){
 const value=$('sku').value,canvas=$('barcode'),wide=selected.cols===2;
 $('warning').hidden=true;$('picture').hidden=true;$('download').disabled=true;
 $('field').textContent='';
 try{
  if(!/^[\x20-\x7e]+$/.test(value)||value.trim()!==value)throw Error('Enter a printable ASCII identifier with no outer spaces.');
  const obj={};
  window.PBCode.JsBarcode(obj,value,{format:'CODE128',displayValue:false});
  const bars=obj.encodings.map(e=>e.data).join('');
  const w=wide?1120:720,step=Math.min(9,Math.floor(w/(bars.length+22)));
  if(step<3)throw Error('Too dense for this PNG. '+(wide?'Use a shorter code.':'Try a 4-inch label or a shorter code.'));
  canvas.width=w;canvas.height=200;
  const c=canvas.getContext('2d');
  c.fillStyle='#fff';c.fillRect(0,0,w,200);
  c.fillStyle='#000';c.textAlign='center';c.font='32px monospace';
  if(c.measureText(value).width>w-40)throw Error('Shorten the printed identifier.');
  const start=Math.floor((w-bars.length*step)/2);
  for(let i=0;i<bars.length;i++)if(bars[i]==='1')c.fillRect(start+i*step,10,step,139);
  c.fillText(value,w/2,187);
  $('width').textContent='In Word, lock the aspect ratio and set the image width to '+(wide?'3.5':'2.25')+' inches. Height should be 0.625 in.';
  $('field').textContent=/["\\]/.test(value)?'Use the PNG for identifiers containing quotes or backslashes.':'DISPLAYBARCODE "'+value+'" CODE128 \\t';
  $('picture').hidden=false;$('download').disabled=false;
 }catch(e){$('warning').textContent=e.message;$('warning').hidden=false}
}
function show(){
 selected=stock.find(s=>s.id===$('match').value);
 const {id,printer,cols,rows,dim,total}=selected;
 $('spec').textContent='Avery '+id+' · '+printer+' · '+dim+' in · '+cols+' columns × '+rows+' rows';
 $('official').href='https://www.avery.com/templates/'+id;
 $('official').textContent='Get the '+id+' Word template at Avery ↗';
 const grid=$('grid');grid.replaceChildren();grid.style.gridTemplateColumns='repeat('+cols+',1fr)';
 for(let i=0;i<total;i++){
  const b=document.createElement('button');b.textContent=i+1;b.onclick=()=>position(i);grid.append(b);
 }
 position(0);barcode();
}
function filter(){
 const query=$('number').value.trim().replace(/^avery\s*/i,'').replace(/^#\s*/,'');
 const list=stock.filter(p=>p.id.startsWith(query)&&(!$('printer').value||p.printer===$('printer').value)&&(!$('count').value||p.total===+$('count').value));
 const old=$('match').value;
 $('match').replaceChildren(...list.map(p=>new Option(p.id+' · '+p.printer+' · '+p.total+' per sheet',p.id)));
 $('notice').textContent=list.length?list.length+' matching template'+(list.length===1?'':'s'):'No matching template. Check the pack number or reset the filters.';
 $('selection').hidden=$('output').hidden=!list.length;
 selected=null;
 if(!list.length)return;
 if(list.some(p=>p.id===old))$('match').value=old;
 show();
}
$('number').oninput=$('printer').onchange=$('count').onchange=filter;
$('match').onchange=show;$('sku').oninput=barcode;
$('reset').onclick=()=>{for(const id of ['number','printer','count','match'])$(id).value='';filter()};
$('download').onclick=()=>{
 const a=document.createElement('a');a.href=$('barcode').toDataURL();a.download='word-code128-'+selected.id+'.png';a.click();
};
filter();
})();
