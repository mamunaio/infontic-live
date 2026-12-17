(()=>{
 const $=id=>document.getElementById(id),address=$('address'),canvas=$('label'),ctx=canvas.getContext('2d');
 const sizes={'5167':[117,27,'1¾ × ½','address-preview'],'5195':[117,39,'1¾ × ⅔','bulk-maker'],'5160':[180,63,'2⅝ × 1','bulk-maker']};
 const sample=address.defaultValue,business='Oak Lane Studio\n'+sample,ids=['5167','5195','5160'];
 function draw(){
  const id=$('stock').value,[w,h,dims,anchor]=sizes[id],pt=Number($('size').value);
  const text=address.value.trim(),lines=text.split('\n'),center=$('align').value==='center';
  const bar=$('style').value==='bar',left=bar?7:2,step=pt*1.08;
  $('dims').textContent='Avery '+id+' · '+dims+' in · '+pt+' pt';
  $('template').href='https://www.avery.com/templates/'+id;
  $('maker').href='/avery-'+id+'-canva-template/#'+anchor;
  canvas.width=w*8;canvas.height=h*8;
  canvas.style.width=w/180*100+'%';
  ctx.scale(8,8);
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
  ctx.fillStyle=$('ink').value;
  if(bar&&text)ctx.fillRect(1,1,2,h-2);
  ctx.textBaseline='alphabetic';
  const wide=[];let lineHeight=step;
  let maxWidth=0;
  const excessive=text.length>500||lines.length>12;
  const setFont=i=>ctx.font=(i===0&&$('style').value!=='classic'?'bold ':'')+pt+'px "'+$('font').value+'", sans-serif';
  if(!excessive)lines.forEach((line,i)=>{
   setFont(i);
   const m=ctx.measureText(line);
   lineHeight=Math.max(lineHeight,m.actualBoundingBoxAscent+m.actualBoundingBoxDescent+0.25);
  });
  const tall=lines.length*lineHeight>h;
  if(!excessive)lines.forEach((line,i)=>{
   setFont(i);
   const m=ctx.measureText(line),width=Math.max(m.width,m.actualBoundingBoxRight)+Math.max(0,m.actualBoundingBoxLeft);
   maxWidth=Math.max(maxWidth,width);
   if(width>w-left-2)wide.push(i+1);
   const x=left+(center?(w-left-2-width)/2:0)+Math.max(0,m.actualBoundingBoxLeft);
   const y=(h-lines.length*lineHeight)/2+(i+.5)*lineHeight+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
   ctx.fillText(line,x,y);
  });
  $('compare').replaceChildren();
  if(text&&!excessive)for(const code of ids){
   const [width,height]=sizes[code],fit=maxWidth<=width-left-2&&lines.length*lineHeight<=height;
   const b=document.createElement('button');
   b.textContent=code+(fit?' · Fits':' · Overflow');
   b.setAttribute('aria-pressed',code===id);
   b.onclick=()=>{$('stock').value=code;draw();$('compare').children[ids.indexOf(code)].focus({preventScroll:true})};
   $('compare').append(b);
  }
  const warnings=[];
  if(wide.length)warnings.push('Too wide on line '+wide.join(', ')+'. Try a smaller font or wider stock.');
  if(tall)warnings.push('Too tall. Remove blank lines or try a taller label.');
  $('result').textContent=!text?'Enter your return address.':excessive?'Use up to 12 lines and 500 characters.':warnings.length?warnings.join(' '):'Estimated fit. Check the first label in Google Docs.';
  $('result').classList.toggle('warn',!!warnings.length||excessive);
  $('note').textContent='';$('copy').disabled=!text||excessive;
  $('save').disabled=!text||excessive||!!warnings.length;
  $('sizing').textContent='In Docs, set image width to '+w/72+' in ('+(w*2.54/72).toFixed(2)+' cm) with proportions locked. PNG size: '+canvas.width+' × '+canvas.height+' pixels.';
 }
 const replaceable=()=>!address.value.trim()||[sample,business].includes(address.value)||confirm('Replace your address with the example?');
 $('short').onclick=()=>{if(replaceable()){address.value=sample;draw()}};
 $('long').onclick=()=>{if(replaceable()){address.value=business;draw()}};
 $('clear').onclick=()=>{address.value='';draw();address.focus()};
 $('save').onclick=()=>{
  const a=document.createElement('a');a.href=canvas.toDataURL('image/png');
  a.download='return-address-'+$('stock').value+'.png';a.click();
 };
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(address.value.trim());$('note').textContent='Text copied.'}
  catch{address.select();$('note').textContent='Text selected. Copy manually.'}
 };
 address.oninput=draw;
 ['stock','font','size','align','style','ink'].forEach(id=>$(id).onchange=draw);
 draw();
})();
