(()=>{
const $=id=>document.getElementById(id), text=id=>$(id).value.trim()
const defaults={width:3,height:1.75,depth:1,overlap:.375},data={...defaults}
let unit=1,job
const art=$('art'),detail=$('detail'),ctx=art.getContext('2d')
function layout(w,h){
 return [[612,792],[792,612]].map(([W,H])=>{
 const cols=Math.floor((W-60+9)/(w+9)),rows=Math.floor((H-60+9)/(h+9))
 return {W,H,cols,rows,count:cols*rows}
 }).sort((a,b)=>b.count-a.count)[0]
}
function render(){
 const band=$('mode').value==='band',style=text('style'),ink=text('color'),qty=Number(text('qty'))
 const {width:f,height:h,depth:d,overlap:o}=data,w=band?2*(f+d)+o:f
 const fmt=v=>+(v*unit).toFixed(4),suffix=unit===1?' in':' mm'
 document.querySelectorAll('.band').forEach(el=>el.hidden=!band)
 $('widthName').textContent=band?'Bar face width':'Sticker width'
 $('flat').hidden=$('strip').hidden=!band
 $('note').textContent=''
 $('reason').textContent=''
 $('metric').textContent=''
 $('pdf').disabled=$('png').disabled=true
 job=null
 function fail(message){
 $('answer').textContent='Check design'
 $('reason').textContent=message
 $('crop').hidden=$('strip').hidden=$('flat').hidden=true
 }
 if(!(f>=1.75&&f<=6&&h>=1.25&&h<=5))return fail('Use a width of '+fmt(1.75)+'–'+fmt(6)+suffix+' and a height of '+fmt(1.25)+'–'+fmt(5)+suffix+'.')
 if(band&&!(d>0&&d<=3&&o>=0&&o<f))return fail('Thickness must be above zero and up to '+fmt(3)+suffix+'. Use a nonnegative overlap shorter than the face width.')
 if(!text('name'))return fail('Enter a soap name.')
 $('crop').hidden=false
 const W=art.width=Math.round(w*300),H=art.height=Math.round(h*300),F=Math.round(f*300),X=(W-F)/2
 const modern=style==='Modern',bot=style==='Botanical'
 ctx.fillStyle=modern?'#ffffff':'#fff9ea';ctx.fillRect(0,0,W,H)
 ctx.fillStyle=ink;ctx.strokeStyle=ink
 const bar=modern?H*.11:Math.min(H*.045,26)
 ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar)
 if(bot){
  function sprig(x,y,s,angle){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(s,s)
   ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,25);ctx.lineTo(0,-19);ctx.stroke()
   for(const [a,b,r] of [[-11,7,-.9],[11,2,.9],[0,-21,0]]){
    ctx.beginPath();ctx.ellipse(a,b,6,15,r,0,Math.PI*2);ctx.fill()
   }
   ctx.restore()
  }
  sprig(W/2,H*.145,H/540,0)
  ctx.globalAlpha=.26
  for(let i=70;i<X-35;i+=112)for(let j=80;j<H-45;j+=115){
   sprig(i,j,1.1,-.5);sprig(W-i,j,1.1,.5)
  }
  ctx.globalAlpha=1
 }else if(!modern){
  ctx.lineWidth=3;ctx.strokeRect(X+21,bar+15,F-42,H-2*bar-30)
  ctx.lineWidth=1.5;ctx.strokeRect(X+30,bar+24,F-60,H-2*bar-48)
 }
 ctx.fillStyle='#232b25';ctx.textBaseline='middle';ctx.textAlign='center'
 const setFont=(px,main)=>ctx.font=(main&&!modern?'normal '+px+'px Georgia,serif':'bold '+px+'px Arial,sans-serif')
 let small=false
 for(const [id,y,ratio] of [['brand',bot?.275:.24,.075],['name',.465,.19],['scent',.65,.085],['weight',.79,.074]]){
  const str=text(id),main=id==='name'
  if(!str)continue
  let px=Math.min(ratio*H,F*(main?.17:.068))
  setFont(px,main)
  px*=Math.min(1,F*.82/ctx.measureText(str).width)
  if(px<25)small=true
  setFont(px,main);ctx.fillText(str,W/2,y*H)
 }
 detail.width=F;detail.height=H
 detail.getContext('2d').drawImage(art,X,0,F,H,0,0,F,H)
 $('strip').querySelectorAll('i').forEach(el=>el.remove())
 if(band)for(const pos of [X-d*300,X,W-X,W-X+d*300]){
 const line=document.createElement('i');line.style.left=(pos/W*100)+'%';$('strip').append(line)
 }
 $('answer').textContent=fmt(w)+' × '+fmt(h)+suffix
 $('metric').textContent=W+' × '+H+' px · 300 pixels per inch'
 if(small){$('reason').textContent='Text is too small for this layout. Shorten a line or increase the face size before downloading.';return}
 $('png').disabled=false
 const grid=layout(w*72,h*72)
 if(!Number.isInteger(qty)||qty<1||qty>100){$('reason').textContent='Enter 1 to 100 whole copies for the PDF.';return}
 if(!grid.count){$('reason').textContent='This design exceeds the US Letter print area. Use the PNG with larger paper.';return}
 job={w:w*72,h:h*72,grid,qty}
 $('pdf').disabled=false
 $('reason').textContent=grid.count+' per US Letter sheet · Sheets needed: '+Math.ceil(qty/grid.count)+'. Print at 100%.'
}
$('designer').addEventListener('input',e=>{
 const id=e.target.id
 if(Object.hasOwn(data,id))data[id]=text(id)===''?NaN:+text(id)/unit
 if(id==='unit'){
 unit=+text(id)
 for(const [k,v] of Object.entries(data))$(k).value=Number.isFinite(v)?+(v*unit).toFixed(6):''
 }
 render()
})
$('reset').onclick=()=>{
 document.querySelectorAll('#designer input').forEach(el=>el.value=el.defaultValue)
 document.querySelectorAll('#designer select').forEach(el=>el.selectedIndex=0)
 unit=1;Object.assign(data,defaults);render()
}
function save(blob,ext){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='soap-label.'+ext;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('png').onclick=()=>art.toBlob(blob=>blob?save(blob,'png'):$('note').textContent='Could not export this PNG.')
$('pdf').onclick=async()=>{
 if(!job)return
 const {w,h,grid:{W,H,cols,rows,count},qty}=job
 try{
 const png=art.toDataURL()
 const doc=await window.PBCode.PDFDocument.create(),image=await doc.embedPng(png)
 let page
 for(let i=0;i<qty;i++){
 const n=i%count
 if(!n)page=doc.addPage([W,H])
 const x=(W-cols*w-(cols-1)*9)/2+n%cols*(w+9)
 const y=(H+rows*h+(rows-1)*9)/2-h-Math.floor(n/cols)*(h+9)
 page.drawImage(image,{x,y,width:w,height:h})
 for(const a of [-1,1])for(const b of [-1,1]){
 const u=a===1?x+w:x,v=b===1?y+h:y
 for(const [dx,dy] of [[a,0],[0,b]])page.drawLine({start:{x:u+dx,y:v+dy},end:{x:u+4*dx,y:v+4*dy},thickness:.45})
 }
 }
 save(new Blob([await doc.save()],{type:'application/pdf'}),'pdf')
 }catch{$('note').textContent='PDF export failed. Reload or use the PNG.'}
}
render()
})()
