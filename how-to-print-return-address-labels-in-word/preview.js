(()=>{
 const $=id=>document.getElementById(id);
 const address=$('address'),canvas=$('label'),ctx=canvas.getContext('2d');
 const sizes={'5167':[126,36,'1¾ × ½'],'5195':[126,48,'1¾ × ⅔'],'5160':[189,72,'2⅝ × 1']};
 const sample=address.defaultValue;
 function draw(){
  const [w,h,dims]=sizes[$('stock').value],pt=Number($('size').value),step=pt*1.12;
  const text=address.value.trim(),lines=text.split('\n'),center=$('align').value==='center';
  $('dims').textContent='Avery '+$('stock').value+' · '+dims+' in · '+pt+' pt';
  canvas.width=w*6;canvas.height=h*6;
  canvas.style.width=(w/189*100)+'%';
  ctx.scale(6,6);
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
  ctx.font=pt+'px "'+$('font').value+'", sans-serif';
  ctx.textBaseline='middle';ctx.textAlign=center?'center':'left';
  const tall=lines.length*step>h-8,wide=[];
  lines.forEach((line,i)=>{
   const over=ctx.measureText(line).width>w-8;
   if(over)wide.push(i+1);
   ctx.fillStyle=over||tall?'#a02e15':'#16362e';
   ctx.fillText(line,center?w/2:4,(h-step*lines.length)/2+(i+.5)*step);
  });
  ctx.strokeStyle=wide.length||tall?'#b34323':'#789888';
  ctx.setLineDash([1.5,1.5]);ctx.lineWidth=.35;ctx.strokeRect(4,4,w-8,h-8);
  const warnings=[];
  const widest=Math.max(...lines.map(line=>ctx.measureText(line).width));
  $('compare').replaceChildren();
  if(text)for(const id of ['5167','5195','5160']){
   const [width,height]=sizes[id],ok=widest<=width-8&&lines.length*step<=height-8;
   const option=document.createElement('button');
   option.textContent=id+(ok?' · Fits':' · Overflow');
   option.setAttribute('aria-pressed',id===$('stock').value);
   option.onclick=()=>{$('stock').value=id;draw();$('compare').children[['5167','5195','5160'].indexOf(id)].focus({preventScroll:true})};
   $('compare').append(option);
  }
  if(wide.length)warnings.push('Too wide on line '+wide.join(', ')+'. '+(w===126?'Try 5160 or a shorter line.':'Shorten the line or adjust the font.'));
  if(tall)warnings.push('Too tall. '+(h===36?'Try 5195 or 5160.':'Remove blank lines or adjust the font size.'));
  $('result').textContent=!text?'Enter your return address.':warnings.length?warnings.join(' '):'Estimated fit · '+lines.length+' lines. Check the final layout in Word.';
  $('result').classList.toggle('warn',!!warnings.length);
  $('note').textContent='';$('copy').disabled=!text;
 }
 const replaceable=()=>!address.value.trim()||address.value===sample||address.value==='Oak Lane Studio\n'+sample||confirm('Replace your address with the sample?');
 $('short').onclick=()=>{if(replaceable()){address.value=sample;draw()}};
 $('long').onclick=()=>{if(!replaceable())return;address.value='Oak Lane Studio\n'+sample;draw()};
 $('clear').onclick=()=>{address.value='';draw();address.focus()};
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(address.value.trim());$('note').textContent='Address copied.'}
  catch{address.select();$('note').textContent='Text selected. Copy it manually.'}
 };
 address.oninput=draw;
 ['stock','font','size','align'].forEach(id=>$(id).onchange=draw);
 draw();
})();
