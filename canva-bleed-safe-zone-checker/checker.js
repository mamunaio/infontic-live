(()=>{
const catalog=[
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
];
const $=id=>document.getElementById(id), val=id=>$(id).value, n=id=>$(id).valueAsNumber;
const c=$('view'),g=c.getContext('2d'), ids=['l','t','r','b'];
let art,box,rect,start,unit=1,version=0;
for(const [codes] of catalog)$('stock').add(new Option('Avery '+codes,codes.split(' ')[0]));
$('stock').add(new Option('Custom size','custom'));
const fmt=x=>+x.toFixed(5), dist=x=>fmt(x*unit)+' '+val('unit');
function sample(){
  const a=document.createElement('canvas');a.width=a.height=1000;
  const p=a.getContext('2d');
  p.fillStyle='#f8e3b4';p.fillRect(0,0,1000,1000);
  p.translate(500,500);p.textAlign='center';
  for(let i=0;i<48;i++){
    p.rotate(Math.PI/24);p.fillStyle='#e5b36d';p.fillRect(-2,360,4,200);
  }
  p.fillStyle='#fdf5dc';p.beginPath();p.arc(0,0,368,0,7);p.fill();
  p.strokeStyle='#88622e';p.lineWidth=3;p.stroke();
  p.fillStyle='#d96929';p.beginPath();p.arc(0,-184,76,0,7);p.fill();
  p.fillStyle='#245440';p.beginPath();p.ellipse(50,-260,41,17,-.53,0,7);p.fill();
  p.font='bold italic 145px Georgia';p.fillText('Grove',0,40);
  p.font='bold 38px Arial';p.fillText('C I T R U S   J A M',0,132);
  p.font='32px Georgia';p.fillText('Small batch   /   07',0,221);
  return a;
}
function mark(values){
  box=values;ids.forEach((id,i)=>$(id).value=values?fmt(values[i]*100):'');
  $('boxError').textContent='';
}
function center(){
  $('x').value=$('y').value=0;$('z').value=100;$('trim').checked=false;
}
function demo(){
  version++;art=sample();$('file').value='';$('error').textContent='';
  $('name').textContent='Grove sample · 1000 × 1000 px';
  $('stock').value='22807';$('shape').value='rect';$('unit').value='in';unit=1;
  $('w').value=$('h').value=2;$('safe').value=.125;$('bleed').value=.0625;
  $('fit').value='bleed';center();mark([.26,.38,.74,.56]);draw();
}
function draw(){
  const item=catalog.find(row=>row[0].split(' ')[0]===val('stock'));
  const round=item?item[9]==='round':val('shape')==='round';
  $('custom').hidden=!!item;$('wide').textContent=round?'Diameter':'Width';$('tall').hidden=round;
  const w=item?item[1]/72:n('w')/unit,h=round?w:item?item[2]/72:n('h')/unit;
  const bleed=n('bleed')/unit,safe=n('safe')/unit,W=w+2*bleed,H=h+2*bleed;
  const bad=!(w>=.1-1e-9&&h>=.1-1e-9&&w<=20+1e-9&&h<=20+1e-9)?'Use a cut size of 0.1–20 inches (2.54–508 mm).':
    !(bleed>=0&&bleed<=1)?'Use 0–1 inch (0–25.4 mm) of bleed.':
    !(safe>=0&&2*safe<Math.min(w,h)-1e-9)?'Use a nonnegative inset smaller than half the shorter side.':'';
  $('invalid').textContent=bad;$('save').disabled=!!bad;$('sizes').hidden=$('result').hidden=!!bad;
  rect=null;g.clearRect(0,0,c.width,c.height);
  if(bad)return;
  for(const id of ['x','y','z'])$(id+'Val').textContent=val(id)+'%';
  function dims(a,b){return round?dist(a)+' diameter':fmt(a*unit)+' × '+dist(b)}
  $('cutSize').textContent=dims(w,h);$('inner').textContent=dims(w-2*safe,h-2*safe);
  $('full').textContent=fmt(W*unit)+' × '+dist(H);
  $('px').textContent=Math.ceil(W*300-1e-8)+' × '+Math.ceil(H*300-1e-8)+' px';
  const k=Math.min(884/W,804/H),trim=$('trim').checked;
  const scale=(val('fit')==='fit'?Math.min(w/art.width,h/art.height):
    val('fit')==='trim'?Math.max(w/art.width,h/art.height):Math.max(W/art.width,H/art.height))*n('z')/100;
  const aw=art.width*scale,ah=art.height*scale,dx=w*n('x')/100,dy=h*n('y')/100;
  const X=480+(dx-aw/2)*k,Y=440+(dy-ah/2)*k;
  rect=[X,Y,aw*k,ah*k];
  function path(d){
    g.beginPath();
    if(round)g.arc(480,440,(w/2+d)*k,0,Math.PI*2);
    else g.rect(480-(w/2+d)*k,440-(h/2+d)*k,(w+2*d)*k,(h+2*d)*k);
  }
  g.save();path(trim?0:bleed);g.clip();
  g.fillStyle='#fff';g.fillRect(0,0,960,880);
  for(let y=0;y<880;y+=20)for(let x=y%40?0:20;x<960;x+=40){g.fillStyle='#e2e3df';g.fillRect(x,y,20,20)}
  g.drawImage(art,...rect);g.restore();
  if(!trim){
    for(const [d,color,dash] of [[bleed,'#b34512',[5,9]],[0,'#24231e',[]],[-safe,'#007353',[20,10]]]){
      path(d);g.strokeStyle='white';g.lineWidth=8;g.stroke();
      g.strokeStyle=color;g.lineWidth=5;g.setLineDash(dash);g.stroke();g.setLineDash([]);
    }
  }
  const gap=Math.max((W-aw)/2+Math.abs(dx),(H-ah)/2+Math.abs(dy));
  $('coverage').textContent=gap>1e-8?'Image falls short of the '+(bleed?'bleed':'cut')+' by up to '+dist(gap)+' along an axis. Extend the background.':
    'Image bounds cover the '+(bleed?'bleed':'cut')+'. Check for transparent or white edges.';
  let title='Mark your text or logo',tip='Draw a box in guide view or enter coordinates below.',risk=false;
  if(box){
    const [l,t,r,b]=box;
    const mx=Math.max(Math.abs(dx+(l-.5)*aw),Math.abs(dx+(r-.5)*aw));
    const my=Math.max(Math.abs(dy+(t-.5)*ah),Math.abs(dy+(b-.5)*ah));
    const clearance=round?w/2-Math.hypot(mx,my):Math.min(w/2-mx,h/2-my);
    risk=clearance<safe-1e-8;
    title=clearance< -1e-8?'Box crosses the cut':risk?'Box enters the margin':'Box within safe zone';
    tip=(clearance< -1e-8?dist(-clearance)+' beyond the cut.':dist(Math.max(0,clearance))+' from the nearest cut.')+
      (risk?' Move the marked content inward or shrink it by itself.':'');
    if(!trim){
      g.beginPath();g.rect(X+l*aw*k,Y+t*ah*k,(r-l)*aw*k,(b-t)*ah*k);
      g.fillStyle='#1259b212';g.fill();g.lineWidth=9;g.strokeStyle='white';g.stroke();g.lineWidth=5;g.strokeStyle='#144da1';g.stroke();
    }
  }
  $('result').classList.toggle('warn',risk||gap>1e-8);
  $('verdict').textContent=title;$('tip').textContent=tip;
  c.style.touchAction=trim?'auto':'none';c.style.cursor=trim?'default':'crosshair';
}
function point(e){
 const bounds=c.getBoundingClientRect();
 return [(e.clientX-bounds.left)*960/bounds.width,(e.clientY-bounds.top)*880/bounds.height]
  .map((v,i)=>Math.min(1,Math.max(0,(v-rect[i])/rect[i+2])));
}
c.onpointerdown=e=>{
 if(!rect||$('trim').checked||!e.isPrimary)return;
 c.setPointerCapture(e.pointerId);start=point(e);
};
c.onpointermove=e=>{
 if(!start||!rect||!e.isPrimary)return;
 const [x,y]=point(e),[a,b]=start;
 if(Math.abs(x-a)>.00001&&Math.abs(y-b)>.00001){
  mark([Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)]);draw();
 }
};
c.onlostpointercapture=c.onpointercancel=()=>{start=null};
for(const id of ids)$(id).oninput=()=>{
 const a=ids.map(i=>n(i)/100);
 box=a.every(v=>v>=0&&v<=1)&&a[0]<a[2]&&a[1]<a[3]?a:null;
 $('boxError').textContent=box?'':'Use 0–100. Right must exceed left and bottom must exceed top.';draw();
};
$('unit').onchange=()=>{
 const next=val('unit')==='mm'?25.4:1;
 if(next!==unit)for(const id of ['w','h','safe','bleed'])if(Number.isFinite(n(id)))$(id).value=+(n(id)*next/unit).toFixed(10);
 unit=next;draw();
};
for(const id of ['x','y','z','fit','stock','shape','trim','w','h','safe','bleed'])$(id).oninput=$(id).onchange=draw;
$('clear').onclick=()=>{mark(null);draw()};
$('center').onclick=()=>{center();draw()};
$('save').onclick=()=>{
 const a=document.createElement('a');a.download='label-review.png';a.href=c.toDataURL();a.click();
};
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const token=++version;e.target.value='';
 try{
  if(!['image/jpeg','image/png'].includes(file.type)||file.size>20*1024*1024)throw Error();
  const data=new Uint8Array(await file.slice(0,8).arrayBuffer());
  if(!(data[0]===255&&data[1]===216&&data[2]===255)&&!(data[0]===137&&data[1]===80&&data[2]===78&&data[3]===71))throw Error();
  const image=await createImageBitmap(file);
  if(token!==version||image.width*image.height>40e6){image.close();throw Error()}
  art.close?.();art=image;mark(null);center();$('error').textContent='';
  $('name').textContent=file.name+' · '+art.width+' × '+art.height+' px';draw();
 }catch{if(token===version)$('error').textContent='Could not open that file. Choose a valid PNG or JPG within the limits. Previous preview retained.'}
};
$('demo').onclick=$('reset').onclick=()=>{art.close?.();demo()};
$('app').hidden=false;demo();
})();
