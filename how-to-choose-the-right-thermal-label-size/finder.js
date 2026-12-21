(()=>{
'use strict';
const $=id=>document.getElementById(id);
const keys=['wide','high','low','max','printable','liner','fw','fh'];
const presets=[[[4,6]],[[100/25.4,150/25.4]],[[2,1],[2,2],[3,2]],[[3,2],[4,2],[4,3]]];
let metric=false,report='',selected=-1;
const fmt=n=>String(+n.toFixed(5));
const unit=()=>metric?'mm':'in';
const pretty=n=>fmt(n/(metric?1:25.4));
function update(){
 const job=$('job').selectedIndex;
 const custom=job===4;
 for(const k of ['fw','fh'])$(k).parentElement.hidden=!custom;
 const vals=keys.map(k=>$(k).valueAsNumber*(metric?1:25.4));
 const [W,H,low,max,print,liner,fw,fh]=vals;
 const invalid=vals.slice(0,custom?8:6).some((v,i)=>!Number.isFinite(v)||v>2540||v<(i===5?0:0.01));
 const error=invalid?'Enter positive measurements up to 100 in (2540 mm). Extra liner may be zero.':low>max?'Minimum media width exceeds the maximum.':'';
 $('error').textContent=error;$('error').hidden=!error;$('results').hidden=!!error;$('save').disabled=!!error;
 if(error)return;
 const le=(a,b)=>a<=b+.00001;
 const list=(custom?[[fw,fh]]:presets[job].map(pair=>pair.map(n=>n*25.4))).map(([w,h])=>{
 const media=w+liner,straight=le(w,W)&&le(h,H),turn=!straight&&$('turn').checked&&le(h,W)&&le(w,H);
 const issues=[];
 if(!straight&&!turn)issues.push('face exceeds the flat area');
 if(!le(low,media))issues.push('backing too narrow');
 if(!le(media,max))issues.push('backing too wide');
 const limited=!le(w,print);
 const rank=issues.length?2:limited?1:0;
 const status=['Fits entered limits','Check artwork width','Does not fit'][rank];
 const dims=pretty(w)+' × '+pretty(h)+' '+unit();
 return {w,h,turn,media,rank,status,dims,issues,limited};
 });
 const best=list.reduce((a,b)=>b.rank<a.rank?b:a);
 const item=list[selected]||best;
 const {w,h,turn,media,rank,status,dims,issues,limited}=item;
 const x=turn?h:w,y=turn?w:h;
 const surface=le(x,W)&&le(y,H);
 const details=['Media including liner: '+pretty(media)+' '+unit()+'.'];
 if(issues.length)details.push('Check: '+issues.join(' and ')+'.');
 if(surface)details.push((turn?'Turn 90° on the package.':'Place upright.')+' Total space left across and down: '+pretty(Math.max(0,W-x))+' × '+pretty(Math.max(0,H-y))+' '+unit()+'.');
 if(limited)details.push('The face is wider than the printhead limit. Verify the image and blank margins.');
 if(rank===2&&job<2)details.push('Keep the carrier format. Check another panel or printer.');
 if(!rank)details.push('Confirm artwork, sensing and roll fit before ordering.');
 $('state').textContent=status;$('state').style.color=rank?'#8a351c':'#214d39';
 $('pick').textContent=dims+'  /  '+(metric?fmt(w/25.4)+' × '+fmt(h/25.4)+' in':fmt(w)+' × '+fmt(h)+' mm');
 $('why').textContent=details.join(' ');
 const scale=Math.min(268/Math.max(W,x),176/Math.max(H,y));
 function rect(id,a,b){
 const r=$(id);
 for(const [k,v] of Object.entries({x:140-a*scale/2,y:94-b*scale/2,width:a*scale,height:b*scale}))r.setAttribute(k,v);
 }
 rect('surface',W,H);rect('label',x,y);$('label').setAttribute('stroke',surface?'#214d39':'#b3291b');
 const box=$('choices');box.replaceChildren();
 if(list.length>1)list.forEach((entry,i)=>{
 const btn=document.createElement('button');btn.type='button';btn.textContent=entry.dims+' · '+entry.status;
 btn.setAttribute('aria-pressed',String(item===entry));
 btn.onclick=()=>{selected=i;update();box.children[i].focus()};box.append(btn);
 });
 report=['Paper & Batch | '+$('job').value,'Flat area '+pretty(W)+' × '+pretty(H)+' '+unit(),'Media range '+pretty(low)+'–'+pretty(max)+' '+unit(),'Max print width '+pretty(print)+' '+unit(),'Extra liner '+pretty(liner)+' '+unit(),$('pick').textContent,status,...details,$('scope').textContent,location.origin+location.pathname].join('\n');
}
$('settings').onsubmit=e=>e.preventDefault();
$('settings').oninput=()=>{
 const next=$('unit').selectedIndex===1;
 if(metric!==next){
 for(const k of keys)if($(k).value)$(k).value=+($(k).valueAsNumber*(next?25.4:1/25.4)).toFixed(9);
 metric=next;
 }
 selected=-1;update();
};
$('reset').onclick=()=>{$('settings').reset();metric=false;selected=-1;update()};
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));a.download='thermal-label-size.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
update();
})();
