function weights(){
  $('each').disabled=$('others').disabled=$('split').value==='equal';
}
$('split').oninput=weights;
weights();
start(({currency,split,post,fees,pack,paid,qty,group,each,others})=>{
  weights();
  if(group>qty)throw Error('Selected units cannot exceed the number of items in the order.');
  if(split==='weight'&&((group===qty&&others!==0)||(group<qty&&others===0)))throw Error('Use zero for other weight only when every unit belongs to the selected product.');
  const share=split==='equal'?1/qty:each/(each*group+others);
  const carrier=post+fees,full=carrier+pack,net=Math.abs(full-paid)<1e-9?0:full-paid;
  const money=n=>currency+' '+Number(Math.abs(n).toPrecision(14)).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:Math.abs(n)<.01?6:2});
  const surplus=net< -1e-9;
  return [surplus?'PAYMENT SURPLUS PER SELECTED UNIT':'SELLER COST PER SELECTED UNIT',money(net*share),
    'Share per unit · '+fmt(100*share)+'%',
    'Carrier per unit · '+money(carrier*share),
    'With packing per unit · '+money(full*share),
    (surplus?'Surplus':'Net cost')+' for '+group+' selected · '+money(net*share*group),
    'Whole order with packing · '+money(full),
    (surplus?'Order surplus':'Order cost after payment')+' · '+money(net)];
});
