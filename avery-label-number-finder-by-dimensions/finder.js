(()=>{
const catalog=[
 {
  "codes": [
   5160,
   5260
  ],
  "w": 2.625,
  "h": 1,
  "label": "2⅝ × 1 in",
  "cols": 3,
  "rows": 10,
  "title": "White address labels",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   8160
  ],
  "w": 2.625,
  "h": 1,
  "label": "2⅝ × 1 in",
  "cols": 3,
  "rows": 10,
  "title": "Inkjet address labels",
  "shape": "Rectangle",
  "printer": "Inkjet"
 },
 {
  "codes": [
   18660
  ],
  "w": 2.625,
  "h": 1,
  "label": "2⅝ × 1 in",
  "cols": 3,
  "rows": 10,
  "title": "Clear address labels",
  "shape": "Rectangle",
  "printer": "Inkjet"
 },
 {
  "codes": [
   5161
  ],
  "w": 4,
  "h": 1,
  "label": "4 × 1 in",
  "cols": 2,
  "rows": 10,
  "title": "Wide address labels",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   8161
  ],
  "w": 4,
  "h": 1,
  "label": "4 × 1 in",
  "cols": 2,
  "rows": 10,
  "title": "Wide address labels",
  "shape": "Rectangle",
  "printer": "Inkjet"
 },
 {
  "codes": [
   5162
  ],
  "w": 4,
  "h": 1.3333333333333333,
  "label": "4 × 1⅓ in",
  "cols": 2,
  "rows": 7,
  "title": "Tall address labels",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   8162
  ],
  "w": 4,
  "h": 1.3333333333333333,
  "label": "4 × 1⅓ in",
  "cols": 2,
  "rows": 7,
  "title": "Tall address labels",
  "shape": "Rectangle",
  "printer": "Inkjet"
 },
 {
  "codes": [
   5163
  ],
  "w": 4,
  "h": 2,
  "label": "4 × 2 in",
  "cols": 2,
  "rows": 5,
  "title": "Shipping labels",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   8163
  ],
  "w": 4,
  "h": 2,
  "label": "4 × 2 in",
  "cols": 2,
  "rows": 5,
  "title": "Shipping labels",
  "shape": "Rectangle",
  "printer": "Inkjet"
 },
 {
  "codes": [
   5164
  ],
  "w": 4,
  "h": 3.3333333333333335,
  "label": "4 × 3⅓ in",
  "cols": 2,
  "rows": 3,
  "title": "Shipping labels",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   5167
  ],
  "w": 1.75,
  "h": 0.5,
  "label": "1¾ × ½ in",
  "cols": 4,
  "rows": 20,
  "title": "Small return addresses",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   8167
  ],
  "w": 1.75,
  "h": 0.5,
  "label": "1¾ × ½ in",
  "cols": 4,
  "rows": 20,
  "title": "Small return addresses",
  "shape": "Rectangle",
  "printer": "Inkjet"
 },
 {
  "codes": [
   5195
  ],
  "w": 1.75,
  "h": 0.6666666666666666,
  "label": "1¾ × ⅔ in",
  "cols": 4,
  "rows": 15,
  "title": "Return addresses",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   5168
  ],
  "w": 3.5,
  "h": 5,
  "label": "3½ × 5 in",
  "cols": 2,
  "rows": 2,
  "title": "Large shipping labels",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   5126
  ],
  "w": 8.5,
  "h": 5.5,
  "label": "8½ × 5½ in",
  "cols": 1,
  "rows": 2,
  "title": "Half-sheet shipping labels",
  "shape": "Rectangle",
  "printer": "Laser"
 },
 {
  "codes": [
   5266
  ],
  "w": 3.4375,
  "h": 0.6666666666666666,
  "label": "3 7/16 × ⅔ in",
  "cols": 2,
  "rows": 15,
  "title": "Assorted file folder labels",
  "shape": "Rectangle",
  "printer": "Laser / Inkjet"
 },
 {
  "codes": [
   5366
  ],
  "w": 3.4375,
  "h": 0.6666666666666666,
  "label": "3 7/16 × ⅔ in",
  "cols": 2,
  "rows": 15,
  "title": "White file folder labels",
  "shape": "Rectangle",
  "printer": "Laser / Inkjet"
 },
 {
  "codes": [
   5395
  ],
  "w": 3.375,
  "h": 2.3333333333333335,
  "label": "3⅜ × 2⅓ in",
  "cols": 2,
  "rows": 4,
  "title": "Adhesive name badges",
  "shape": "Rectangle",
  "printer": "Laser / Inkjet"
 },
 {
  "codes": [
   22806
  ],
  "w": 2,
  "h": 2,
  "label": "2 × 2 in",
  "cols": 3,
  "rows": 4,
  "title": "Square product labels",
  "shape": "Square",
  "printer": "Laser / Inkjet"
 },
 {
  "codes": [
   22807
  ],
  "w": 2,
  "h": 2,
  "label": "2 in diameter",
  "cols": 3,
  "rows": 4,
  "title": "Round product labels",
  "shape": "Round",
  "printer": "Laser / Inkjet"
 },
 {
  "codes": [
   5294
  ],
  "w": 2.5,
  "h": 2.5,
  "label": "2½ in diameter",
  "cols": 3,
  "rows": 4,
  "title": "Round labels · 12-up",
  "shape": "Round",
  "printer": "Laser / Inkjet"
 },
 {
  "codes": [
   22830
  ],
  "w": 2.5,
  "h": 2.5,
  "label": "2½ in diameter",
  "cols": 3,
  "rows": 3,
  "title": "Round labels · 9-up",
  "shape": "Round",
  "printer": "Laser / Inkjet"
 }
];
const $=id=>document.getElementById(id);
const unit=$('unit'),shape=$('shape'),w=$('width'),h=$('height'),count=$('count'),printer=$('printer');
const fractions={'½':'1/2','¼':'1/4','¾':'3/4','⅓':'1/3','⅔':'2/3','⅛':'1/8','⅜':'3/8','⅝':'5/8','⅞':'7/8'};
const fmt=n=>Number(n.toFixed(5));
function parse(raw){
  let text=raw.trim().replace(/[″"]$/,'').replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g,f=>' '+fractions[f]).trim().replace(/\s*\/\s*/g,'/');
  if(!raw.trim())return null;
  if(/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))return Number(text);
  const parts=text.match(/^(?:(\d+)(?:\s+|-))?(\d+)\/(\d+)$/);
  return parts && +parts[3]>0 ? Number(parts[1]||0)+parts[2]/parts[3] : NaN;
}
let factor=1;
for(const k of [...new Set(catalog.map(p=>p.cols*p.rows))].sort((a,b)=>a-b))count.add(new Option(k+' labels',k));
const summary=$('summary'),feedback=$('feedback'),list=$('matches');
function card({p,d,rotated},partial){
  const box=document.createElement('article');
  box.className='match';
  const first=p.codes[0];
  const guide=first===18660?'print-avery-18660-clear-labels-from-canva':[5163,8163].includes(first)?'avery-5163-8163-canva-template':'avery-'+(first>=8000&&first<9000?first-3000:first)+'-canva-template';
  const tag=d>.05+1e-8?'Approximate':partial?'Filtered result':'Nominal match';
  const sizes=p.shape==='Round'?fmt(p.w*25.4)+' mm diameter':fmt(p.w*25.4)+' × '+fmt(p.h*25.4)+' mm';
  const items=p.codes.map(code=>{
    const product='https://www.avery.com/products/'+(code===5395?'name-badges/':'labels/')+code;
    return '<div class="option"><a href="https://www.avery.com/templates/'+code+'">Avery '+code+'</a> · <a href="'+product+'">Product details</a></div>';
  }).join('');
  box.innerHTML='<div class="sketch"><div aria-hidden="true" class="sheet '+p.shape+'" style="--cols:'+p.cols+';--rows:'+p.rows+'">'+'<i></i>'.repeat(p.cols*p.rows)+'</div><small>'+p.cols+' × '+p.rows+'</small></div>'+
    '<div><span class="badge '+(d>.05000001?'near':'')+'">'+tag+'</span><h3>'+p.title+'</h3>'+
    '<div>'+p.label+' · '+sizes+'</div><div>'+p.cols*p.rows+' per sheet · '+p.printer+'</div>'+
    (rotated?'<small>Width and height reversed to match the sheet.</small>':'')+
    (d>.05000001?'<small>Largest dimension difference: '+fmt(d)+' mm</small>':'')+items+
    '<a class="guide" href="/'+guide+'/">Open layout guide →</a></div>';
  return box;
}
function search(){
  const single=['Round','Square'].includes(shape.value);
  $('heightField').hidden=single;
  $('dimension').textContent=shape.value==='Round'?'Diameter':single?'Side length':'Width';
  const fields=single?[w]:[w,h];
  const dim=fields.map(input=>parse(input.value));
  list.replaceChildren();
  summary.textContent='';feedback.textContent='';
  dim.forEach((v,i)=>fields[i].setAttribute('aria-invalid',v!==null&&!(v>0&&v<=1000*factor)));
  if(fields.some(i=>i.getAttribute('aria-invalid')==='true')){
    feedback.textContent='Use a positive measurement, such as 2.5 or 2 1/2. Check the fraction and units.';return;
  }
  const [a,b]=dim.map(v=>v===null?null:v/factor);
  const diff=(m,t)=>m==null?0:Math.abs(m-t)*25.4;
  const candidates=[];
  for(const p of catalog){
    if(shape.value!=='any'&&p.shape!==shape.value||count.value&&p.rows*p.cols!==+count.value||printer.value&&!p.printer.includes(printer.value))continue;
    const normal=Math.max(diff(a,p.w),diff(b,p.h)),swap=Math.max(diff(a,p.h),diff(b,p.w));
    candidates.push({p,d:Math.min(normal,swap),rotated:swap<normal});
  }
  const hits=candidates.filter(v=>v.d<=.80000001).sort((a,b)=>a.d-b.d);
  const total=hits.reduce((n,v)=>n+v.p.codes.length,0);
  summary.textContent=total+' product number'+(total===1?'':'s');
  if(!total){
    feedback.textContent=candidates.length?'No match within 0.8 mm. Check the units, measure one label again or clear a filter.':'No product fits this filter combination. Try another printer or sheet count.';
    return;
  }
  const partial=dim.includes(null);
  if(partial)feedback.textContent='Only the fields you filled in are being used. Add a measurement or sheet count to narrow these results.';
  else if(hits[0].d>.05000001)feedback.textContent='Only close sizes found. Verify the template before printing.';
  for(const hit of hits)list.append(card(hit,partial));
}
function preset(key){
  const [x,y,s]=({address:['2 5/8','1','any'],round:['2.5','','Round'],shipping:['4','2','Rectangle'],browse:['','','any']})[key];
  unit.value='in';factor=1;w.value=x;h.value=y;shape.value=s;printer.value=count.value='';search();
}
unit.onchange=()=>{
  const next=unit.value==='mm'?25.4:1;
  for(const input of [w,h]){
    const v=parse(input.value);
    if(v!==null&&Number.isFinite(v))input.value=Number((v*next/factor).toFixed(9));
  }
  factor=next;search();
};
shape.onchange=()=>{
  if($('heightField').hidden && ['any','Rectangle'].includes(shape.value))h.value=w.value;
  search();
};
for(const input of [count,printer])input.onchange=search;
// Accept a complete size copied from a package, including reversed dimensions.
for(const input of [w,h])input.oninput=()=>{
  const raw=input.value.trim();
  const parts=raw.split(/\s*[x×]\s*/i);
  if(parts.length===2){
    const mm=/mm/i.test(raw),inch=/["″]|\bin(?:ch(?:es)?)?\b/i.test(raw);
    const pair=parts.map(part=>part.replace(/\s*(?:mm|inches|inch|in|["″])$/i,'').trim());
    if(!(mm&&inch)&&pair.every(part=>parse(part)>0)){
      if(mm||inch){unit.value=mm?'mm':'in';factor=mm?25.4:1;}
      [w.value,h.value]=pair;
      if(parse(w.value)!==parse(h.value)&&['Round','Square'].includes(shape.value))shape.value='any';
    }
  }
  search();
};
for(const btn of document.querySelectorAll('[data-example]'))btn.onclick=()=>preset(btn.dataset.example);
$('reset').onclick=()=>preset('address');$('browse').onclick=()=>preset('browse');
$('finder').hidden=false;preset('address');
})();
