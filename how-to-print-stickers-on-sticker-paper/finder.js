(()=>{
'use strict';
const $=id=>document.getElementById(id);
const value=id=>$(id).value;
const label=id=>$(id).selectedOptions[0].textContent;
let text='';
function update(){
 const printer=value('printer'),pack=value('pack'),issue=value('issue'),finish=value('finish');
 const laser=printer==='laser',layout=$('layout').selectedIndex,machine=layout===2;
 const preset=value('preset').trim(),paper=label('paper'),source=label('source');
 const rows=[];
 let title='',reason='',next='',state='wait';
 const hints={
  matte:'Check the label or matte preset listed for this coating. Inspect fine type on the proof.',
  gloss:'Confirm the preset for this glossy coating. Do not assume a photo mode is suitable.',
  vinyl:'Verify that this is printable vinyl and the printer accepts the sheet thickness.',
  clear:'Confirm support for this exact film. Check the design against the final surface.'
 };
 const problem={
  new:laser?'Let the sheet cool as directed. Check that the toner stays attached before printing more.':'Allow the stated drying time. Check a dark area for smearing before stacking.',
  smear:laser?'Stop the batch. Check the laser rating and prescribed label media type. If toner still comes loose, consult the printer maker.':'Check the printable face and drying time. If the coating stays wet, try one lower quality step when the stock maker allows it.',
  feed:'Stop feeding sheets. Follow the printer’s jam procedure. Check the thickness limit and recommended tray before retrying.',
  size:'Measure a known design on plain paper. If the width is correct, check tray guides and template alignment before changing scale.',
  faint:laser?'Print the printer’s own test page on plain paper. If it is faint too, check the toner and maintenance instructions.':'Run the printer’s nozzle check on plain paper. If it looks good, check the printable face and media preset.'
 };
 if(printer==='thermal'||pack==='other'){
  title='Use a different workflow';reason='This finder covers printable desktop inkjet and laser sheets only.';
  next='Check the stock type. Use compatible thermal media for a thermal printer. Keep non-printable craft material out of the printer.';
 }else if(printer==='unknown'||pack==='unknown'){
  title='Check compatibility first';reason='Confirm both the printer technology and the wording on the sticker pack.';
  next='Look up the exact printer model and stock code. Choose the rating above to see media and quality guidance.';
 }else if(pack!=='both'&&pack!==printer){
  title='Stop — incompatible stock';reason=label('pack')+' stock does not match this '+printer+' printer.';
  next='Switch to stock rated for your printer. Changing the media preset cannot fix this mismatch.';
  state='stop';
 }else{
  const sizeOK=paper===source;
  if(!sizeOK){
   title=source==='Not checked'?'Verify the PDF size':'Page sizes differ';
   reason='Match the file, driver and loaded sheet before printing. Do not shrink the artwork to make it fit.';
   next=machine?'Choose the correct sheet size in the cutter software and regenerate the layout.':'Check the PDF properties or export the design again for '+paper+'.';
  }else if(issue==='feed'||issue==='smear'){
   title='Pause the batch';reason='Resolve the issue before using another sticker sheet.';next=problem[issue];
  }else{
   state='proof';title='Start with a plain-paper proof';reason='The selected ratings and page sizes match. Confirm the tray and material limits in the printer manual.';next=problem[issue];
  }
  let media='Use the film or vinyl maker’s exact inkjet preset. Check its support page if the setting is missing.';
  if(laser)media='Look for Labels in the driver. Confirm the preset for this particular laser stock before use.';
  else if(finish==='matte')media='Check whether the maker specifies a label or matte paper preset for this sheet.';
  else if(finish==='gloss')media='Match the coating and weight to the media preset specified by the paper maker.';
  if(preset)media='Your pack says “'+preset+'”. Confirm this setting in the driver.';
  rows.push(['Media type',media]);
  rows.push(['Material',hints[finish]]);
  rows.push(['Quality',laser?'Use the recommended laser label profile. Avoid forcing a different fusing setting.':'Start with the maker’s recommended quality. Check ink coverage before increasing it.']);
  rows.push(['Scaling',machine?'Use the cutter app’s print settings. Preserve all registration marks.':(layout===1?'Match the exact die-cut template. ':'')+'Use Actual size (100%) for the sized PDF, one page per sheet.']);
  rows.push(['Feed','Single-sided, one sheet at a time in the supported tray. Verify the printable face first.']);
  if(!sizeOK&&issue!=='new')next+=' '+problem[issue];
 }
 if(issue==='feed'&&!next.includes(problem.feed))next=problem.feed+' '+next;
 rows.unshift(['Page check','PDF — '+source+' / Tray — '+paper]);
 $('state').textContent=title;$('result').dataset.state=state;$('reason').textContent=reason;$('next').textContent=next;
 $('details').replaceChildren();
 for(const [key,body] of rows){
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=key;dd.textContent=body;$('details').append(dt,dd);
 }
 text=['Paper & Batch — Sticker paper checklist',location.origin+location.pathname,'',...['printer','pack','finish','layout','issue'].map(label),'',title,reason,'',...rows.map(r=>r.join(' — ')),'',next].join('\r\n');
 $('note').textContent='';
}
$('settings').oninput=update;
$('settings').onsubmit=e=>e.preventDefault();
$('settings').onreset=()=>setTimeout(update,0);
$('download').onclick=()=>{
 const a=document.createElement('a');a.download='sticker-paper-checklist.txt';
 a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);$('note').textContent='Checklist prepared.';
};
window.addEventListener('pageshow',update);
update();
})();
