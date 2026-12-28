start(({unit,l,w,h,end,seam,layers,items,roll,run})=>{
  const x=l+2*end,y=2*(w+h)+seam,total=items*layers;
  const plans=[[x,y],[y,x]].map(([cut,advance])=>{
    const across=Math.floor(roll/cut+1e-9),rows=Math.floor(run/advance+1e-9);
    const strips=Math.ceil(total/across);
    return {cut,advance,across,rows,strips,length:strips*advance,rolls:Math.ceil(strips/rows)};
  }).filter(o=>o.rows&&o.across).sort((a,b)=>a.rolls-b.rolls||a.length-b.length);
  if(!plans.length)return ['CHECK THE ROLL','No whole piece fits','Each piece needs '+dims([x,y])+' '+unit+'. Try a wider or longer roll.'];
  const {cut,advance,across,rows,strips,length,rolls}=plans[0];
  const last=run-(strips-(rolls-1)*rows)*advance;
  const drawn=length*roll,unused=Math.max(0,drawn-total*x*y);
  const shown=Math.min(across,10),bands=Math.min(strips,rows,5);
  $('visual').hidden=false;
  ctx.clearRect(0,0,1000,520);
  ctx.fillStyle='#174535';ctx.font='bold 30px sans-serif';
  ctx.fillText('Roll 1 · first '+bands+' strips · schematic',38,47);
  ctx.fillStyle='#eac398';ctx.fillRect(40,80,920,340);
  const cell=across>shown?920/shown:920*cut/roll;
  for(let i=0;i<bands;i++)for(let j=0;j<shown&&i*across+j<total;j++){
    ctx.fillStyle='#28664f';ctx.fillRect(40+j*cell,80+i*340/bands,cell-3,340/bands-3);
  }
  ctx.fillStyle='#174535';ctx.fillText(across>shown?'First 10 columns shown · '+fmt(across)+' across':'Green = cuts     Tan = unused area',40,480,920);
  canvas.setAttribute('aria-label','First roll, '+fmt(across)+' cuts across. '+bands+' strips illustrated.');
  const clean=v=>fmt(Math.max(0,v));
  return ['CUT PLAN · '+fmt(total)+' PIECES',fmt(rolls)+(rolls===1?' roll':' rolls'),
    'Cut '+fmt(cut)+' '+unit+' across by '+fmt(advance)+' '+unit+' along the roll.',
    fmt(across)+' per strip · '+fmt(strips)+' strips · '+fmt(length)+' '+unit+' drawn',
    fmt(rows)+' full strips per roll · Side trim on a full strip: '+clean(roll-cut*across)+' '+unit,
    'Unused in drawn strips · '+clean(unused)+' square '+unit+' ('+(100*unused/drawn).toFixed(1)+'%)',
    'Last strip · '+fmt(total-(strips-1)*across)+' pieces needed',
    (rolls>1?'Tail per earlier roll: '+clean(run-rows*advance)+' '+unit+'. ':'')+'Left on last roll: '+clean(last)+' '+unit];
});
