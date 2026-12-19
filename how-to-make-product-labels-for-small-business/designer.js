(()=>{
'use strict';
const $=id=>document.getElementById(id), value=id=>$(id).value.trim();
const {PDFDocument,QR,JsBarcode}=window.PBCode;
const canvas=$('label'),ctx=canvas.getContext('2d');
// US Letter, points from the top-left. All supported sheets have two 4-inch columns.
const stocks={
 5162:{rows:7,h:96,top:60,dim:'1⅓'},
 5163:{rows:5,h:144,top:36,dim:'2'},
 8163:{rows:5,h:144,top:36,dim:'2'},
 5164:{rows:3,h:240,top:36,dim:'3⅓'}
};
let logo=null,logoError='',reading=false,version=0,job=null,busy=false;
const fail=m=>{throw new Error(m)};
const defaults=[...document.querySelectorAll('#studio input:not([type=file]),#studio select:not(#start)')].map(el=>[el,el.value]);
function lightness(color){
 const rgb=color.slice(1).match(/../g).map(hex=>{
  const v=parseInt(hex,16)/255;
  return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
 });
 return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
const ink=color=>lightness(color)>.179?'#000000':'#ffffff';
function encode(){
 const type=value('code');
 if(type==='none')return null;
 if(type==='qr'){
  const text=value('payload');
  if(!text)fail('Enter a QR destination or text, or choose No code.');
  const m=QR.create(text,{errorCorrectionLevel:'M'}).modules;
  const step=Math.floor(330/(m.size+8));
  if(step<7)fail('Shorten the QR text so the code stays readable.');
  return {m,step};
 }
 const sku=value('sku');
 if(!sku)fail('Enter a SKU for Code 128 or choose No code.');
 if(!/^[ -~]+$/.test(sku))fail('Use printable English characters for Code 128 or switch to QR.');
 const target={};
 JsBarcode(target,sku,{format:'CODE128',displayValue:false});
 const bits=target.encodings.map(x=>x.data).join('');
 const step=Math.min(7,Math.floor(1300/(bits.length+24)));
 if(step<4)fail('This barcode is too wide. Shorten the SKU or switch to QR.');
 return {bits,step};
}
function draw(stock){
 const W=canvas.width=1440,H=canvas.height=stock.h*5;
 const paper=value('paper'),accent=value('accent'),style=value('style'),text=ink(paper);
 const classic=style==='classic',band=style==='band'&&!!value('brand'),font=value('font');
 const contrast=(lightness(accent)+.05)/(lightness(paper)+.05);
 const titleInk=Math.max(contrast,1/contrast)>=4.5?accent:text;
 function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 rect(paper,0,0,W,H);
 if(!value('product'))fail('Enter a product name to preview your label.');
 const code=encode();
 if(classic){
  ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.strokeRect(34,34,W-68,H-68);
  for(const x of [65,W-65])for(const y of [65,H-65]){
   ctx.beginPath();ctx.ellipse(x,y,17,8,x===65?-.65:.65,0,Math.PI*2);ctx.fillStyle=accent;ctx.fill();
  }
 }
 if(band)rect(accent,0,0,W,Math.round(H*.21));
 if(style==='plain'||(style==='band'&&!band))rect(accent,44,52,10,H-104);
 const left=88,right=W-88;
 let x=left,end=right,top=band?Math.round(H*.21)+8:54,bottom=H-54;
 function line(label,str,center,y,width,max,color,face='Arial',bold=false){
  if(!str)return;
  let size=Math.floor(max);
  for(;size>=35;size--){
   ctx.font=(bold?'bold ':'')+size+'px "'+face+'", sans-serif';
   const m=ctx.measureText(str);
   if(Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)<=width)break;
  }
  if(size<35)fail(label+' does not fit. Shorten it or choose another layout.');
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=color;
  ctx.fillText(str,center,y);
 }
 if(code?.bits){
  const width=code.step*code.bits.length,barH=Math.min(214,Math.round(H*.22));
  const bx=Math.floor((W-width)/2),by=bottom-barH-12;
  rect('white',bx-12*code.step,by-12,width+24*code.step,barH+24);
  for(let i=0;i<code.bits.length;i++)if(code.bits[i]==='1')rect('black',bx+i*code.step,by,code.step,barH);
  bottom=by-21;
 }
 if(code?.m){
  const {m,step}=code,side=(m.size+8)*step;
  const bx=right-side,by=Math.round((top+bottom-side)/2);
  rect('white',bx,by,side,side);
  for(let r=0;r<m.size;r++)for(let c=0;c<m.size;c++)if(m.get(r,c))rect('black',bx+(c+4)*step,by+(r+4)*step,step,step);
  end=bx-32;
 }
 if(logo){
  const ratio=Math.min(225/logo.width,(bottom-top-12)/logo.height),w=logo.width*ratio,h=logo.height*ratio;
  ctx.drawImage(logo,x,(top+bottom-h)/2,w,h);
  x+=w+32;
 }
 const fields=[];
 if(band)line('Brand',value('brand'),W/2,H*.11,W-160,Math.min(84,H*.119),ink(accent),font,true);
 else if(value('brand'))fields.push(['Brand',value('brand'),1,64,titleInk,'Arial',true]);
 fields.push(['Product name',value('product'),1.65,124,band?text:titleInk,font,true]);
 if(value('variant'))fields.push(['Variant',value('variant'),1,66,text,font]);
 const details=[value('weight'),value('price'),value('sku')].filter(Boolean).join('   /   ');
 if(details)fields.push(['Weight, price and SKU',details,1,57,text]);
 const unit=Math.min(100,(bottom-top)/fields.reduce((n,f)=>n+f[2],0));
 let y=(top+bottom-unit*fields.reduce((n,f)=>n+f[2],0))/2;
 for(const [name,str,factor,cap,color,face,bold] of fields){
  const height=factor*unit;
  line(name,str,(x+end)/2,y+height/2,end-x,Math.min(cap,height*.79),color,face,bold);
  y+=height;
 }
 canvas.setAttribute('aria-label',[value('brand'),value('product'),value('variant'),details,code?.m?'QR '+value('payload'):code?'Code 128':''].join(' '));
}
function initGrid(){
 const capacity=stocks[value('stock')].rows*2;
 $('start').replaceChildren();$('sheet').replaceChildren();
 for(let i=1;i<=capacity;i++){
  $('start').add(new Option(String(i),String(i)));
  const btn=document.createElement('button');btn.textContent=i;
  btn.setAttribute('aria-label','Start at '+i+', row '+Math.ceil(i/2)+', column '+(i%2?1:2));
  btn.onclick=()=>{$('start').value=i;update()};
  $('sheet').append(btn);
 }
}
function status(msg,bad=false){$('notice').textContent=msg;$('notice').classList.toggle('bad',bad)}
function update(){
 job=null;
 const stock=stocks[value('stock')],capacity=stock.rows*2,qty=Number(value('qty')),skip=Number(value('start'))-1;
 const valid=Number.isInteger(qty)&&qty>0&&qty<=500;
 $('qrBox').hidden=value('code')!=='qr';
 $('dimensions').textContent='4 × '+stock.dim+' in · '+value('stock');
 const count=Math.min(capacity-skip,qty),pages=Math.ceil((qty+skip)/capacity);
 $('summary').textContent=valid?qty+' labels · '+pages+(pages===1?' page':' pages')+' · '+count+' on page 1.':'Choose 1–500 copies.';
 Array.from($('sheet').children).forEach((b,i)=>{
  b.classList.toggle('used',valid&&i>=skip&&i<skip+qty);
  b.setAttribute('aria-pressed',String(i===skip));
 });
 try{
  canvas.hidden=true;
  draw(stock);
  canvas.hidden=false;
  const mini=$('small');
  mini.height=canvas.height/3;
  mini.getContext('2d').drawImage(canvas,0,0,mini.width,mini.height);
  if(!valid)fail('Copies must be a whole number from 1 to 500.');
  if(reading||logoError)fail(reading?'Reading logo…':logoError);
  job={stock,capacity,qty,skip,pages};
  status('PNG · '+canvas.width+' × '+canvas.height+' px. PDF · US Letter at 100%.');
 }catch(e){status(e.message,true)}
 $('small').hidden=canvas.hidden;
 $('feedback').textContent=job?'':$('notice').textContent;
 $('pdf').disabled=$('png').disabled=!job||busy;
}
$('studio').addEventListener('input',e=>{
 if(e.target.id==='logo')return;
 if(e.target.id==='stock')initGrid();
 update();
});
function removeLogo(){
 version++;logo=null;logoError='';reading=false;$('logo').value='';$('remove').hidden=true;update();
}
$('logo').onchange=async()=>{
 const file=$('logo').files[0],key=++version;
 logo=null;logoError='';reading=!!file;$('remove').hidden=!file;update();
 if(!file)return;
 let url;
 try{
  if(!['image/png','image/jpeg'].includes(file.type)||file.size>5000000)fail('Choose a PNG or JPEG up to 5 MB.');
  const img=new Image();url=URL.createObjectURL(file);img.src=url;
  try{await img.decode()}catch{fail('Cannot open this logo. Try a different PNG or JPEG.')}
  if(img.width*img.height>20000000)fail('Resize the logo to under 20 megapixels.');
  if(key===version)logo=img;
 }catch(e){if(key===version)logoError=e.message}
 finally{if(url)URL.revokeObjectURL(url);if(key===version){reading=false;update()}}
};
$('remove').onclick=removeLogo;
$('reset').onclick=()=>{for(const [el,v] of defaults)el.value=v;initGrid();removeLogo()};
async function save(pdf){
 if(!job||busy)return;
 const {stock,capacity,qty,skip,pages}=job;
 busy=true;$('studio').inert=true;status('Preparing download…');
 try{
  let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(pdf){
   const doc=await PDFDocument.create(),label=await doc.embedPng(await blob.arrayBuffer());
   for(let n=0;n<pages;n++){
    const page=doc.addPage([612,792]);
    for(let i=0;i<capacity;i++){
     const index=n*capacity+i-skip;
     if(index<0||index>=qty)continue;
     page.drawImage(label,{x:11.25+(i%2)*301.5,y:792-stock.top-(Math.floor(i/2)+1)*stock.h,width:288,height:stock.h});
    }
   }
   blob=new Blob([await doc.save()],{type:'application/pdf'});
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='product-'+value('stock')+(pdf?'-'+qty+'-labels.pdf':'.png');a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);status('File prepared. Check a sample before printing a batch.');
 }catch{status('Could not export. Try a smaller logo or reload the page.',true)}
 finally{busy=false;$('studio').inert=false}
}
$('pdf').onclick=()=>save(true);$('png').onclick=()=>save(false);
initGrid();update();$('studio').hidden=false;
})();
