function syncRate(){ $('divisor').disabled=$('rate').value!=='custom'; }
$('rate').oninput=syncRate;
syncRate();
start(({unit,l,w,h,mass,rate,divisor})=>{
  syncRate();
  const sides=[l,w,h].map(n=>Math.ceil(n/factor[unit]-1e-9));
  const div=rate==='custom'?divisor:Number(rate);
  const cubic=volume(sides),dim=Math.ceil(cubic/div),actual=Math.ceil(mass);
  if(!Number.isSafeInteger(cubic))throw Error('Volume is outside the supported range. Check the dimensions.');
  const compare=[...new Set([Math.max(1,sides[2]-2),Math.max(1,sides[2]-1),sides[2],sides[2]+1])].map(height=>{
    const weight=Math.ceil(sides[0]*sides[1]*height/div);
    return (height===sides[2]?'Current':'Compare')+' · '+height+' in tall / DIM '+fmt(weight)+' lb / billable '+fmt(Math.max(actual,weight))+' lb';
  });
  $('visual').hidden=false;box(sides);
  return ['ESTIMATED BILLABLE WEIGHT',fmt(Math.max(actual,dim))+' lb',
    'Rounded outside · '+dims(sides)+' in',
    fmt(cubic)+' cubic inches / '+fmt(div)+' = '+fmt(cubic/div)+' lb before rounding',
    'DIM · '+fmt(dim)+' lb   /   Scale · '+fmt(actual)+' lb',
    dim===actual?'Both weights match.':dim>actual?'Dimensional weight is higher.':'Scale weight is higher.',
    ...compare];
});
