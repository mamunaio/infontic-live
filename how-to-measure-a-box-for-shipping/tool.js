start(({unit,a,b,c,edge})=>{
  const raw=[a,b,c],order=[0,1,2].sort((i,j)=>raw[j]-raw[i]);
  const sorted=order.map(i=>raw[i]),[length,width,height]=sorted;
  const girth=2*(width+height),axis=order[edge];
  $('visual').hidden=false;
  box(raw,undefined,undefined,axis);
  const detail=['Length','Width','Height'][edge]+' = '+['A','B','C'][axis]+' · '+fmt(raw[axis])+' '+unit;
  canvas.setAttribute('aria-label','Box with highlighted edge. '+detail);
  ctx.fillStyle='#9c2d14';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.fillText(detail,500,507);
  return ['LENGTH × WIDTH × HEIGHT',dims(sorted)+' '+unit,detail,
    'Girth · '+fmt(girth)+' '+unit,
    'Length plus girth · '+fmt(length+girth)+' '+unit,
    'Outside volume · '+fmt(volume(raw))+' cubic '+unit];
});
