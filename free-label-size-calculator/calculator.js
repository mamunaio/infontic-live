(() => {
  // PDF points from our US Letter alignment sheets. Last two values are the
  // horizontal and vertical gaps between consecutive cuts.
  const catalog = [
    ['5160 / 8160 / 5260 / 18660',189,72,3,10,13.5,36,9,0],
    ['5161 / 8161',288,72,2,10,11.25,36,13.5,0],
    ['5162 / 8162',288,96,2,7,11.25,60,13.5,0],
    ['5163 / 8163',288,144,2,5,11.25,36,13.5,0],
    ['5164',288,240,2,3,11.25,36,13.5,0],
    ['5167 / 8167',126,36,4,20,21.6,36,21.6,0],
    ['5168',252,360,2,2,36,36,36,0],
    ['5195',126,47.52,4,15,21.6,39.6,21.6,0],
    ['5126',612,396,1,2,0,0,0,0],
    ['5266',247.5,48,2,15,38.25,36,40.5,0],
    ['5366',247.5,48,2,15,38.25,36,40.5,0],
    ['5395',243,168,2,4,49.5,40.5,27,13.44],
    ['22806',144,144,3,4,45,45,45,42,'square'],
    ['22807',144,144,3,4,45,45,45,42,'round'],
    ['5294',180,180,3,4,18,31.5,18,2.25,'round'],
    ['22830',180,180,3,3,18,90,18,0,'round']
  ].map(([codes,w,h,cols,rows,x,y,gx,gy,shape='rectangle'])=>({
    codes,id:codes.split(' ')[0],w,h,cols,rows,x,y,gx,gy,shape
  }));
  const $=id=>document.getElementById(id);
  const pick=$('stock'),shape=$('shape'),paper=$('paper'),unit=$('unit');
  const scales={in:72,mm:72/25.4,cm:72/2.54};
  const dims=['w','h','x','y','gx','gy'];
  const fmt=(n,d=4)=>String(Number(n.toFixed(d)));
  let factor=72;
  const preset=()=>catalog.find(item=>item.id===pick.value);
  for(const item of catalog) pick.add(new Option('Avery '+item.codes+' · '+item.cols*item.rows+' up',item.id));
  function parse(raw){
    const text=raw.trim().replace(',','.');
    const f=text.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
    if(f && +f[3])return Number(f[1]||0)+Number(f[2])/Number(f[3]);
    return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)?Number(text):NaN;
  }
  function read(key){
    const input=$(key);
    return input.value===input.dataset.display?Number(input.dataset.points):parse(input.value)*factor;
  }
  function write(key,points){
    const field=$(key);
    field.dataset.points=points;
    field.value=field.dataset.display=fmt(points/factor,6);
  }
  function load(){
    const item=preset();
    if(item){
      paper.value='letter';shape.value=item.shape;
      dims.forEach(key=>write(key,item[key]));
    }
    calculate();
  }
  function matches(w,h){
    const list=$('matches');list.replaceChildren();
    const found=catalog.filter(a=>Math.abs(a.w-w)<=.3&&Math.abs(a.h-h)<=.3&&
      (shape.value==='round')===(a.shape==='round'));
    for(const item of found){
      const row=document.createElement('div'),a=document.createElement('a'),b=document.createElement('button');
      const key=item.id==='5163'?'5163-8163':item.id;
      a.href='/avery-'+key+'-canva-template/';
      a.textContent='Avery '+item.codes+' · '+item.cols*item.rows+' per US Letter sheet';
      b.type='button';b.textContent='Use '+item.id;b.onclick=()=>{pick.value=item.id;load();$('stock').focus()};
      row.append(a,b);list.append(row);
    }
    if(!found.length)list.textContent='No close size in this collection. Check the dimensions or switch the shape.';
  }
  function draw(W,H,w,h,x,y,gx,gy,cols,rows){
    const canvas=$('preview'),ctx=canvas.getContext('2d');
    canvas.width=850;canvas.height=Math.round(850*H/W);
    ctx.scale(850/W,850/W);ctx.fillStyle='white';ctx.fillRect(0,0,W,H);
    ctx.lineWidth=2.4;ctx.strokeStyle='#557862';
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const left=x+i*(w+gx),top=y+j*(h+gy);
      ctx.fillStyle=i||j?'#edf3e9':'#315f47';
      ctx.beginPath();
      if(shape.value==='round')ctx.arc(left+w/2,top+h/2,w/2,0,2*Math.PI);
      else ctx.rect(left,top,w,h);
      ctx.fill();ctx.stroke();
    }
  }
  function calculate(){
    const rectangle=shape.value==='rectangle';
    $('height-box').hidden=!rectangle;
    $('width-text').textContent=rectangle?'Width':shape.value==='round'?'Diameter':'Side length';
    if(!rectangle&&Number.isFinite(read('w')))write('h',read('w'));
    const [w,h,x,y,gx,gy]=dims.map(read);
    const dpi=$('ppi').valueAsNumber,total=$('qty').valueAsNumber;
    const [W,H]=paper.value==='letter'?[612,792]:[210*scales.mm,297*scales.mm];
    const item=preset();
    $('notice').textContent='';
    $('answers').hidden=$('related').hidden=true;
    if(![w,h].every(n=>Number.isFinite(n)&&n>=.1*72-1e-7&&n<=7200)){
      $('notice').textContent='Enter a width and height from 0.1 to 100 inches (2.54 to 2540 mm). Use 2 5/8 for a mixed fraction.';return;
    }
    if(![x,y,gx,gy].every(n=>Number.isFinite(n)&&n>=0&&n<=7200)){
      $('notice').textContent='Margins and gaps must be zero or positive numbers up to 100 inches. Check Sheet spacing.';return;
    }
    if(!Number.isInteger(dpi)||dpi<1||dpi>2400||!Number.isInteger(total)||total<1||total>1000000){
      $('notice').textContent='Use whole numbers from 1 to 2,400 for PPI and 1 to 1,000,000 for quantity.';return;
    }
    const fit=(page,margin,gap,size)=>Math.max(0,Math.floor((page-2*margin+gap)/(size+gap)+1e-9));
    const cols=item?item.cols:fit(W,x,gx,w),rows=item?item.rows:fit(H,y,gy,h);
    const n=cols*rows;
    const pair=(scale,d)=>fmt(w/scale,d)+' × '+fmt(h/scale,d);
    $('imperial').textContent=pair(72,5)+' in';
    $('metric').textContent=pair(scales.mm,3)+' mm';
    $('centimeters').textContent=pair(scales.cm,4)+' cm';
    const px=t=>Math.ceil(t*dpi/72-1e-8);
    $('pixels').textContent=px(w)+' × '+px(h)+' px';
    $('capacity').textContent=n?n+' per sheet':'No labels fit';
    $('layout').textContent=n?cols+' across × '+rows+' down · '+(paper.value==='letter'?'US Letter':'A4'):'Reduce the size, margins or gaps.';
    const needed=n?Math.ceil(total/n):0;
    $('pages').textContent=n?needed+' sheet'+(needed===1?'':'s')+' for '+total+' labels · '+(needed*n-total)+' spare positions':'';
    $('mode').textContent=item?'Avery '+item.id+' layout':'Custom grid estimate';
    $('answers').hidden=$('related').hidden=false;
    $('preview').hidden=!n;
    if(n)draw(W,H,w,h,x,y,gx,gy,cols,rows);
    matches(w,h);
  }
  unit.onchange=()=>{
    const values=dims.map(read);factor=scales[unit.value];
    dims.forEach((k,i)=>{if(Number.isFinite(values[i]))write(k,values[i])});
    calculate();
  };
  pick.onchange=load;
  for(const key of [...dims,'shape','paper'])$(key).oninput=()=>{pick.value='';calculate()};
  $('ppi').oninput=$('qty').oninput=calculate;
  function reset(){
    factor=72;unit.value='in';pick.value='5160';$('ppi').value=300;$('qty').value=100;
    $('spacing').open=false;load();
  }
  $('reset').onclick=reset;
  reset();$('size-tool').hidden=false;
})();
