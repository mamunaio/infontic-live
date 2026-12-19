(()=>{
const questions={
 start:['What happens when you send one label?',{'Every label comes out white':'test','A good label is followed by a blank':'feed','The image is faint or has white lines':'quality','Nothing feeds or an error light appears':'error'}],
 test:['What does the printer’s own self-test show?',{'A readable pattern or report':'file','A completely blank label':'method','I only pressed Feed or have not tested yet':'report'}],
 method:['Which printing method are you using?',{'Direct thermal · no ribbon':'scratch','Thermal transfer · ribbon':'ribbon','I’m not sure':'identify'}],
 scratch:['Does a fingernail leave a dark streak on a spare label?',{'Yes, it darkens':'face','No or unsure':'stock'}],
 face:['Does the coated face point toward the printhead?',{'Yes, with a known compatible roll':'head','No or unsure':'reload'}],
 file:['Does a simple black TEST document print from the same device?',{'Yes, only my shipping file fails':'document','No, all jobs fail':'driver','I haven’t tried':'control'}],
 feed:['When does the extra label advance?',{'Only during calibration or loading':'calibration','After each job, with otherwise even feeding':'pages','Feed stops off the gap or skips labels':'sensor'}],
 pages:['How many pages does the print preview show?',{'An extra page or packing slip':'range','One page only':'length','I’m not sure':'range'}],
 quality:['Which pattern best matches the print?',{'Pale across the entire label':'faint','A fixed blank stripe or missing section':'stripe'}]
}
const results={
 error:['Check the printer status first','Pause the queue. Note the indicator or error code and use your model’s status chart. Check for an empty roll or open cover.','When the printer is ready, try one normal feed.','If it stays in error, stop and share the code with support.'],
 report:['Run a printer-only test','Look up the self-test or configuration report for your exact model. A feed by itself can be blank.','Look for printed text or a pattern.','Go back and choose the actual test result.'],
 identify:['Identify the print method','Read the model label and media specifications. On dual-mode printers, check which method is selected.','Match the stock and ribbon requirements to the selected mode.','Return to the previous question once you know the mode.'],
 ribbon:['Check the transfer ribbon','Check transfer mode, the ribbon path and whether the coated side faces the media. Use a matched ribbon and roll.','Run one internal test and confirm the ribbon advances.','If it stays white, consult support about the ribbon drive or printhead.'],
 stock:['Try known direct thermal stock','Check the roll packaging for direct thermal compatibility. Replace plain or transfer-only labels.','Load the coated side toward the head and print an internal test.','If it remains blank with confirmed stock, follow the inspection steps below.'],
 reload:['Check the roll direction','Use the loading diagram to point the coated face toward the head. Close the cover fully.','Run the internal report again.','If still blank, try a known compatible roll before checking the head.'],
 head:['Inspect the print path','Turn off and unplug the printer. Let the head cool. Follow the manual to inspect for stuck label material and clean only as directed.','Once dry and reassembled, run one self-test.','If it stays white, report the test and roll type to support.'],
 document:['Inspect the shipping document','Open the original PDF in a second viewer. Check page size, selection and whether the label is inside the print area.','Preview the shipping page alone at the correct stock size.','If the artwork is missing, download a fresh copy from the order.'],
 driver:['Compare driver and printer settings','Match the selected printer, stock dimensions and thermal method to the working internal report. Remove custom offsets.','Print one centered TEST page from a second app.','If both apps fail, check the manufacturer’s driver for your model.'],
 control:['Use a controlled test file','Create one stock-sized page with the word TEST centered in black.','Print one copy from the same device.','Go back and select whether TEST printed.'],
 calibration:['Check the next real job','Allow the model’s calibration routine to finish. It may advance blank labels while measuring the roll.','Send a single test job once the printer is ready.','If it also ejects extras, go back and select the matching feed symptom.'],
 sensor:['Check media sensing','Match gap, black mark or continuous mode to the liner. Follow the manual for sensor placement and calibration.','For die-cut stock, check that one normal feed stops at the next boundary.','If positions still drift, try a supported roll and record the sensor settings.'],
 range:['Isolate the shipping page','Check the PDF thumbnails. Select only the shipping page and one copy. Exclude blank pages and receipts.','Check whether one test job now advances one label.','If extra labels persist, compare the page length and stock settings.'],
 length:['Compare page length with the roll','Check both the application and driver. A Letter page and a 4 × 6 label have different lengths. Use the actual loaded size.','Send a single correctly sized TEST page.','If feeding still skips, check the sensor type and calibrate for this stock.'],
 faint:['Check stock and print quality','Use compatible stock and the manufacturer’s suggested speed and darkness. Change one setting at a time.','Compare a fresh test against the previous one.','If the internal report is also faint, follow the manual’s cleaning steps.'],
 stripe:['Locate the missing stripe','Compare a printer report with your document. For a repeated stripe, power off, unplug and let the head cool before following the cleaning instructions.','Check whether the stripe stays in the same place on a fresh report.','A persistent gap on the report needs service advice. If only the file has it, inspect the artwork.']
}
const $=id=>document.getElementById(id),history=[]
function render(focus=true){
 const node=$('step'),key=history.at(-1)?.key||'start'
 node.replaceChildren()
 $('trail').textContent=history.map(x=>x.label).join('  →  ')||'Start with one print job'
 $('back').disabled=$('reset').disabled=!history.length
 const heading=document.createElement('h3')
 heading.tabIndex=-1;node.append(heading)
 if(questions[key]){
 const [q,options]=questions[key];heading.textContent=q
 for(const [label,next] of Object.entries(options)){
 const b=document.createElement('button');b.textContent=label
 b.onclick=()=>{history.push({key:next,label});render()}
 node.append(b)
 }
 }else{
 const [title,...steps]=results[key];heading.textContent=title
 steps.forEach((line,i)=>{
 const p=document.createElement('p'),b=document.createElement('strong')
 b.textContent=['Try this. ','Verify. ','Next. '][i];p.append(b,line);node.append(p)
 })
 }
 if(focus)heading.focus()
}
$('back').onclick=()=>{history.pop();render()}
$('reset').onclick=()=>{history.length=0;render()}
$('panel').hidden=false;render(false)
})()
