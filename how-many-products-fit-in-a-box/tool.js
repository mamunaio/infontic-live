start(({unit,x,y,z,l,w,h,pad,qty,mode})=>{
  const outer=[x,y,z],usable=outer.map(v=>v-2*pad);
  if(usable.some(v=>v<=0))throw Error('Padding uses the entire inside span. Reduce the padding or choose a larger carton.');
  const options=rotations([l,w,h]);
  const allowed=mode==='all'?options:mode==='upright'?[options[0],options[2]]:[options[0]];
  const plans=allowed.map(span=>{
    const counts=span.map((v,i)=>Math.floor(usable[i]/v+1e-9));
    return {counts,span,n:volume(counts)};
  }).sort((a,b)=>b.n-a.n);
  const {n,span,counts}=plans[0];
  const baseline=plans.find(p=>p.span===options[0]).n;
  if(!Number.isSafeInteger(n))throw Error('Check dimensions and units. Capacity exceeds the supported range.');
  if(!n)return ['USABLE SIZE · '+dims(usable)+' '+unit,'No fit','Try a different orientation or a larger box.'];
  const baseFill=100*baseline*volume(span)/volume(usable);
  const boxes=Math.ceil(qty/n),spare=usable.map((v,i)=>Math.max(0,v-span[i]*counts[i]));
  if(n<=200){$('visual').hidden=false;box(outer,span,counts)}
  return ['FULL CARTON · BEST UNIFORM GRID',fmt(n)+(n===1?' product':' products'),
    'As entered · '+fmt(baseline)+' / Gain from permitted turns · '+fmt(n-baseline),
    'Place each item · '+dims(span)+' '+unit,
    'Grid · '+dims(counts)+' (length × width × layers)',
    'Spare after padding · '+dims(spare)+' '+unit,
    'Fill as entered · '+baseFill.toFixed(1)+'%',
    'Usable space filled · '+(100*n*volume(span)/volume(usable)).toFixed(1)+'%',
    'Cartons for '+fmt(qty)+' · '+fmt(boxes)+' / Last carton · '+fmt(qty-(boxes-1)*n),
    n>200?'Preview omitted above 200 products.':'Diagram shows full capacity before batch limits.'];
});
