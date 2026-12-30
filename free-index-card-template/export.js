'use strict';
const rgb=hex=>({type:'RGB',red:parseInt(hex.slice(1,3),16)/255,green:parseInt(hex.slice(3,5),16)/255,blue:parseInt(hex.slice(5),16)/255});
function graphics(page,j,regular,bold){
 const pt=(x,y)=>({x:x*72,y:(j.H-y)*72});
 return {
  line(x,y,a,b,c,t){page.drawLine({start:pt(x,y),end:pt(a,b),color:rgb(c),thickness:t})},
  dot(x,y,c){page.drawCircle({...pt(x,y),size:.012*72,color:rgb(c)})},
  box(x,y,w,h,color){page.drawRectangle({...pt(x,y+h),width:w*72,height:h*72,color:rgb(color)})},
  text(s,x,y,size=11,c='#164739',heavy=false){page.drawText(s,{...pt(x,y),font:heavy?bold:regular,size,color:rgb(c)})}
 }
}
function proof(g,j){
 const scrap=j.l.n===5;
 const x=j.x+(scrap?1.5:.09),y=j.y+(scrap?9.5:.019);
 g.line(x,y,x+2,y,'#152b25',.8);
 for(let i=0;i<=16;i++)g.line(x+i/8,y,x+i/8,y+(scrap?(i%8?.065:.14):(i%8?.04:.085)),'#152b25',.8);
 if(scrap){
  g.text('PROOF ONLY  /  2 INCHES',x+.1,y-.12,9,'#164739',true);
  g.text('50.8 mm between end ticks',x+.12,y+.31,10);
 }else g.text('2 IN / 50.8 mm',x+2.06,y+.079,6,'#164739',true);
}
function guide(g,j){
 const n=j.l.n,S=.51,x=(j.W-j.l.w*S)/2,y=1.9;
 g.text('PAPER & BATCH     /     3 x 5 INDEX CARDS',.72,.69,10,'#9d4526',true);
 g.text('Cutting guide   /   '+j.l.title,.72,1.16,23,'#164739',true);
 g.text('Reference only. This diagram is smaller than your actual sheet.',.72,1.49);
 const mark=(a,b,c,d,step)=>{
  const ink=['','#a2442a','#245d51','#295f9b'][step];
  g.line(x+a*S,y+b*S,x+c*S,y+d*S,ink,1.7);
  const X=x+(a===c?a:c)*S,Y=y+b*S;
  g.box(X-.12,Y-.12,.24,.24,ink);
  g.text(String(step),X-.044,Y+.054,11,'#ffffff',true)
 };
 for(const [i,[a,b,r]] of j.l.cards.entries()){
  const w=(r?3:5)*S,h=(r?5:3)*S;
  g.box(x+a*S+.015,y+b*S+.015,w-.03,h-.03,'#e8efe7');
  g.text('Card '+(i+1),x+a*S+w/2-.24,y+b*S+h/2,12,'#164739',true)
 }
 if(n===5){
  g.text('Scrap',x+.95,y+9.55*S,10);
  mark(5,0,5,10,1);for(const v of [3,6,9])mark(0,v,5,v,2);mark(5,5,8,5,3)
 }else if(n===4){mark(3,0,3,10,1);mark(0,5,6,5,2)}
 else{mark(0,3,5,3,1);mark(0,6,5,6,2)}
 const steps=n===5?['Split vertically at 5 inches. Keep the two strips separate.','Cut the wider strip at 3, 6 and 9 inches from the top. Discard the last inch.','Cut the narrow strip at 5 inches. Turn the two cards a quarter turn.']:n===4?['Split vertically at 3 inches.','Cut both strips at 5 inches. Turn the cards a quarter turn.']:['Cut across at 3 inches from the top.','Cut again at 6 inches from the original top.'];
 g.text('Trim the outside first',.72,7.62,15,'#164739',true);
 g.text('Start with the '+j.l.w+' x '+j.l.h+' inch block. Measure from its edges, not from the paper edges.',.72,7.96);
 steps.forEach((t,i)=>g.text((i+1)+'.  '+t,.72,8.4+i*.39,11,'#22372f'));
 g.text('On a partial sheet, trim only the cards you see. Each should measure 3 x 5 inches.',.72,9.98,10);
}
async function output(mode){
 if(!job||busy)return;
 const j=job,btn=$(mode),label=btn.textContent;
 try{
  busy=true;document.querySelector('.editor').inert=true;refresh();
  const doc=await window.PDFDocument.create();
  doc.setTitle('3 x 5 index cards - '+j.l.title);doc.setAuthor('Paper & Batch');
  const regular=await doc.embedFont('Helvetica'),bold=await doc.embedFont('Helvetica-Bold');
  let shared=null;
  const pages=mode==='pdf'?j.pages:1;
  for(let p=0;p<pages;p++){
   btn.textContent='Preparing '+(p+1)+' / '+pages;
   const page=doc.addPage([j.W*72,j.H*72]),g=graphics(page,j,regular,bold);
   if(mode==='map'){guide(g,j);continue}
   const arts=[];
   drawSheet(mode==='proof'?{...j,qty:j.l.n}:j,p,{...g,art:(x,y,r,k)=>arts.push({x,y,r,k})});
   for(const {x,y,r,k} of arts){
    let img=shared;
    if(!img){
     const height=lettering(j,k,true);if(!height)continue;
     const crop=document.createElement('canvas');crop.width=tile.width;crop.height=height;
     crop.getContext('2d').drawImage(tile,0,0);
     img=await doc.embedPng(crop.toDataURL('image/png'));
     if(!j.different)shared=img;
    }
    const h=img.height/300;
    page.drawImage(img,{x:(x+(r?3-h:0))*72,y:(j.H-y-(r?0:h))*72,width:360,height:h*72,rotate:{type:'degrees',angle:r?-90:0}});
   }
   if(mode==='proof')proof(g,j);
   if(p%3===0)await new Promise(done=>setTimeout(done,0));
  }
  const blob=new Blob([await doc.save()],{type:'application/pdf'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Index-'+(j.a4?'A4':'Letter')+'-'+j.l.n+'up-'+({pdf:'cards',proof:'proof',map:'cuts'})[mode]+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch(e){$('error').textContent='PDF could not be created. '+e.message;console.error(e)}
 finally{btn.textContent=label;busy=false;document.querySelector('.editor').inert=false;for(const id of ['proof','pdf','map'])$(id).disabled=!job}
}
for(const id of ['proof','pdf','map'])$(id).onclick=()=>output(id);
