start(({unit,l,w,h,pad,qty,orient,stack})=>{
  const item=[l,w,h],choices=orient==='Keep upright'?[item,[w,l,h]]:rotations(item);
  const stocks=[[6,4,4],[8,6,4],[8,6,6],[10,8,4],[10,8,6],[12,9,6],[12,12,8],[16,12,12],[18,14,12],[20,16,16],[24,18,18]];
  const flat=stack==='Single layer';
  let best;
  for(let a=1;a<=qty;a++)for(let b=1;b<=Math.ceil(qty/a);b++){
    const counts=[a,b,Math.ceil(qty/(a*b))];
    if(flat&&counts[2]>1)continue;
    const size=item.map((v,i)=>v*counts[i]+2*pad);
    const score=volume(size);
    if(!best||score<best.score*(1-1e-12)||(Math.abs(score-best.score)<=best.score*1e-12&&Math.max(...size)<Math.max(...best.size))){
      best={size,counts,score,span:item};
      if(size[0]<size[1])best={size:[size[1],size[0],size[2]],counts:[b,a,counts[2]],score,span:[w,l,h]};
    }
  }
  const matches=stocks.filter(stock=>choices.some(p=>p.reduce((n,v,i)=>n*Math.min(flat&&i===2?1:Infinity,Math.max(0,Math.floor((stock[i]*factor[unit]-2*pad)/v+1e-9))),1)>=qty));
  const {size,counts,span,score}=best;
  $('visual').hidden=false;box(size,span,counts,-1,qty);
  return ['TARGET INSIDE SIZE',dims(size)+' '+unit,'Grid (length × width × layers) · '+dims(counts)+' for '+qty+' items',
    'Space outside products, including padding · '+(100*(1-volume(item)*qty/score)).toFixed(1)+'%',
    'Inside volume · '+fmt(score)+' cubic '+unit,
    'One straight row · '+dims([l*qty+2*pad,w+2*pad,h+2*pad])+' '+unit+' / '+fmt((l*qty+2*pad)*(w+2*pad)*(h+2*pad))+' cubic '+unit,
    matches.length?'Sample fits ('+unit+') · '+matches.slice(0,3).map(s=>dims(s.map(v=>v*factor[unit]))).join(' or '):'No sample size fits. Ask about a custom carton.'];
});
