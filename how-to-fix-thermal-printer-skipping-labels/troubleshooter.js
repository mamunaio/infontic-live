(()=>{
'use strict';
const $=id=>document.getElementById(id);
let report;
function update(){
 const pattern=$('settings').elements.pattern.value;
 const fields=['feed','file','stock','trigger'].map($);
 const [feed,file,stock,trigger]=fields.map(x=>x.selectedIndex);
 const missing=pattern==='missing';
 const steps=[];
 const docs=[
 ['Check printer settings','/how-to-set-up-a-4x6-thermal-label-printer/#wizard'],
 ['Check media calibration','/how-to-calibrate-a-thermal-label-printer/#assistant'],
 ['Review blank PDF pages','/how-to-remove-blank-pages-from-shipping-label-pdfs/#remover'],
 ['Prepare a 4 × 6 PDF','/how-to-print-4x6-shipping-labels-at-home/#converter'],
 ['Check blank prints','/how-to-fix-thermal-printer-printing-blank-labels/#troubleshooter'],
 ['Compare one page with two','#compare']];
 let title,reason,link=0;
 if(feed===3){
 title='Stop the feed and check printer status';reason='Resolve the error before any further test.';
 steps.push('Pause the queue. Use the printer controls to stop movement. Record the error light or message.','Follow your model’s error recovery instructions. If it cannot return to Ready, contact support.');link=1;
 }else if(missing){
 title='Reconcile the missing order';reason='A gap in the order sequence needs a shipment check first.';
 steps.push('Compare the packing list, exported pages and queued jobs. Set aside unmatched parcels.','Check for duplicates or delayed jobs before reprinting a confirmed missing tracking number.');link=5;
 }else if(feed===2&&stock!==2){
 title='Check media tracking first';reason='The printer skips even with no incoming page.';link=1;
 }else if(file===2){
 title='Inspect the extra page';reason='The source already contains an extra page. Check its contents before printing.';link=2;
 }else if(file===3){
 title='Correct the source layout';reason='The file and stock have different layouts.';link=3;
 }else if(pattern==='blank'){
 title='Check whether the printer makes an image';reason='An all-blank strip can come from the printing method or stock.';link=4;
 }else if(stock===2){
 title='Measure the continuous feed';reason='There are no physical gaps to detect on this roll.';
 }else if(!feed){
 title='Separate printer feed from print jobs';reason='Compare an idle Feed press with the behavior during a job.';link=5;
 }else if(trigger===3){
 title='Compare the app preset';reason='A consistent idle stop and a problem in one app point to the app’s print settings.';
 }else if(pattern==='random'){
 title='Look for intermittent drag';reason='A brief Feed check can miss resistance that appears partway through a roll.';link=1;
 }else{
 title='Check page length and job boundaries';reason='A regular blank suggests a repeating difference in the layout or feed settings.';link=5;
 }
 if(feed===3&&missing)steps.push('Reconcile tracking numbers with the packing list before resuming. Do not replay the batch.');
 if(feed!==3){
 if(!file)steps.push('Inspect thumbnails and print preview for extra pages or a receipt. Check the page dimensions.');
 if(file===2)steps.push('Inspect faint marks and return instructions. Exclude only confirmed empty pages from a working copy.');
 if(file===3)steps.push('Obtain the correct thermal format or isolate the label. Match the driver to the actual stock.');
 if(stock===2)steps.push('Confirm continuous mode is supported. Check the page length, cut interval and inter-job feed.');
 else{
 if(!feed)steps.push('Wait for Ready with the queue idle. Tap Feed briefly twice, letting the stock stop between presses. Update the result above.');
 if(feed===2||trigger===1||pattern==='random')steps.push(['Check gap sensing and the exposed liner path.','Check mark sensing and alignment of the stripe with the sensor.','', 'Identify the stock and supported sensing method in the manual.'][stock]+' Check guides and free movement.');
 if(feed===2)steps.push('Use the model’s media calibration procedure. Verify consistent Feed stops before printing.');
 }
 if(pattern==='blank')steps.push('Check the print face and print mode. Use the model’s self-test to isolate an imaging fault.');
 if(trigger===1)steps.push('Compare with a previously reliable roll of the same size.');
 if(trigger===3)steps.push('Compare this app with a PDF reader using the same file, queue, paper size and scale.');
 if(trigger===2)steps.push('Check batch separators, copies and whether each order is sent as a separate job.');
 if(pattern==='alternate')steps.push('Match PDF page and driver height to the label face. Check for an extra page between jobs.');
 if(!missing&&pattern!=='blank')steps.push('When ready, print dummy A alone and then A and B together. Verify consecutive labels before restarting.');
 }
 $('help').textContent=docs[link][0]+' →';$('help').href=docs[link][1];
 $('verdict').textContent=title;$('reason').textContent=reason;
 $('chosen').textContent=[{alternate:'Every other',random:'Occasional',missing:'Missing order',blank:'All blank'}[pattern],...fields.map(x=>x.value)].join(' · ');

 $('steps').replaceChildren();
 report=()=>{
 const marks=[...$('steps').querySelectorAll('input')];
 $('progress').textContent=marks.filter(c=>c.checked).length+' of '+marks.length+' done';
 return ['Paper & Batch | '+title,$('chosen').textContent,reason,'',...steps.map((s,i)=>(marks[i].checked?'[x] ':'[ ] ')+s),$('help').href,location.origin+location.pathname].join('\n');
 };
 steps.forEach(s=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.onchange=report;l.append(c,s);$('steps').append(l)});
 report();
}
$('settings').onchange=update;
$('reset').onclick=()=>{$('settings').reset();update()};
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([report()],{type:'text/plain;charset=utf-8'}));a.download='label-skip-plan.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
$('print').onclick=()=>window.print();
update();
})();
