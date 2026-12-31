const $=id=>document.getElementById(id), put=(id,t)=>$(id).textContent=t;
let doc=null,n=5,busy=false;
function plan(){
 const up=$('face').value,edge=$('edge').value,long=$('flip').value==='long',order=$('order').value;
 const count=Math.ceil(n/2),odd=Array.from({length:count},(_,i)=>i*2+1),even=odd.map(v=>v<n?v+1:null);
 const rev=order==='reverse',ready=up&&edge,first=(edge==='top')===long?'TOP':'BOTTOM',face=up==='up'?'UP':'DOWN';
 if(rev)even.reverse();
 put('stats',n+' pages → '+count+' sheet'+(count===1?'':'s')+' · Save '+(n-count)+' ('+Math.round(100*(n-count)/n)+'%)');
 $('pairs').replaceChildren();
 for(let a of odd){
 const b=document.createElement('span');b.textContent=a+' / '+(a===n?'blank':a+1);$('pairs').append(b);
 }
 put('fronts','Fronts in print order → '+odd.join(', '));
 put('last','Page '+odd[count-1]+' first • reverse backs');$('last').hidden=count===1;
 $('tray').hidden=!ready;
 put('paper',first+' of front enters first\n\nBlank side '+face+'\n\n'+(first==='TOP'?'BOTTOM':'TOP')+' of front');
 put('guide',ready?'Load the blank side facing '+face.toLowerCase()+' with the '+first.toLowerCase()+' edge of the printed front going in first.':'Choose both test results to see the reload diagram.');
 put('backs',order?'Backs in print order → '+even.map(x=>x||'blank').join(', ')+(n%2?' · Keep the blank page.':''):'Select the first sheet to see the back order.');
 $('back').disabled=busy||$('error').textContent.startsWith('File rejected')||!ready||!order;$('front').disabled=busy||$('error').textContent.startsWith('File rejected');
 return {odd,even}
}
for(const id of ['face','edge','flip','order'])$(id).onchange=plan;
function lock(v){busy=v;for(const id of ['testpdf','demo','file','order','face','edge','flip','size'])$(id).disabled=v;plan()}
function reset(){doc=null;n=5;$('order').value='';$('file').value='';put('status','Five-page example · US Letter');put('error','');plan()}
$('demo').onclick=reset;
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return;reset();lock(true);put('status','Reading PDF…');
 try{
 if(f.size>30000000)throw Error('Choose a PDF under 30 MB.');
 const src=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{throwOnInvalidObject:true});
 if(src.getPageCount()<2||src.getPageCount()>200)throw Error('Choose 2–200 pages.');
 if(src.catalog.has(PDFLib.PDFName.of('AcroForm')))throw Error('Save a flat copy without form fields first.');
 const pages=src.getPages(),{width:w,height:h}=pages[0].getSize();
 if(w>=h||pages.some(p=>p.getRotation().angle!==0||Math.abs(w-p.getWidth())>0.5||Math.abs(h-p.getHeight())>0.5))throw Error('Use upright portrait pages of one size without PDF rotation.');
 doc=src;n=pages.length;put('status',f.name+' · '+(w/72).toFixed(2)+' × '+(h/72).toFixed(2)+' in');
 }catch(e){reset();put('status','File not loaded. Example restored.');put('error','File rejected. '+(e.message.startsWith('Choose')||e.message.startsWith('Use ')||e.message.startsWith('Save ')?e.message:'Could not open this file. Choose a valid, unlocked PDF.'))}
 finally{lock(false)}
};
async function download(kind){
 const test=kind==='testpdf',list=test?[1]:kind==='front'?plan().odd:plan().even;
 lock(true);put('error','');
 try{
 const {PDFDocument,rgb,StandardFonts}=PDFLib,out=await PDFDocument.create();out.setAuthor('Paper & Batch');
 const size=test&&$('size').value==='A4'?[595.276,841.89]:[612,792];
 const copies=!test&&doc?await out.copyPages(doc,list.filter(Boolean).map(v=>v-1)):null;
 const bold=await out.embedFont(StandardFonts.HelveticaBold);
 for(const num of list){
 if(!num){const {width,height}=doc?doc.getPage(n-1).getSize():{width:612,height:792};out.addPage([width,height]);continue}
 if(copies){out.addPage(copies.shift());continue}
 const pg=out.addPage(size),[w,h]=size,ink=rgb(.08,.29,.22);
 function line(text,y,s=14){pg.drawText(text,{x:(w-bold.widthOfTextAtSize(text,s))/2,y,font:bold,size:s,color:ink})}
 line('TOP',h-75,28);line('BOTTOM',52,23);
 for(const y of [104,h-109])pg.drawLine({start:{x:46,y},end:{x:w-46,y},color:ink,thickness:2});
 line('PAPER & BATCH    /    '+(test?'TRAY TEST':'DUPLEX PRACTICE'),h*.72,13);
 line(test?'Find your pencil X':'Page '+num,h*.54,test?30:54);
 line(test?'Did the ink land on the marked side?':num===5?'Leave the other side blank.':'Pair with page '+(num%2?num+1:num-1)+'.',h*.44);
 line(test?'Which end is closer to the X, TOP or BOTTOM?':'Turn the sheet and check the top edge.',h*.39);
 line('infontic.com',140,12)
 }
 const url=URL.createObjectURL(new Blob([await out.save()],{type:'application/pdf'})),a=document.createElement('a');
 a.href=url;a.download='duplex-'+(test?'tray-test':kind==='front'?'fronts':'backs-'+$('order').value)+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }catch{put('error','Download failed. Reload and try a smaller, unlocked PDF.')}finally{lock(false)}
}
for(const id of ['front','back','testpdf'])$(id).onclick=()=>download(id);
reset()
