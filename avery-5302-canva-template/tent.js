(()=>{
const $=id=>document.getElementById(id),v=id=>$(id).value,put=(id,t)=>$(id).textContent=t;
const fields=['guest','group','mode','other','note'];
const entry=(guest='',group='',other='',note='')=>({guest,group,other,note,mode:other||note?'different':'same'});
let list=['Maya Chen','Jordan Lee','Sam Rivera','Taylor Reed'].map((n,i)=>entry(n,'Table 0'+(i+3))),idx=0,pending=null;
const ctx=document.createElement('canvas').getContext('2d');
function layout(row,side){
 const theme=v('design'),family=theme==='Wedding'?'Georgia,serif':'Arial,sans-serif';
 const alt=side&&row.mode==='different',empty=side&&row.mode==='blank';
 const text=[alt?row.other:row.guest,alt?row.note:row.group];
 if(empty)return [];
 return text.map((str,i)=>{
 const font=pt=>(i||theme==='Corporate'?'bold ':'')+pt+'px '+(i?'Arial,sans-serif':family);
 let pt=i?13:24;
 for(;pt>=10;pt--){ctx.font=font(pt);if(ctx.measureText(str).width<=234)break}
 return {str,pt,font:font(pt)}
 })
}
function error(r){
 if(!r.guest.trim())return 'Enter a guest name.';
 if(r.mode==='different'&&!r.other.trim()&&!r.note.trim())return 'Enter back text or choose Leave blank.';
 return [false,true].some(side=>layout(r,side).some(t=>t.pt<10))?'Shorten the name or table line.':''
}
function face(g,r,back){
 const lines=layout(r,back);if(!lines.length)return;
 g.save();g.beginPath();g.rect(0,0,252,144);g.clip();
 const accent=v('color'),theme=v('design');
 g.fillStyle=accent;g.strokeStyle=accent;
 if(theme==='Corporate'){g.fillRect(12,14,228,5);g.fillRect(12,128,228,1)}
 if(theme==='Wedding'){
 for(let n=0;n<2;n++){
 g.save();if(n){g.translate(252,144);g.rotate(Math.PI)}
 g.lineWidth=.7;g.beginPath();g.moveTo(93,23);g.lineTo(159,23);g.stroke();
 for(let i=-2;i<=2;i++){g.beginPath();g.ellipse(126+i*9,19,4.5,1.8,i*.35,0,Math.PI*2);g.fill()}g.restore()
 }}
 g.textAlign='center';g.textBaseline='middle';
 lines.forEach(({str,font,pt},i)=>{g.fillStyle=i?(theme==='Simple'?accent:'#43504e'):'#182f2e';g.font=pt>=10?font:'12px Arial';g.fillText(pt>=10?str:'Text too long',126,lines.every(t=>t.str.trim())?(i?93:60):72)});
 g.restore()
}
function flat(g,r,guide){
 if(r){g.save();g.translate(252,144);g.rotate(Math.PI);face(g,r,true);g.restore();g.save();g.translate(0,144);face(g,r,false);g.restore()}
 if(guide){g.save();g.lineWidth=.5;g.strokeStyle='#6c756f';g.strokeRect(0,0,252,288);g.setLineDash([4,3]);g.beginPath();g.moveTo(0,144);g.lineTo(252,144);g.stroke();g.restore()}
}
function render(c,mode,page,output=false){
 const full=mode==='sheet',w=full?612:252,h=full?792:mode==='flat'?288:144,k=output?300/72:full?1.5:3;
 c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);g.fillStyle='white';g.fillRect(0,0,w,h);
 if(full){for(let i=0;i<4;i++){
 g.save();g.translate(36+i%2*288,90+Math.floor(i/2)*324);
 flat(g,list[page*4+i],$('guides').checked);g.restore()
 }}else if(mode==='flat')flat(g,list[idx],true);else face(g,list[idx],mode==='back')
}
function refresh(){
 const r=list[idx];$('reverse').hidden=r.mode!=='different';
 $('pick').options[idx].textContent=(idx+1)+' · '+(r.guest||'New card');
 $('add').disabled=list.length>=200;$('remove').disabled=list.length===1;
 const page=Math.floor(idx/4),total=Math.ceil(list.length/4);
 put('count',list.length+' card'+(list.length===1?'':'s')+' · Sheet '+(page+1)+' of '+total+' · Position '+(idx%4+1));
 render($('card'),v('face'),page);
 const sizes=side=>layout(r,side).filter(t=>t.str.trim()).map(t=>t.pt+' pt').join(' / ')||'blank';
 put('fit',error(r)||'Front '+sizes(false)+' · Back '+sizes(true));
 const bad=list.findIndex(t=>error(t));$('save').disabled=bad>=0;
 $('single').disabled=list.slice(page*4,page*4+4).some(t=>error(t));
 put('msg',bad>=0?'Card '+(bad+1)+' — '+error(list[bad]):'')
}
function load(i){
 idx=i;$('pick').replaceChildren(...list.map((r,j)=>new Option((j+1)+' · '+(r.guest||'New card'),j)));$('pick').value=i;
 fields.forEach(k=>$(k).value=list[i][k]);refresh()
}
fields.forEach(k=>$(k).oninput=()=>{list[idx][k]=v(k);refresh()});
for(const id of ['face','guides','design','color'])$(id).oninput=refresh;
$('pick').onchange=()=>load(+v('pick'));
$('add').onclick=()=>{list.push(entry());load(list.length-1);$('guest').focus()};
$('remove').onclick=()=>{list.splice(idx,1);load(Math.min(idx,list.length-1))};
$('empty').onclick=()=>{if(confirm('Clear this list and start with one blank card?')){list=[entry()];load(0)}};
$('csv').onchange=async()=>{
 const f=$('csv').files[0];$('csv').value='';pending=null;$('replace').hidden=true;if(!f)return;
 $('csv').disabled=true;
 try{
 if(f.size>500000)throw Error('Choose a CSV under 500 KB.');
 const data=Papa.parse(await f.text(),{skipEmptyLines:'greedy',delimiter:','});
 if(data.errors.length||data.data.length<2||data.data.length>201)throw Error('Check CSV quotes and include 1–200 guests below the header.');
 const head=data.data.shift().map(k=>k.trim().toLowerCase()),keys=['name','table','backname','backtable'];
 if(!head.includes('name')||new Set(head).size!==head.length||head.some(h=>!keys.includes(h)))throw Error('Use Name and optional Table, BackName, BackTable columns only.');
 pending=data.data.map((row,i)=>{
 const vals=keys.map(k=>(row[head.indexOf(k)]||'').trim());
 if(row.length!==head.length||!vals[0]||vals.some((s,n)=>s.length>(n%2?50:80)||/[\r\n\uFFFD]/.test(s)))throw Error('Check record '+(i+1)+' for a missing name, extra comma, invalid character or long field.');
 return entry(...vals)
 });
 put('report',pending.length+' guests · '+Math.ceil(pending.length/4)+' sheets. Review names after importing.');$('replace').hidden=false
 }catch(e){put('report',e.message)}finally{$('csv').disabled=false}
};
$('replace').onclick=()=>{if(pending){list=pending;pending=null;$('replace').hidden=true;put('report','List imported.');load(0)}};
async function save(one){
 const page=Math.floor(idx/4);$('tc').inert=true;put('msg','Preparing PDF…');
 try{
 const doc=await PDFLib.PDFDocument.create();doc.setAuthor('Paper & Batch');
 for(let i=one?page:0;i<(one?page+1:Math.ceil(list.length/4));i++){
 const c=document.createElement('canvas');render(c,'sheet',i,true);
 const blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.97));
 const image=await doc.embedJpg(await blob.arrayBuffer());doc.addPage([612,792]).drawImage(image,{x:0,y:0,width:612,height:792});c.width=1
 }
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}));
 link.href=url;link.download='avery-5302-'+(one?'sheet-'+(page+1):list.length+'-cards')+'.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(url),60000);put('msg','')
 }catch{put('msg','Could not create the PDF. Try one sheet at a time.')}finally{$('tc').inert=false}
}
$('save').onclick=()=>save(false);$('single').onclick=()=>save(true);load(0)
})();
