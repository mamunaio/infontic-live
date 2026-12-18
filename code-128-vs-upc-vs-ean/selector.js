(()=>{
'use strict';
const $=id=>document.getElementById(id);
const examples={stock:'BIN-0042',upc:'036000291452',ean:'4006381333931',retail:'',partner:''};
function checksum(data){
 const terms=[...data].reverse().map((n,i)=>Number(n)*(i%2?1:3));
 const sum=terms.reduce((a,b)=>a+b,0);
 return {sum,digit:String((10-sum%10)%10)};
}
function render(){
 const use=$('use').value,raw=$('code').value;
 const value=use==='stock'?raw:raw.replace(/[- ]/g,'');
 const out=$('result'),panel=$('art'),png=$('save'),canvas=$('symbol');
 panel.hidden=true;png.disabled=true;$('calc').textContent='';$('extra').textContent='';
 $('input').hidden=use==='partner';
 $('stockLink').hidden=use!=='stock';
 $('gsLink').hidden=use==='stock'||use==='partner';
 $('label').textContent=use==='stock'?'Internal SKU or bin code':'Full GTIN including the check digit';
 const say=(h,t)=>{out.textContent=h;$('reason').textContent=t};
 if(use==='partner')return say('Check the partner specification','If the request says GS1-128, use software that supports FNC1 and the required application identifiers. A plain Code 128 image is insufficient.');
 let format;
 if(use==='stock'){
  say('Code 128','Use this for an internal identifier if your scanner and inventory software accept Code 128. The preview uses printable ASCII.');
  if(!value)return;
  if(!/^[ -~]+$/.test(value)||value.trim()!==value)return say('Review the SKU','Use printable ASCII without leading or trailing spaces. For other scripts, consider QR if your reader supports it.');
  if(value.length>40)return say('Shorten the SKU','This preview supports up to 40 characters.');
  format='CODE128';
 }else{
  const size=use==='upc'?12:use==='ean'?13:0;
  if(!value)return say(size===12?'UPC-A needs a GTIN-12':size===13?'EAN-13 needs a GTIN-13':'Confirm the product number','Use the complete number assigned to this product. Check the packaging, supplier record and retailer requirements before printing.');
  if(!/^[0-9]+$/.test(value))return say('Use digits only','Retail GTINs contain digits. Retrieve the assigned number instead of removing letters from a SKU.');
  if(raw!==value)$('extra').textContent='Spaces and hyphens removed for this check. Reading '+value+'.';
  if(size&&value.length!==size)return say('Expected '+size+' digits','You supplied '+value.length+'. Check the original number and any leading zeros. Do not change its length to force a match.');
  if(value.length!==12&&value.length!==13)return say('Outside this comparison','Found '+value.length+' digits. This tool compares GTIN-12 and GTIN-13 only. Check the required format with your trading partner.');
  if(/^0+$/.test(value))return say('Replace the placeholder','Enter an assigned product number.');
  const {sum,digit}=checksum(value.slice(0,-1));
  $('calc').textContent='Weighted sum '+sum+' + check digit '+digit+' = '+(sum+Number(digit))+'.';
  if(value.at(-1)!==digit)return say('Check digit mismatch','For the preceding digits, the expected final digit is '+digit+'. You entered '+value.at(-1)+'. Recheck every digit against the source.');
  const upc=value.length===12;
  format=upc?'UPC':'EAN13';
  say(upc?'UPC-A':'EAN-13','GTIN-'+value.length+' passes the check digit test. Confirm the product assignment and the format your retailer accepts.');
  if(!upc&&value.startsWith('0'))$('extra').textContent+=' This may be a zero-prefixed GTIN-12. Confirm the original format before selecting a symbol.';
 }
 try{
  window.PBCode.JsBarcode(canvas,value,{format,width:4,height:190,margin:52,fontSize:36,textMargin:10,background:'#ffffff',lineColor:'#000000'});
  panel.hidden=false;png.disabled=false;
  $('readout').textContent='Encoded value · '+value;
  canvas.setAttribute('aria-label',out.textContent+' preview for '+value);
  png.download='preview-'+format+'.png';
 }catch{say('Preview unavailable','Check the input or reload the page to load the barcode library.')}
}
$('use').onchange=render;
$('code').oninput=render;
for(const b of document.querySelectorAll('[data-case]'))b.onclick=()=>{
 $('use').value=b.dataset.case;$('code').value=examples[b.dataset.case];render();
};
$('save').onclick=()=>{
 const link=document.createElement('a');link.download=$('save').download;link.href=$('symbol').toDataURL();link.click();
};
render();
})();
