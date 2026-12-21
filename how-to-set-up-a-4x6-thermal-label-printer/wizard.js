(()=>{
'use strict';
const $=id=>document.getElementById(id);
const fields=[...$('settings').querySelectorAll('select')];
let report;
function refresh(){
 const [os,brand,port,dpi,stock,page,media,quality]=fields.map(x=>x.selectedIndex);
 const roll=stock?'100 × 150 mm':'4 × 6 in';
 const dots=+$('dpi').value;
 const dims=stock?[100/25.4,150/25.4]:[4,6];
 const model=[
 'Rollo — check whether you have USB or Wireless before choosing the installation guide.',
 'Zebra — check the model suffix, print method and resolution on the configuration report. Match the driver to the printhead.',
 'MUNBYN — match the ITP or RW model code on the base and recheck the stock size in the print dialog.',
 'Phomemo — match the full PM model number to its download page. Check desktop connection support.',
 'Use the exact model manual to confirm media width and connection support.'
 ][brand];
 const route=['Windows 11 → Settings → Bluetooth & devices → Printers & scanners','Windows 10 → Settings → Devices → Printers & scanners','Mac → System Settings → Printers & Scanners'][os];
 const size=roll+' · Portrait · 100%';
 const resolution=dpi?dots+' DPI · about '+dims.map(n=>Math.round(n*dots)).join(' × ')+' dots across the full page. Confirm the printhead rating.':'Check the configuration report for native DPI before selecting a driver.';
 const source=['Confirm the upright PDF page matches the stock.','Rotate the file 90° once and confirm the preview is upright.','Crop out the receipt or obtain the thermal PDF before printing.'][page];
 const test=stock?'Use a matching 100 × 150 mm sample. The inch test is oversized for this stock.':'Print one test PDF at actual size. Measure the 2-inch line and 1-inch square.';
 const tune=['Start at the recommended speed and darkness for your media.','Lower speed one step. If still faint, restore speed and test one step more darkness.','Reduce darkness one step and compare the gaps between bars.','Run the printer self-test. If blank, check the media face and print method before changing darkness.'][quality];
 const steps=[model,port?'Verify Wi-Fi support first. Follow wireless setup and connect the printer and computer to the same network.':'Follow the maker’s USB driver installation order. Use a data cable.',route+'. '+(os===2?'Select the printer in File → Print and set Paper Size.':'Open Printing preferences for the correct queue.'),['Choose gap sensing for separated die-cut labels.','Choose mark sensing and align the sensor to the marks.','Inspect the liner for gaps or marks and select the matching sensor mode.'][media]+' Calibrate per the manual and check one Feed advance.',resolution,source+' '+size+'. One page per sheet.',tune,test,'Check the address and barcode margins on a real label. Scan one sample before a batch.'];
 $('profile').textContent=size;
 $('dimensions').textContent=resolution;
 $('advice').textContent=source+' '+tune+(stock?' '+test:'');
 $('test').hidden=!!stock;
 $('chosen').textContent=fields.map(x=>x.options[x.selectedIndex].text).join(' · ');
 $('steps').replaceChildren();
 report=()=>{
 const marks=[...$('steps').querySelectorAll('input')];
 $('progress').textContent=marks.filter(x=>x.checked).length+' of '+marks.length+' done';
 return ['Paper & Batch | Shipping printer setup',$('chosen').textContent,'',...steps.map((s,i)=>(marks[i].checked?'[x] ':'[ ] ')+s),location.origin+location.pathname].join('\n');
 };
 steps.forEach(s=>{
 const l=document.createElement('label'),c=document.createElement('input');
 c.type='checkbox';c.onchange=report;l.append(c,s);$('steps').append(l);
 });
 report();
}
$('settings').onchange=refresh;
$('settings').onreset=()=>setTimeout(refresh,0);
$('save').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([report()],{type:'text/plain;charset=utf-8'}));
 a.download='thermal-printer-checklist.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
$('print').onclick=()=>window.print();
refresh();
})();
