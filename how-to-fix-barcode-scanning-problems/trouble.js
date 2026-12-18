(()=>{
'use strict';
const $=id=>document.getElementById(id);
const examples={CODE128:'BIN-0042',UPC:'036000291452',EAN13:'4006381333931',QR:'https://infontic.com/'};
function sample(){
 const type=$('type').value,value=examples[type],c=$('symbol');
 $('known').textContent=value;
 $('format').textContent=$('type').selectedOptions[0].textContent;
 c.className=type==='QR'?'square':'';
 if(type==='QR'){
  const m=window.PBCode.QR.create(value,{errorCorrectionLevel:'M'}).modules;
  c.width=c.height=(m.size+8)*16;
  const ctx=c.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';
  for(let y=0;y<m.size;y++)for(let x=0;x<m.size;x++)if(m.get(y,x))ctx.fillRect((x+4)*16,(y+4)*16,16,16);
 }else window.PBCode.JsBarcode(c,value,{format:type,width:5,height:205,margin:65,fontSize:40,textMargin:12});
}
function compare(){
 const a=$('expected').value,b=$('actual').value,t=$('type').value;
 $('counts').textContent='Expected length '+[...a].length+' · Received '+[...b].length;
 if(!a||!b)return ['Compare two readings','Enter the expected value, then scan into the received field or paste the plain text. Keep leading zeros and spaces.'];
 if(a===b)return ['Exact match','The text here matches. If your app still rejects it, check the active field, item record and the app’s accepted barcode format.'];
 if(a.trim()===b.trim())return ['Extra whitespace','Check for leading or trailing spaces, tabs or line breaks. Review the scanner’s prefix and suffix settings.'];
 if(/^\d+$/.test(a)&&/^\d+$/.test(b)){
  if(['UPC','EAN13'].includes(t)&&((a.length===12&&b==='0'+a)||(b.length===12&&a==='0'+b)))return ['UPC / EAN leading zero','A reader can report a UPC-A number with an extra zero in EAN-13 form. Check output settings and the length required by the receiving app.'];
  if(a.replace(/^0+/,'')===b.replace(/^0+/,''))return ['Leading zeros differ','Compare the scan in a plain text editor. If the zeros disappear only in a spreadsheet, format the destination as text before importing. Check the original SKU.'];
  if(((t==='UPC'&&a.length===12)||(t==='EAN13'&&a.length===13))&&b===a.slice(0,-1))return ['Last digit missing','Check whether your scanner sends the check digit. Compare with the original number before changing settings.'];
 }
 if(a.toLowerCase()===b.toLowerCase())return ['Letter case differs','Check Caps Lock and the scanner’s keyboard settings. Compare again in a plain text editor.'];
 if(b.includes(a))return ['Extra characters','Check for a scanner prefix, suffix or symbol identifier. Compare the app input requirements with your scanner profile.'];
 let i=0;const left=[...a],right=[...b];
 while(left[i]===right[i])i++;
 return ['First difference at character '+(i+1),'Expected '+JSON.stringify(left[i]??'(end)')+' and received '+JSON.stringify(right[i]??'(end)')+'. Compare the original encoded value, keyboard language and label record.'];
}
function diagnose(){
 const symptom=$('symptom').value,medium=$('medium').value,test=$('control').value,type=$('type').value;
 const comparing=symptom==='wrong';
 $('comparison').hidden=!comparing;
 $('conditions').hidden=comparing||symptom==='host';
 const steps=[];
 let title;
 if(comparing){
  const result=compare();title=result[0];steps.push(result[1]);
 }else if(symptom==='host'){
  title='Check the connection to the app';
  steps.push('Place the cursor in a blank text editor. Scan a known label with the reader in keyboard mode.','If text appears, check the target field and submission rules in your app. If nothing appears, check the cable, pairing and host interface against the reader manual.');
 }else{
  title=test==='no'?'Check the reader first':test==='yes'?'Isolate the label problem':'Start with a working label';
  if(test!=='yes')steps.push('Try a previously readable '+$('format').textContent+' label on the same device. Check that this format is supported and enabled. Vary the distance until the whole symbol is in view.');
  if(type==='QR')steps.push('Use a QR-capable reader. Keep four blank modules on all four sides and avoid logos over the finder squares.');
  else steps.push('Keep clear space at both ends of the bars. Aim across the entire width and check for a missing vertical strip or a clipped edge.');
  if(medium==='screen')steps.push('Open the original image at a larger size. Check display support in the scanner manual and compare with a matte paper print.');
  if(medium==='gloss')steps.push('Tilt the label slightly away from reflections. Test a matte white copy and keep the code away from seams or strong curvature.');
  if(medium==='paper')steps.push('Compare a fresh black-on-white proof at 100% with the original. Check for smudging, streaks or scaling. Re-export from the source instead of enlarging a screenshot.');
  if(symptom==='sometimes')steps.push('Hold distance steady and change one thing at a time. Repeat on several labels from the top and bottom of the sheet.');
 }
 $('finding').textContent=title;
 $('steps').replaceChildren(...steps.map(text=>{const li=document.createElement('li');li.textContent=text;return li}));
}
function resetTest(){
 $('control').value='unknown';$('expected').value='';$('actual').value='';sample();diagnose();
}
$('type').onchange=resetTest;
function demo(expected,received){
 $('type').value='CODE128';$('control').value='unknown';sample();
 $('expected').value=expected;$('actual').value=received;diagnose();
}
$('zeros').onclick=()=>demo('000427','427');
$('suffix').onclick=()=>demo('BIN-0042','BIN-0042\n');
for(const id of ['symptom','medium','control'])$(id).onchange=diagnose;
for(const id of ['expected','actual'])$(id).oninput=diagnose;
$('try').onclick=()=>{
 $('symptom').value='wrong';$('expected').value=examples[$('type').value];$('actual').value='';diagnose();$('actual').focus();
};
$('reset').onclick=()=>{$('symptom').value='none';$('type').value='CODE128';$('medium').value='paper';resetTest()};
$('save').onclick=()=>{const a=document.createElement('a');a.href=$('symbol').toDataURL();a.download='test-'+$('type').value+'.png';a.click()};
$('print').onclick=()=>window.print();
resetTest();
})();
