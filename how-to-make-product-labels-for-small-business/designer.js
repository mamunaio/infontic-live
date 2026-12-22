(()=>{
'use strict';
const $=id=>document.getElementById(id), value=id=>$(id).value.trim();
const {PDFDocument}=window.PBCode;
const canvas=$('label');
// US Letter, points from the top-left. All supported sheets have two 4-inch columns.
const {stocks}=window.PBProductArt;
let logo=null,logoError='',reading=false,version=0,job=null,busy=false;
const fail=m=>{throw new Error(m)};
const defaults=[...document.querySelectorAll('#studio input:not([type=file]),#studio select:not(#start)')].map(el=>[el,el.value]);
function draw(stock){window.PBProductArt.paint(canvas,stock,value,logo)}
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
