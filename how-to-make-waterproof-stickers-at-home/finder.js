(()=>{
'use strict';
const $=id=>document.getElementById(id);
const choice=id=>$(id).value;
const inputs=['use','surface','printer','stock','material'];
const uses={
 splash:['Water-resistant printable film','Brief splash resistance may be enough indoors.','After bonding, apply a few drops within the care limits. Blot and inspect the ink.'],
 cold:['Condensation-resistant film','Check the adhesive’s service temperature and application temperature separately.','Apply dry. After bonding, chill the container within its limits and inspect the lower edge as condensation forms.'],
 wash:['Wash-rated printable film','Look for repeated hand-wash approval for the printed surface and adhesive.','Only if approved, hand wash as directed. Compare the edge and lettering after drying.'],
 dish:['Dishwasher-rated sticker system','Verify heat, detergent and cycle limits explicitly. A waterproof claim alone is insufficient.','Skip dishwasher testing unless both the item and finished sticker are approved for the cycle. Otherwise choose a different product.'],
 soak:['Immersion-rated film and adhesive','Check the stated duration, water type and temperature. A splash rating is insufficient.','Do not soak an unrated sticker. Stay within the documented immersion conditions and inspect for edge lift.']
};
const surfaces={
 flat:'Use an adhesive rated for the actual finish. Start on a clean, dry, flat area.',
 bottle:'Choose conformable stock and rounded corners. Avoid tapers and seams.',
 plastic:'Identify the plastic type and confirm the adhesive is rated for it. Test a spare first.',
 rough:'Check adhesion on the exact texture. A smooth-surface rating is insufficient.',
 flex:'Check that the film, adhesive and any overlay can flex together. Test on a filled container.'
};
function update(){
 const [use,surface,printer,stock,material]=inputs.map(choice);
 const outside=$('sun').checked,strict=use==='dish'||use==='soak';
 $('itemRow').hidden=!strict;
 const missing=[];
 if(!$('rating').checked)missing.push('finished print');
 if(!$('bond').checked)missing.push('adhesive on this surface');
 if(strict&&!$('item').checked)missing.push('container care limits');
 const verified=!missing.length;
 for(const b of buttons){
  const [wet,shape,sun]=projects[b.dataset.job];
  b.setAttribute('aria-pressed',String(wet===use&&shape===surface&&sun===outside));
 }
 const [base,need,trial]=uses[use];
 let status='wait',title='Check the product rating',reason='Confirm the finished sticker rating before exposing a sample to water.';
 const mismatch=stock==='craft'||(printer!=='unknown'&&['ink','laser'].includes(stock)&&printer!==stock);
 if(mismatch){
  status='stop';title='Do not print on this stock';
  reason=stock==='craft'?'This vinyl is not printable. Choose a printable sheet.':'The printer and pack ratings conflict. Switch to compatible stock.';
 }else if(material==='paper'){
  status='stop';title='Replace ordinary paper';
  reason='A top layer can leave paper edges exposed. Choose a rated film instead.';
 }else if(printer==='unknown'||stock==='unknown'||material==='choose'){
  title='What to look for';reason='Confirm the printer, pack and material before printing.';
 }else if(!verified){
  reason='Still to confirm — '+missing.join(', ')+'.';
 }else{
  status='proof';title='Plan a sample within the rating';reason='Based on the rating you confirmed. Follow the exact product instructions and care limits.';
 }
 const light=use==='splash'&&!outside;
 const rows=[
 ['Material',outside?(use==='splash'?'Weather-rated printable film':base+' with outdoor approval'):base],
 ['Exposure',need+(outside?' Confirm rain resistance and UV protection for the whole system.':'')],
 ['Printer',printer==='unknown'?'Check the printer model before choosing stock.':printer==='laser'?'Use laser-rated stock only. Never feed inkjet-only vinyl into a laser printer.':'Match the inkjet coating to your specific ink type and color set.'],
 ['Protection',material==='kit'?'Print the base first. Apply its matching overlay as directed after drying.':material==='film'?'Verify the exposed print is rated without laminate. If it requires an overlay, use the specified one.':light?'Check whether the coating alone covers splashes.':'Look for a rated printed film or a matched print-and-laminate kit.'],
 ['Adhesive',surfaces[surface]]
 ];
 const next=status==='wait'?'Keep the sample dry until compatibility and all required ratings are confirmed.':status==='stop'?'Resolve the material conflict before printing a sample.':trial+(outside?' Keep a dry indoor reference for later color comparison.':'');
 $('result').dataset.state=status;$('state').textContent=title;$('reason').textContent=reason;$('next').textContent=next;
 $('details').replaceChildren();
 for(const [key,body] of rows){
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=key;dd.textContent=body;$('details').append(dt,dd);
 }
 const advice={
  none:'Keep a dry reference. Record the product code and maker’s bonding time before the trial.',
  ink:'Check the print coating, ink and drying interval. Compare a fresh print with a dry control before adding an overlay.',
  lift:'Check the contact surface and bonding time. Try a smaller rounded sticker on a flatter area with the same adhesive.',
  fog:'Inspect a dry laminate sample for bubbles. Apply the overlay gradually after the specified drying time.',
  fade:'Compare with the indoor reference. Check UV coverage for the ink and film as well as the overlay.',
  clear:'Record the conditions and number of cycles. A single trial cannot establish long-term durability.'
 }[choice('symptom')];
 $('advice').textContent=advice;
 $('note').textContent='';
 text=['Paper & Batch — Waterproof sticker material plan',location.origin+location.pathname,'',...inputs.map(id=>$(id).selectedOptions[0].textContent),outside?'Outdoor exposure':'Indoor use',verified?'Ratings confirmed by user':'Unconfirmed — '+missing.join(', '),'',title,reason,...rows.map(r=>r.join(' — ')),'',next,'','Stock code:','Bonding time:','Test conditions:','Observation — '+$('symptom').selectedOptions[0].textContent,advice,'Notes — '+$('notes').value].join('\r\n');
}
const projects={cold:['cold','bottle',false],wash:['wash','bottle',false],rain:['splash','plastic',true],dish:['dish','bottle',false]};
const buttons=document.querySelectorAll('#projects button');
function changed(){
 for(const id of ['rating','bond','item'])$(id).checked=false;
 $('symptom').value='none';$('notes').value='';
 update();
}
for(const b of buttons)b.onclick=()=>{
 const [wet,shape,sun]=projects[b.dataset.job];
 $('use').value=wet;$('surface').value=shape;$('sun').checked=sun;
 changed();
};
let text='';
$('settings').oninput=e=>{if(inputs.includes(e.target.id)||e.target.id==='sun')changed();else update()};
$('settings').onreset=()=>setTimeout(update,0);
$('settings').onsubmit=e=>e.preventDefault();
$('download').onclick=()=>{
 const a=document.createElement('a');a.download='waterproof-sticker-plan.txt';
 a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='Checklist prepared.';
};
for(const id of ['symptom','notes'])$(id).oninput=update;
$('printPlan').onclick=()=>{$('paperPlan').textContent=text;window.print()};
window.addEventListener('pageshow',update);
update();
})();
