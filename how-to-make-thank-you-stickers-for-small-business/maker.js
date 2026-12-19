(()=>{
const $=id=>document.getElementById(id),value=id=>$(id).value.trim()
const art=$('art'),c=art.getContext('2d'),sheet=$('sheet').getContext('2d')
let logo=null,version=0,issue='',job=null
function path(g,x,y,size,round){
 g.beginPath()
 if(round)g.arc(x+size/2,y+size/2,size/2,0,Math.PI*2)
 else g.rect(x,y,size,size)
}
function render(){
 const round=value('shape')==='round',style=value('style'),color=value('color')
 const qty=+value('qty'),start=+value('start')-1
 const valid=Number.isInteger(qty)&&qty>=1&&qty<=120&&Number.isInteger(start)&&start>=0&&start<12
 c.clearRect(0,0,600,600)
 c.save()
 path(c,0,0,600,round);c.clip()
 c.fillStyle='#fff';c.fillRect(0,0,600,600)
 c.fillStyle=c.strokeStyle=color
 path(c,36,36,528,round);c.lineWidth=style==='Minimal'?3:7;c.stroke()
 if(style==='Heart'){
 path(c,50,50,500,round);c.lineWidth=2;c.stroke()
 }
 if(logo){
 const k=Math.min(172/logo.width,92/logo.height)
 c.drawImage(logo,300-logo.width*k/2,142-logo.height*k/2,logo.width*k,logo.height*k)
 }else if(style==='Heart'){
 c.beginPath();c.moveTo(300,182);c.bezierCurveTo(215,127,279,86,300,122);c.bezierCurveTo(321,86,385,127,300,182);c.fill()
 for(const x of [231,369]){c.beginPath();c.arc(x,142,5,0,Math.PI*2);c.fill()}
 }else if(style==='Sunburst'){
 c.save();c.translate(300,143)
 for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.fillRect(-2,31,4,14)}
 c.beginPath();c.arc(0,0,22,0,2*Math.PI);c.fill();c.restore()
 }else c.fillRect(244,145,112,4)
 c.fillRect(259,368,82,4)
 c.fillStyle='#29231f';c.textAlign='center';c.textBaseline='middle'
 let error=issue||(!value('message')?'Enter a main message.':'')
 for(const [id,y,max,width,label] of [['message',251,91,403,'main message'],['note',325,39,430,'short note'],['brand',415,35,342,'shop name'],['handle',462,29,259,'website or handle']]){
 const str=value(id)
 if(!str)continue
 const font=px=>id==='message'&&style!=='Minimal'?'italic bold '+px+'px Georgia,serif':(id==='note'||id==='handle'?'normal ':'bold ')+px+'px Arial,sans-serif'
 c.font=font(max)
 const m=c.measureText(str),limit=round?width:456
 const size=max*Math.min(1,limit/Math.max(m.width,2*m.actualBoundingBoxLeft,2*m.actualBoundingBoxRight))
 if(size<25&&!error)error='Shorten the '+label+' to keep it readable.'
 c.font=font(size);c.fillText(str,300,y)
 }
 c.restore()
 sheet.fillStyle='white';sheet.fillRect(0,0,306,396)
 for(let i=0;i<12;i++){
 const x=(45+i%3*189)/2,y=(45+Math.floor(i/3)*186)/2
 path(sheet,x,y,72,round);sheet.strokeStyle='#bbc0bb';sheet.lineWidth=1.5;sheet.stroke()
 if(valid&&i>=start&&i<start+qty)sheet.drawImage(art,x,y,72,72)
 }
 $('count').textContent=valid?Math.min(12-start,qty)+' here · Total sheets: '+Math.ceil((start+qty)/12):'Check quantity and start.'
 $('clear').disabled=!issue&&!logo
 $('png').disabled=!!error
 $('reason').textContent=error||(!valid?'Enter whole numbers for copies (1–120) and start position (1–12).':'')
 job=valid&&!error?{qty,start}:null
 $('pdf').disabled=!job
}
function clear(){
 version++;logo=null;issue='';$('logo').value='';render()
}
$('clear').onclick=clear
$('reset').onclick=()=>{
 document.querySelectorAll('#maker input').forEach(el=>el.value=el.defaultValue)
 document.querySelectorAll('#maker select').forEach(el=>el.selectedIndex=0)
 clear()
}
$('maker').addEventListener('input',e=>{if(e.target.id!=='logo')render()})
$('logo').onchange=async()=>{
 const file=$('logo').files[0],token=++version
 logo=null
 if(!file)return clear()
 issue='Loading logo…';render()
 try{
 if(!['image/png','image/jpeg'].includes(file.type)||file.size>5000000)throw Error()
 const pic=await createImageBitmap(file)
 if(token!==version){pic.close();return}
 logo=pic;issue=''
 }catch{if(token!==version)return;issue='Remove the logo or choose a valid PNG or JPEG up to 5 MB.'}
 render()
}
function save(blob,ext){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='thank-you-stickers.'+ext;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('png').onclick=()=>art.toBlob(blob=>blob?save(blob,'png'):$('reason').textContent='PNG export failed.')
$('pdf').onclick=async()=>{
 if(!job)return
 const {qty,start}=job
 try{
 const png=art.toDataURL()
 const doc=await window.PBCode.PDFDocument.create(),image=await doc.embedPng(png)
 let page
 for(let i=0;i<qty;i++){
 const n=(i+start)%12
 if(!n||!page)page=doc.addPage([612,792])
 page.drawImage(image,{x:45+n%3*189,y:603-Math.floor(n/3)*186,width:144,height:144})
 }
 save(new Blob([await doc.save()],{type:'application/pdf'}),'pdf')
 }catch{$('reason').textContent='PDF export failed. Reload or use the PNG.'}
}
render()
})()
