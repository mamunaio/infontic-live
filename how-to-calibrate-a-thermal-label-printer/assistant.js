(()=>{
'use strict';
const $=id=>document.getElementById(id);
let report;
function update(){
 const stock=$('settings').elements.stock.value;
 const model=$('model').selectedIndex,feed=$('feed').selectedIndex,issue=$('issue').selectedIndex;
 const routine=model?$(['','zebra','usb','wifi','pm','mun'][model]).textContent:'Find the exact model number and follow its media calibration instructions. Button timings vary.';
 let title,reason,steps=[];
 const next='With the queue idle, tap Feed briefly three separate times, waiting for Ready each time. Compare the three stopping points and update the Feed result.';
 const test='Print three identical test pages at actual size. Compare the top margins and check that no barcode edge is cut off.';
 if(feed===3){
 title='Resolve the printer error first';
 reason='A stalled printer cannot complete a reliable feed check.';
 steps=['Pause queued jobs. Record the status light or display message.','Check power, cover latch and the stock path using the model manual. Do not force jammed media.','If the error persists, stop and contact support. Once Ready, repeat the Feed check.'];
 }else if(stock==='unknown'){
 title='Identify the stock first';reason='The sensor needs a repeatable feature to track separated labels.';
 steps=['Check the front for exposed liner and the reverse for recurring marks.','Check the packaging for transparent, notched or continuous media. Confirm compatibility before choosing a sensor.','Select the matching example above. If still unsure, ask the stock supplier for its sensing method.'];
 }else if(stock==='roll'){
 title='Use a continuous-media setup';reason='An unbroken roll has no next gap. A single Feed press cannot verify a label boundary.';
 steps=['Confirm this printer supports continuous stock.','Select continuous media and use the intended page length in the application and driver.','Follow the model’s continuous-stock procedure. Print a measured sample and check the cut or tear position.'];
 }else if(feed===1){
 title=['Verify a printed sample','Check page length and scaling','Check the print origin','Check the image path','Tracking looks consistent'][issue];
 reason='A consistent Feed stop suggests the sensor is finding the boundary. Check printing before recalibrating.';
 steps=[['Confirm the PDF and stock dimensions agree.','Compare page height, gap and units in the app and driver. Remove any duplicate gap allowance.','Compare the PDF margin and saved vertical offset. Change only one value per test.','Print the built-in self-test. Check the thermal face, print mode and ribbon if applicable.','Save the working stock settings and use them for the next matching roll.'][issue],test];
 }else{
 title=feed===2?'Check tracking and recalibrate':'Establish a Feed baseline';
 reason=feed===2?'Skipping without a print job points to media tracking.':'Check one short press before running a learning cycle.';
 steps=['Pause jobs and load several labels straight. Close the cover.',stock==='gap'?'Check gap / web tracking and the path of the exposed liner.':'Confirm black mark support. Match mark sensing to the printed stripe and sensor position.'];
 if(feed===2)steps.push(stock==='gap'?routine:'Use the exact model’s black mark calibration procedure. Confirm the mark faces the sensor.');
 steps.push(next);
 if(feed===2)steps.push('If it still skips, test known-good stock. Record the stop positions for support before trying another calibration.');
 }
 $('verdict').textContent=title;$('reason').textContent=reason;
 $('chosen').textContent=[{gap:'Gap',mark:'Black mark',roll:'Continuous',unknown:'Unknown stock'}[stock],...['model','feed','issue'].map(id=>$(id).value)].join(' · ');
 $('steps').replaceChildren();
 report=()=>{
 const marks=[...$('steps').querySelectorAll('input')];
 $('progress').textContent=marks.filter(c=>c.checked).length+' of '+marks.length+' done';
 return ['Paper & Batch | '+title,$('chosen').textContent,reason,'',...steps.map((s,i)=>(marks[i].checked?'[x] ':'[ ] ')+s),location.origin+location.pathname].join('\n');
 };
 steps.forEach(s=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.onchange=report;l.append(c,s);$('steps').append(l)});
 report();
}
$('settings').onchange=update;
$('reset').onclick=()=>{$('settings').reset();update()};
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([report()],{type:'text/plain;charset=utf-8'}));a.download='calibration-plan.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
$('print').onclick=()=>window.print();
update();
})();
