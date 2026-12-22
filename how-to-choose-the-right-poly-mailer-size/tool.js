start(({unit,l,w,h,ease,seal,bag,depth})=>{
  const options=[[w+h+ease,l+h+seal],[l+h+ease,w+h+seal]];
  const fits=([a,b])=>options.findIndex(([x,y])=>a+1e-8>=x&&b+1e-8>=y);
  const samples=[[6,9],[7.5,10.5],[9,12],[10,13],[12,15.5],[14.5,19],[19,24],[24,30]].map(a=>a.map(v=>v*factor[unit]));
  const pick=samples.find(a=>fits(a)>=0);
  const match=fits([bag,depth]);
  const idx=match>=0?match:0;
  const [x,y]=options[idx];
  const gap=(v)=>fmt(Math.abs(v))+(v<-1e-8?' short':' spare');
  return ['YOUR BAG · '+dims([bag,depth])+' '+unit,match<0?'Too small':match?'Fits sideways':'Fits as folded',
    'Target width × length · '+dims(options[0])+' '+unit,
    'Rotated target · '+dims(options[1])+' '+unit,
    (idx?'Rotated':'As folded')+' ('+unit+') · Width '+gap(bag-x)+' / Length '+gap(depth-y),
    pick?'Sample fit · '+dims(pick)+' '+unit+(fits(pick)?' sideways':' as folded'):'No sample fits. Check larger usable sizes.'];
});
