'use strict';
const $ = id=>document.getElementById(id);
const fmt = n=>Number(n.toFixed(4)).toLocaleString('en-US',{maximumFractionDigits:4});
const volume = a=>a.reduce((v,x)=>v*x,1);
const rotations = ([a,b,c])=>[[a,b,c],[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]];
const factor = {in:1,cm:2.54,mm:25.4};
const dims = a=>a.map(fmt).join(' × ');
const canvas=$('view'),ctx=canvas.getContext('2d');
function box(size,inside,counts=[1,1,1],highlight=-1,limit=Infinity){
  const angle=Number($('angle').value)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const [w,d,h]=size,scale=Math.min(860/Math.hypot(w,d),410/(.45*Math.hypot(w,d)+.89*h));
  const point=([x,y,z])=>[500+scale*(x*c-y*s),250+scale*(.45*(x*s+y*c)-.89*z)];
  ctx.clearRect(0,0,1000,520);
  const path=(points,color,fill,width=3)=>{
    ctx.beginPath();points.map(point).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  function cube(center,span,wire){
    const at=(i,sign)=>center[i]+sign*span[i]/2;
    for(let i=0;i<3;i++){
      const j=(i+1)%3,k=(i+2)%3;
      for(const sign of [-1,1]){
        if(!wire && [s,c,1][i]*sign<0)continue;
        const pts=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>{
          const p=[];p[i]=at(i,sign);p[j]=at(j,u);p[k]=at(k,v);return p;
        });
        path(pts,wire?'#875623':'#174535',wire?null:['#74a88d','#438365','#b6d9b9'][i]);
      }
    }
  }
  if(inside){
    const cells=[];
    for(let n=0;n<Math.min(limit,volume(counts));n++){
      const [a,b]=counts;
      cells.push([n%a,Math.floor(n/a)%b,Math.floor(n/a/b)].map((x,i)=>(x-(counts[i]-1)/2)*inside[i]));
    }
    const depth=([x,y,z])=>.89*(x*s+y*c)+.45*z;
    cells.sort((a,b)=>depth(a)-depth(b)).forEach(p=>cube(p,inside,false));
  }
  cube([0,0,0],size,true);
  if(highlight>=0){
    const p=[-w/2,-d/2,-h/2],q=p.slice();q[highlight]*=-1;
    path([p,q],'#c43619',11);
  }
}
function start(calculate){
  const fields=[...$('fields').querySelectorAll('input,select')];
  let unit=$('unit')?.value;
  function update(e){
    if(e?.target.id==='unit'){
      const next=$('unit').value;
      for(const input of fields.filter(i=>i.hasAttribute('data-length')&&i.value)){
        input.value=Number((input.value*factor[next]/factor[unit]).toFixed(9));
      }
      unit=next;
    }
    $('visual').hidden=true;$('download').disabled=true;
    $('msg').textContent='Calculated in your browser. No signup required.';
    try{
      const bad=fields.find(i=>!i.validity.valid);
      if(bad)throw Error('Check '+bad.parentNode.firstChild.textContent.trim()+'. '+bad.validationMessage);
      const values=Object.fromEntries(fields.map(i=>[i.id,i.type==='number'?i.valueAsNumber:i.value]));
      const [caption,answer,...notes]=calculate(values);
      $('answer').replaceChildren();
      [caption,answer,...notes].forEach((text,i)=>{
        const el=document.createElement(['small','strong'][i]||'p');el.textContent=text;$('answer').append(el);
      });
      $('download').disabled=false;
    }catch(error){$('answer').textContent=error.message}
  }
  $('fields').oninput=update;$('angle').oninput=update;
  $('reset').onclick=()=>{for(const i of fields)i.tagName==='SELECT'?i.selectedIndex=0:i.value=i.defaultValue;unit=$('unit')?.value;$('angle').value=32;update()};
  $('download').onclick=async()=>{
    try{
      const doc=await PBCode.PDFDocument.create(),page=doc.addPage([612,792]);
      const font=await doc.embedFont('Helvetica');
      let y=746;
      function line(text,size=12){
        let row='';
        for(const word of text.replace(/[^\x20-\xff]/g,' ').split(/\s+/)){
          if(font.widthOfTextAtSize(row+word,size)>520){page.drawText(row,{x:42,y,font,size});y-=size+5;row=''}
          row+=word+' ';
        }
        page.drawText(row,{x:42,y,font,size});y-=size+7;
      }
      line('Paper & Batch   /   infontic.com',11);line($('tool').textContent,20);
      for(const i of fields.filter(i=>!i.disabled))line(i.parentNode.firstChild.textContent.trim()+'  -  '+(i.selectedOptions?.[0].text||i.value),10);
      y-=12;[...$('answer').children].forEach((n,i)=>line(n.textContent,i===1?17:12));
      if(!$('visual').hidden && y>155){
        const img=await doc.embedPng(canvas.toDataURL()),height=Math.min(y-55,210);
        page.drawImage(img,{x:42,y:y-height,width:height*1000/520,height});
      }
      page.drawText('Planning estimate only. Check a physical sample and applicable shipping terms.',{x:42,y:26,font,size:10});
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}));
      a.download=location.pathname.split('/')[1]+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch{$('msg').textContent='PDF unavailable. Reload the page and try again.'}
  };
  $('desk').hidden=false;update();
}
