start(({unit,l,w,h,ease,seal,bag,depth})=>{
  const options=[[w+h+ease,l+h+seal],[l+h+ease,w+h+seal]];
  const fits=([a,b])=>options.findIndex(([x,y])=>a+1e-8>=x&&b+1e-8>=y);
  const samples=[[6,9],[7.5,10.5],[9,12],[10,13],[12,15.5],[14.5,19],[19,24],[24,30]].map(a=>a.map(v=>v*factor[unit]));
  const pick=samples.find(a=>fits(a)>=0);
  const match=fits([bag,depth]);
  const idx=match>=0?match:0;
  const [x,y]=options[idx];
  const limits=[Math.min(bag-w-ease,depth-l-seal),Math.min(bag-l-ease,depth-w-seal)];
  const cap=Math.max(...limits);
  $('visual').hidden=false;
  ctx.clearRect(0,0,1000,520);
  const scale=Math.min(390/Math.max(bag,x),380/Math.max(depth,y));
  ctx.fillStyle='#b9d8c6';ctx.fillRect(50,55,bag*scale,depth*scale);
  ctx.strokeStyle=match<0?'#ab431f':'#134734';ctx.lineWidth=6;
  ctx.strokeRect(50,55,x*scale,y*scale);
  ctx.fillStyle='#174535';ctx.font='bold 32px sans-serif';
  ctx.fillText('Bag · shaded',505,106);
  ctx.fillText(dims([bag,depth])+' '+unit,505,155,460);
  ctx.fillStyle=ctx.strokeStyle;
  ctx.fillText((idx?'Rotated':'Folded')+' · outline',505,255);
  ctx.fillText(dims([x,y])+' '+unit,505,305,460);
  ctx.fillText(match<0?'Check both targets':'Within dimensions',505,410);
  canvas.setAttribute('aria-label','Bag and required outline. '+dims([bag,depth])+' vs '+dims([x,y])+' '+unit);
  const gap=(v)=>fmt(Math.abs(v))+(v<-1e-8?' short':' spare');
  return ['YOUR BAG · '+dims([bag,depth])+' '+unit,match<0?'Too small':match?'Fits sideways':'Fits as folded',
    'Target width × length · '+dims(options[0])+' '+unit,
    'Rotated target · '+dims(options[1])+' '+unit,
    (idx?'Rotated':'As folded')+' ('+unit+') · Width '+gap(bag-x)+' / Length '+gap(depth-y),
    cap<=0?'No room for a positive thickness in either direction.':'Maximum thickness in better direction · '+fmt(cap)+' '+unit+(limits[1]>limits[0]?' sideways':' as folded'),
    pick?'Sample fit · '+dims(pick)+' '+unit+(fits(pick)?' sideways':' as folded'):'No sample fits. Check larger usable sizes.'];
});
