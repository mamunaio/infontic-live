(()=>{
const $=id=>document.getElementById(id),v=id=>$(id).value,put=(id,t)=>$(id).textContent=t;
const presets={
 Storage:['B-03','Office supplies','Pens · Paper · Clips'],
 'Moving Box':['M-009','Kitchen','Glassware · Fragile'],
 Warehouse:['A-001','Aisle 2 / Bay 4','Packing supplies'],
 Mailing:['','','']
};
const keys=['code','name','detail','from','to','street','city','data'];
let states={},s,page=0,active=-1,jobs=[],valid=false;
const mail=()=>v('preset')==='Mailing';
function load(){
 const [code,name,detail]=presets[v('preset')];
 s=states[v('preset')]??={start:1,qty:4,mode:'id',seq:!mail(),font:'Arial',ink:'#164c3e',qr:'off',changes:{},shared:{code,name,detail,from:'SAMPLE SENDER\n10 EXAMPLE RD\nSAMPLE CITY ST 00000',to:'SAMPLE RECIPIENT',street:'123 EXAMPLE STREET',city:'SAMPLE CITY ST 00000',data:''}};
 active=-1;page=0;
 for(const id of ['start','qty','mode','font','ink','qr'])$(id).value=s[id];
 $('seq').checked=s.seq;$('boxes').hidden=mail();$('mail').hidden=!mail();$('qid').disabled=mail();
 put('mainlabel',v('preset')==='Moving Box'?'Room':v('preset')==='Warehouse'?'Location':'Category');
 put('sub',v('preset')==='Moving Box'?'Handling note':'Contents');
 sync();render()
}
const slot=i=>+s.start-1+i,where=i=>'Sheet '+(1+Math.floor(slot(i)/4))+' · Position '+(slot(i)%4+1);
function row(i){
 if(s.changes[i])return {...s.changes[i],data:s.changes[i].data??s.shared.data};
 const r={...s.shared};
 if(s.seq)r.code=r.code.trim().replace(/\d+$/,digits=>String(BigInt(digits)+BigInt(i)).padStart(digits.length,'0'));
 return r
}
function sync(){
 const edit=$('edit');edit.replaceChildren(new Option('Shared text',-1));
 for(let i=0;i<s.qty;i++)edit.add(new Option(where(i)+(s.changes[i]?' • custom':''),i));
 if(active>=s.qty)active=-1;
 edit.value=active;
 const data=active<0?s.shared:row(active);
 keys.forEach(k=>$(k).value=data[k]);
 $('ls-inherit').hidden=active<0;$('seq').disabled=active>=0;
 $('payload').hidden=s.qr!=='text'
}
function draw(r,scale){
 const c=document.createElement('canvas');c.width=Math.round(252*scale);c.height=Math.round(360*scale);
 const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 g.scale(scale,scale);g.fillStyle=g.strokeStyle=s.ink;g.textBaseline='middle';
 const value=s.qr==='id'?r.code.trim():s.qr==='text'?r.data.trim():'';
 let error='',tiny=false;
 function text(str,y,size,bold=false,left=false){
 str=str.trim();if(!str)return;
 for(;size>=8;size-=.5){
 g.font=(bold?'bold ':'')+size+'px '+s.font;
 if(g.measureText(str).width<=(left?204:188))break
 }
 if(size<8){error='Shorten a long line';return}
 if(size<10)tiny=true;
 g.textAlign=left?'left':'center';g.fillText(str,left?24:126,y)
 }
 if(mail()){
 const top=r.from.trim().split('\n'),st=r.street.trim().split('\n');
 if(!r.to.trim()||!r.street.trim()||!r.city.trim())error='Complete the delivery address';
 if(top.length>3||st.length>2)error='Use up to three return lines and two street lines';
 top.slice(0,3).forEach((a,i)=>text(a,31+i*15,11,false,true));
 const y=value?129:164;
 text(r.to,y,17,true,true);
 st.slice(0,2).forEach((a,i)=>text(a,y+25+i*22,15,false,true));
 text(r.city,y+25+Math.min(2,st.length)*22,15,true,true)
 }else{
 if(!r.name.trim()||!r.code.trim())error='Enter an ID and a heading';
 g.lineWidth=1.7;g.strokeRect(18,18,216,324);
 const lines=s.mode==='id'?[r.name,r.code,r.detail]:[r.code,r.name,r.detail],y=value?113:180;
 text(lines[0],y-52,16);text(lines[1],y,29,true);text(lines[2],y+52,15);
 for(const dy of [-27,27])g.fillRect(87,y+dy,78,.8)
 }
 if(s.qr!=='off'){
 if(!value)error='Enter QR content';
 else try{
 const matrix=window.PBCode.QR.create(value,{errorCorrectionLevel:'M'}).modules;
 const k=Math.floor(108*scale/(matrix.size+8)),x=Math.floor((c.width-matrix.size*k)/2),y=Math.floor(273*scale-matrix.size*k/2);
 if(matrix.size>49)throw Error();
 g.resetTransform();g.fillStyle='black';
 for(let a=0;a<matrix.size;a++)for(let b=0;b<matrix.size;b++)if(matrix.get(a,b))g.fillRect(x+b*k,y+a*k,k,k)
 }catch{error='QR unavailable. Shorten the content or reload the page'}
 }
 return {c,error,tiny,value}
}
function render(){
 const out=$('ls-status'),btn=$('ls-pdf'),sheet=$('ls-sheet'),g=sheet.getContext('2d');
 valid=false;btn.disabled=true;out.classList.add('invalid');jobs=[];g.clearRect(0,0,612,792);$('ls-zoom').replaceChildren();put('caption','');put('sheetnum','');
 if(+$("qty").value!==s.qty||!Number.isInteger(s.qty)||s.qty<1||s.qty>100){out.textContent='Enter a whole quantity from 1 to 100.';return}
 const pages=Math.ceil((s.qty+ +s.start-1)/4);page=Math.min(Math.max(0,page),pages-1);
 $('prev').disabled=page===0;$('next').disabled=page===pages-1;
 const first=Math.max(0,page*4-(s.start-1)),focus=active>=0?active:first;
 let err='',tiny=false;const seen=new Set();let duplicate=false;
 for(let i=0;i<s.qty;i++){
 const data=row(i),key=JSON.stringify(data);
 if(s.seq&&seen.has(data.code.trim()))duplicate=true;seen.add(data.code.trim());
 const pos=slot(i),x=36+288*(pos%2),y=36+360*(Math.floor(pos/2)%2);
 const shown=Math.floor(pos/4)===page;
 const {c,error,tiny:small,value}=draw(data,shown?2:1);
 tiny||=small;if(error&&!err)err=where(i)+' — '+error+'.';
 if(shown)g.drawImage(c,x,y,252,360);
 if(i===focus){$('ls-zoom').replaceChildren(c);put('caption',where(i)+(value?' · QR: '+value:''))}
 jobs.push({data,key,x,y,page:Math.floor(pos/4)})
 }
 for(let i=0;i<4;i++){g.strokeStyle='#929c96';g.strokeRect(36+288*(i%2),36+360*Math.floor(i/2),252,360)}
 if(s.seq&&!/\d$/.test(s.shared.code.trim()))err='End the shared ID with digits or turn off numbering.';
 put('sheetnum','Sheet '+(page+1)+' of '+pages);
 out.textContent=err||s.qty+' labels · '+pages+' sheet'+(pages===1?'':'s')+'.'+(duplicate?' Repeated IDs — check custom positions.':'')+(tiny?' Check small text on a proof.':'');
 valid=!err;out.classList.toggle('invalid',!valid);btn.disabled=!valid
}
$('designer').querySelector('form').onsubmit=e=>e.preventDefault();
$('preset').onchange=load;
$('edit').onchange=()=>{active=+v('edit');page=active<0?0:Math.floor(slot(active)/4);sync();render()};
for(const k of keys)$(k).oninput=()=>{
 if(active<0)s.shared[k]=v(k);
 else{const r=row(active);r[k]=v(k);if(k!=='data'&&s.changes[active]?.data===undefined)delete r.data;s.changes[active]=r;$('edit').selectedOptions[0].textContent=where(active)+' • custom'}
 render()
};
for(const k of ['start','qty','mode','seq','font','ink','qr'])$(k).oninput=()=>{
 if(k==='qty'&&!($('qty').valueAsNumber>=1&&$('qty').valueAsNumber<=100&&Number.isInteger(+$('qty').value))){
 $('ls-pdf').disabled=true;put('ls-status','Enter a whole quantity from 1 to 100.');return}
 s[k]=k==='seq'?$('seq').checked:k==='qty'?+v(k):v(k);
 if(k==='start'||k==='qty'){active=-1;page=0}
 sync();render()
};
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=n;active=-1;sync();render()};
$('ls-inherit').onclick=()=>{delete s.changes[active];sync();render()};
$('reset').onclick=()=>{delete states[v('preset')];load()};
$('ls-pdf').onclick=async()=>{
 if(!valid||+v("qty")!==s.qty)return;
 const f=$('designer').querySelector('fieldset');f.disabled=true;put('ls-status','Building PDF…');
 try{
 const pdf=await window.PBCode.PDFDocument.create(),cache=new Map();pdf.setAuthor('Paper & Batch');let pg,number=-1;
 for(const job of jobs){
 if(job.page!==number){pg=pdf.addPage([612,792]);number=job.page}
 if(!cache.has(job.key)){
 const {c}=draw(job.data,300/72),blob=await new Promise(done=>c.toBlob(done,'image/png'));
 cache.set(job.key,await pdf.embedPng(await blob.arrayBuffer()));c.width=1
 }
 pg.drawImage(cache.get(job.key),{x:job.x,y:792-job.y-360,width:252,height:360})
 }
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([await pdf.save()],{type:'application/pdf'}));
 a.href=url;a.download='avery-5168-'+v('preset').toLowerCase().replace(' ','-')+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);render()
 }catch{put('ls-status','Could not create the PDF. Check your connection or use fewer labels.')}finally{f.disabled=false}
};
load()
})();
