(()=>{
const catalog=[
  {"id": 5160, "guide": "avery-5160-canva-template", "title": "White address labels", "label": "2⅝ × 1 in", "cols": 3, "rows": 10, "printer": "Laser", "shape": "Rectangle"},
  {"id": 5260, "guide": "avery-5160-vs-8160-vs-5260", "title": "White address labels", "label": "2⅝ × 1 in", "cols": 3, "rows": 10, "printer": "Laser", "shape": "Rectangle"},
  {"id": 8160, "guide": "avery-5160-canva-template", "title": "Inkjet address labels", "label": "2⅝ × 1 in", "cols": 3, "rows": 10, "printer": "Inkjet", "shape": "Rectangle"},
  {"id": 18660, "guide": "print-avery-18660-clear-labels-from-canva", "title": "Clear address labels", "label": "2⅝ × 1 in", "cols": 3, "rows": 10, "printer": "Inkjet", "shape": "Rectangle"},
  {"id": 5161, "guide": "avery-5161-canva-template", "title": "Wide address labels", "label": "4 × 1 in", "cols": 2, "rows": 10, "printer": "Laser", "shape": "Rectangle"},
  {"id": 8161, "guide": "avery-5161-canva-template", "title": "Wide address labels", "label": "4 × 1 in", "cols": 2, "rows": 10, "printer": "Inkjet", "shape": "Rectangle"},
  {"id": 5162, "guide": "avery-5162-canva-template", "title": "Tall address labels", "label": "4 × 1⅓ in", "cols": 2, "rows": 7, "printer": "Laser", "shape": "Rectangle"},
  {"id": 8162, "guide": "avery-5162-canva-template", "title": "Tall address labels", "label": "4 × 1⅓ in", "cols": 2, "rows": 7, "printer": "Inkjet", "shape": "Rectangle"},
  {"id": 5163, "guide": "avery-5163-8163-canva-template", "title": "Shipping labels", "label": "4 × 2 in", "cols": 2, "rows": 5, "printer": "Laser", "shape": "Rectangle"},
  {"id": 8163, "guide": "avery-5163-8163-canva-template", "title": "Shipping labels", "label": "4 × 2 in", "cols": 2, "rows": 5, "printer": "Inkjet", "shape": "Rectangle"},
  {"id": 5164, "guide": "avery-5164-canva-template", "title": "Shipping labels", "label": "4 × 3⅓ in", "cols": 2, "rows": 3, "printer": "Laser", "shape": "Rectangle"},
  {"id": 5167, "guide": "avery-5167-canva-template", "title": "Small return addresses", "label": "1¾ × ½ in", "cols": 4, "rows": 20, "printer": "Laser", "shape": "Rectangle"},
  {"id": 8167, "guide": "avery-5167-canva-template", "title": "Small return addresses", "label": "1¾ × ½ in", "cols": 4, "rows": 20, "printer": "Inkjet", "shape": "Rectangle"},
  {"id": 5195, "guide": "avery-5195-canva-template", "title": "Return addresses", "label": "1¾ × ⅔ in", "cols": 4, "rows": 15, "printer": "Laser", "shape": "Rectangle"},
  {"id": 5168, "guide": "avery-5168-canva-template", "title": "Large shipping labels", "label": "3½ × 5 in", "cols": 2, "rows": 2, "printer": "Laser", "shape": "Rectangle"},
  {"id": 5126, "guide": "avery-5126-canva-template", "title": "Half-sheet shipping labels", "label": "8½ × 5½ in", "cols": 1, "rows": 2, "printer": "Laser", "shape": "Rectangle"},
  {"id": 5266, "guide": "avery-5266-canva-template", "title": "Assorted file folder labels", "label": "3 7/16 × ⅔ in", "cols": 2, "rows": 15, "printer": "Laser / Inkjet", "shape": "Rectangle"},
  {"id": 5366, "guide": "avery-5366-canva-template", "title": "White file folder labels", "label": "3 7/16 × ⅔ in", "cols": 2, "rows": 15, "printer": "Laser / Inkjet", "shape": "Rectangle"},
  {"id": 5395, "guide": "avery-5395-canva-template", "title": "Adhesive name badges", "label": "3⅜ × 2⅓ in", "cols": 2, "rows": 4, "printer": "Laser / Inkjet", "shape": "Rectangle"},
  {"id": 22806, "guide": "avery-22806-canva-template", "title": "Square product labels", "label": "2 × 2 in", "cols": 3, "rows": 4, "printer": "Laser / Inkjet", "shape": "Square"},
  {"id": 22807, "guide": "avery-22807-canva-template", "title": "Round product labels", "label": "2 in diameter", "cols": 3, "rows": 4, "printer": "Laser / Inkjet", "shape": "Round"},
  {"id": 5294, "guide": "avery-5294-canva-template", "title": "Round labels · 12-up", "label": "2½ in diameter", "cols": 3, "rows": 4, "printer": "Laser / Inkjet", "shape": "Round"},
  {"id": 22830, "guide": "avery-22830-canva-template", "title": "Round labels · 9-up", "label": "2½ in diameter", "cols": 3, "rows": 3, "printer": "Laser / Inkjet", "shape": "Round"}
];
const $=id=>document.getElementById(id);
const number=$('number'),printer=$('printer'),count=$('count'),product=$('product'),pos=$('position'),grid=$('grid');
let current;
for(const n of [...new Set(catalog.map(p=>p.cols*p.rows))].sort((a,b)=>a-b))count.add(new Option(n+' labels',n));
function coordinates(i){
  return 'Row '+(Math.floor((i-1)/current.cols)+1)+' · Column '+((i-1)%current.cols+1);
}
function highlight(){
  const n=pos.valueAsNumber;
  const valid=Number.isInteger(n)&&n>=1&&n<=current.rows*current.cols;
  pos.setAttribute('aria-invalid',String(!valid));
  $('place').textContent=valid?coordinates(n):'Enter a whole number from 1 to '+pos.max+'.';
  Array.from(grid.children).forEach((cell,i)=>{
    cell.setAttribute('aria-pressed',String(valid&&i+1===n));
    cell.tabIndex=i===(valid?n-1:0)?0:-1;
  });
}
function show(){
  current=catalog.find(p=>String(p.id)===product.value);
  const {id,cols,rows,shape,label,title,guide}=current;
  $('name').textContent=title;
  $('spec').textContent=label+' · '+current.printer+' · '+cols+' across × '+rows+' down';
  $('code').textContent=id;
  $('official').href='https://www.avery.com/templates/'+id;
  $('official').textContent='Avery '+id+' template →';
  $('guide').href='/'+guide+'/';
  grid.style.setProperty('--cols',cols);grid.style.setProperty('--rows',rows);grid.className=shape;
  grid.replaceChildren();
  for(let i=1;i<=cols*rows;i++){
    const cell=document.createElement('button');
    cell.type='button';cell.textContent=i;cell.setAttribute('aria-label','Label '+i+', '+coordinates(i));
    cell.onclick=()=>{pos.value=i;highlight()};
    grid.append(cell);
  }
  pos.max=cols*rows;pos.value=1;highlight();
}
grid.onkeydown=e=>{
  const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:-current.cols,ArrowDown:current.cols}[e.key];
  if(!move)return;
  e.preventDefault();
  const next=grid.children[Array.from(grid.children).indexOf(e.target)+move];
  if(next){next.click();next.focus()}
};
function filter(){
  const code=number.value.trim().replace(/^avery\s*/i,'').replace(/^#\s*/,'').trim();
  const matches=catalog.filter(p=>String(p.id).startsWith(code)&&p.printer.includes(printer.value)&&(!count.value||p.cols*p.rows===+count.value));
  const old=product.value;
  product.replaceChildren();
  $('selection').hidden=!matches.length;
  $('notice').textContent=matches.length?matches.length+' matching template'+(matches.length===1?'':'s'):'No matching template in this selection. Check the number or reset the filters.';
  if(!matches.length)return;
  for(const p of matches)product.add(new Option(p.id+' · '+p.title+' · '+p.cols*p.rows+' per sheet',p.id));
  if(matches.some(p=>String(p.id)===old))product.value=old;
  show();
}
function reset(){number.value=printer.value=count.value=product.value='';filter()}
number.oninput=filter;printer.onchange=count.onchange=filter;product.onchange=show;pos.oninput=highlight;
$('reset').onclick=()=>{reset();number.focus()};
$('tool').hidden=false;reset();
const args=new URLSearchParams(location.search);
const pack=args.get('avery');
if(catalog.some(p=>String(p.id)===pack)){
  product.value=pack;show();
  const i=Number(args.get('position'));
  if(Number.isInteger(i)&&i>=1&&i<=Number(pos.max)){pos.value=i;highlight()}
}
})();
