(()=>{
'use strict';
const $=id=>document.getElementById(id);
const fields=[...$('settings').querySelectorAll('input')];
const titles=fields.map(el=>el.labels[0].textContent);
let csv;
function read(id,min=0,max=9999.99,whole=false){
 const el=$(id),s=el.value;
 if(!(whole?/^\d+$/:/^\d*\.?\d{0,2}$/).test(s)||!s||!Number.isFinite(+s)||+s<min||+s>max)
  throw Error(el.labels[0].textContent+' — enter '+(whole?'a whole number':'a value with up to two decimals')+' from '+min+' to '+max+'.');
 return whole?+s:Math.round(+s*100);
}
function update(fill=false){
 $('note').textContent='';csv=null;
 try{
  const sheets=read('sheets',1,1000,true),per=read('per',1,200,true);
  const good=(sheets-read('waste',0,sheets,true))*per-read('reject',0,sheets*per,true);
  if(good<=0)throw Error('No usable stickers remain. Check ruined sheets and individual rejects.');
  const pack=read('pack',1,200000,true),available=Math.floor(good/pack);
  if(fill)$('sold').value=available;
  const sold=read('sold',0,200000,true);
  if(sold>available)throw Error('Only '+available+' full packs fit this batch. Lower planned sales or select Use all full packs.');
  const currency=$('currency').value;
  const formatter=new Intl.NumberFormat('en-US',{style:'currency',currency});
  const money=c=>formatter.format(Math.round(c+1e-7)/100);
  const stock=read('stock')*sheets,ink=read('ink')*sheets,film=read('film')*sheets;
  const labor=Math.round(read('minutes',0,60000,true)*read('rate')/60),extra=read('extra');
  const made=stock+ink+film+labor+extra;
  const wrap=read('wrap'),ship=read('ship'),fixed=read('fixed'),unit=wrap+ship+fixed;
  const fee=read('fee',0,99.99),goal=read('goal',0,99.99),price=read('price');
  // Integer cents times 10,000 retain fractional percentage fees until display.
  const contribution=price*(10000-fee)-unit*10000;
  const sales=price*sold,net=contribution*sold-made*10000;
  const margin=sales?(net/(100*sales)).toFixed(2)+'%':'N/A';
  const cover=made===0?'0 packs':contribution<=0?'No positive contribution':Math.ceil(made*10000/contribution);
  const coverage=typeof cover==='number'?cover+' packs'+(cover>available?' (beyond this batch)':''):cover;
  const minimum=rate=>Math.ceil((made+unit*sold)*10000/(sold*(10000-fee-rate)));
  const priceFloor=sold?money(minimum(0)):'Enter planned sales above zero';
  const target=!sold?'Enter planned sales above zero':fee+goal>=10000?'Fee and target must total less than 100%':money(Math.max(1,minimum(goal)));
  const parts=[['Stock',stock],['Ink',ink],['Laminate',film],['Labor',labor],['Other batch costs',extra],['Packaging and shipping',sold*(wrap+ship)],['Selling fees',fixed*sold+sales*fee/10000]];
  const total=parts.reduce((sum,row)=>sum+row[1],0);
  const cents=n=>(Math.round(n+1e-7)/100).toFixed(2);
  const unitCost=made/good;
  const metrics=[['Production cost',money(made)],['Cost per usable sticker',unitCost>0&&unitCost<1?'< '+money(1):money(unitCost)],['Production per pack',money(unitCost*pack)],['Sales revenue',money(sales)],['Total costs',money(total)],['Break-even sales',coverage]];
  $('caption').textContent=net<0?'Estimated batch loss':'Estimated batch profit';
  $('result').dataset.state=net<0?'stop':'proof';
  $('profit').textContent=money(Math.abs(net)/10000);
  $('margin').textContent='Profit margin · '+margin;
  $('yield').textContent=good+' usable stickers · '+available+' full packs · '+(good%pack)+' loose · '+(available-sold)+' unsold packs';
  $('minimum').textContent='Break-even price · '+priceFloor;
  $('target').textContent='Price for '+goal/100+'% margin · '+target;
  function rows(id,values){
   $(id).replaceChildren();
   values.forEach(([label,value],i)=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=value;
    if(id==='costs')dt.style.setProperty('--key',colors[i]);
    $(id).append(dt,dd);
   });
  }
  const colors=['#235441','#ac522d','#557a94','#cea04a','#816585','#4c847b','#8b483f'];
  rows('metrics',metrics);rows('costs',parts.map(([key,c])=>[key,money(c)]));
  $('bar').replaceChildren(...parts.map(([,c],i)=>{
   const span=document.createElement('span');span.style.width=(total?100*c/total:0)+'%';span.style.background=colors[i];return span;
  }));
  const output=[['Sticker batch',currency],...fields.map((el,i)=>[titles[i],el.value]),['Usable stickers',good],['Full packs',available],['Loose stickers',good%pack],['Unsold packs',available-sold],...parts.map(([key,c])=>[key,cents(c)]),['Production total',(made/100).toFixed(2)],['Cost per sticker',(unitCost/100).toFixed(5)],['Cost per pack',(unitCost*pack/100).toFixed(4)],['Revenue',(sales/100).toFixed(2)],['Total costs',cents(total)],['Batch profit',(net<0?'-':'')+cents(Math.abs(net)/10000)],['Margin',margin],['Break-even sales',coverage],['Break-even price',sold?minimum(0)/100:'N/A'],['Target price',sold&&fee+goal<10000?Math.max(1,minimum(goal))/100:'N/A']];
  csv=output.map(row=>row.join(',')).join('\r\n');
 }catch(e){$('error').textContent=e.message}
 $('valid').hidden=!csv;$('error').hidden=!!csv;
}
$('settings').oninput=()=>update();
$('settings').onreset=()=>setTimeout(update,0);
$('settings').onsubmit=e=>e.preventDefault();
$('all').onclick=()=>update(true);
$('download').onclick=()=>{
 if(!csv)return;
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 a.download='sticker-costs.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 $('note').textContent='Breakdown prepared.';
};
window.addEventListener('pageshow',()=>update());update();
})();
