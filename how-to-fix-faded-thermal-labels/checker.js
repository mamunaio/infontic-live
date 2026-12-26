(()=>{
const questions={
 start:['Which pattern looks closest?',{'Pale all over':'report','White stripe or pale edge':'stripe','Clear at first, then fades':'later','Dark bars run together':'dark','Sharp but hard to scan':'scan','Completely blank':'blank'}],
 report:['How does the internal print report look?',{'Sharp and dark':'file','Pale as well':'method','I have not checked':'test'}],
 method:['Which supplies are loaded?',{'Direct thermal roll':'roll','Labels plus transfer ribbon':'ribbon','Not sure':'identify'}],
 roll:['Does the same defect appear on known compatible stock?',{'Yes, on both rolls':'speed','No, only on the new roll':'media','I have not compared':'media'}],
 stripe:['Does the defect stay in one place on the printer report?',{'Yes, a narrow line':'line','Yes, one side is lighter':'edge','No, only in my artwork':'file','I have not checked':'test'}],
 where:['Where does the label spend most of its time?',{'Sunny window or hot vehicle':'shade','Fridge or damp area':'moisture','Inside a sleeve or under tape':'contact','On a frequently handled bin':'rub','Dry indoor shelf or unsure':'pair'}],
 control:['Which copy lost contrast?',{'Only the exposed copy':'where','Both copies':'stock','Neither copy yet':'stable','Only the protected copy':'pair'}],
 later:['What changed after printing?',{'Background turned darker':'exposure','Text gets lighter':'where','Image rubs away':'rub','Patch under a cover or spill':'contact','I compared two samples':'control','Not sure yet':'pair'}]
}
const results={
 shade:['Move the staging area','Keep parcels away from windows and heat sources. Leave darkness unchanged.','Compare a shaded sample with the original at pickup.','If the shaded copy holds up, ask for stock rated for the expected light and temperature.'],
 moisture:['Check the face and adhesive separately','Keep an unused label dry. Inspect a second one after normal refrigerated handling.','Check for loss of contrast, surface damage and lifting corners separately.','Ask for media rated for condensation and the temperature at application.'],
 contact:['Isolate surface contact','Check if the changed area follows the edge of a sleeve, tape or oily patch.','Compare a clean control with a copy in the usual packaging for the same period.','If only the covered area changes, test a supplier-approved alternative and scan through it.'],
 stock:['Check the roll and storage history','Confirm both samples were sharp when printed. Check how the unused roll was stored.','Repeat with a compatible roll from a different lot at the same settings.','If both lots fade in protected storage, share the dates and samples with your supplier.'],
 stable:['Repeat at the real handling interval','Keep the two samples marked and dated.','Scan again when the problem normally appears and after routine handling.','If the code stays sharp but misreads, check dimensions and scanner compatibility.'],
 file:['Check the source and driver','Compare the original PDF with a second viewer. Check for gray artwork, scaling and saved darkness overrides.','Print the same page at actual size.','If only one application prints pale, compare its preset with the working one.'],
 test:['Print an internal quality report','Find the test procedure for your exact printer model. A plain feed is not a print test.','Compare the report with your file on the same roll.','Go back and choose the report result.'],
 ribbon:['Match the transfer ribbon','Check the ribbon path and confirm compatibility with the label face.','Compare a known matched ribbon and stock pair.','If both are pale, run the model’s quality report before changing darkness.'],
 identify:['Identify the printing method','Read the printer configuration and roll packaging. Look for direct thermal or thermal transfer.','Confirm whether the selected mode requires a ribbon.','Return to the previous question once the supplies are identified.'],
 speed:['Test a slower speed first','After checking the print path, keep darkness unchanged and lower speed one supported step.','Compare the fine text and gaps on A and B below.','If unchanged, restore speed and test one small darkness adjustment within the manual’s range.'],
 media:['Isolate a roll change','Try a known compatible direct thermal roll with the coated face toward the head.','Keep the same file, speed and darkness.','If only one roll is pale, check its specification and storage with the supplier.'],
 line:['Check for a blocked print line','Power off, unplug and let the head cool. Follow the manual for cleaning.','Repeat the internal report on compatible media.','If the gap stays in the same position, request service advice.'],
 edge:['Check how the roll sits','Reload the stock squarely, check both guides and latch the cover evenly.','Compare both edges of a fresh report.','If one edge remains pale, contact support before adjusting pressure.'],
 exposure:['Test heat and light exposure','Keep one fresh sample in a cool dark place and one in normal use.','Compare background color under identical lighting.','Ask for stock rated for the actual environment if only the exposed one changes.'],
 rub:['Check surface durability','Identify the media and ribbon type, if used. Keep a separate untouched print.','Compare it with a sample after routine handling.','Discuss a compatible, abrasion-resistant combination with the supplier.'],
 pair:['Create a control sample','Print two copies now. Store one away from heat and light.','Compare them when the problem normally appears.','Check whether the background darkened or the image rubbed away.'],
 dark:['Recover the white spaces','Return to the recommended settings. If darkness was raised, undo that change.','Look for separate bars and readable small characters.','Check scaling and artwork if the bars still merge.'],
 scan:['Check size and scanner settings','Compare the printed dimensions with the source and check the clear space beside the code.','Scan a known working code of the same type.','Use the barcode guide below if only this design fails.'],
 blank:['Run a printer-only test','Use the blank label guide linked above to check the printing method and roll direction.','Look for any visible marks on a self-test.','If the report is readable, check the file and driver.']
}
function sample(i){
 const el=document.createElement('span')
 el.className='pattern p'+i;el.setAttribute('aria-hidden','true')
 return el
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
 const b=document.createElement('button');b.textContent=label;if(key==='start')b.prepend(sample(node.querySelectorAll('button').length))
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
 if(history.some(x=>x.key==='later')){
  const link=document.createElement('a')
  link.href='#test-pair'
  link.textContent='See the two-label test and example'
  node.append(link)
 }
 if(focus)heading.focus()
}
$('back').onclick=()=>{history.pop();render()}
$('reset').onclick=()=>{history.length=0;render()}
$('panel').hidden=false;render(false)
})()

const tests=document.getElementById('tests'),verdict=document.getElementById('verdict')
for(const name of ['A','B']){
 const group=document.createElement('fieldset')
 group.innerHTML='<legend>Print '+name+'</legend><label>Small text<select><option value="">Choose</option><option value="yes">Readable</option><option value="no">Unclear</option></select></label><label>Bars and gaps<select><option value="">Choose</option><option value="yes">Intact and separate</option><option value="no">Broken or merged</option></select></label><label>Correct reads in 3 tries<select><option value="">Choose</option><option>0</option><option>1</option><option>2</option><option>3</option></select></label>'
 tests.append(group)
}
const fields=[...tests.querySelectorAll('select')]
function compare(){
 const v=fields.map(s=>s.value)
 if(v.includes('')){verdict.textContent='Complete all six observations for a comparison.';return}
 const passes=i=>v[i]==='yes'&&v[i+1]==='yes'&&v[i+2]==='3'
 const a=passes(0),b=passes(3)
 verdict.textContent=a&&b?'Both meet these checks. Repeat the test at the lower acceptable darkness.':a||b?'Print '+(a?'A':'B')+' is the better candidate. Repeat it on another label before continuing.':'Neither meets all three checks. Review the defect above and change one setting before repeating.'
}
tests.onchange=compare
document.getElementById('clear').onclick=()=>{fields.forEach(s=>s.selectedIndex=0);compare()}
compare()
