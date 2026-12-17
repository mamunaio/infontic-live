(()=>{
const el=id=>document.getElementById(id);
const fields=['x','y','xx','yy'].map(el),same=el('same'),unit=el('unit'),template=el('template');
const current=[...el('settings').querySelectorAll('input')];
let factor=1;
function sheet(id,cols,rows,x,y,dx,dy){
 const w=308/cols,h=408/rows,scale=Math.min(w,h)*0.34;
 let html='';
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
 const cx=16+(c+.5)*w,cy=16+(r+.5)*h;
 const mx=x+c*dx,my=y+r*dy;
 html+='<rect x="'+(cx-w/2+2)+'" y="'+(cy-h/2+1)+'" width="'+(w-4)+'" height="'+(h-2)+'" rx="4" fill="#f6f7f1" stroke="#98ab9e"/>';
 html+='<path d="M'+(cx-7)+' '+cy+'h14M'+cx+' '+(cy-7)+'v14" stroke="#60796b" stroke-width="2"/>';
 html+='<circle cx="'+(cx+scale*Math.tanh(mx/2))+'" cy="'+(cy+scale*Math.tanh(my/2))+'" r="4" fill="'+(Math.abs(mx)+Math.abs(my)>1e-8?'#bc491c':'#126046')+'"/>';
 }
 el(id).innerHTML=html;
}
function render(){
 const [cols,rows]=template.selectedOptions[0].dataset.grid.split(',').map(Number);
 el('gridSize').textContent=cols+' columns × '+rows+' rows · '+cols*rows+' labels per sheet · '+unit.value;
 el('ends').hidden=same.checked;
 const valid=fields.slice(0,same.checked?2:4).every(f=>Number.isFinite(f.valueAsNumber)&&Math.abs(f.valueAsNumber*factor)<=25.400001);
 el('limits').hidden=!valid||!current.some(f=>f.value!=='');
 el('sheets').hidden=el('changes').hidden=!valid;
 if(!valid){el('message').textContent='Fill in each visible measurement within ±'+(factor===1?'25.4 mm':'1 inch')+'. For larger errors, check the template and paper size.';return}
 const [x,y,u,v]=fields.map(f=>f.valueAsNumber*factor);
 const dx=same.checked?0:(u-x)/(cols-1),dy=same.checked?0:(v-y)/(rows-1);
 const drift=Math.abs(dx)+Math.abs(dy)>1e-8;
 el('message').textContent=drift?'Drift detected. Check scaling and feed first. These are estimated changes to your current settings.':x||y?'Uniform shift. Adjust the margins only.':'Centered marks. No adjustment needed.';
 const format=n=>{const val=Math.abs(n/factor),step=factor===1?.001:.0001;return val<step?'under '+step:String(+val.toFixed(factor===1?3:4))};
 const size={'3,10':[2.625,1],'2,10':[4,1],'2,7':[4,4/3],'2,5':[4,2],'2,3':[4,10/3],'4,20':[1.75,.5],'4,15':[1.75,2/3],'2,4':[3.375,7/3],'3,4':[2,2]}[[cols,rows].join(',')].map(v=>v*25.4);
 const deltas=[-x,-y,-dx,-dy], proposed=current.map((input,i)=>input.valueAsNumber*factor+deltas[i]);
 el('changes').innerHTML=['Side margin','Top margin','Horizontal pitch','Vertical pitch'].map((label,i)=>{
 const n=deltas[i];
 const action=Math.abs(n)<1e-8?'Keep unchanged':(n>0?'Increase':'Decrease')+' by '+format(n)+' '+unit.value;
 const input=current[i],old=input.valueAsNumber*factor,updated=old+n;
 const minimum=i<2?0:1e-8, maximum=(i%2?11:8.5)*25.4;
 let target='';
 if(input.validity.badInput)target='Check input';
 else if(input.value!==''){
   if(old<minimum||old>maximum+1e-6)target='Check original value';
   else if(updated<minimum-1e-9||updated>maximum+1e-6)target='Outside page limits. Recheck measurements.';
   else if(i>=2&&updated<size[i-2]-.005)target='Pitch smaller than label. Check scale and feed.';
   else if((proposed[i%2]||0)+(i%2?rows-1:cols-1)*(Number.isFinite(proposed[2+i%2])?proposed[2+i%2]:size[i%2])+size[i%2]>maximum+.01)target='Grid exceeds Letter paper. Recheck values.';
   else target='New value · '+(updated<1e-9?'0':format(updated))+' '+unit.value;
 }
 return '<div><span>'+label+'</span><strong>'+action+'</strong>'+(target?'<em>'+target+'</em>':'')+'</div>';
 }).join('');
 sheet('before',cols,rows,x,y,dx,dy);sheet('after',cols,rows,0,0,0,0);
}
function setValues(values){fields.forEach((f,i)=>f.value=+(values[i]/factor).toFixed(8));render()}
unit.onchange=()=>{
 const next=unit.value==='mm'?1:25.4;
 [...fields,...current].forEach(f=>{if(Number.isFinite(f.valueAsNumber))f.value=+(f.valueAsNumber*factor/next).toFixed(8)});
 factor=next;render();
};
fields.forEach(f=>f.oninput=render);
current.forEach(f=>f.oninput=render);
template.onchange=()=>{current.forEach(f=>f.value='');render()};
same.onchange=()=>{if(!same.checked){fields[2].value=fields[0].value;fields[3].value=fields[1].value}render()};
el('shift').onclick=()=>{same.checked=true;setValues([1.5,-1,0,0])};
el('drift').onclick=()=>{same.checked=false;setValues([0,0,0,-1.8])};
el('reset').onclick=()=>{same.checked=true;setValues([0,0,0,0])};
render();
})();
