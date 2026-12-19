(()=>{
const $=id=>document.getElementById(id), val=id=>+$(id).value
const defaults={top:9,bottom:9,face:2.75,lidSize:2.25,wall:2.5,edge:.125,gap:.25}
const state={...defaults}
let unit=1,geometry
function populate(){
 for(const [key,n] of Object.entries(state))$(key).value=Number.isFinite(n)?+(n*unit).toFixed(6):''
}
function render(){
 const previous=$('mode').value,lid=previous==='lid',wrap=previous==='wrap',flat=previous==='flat'
 document.querySelectorAll('[data-for]').forEach(el=>el.hidden=!el.dataset.for.split(' ').includes(previous))
 $('edgeName').textContent=lid?'Inset from rim per side':flat?'Inset on each side':'Top and bottom inset (each)'
 const {top,bottom,face,lidSize,wall,edge,gap}=state
 const c=Math.min(top,bottom),diff=Math.abs(top-bottom)
 const w=lid?lidSize-2*edge:flat?face-2*edge:wrap?c-gap:c*val('share'),h=lid?w:wall-2*edge
 geometry=null
 $('pdf').disabled=true
 for(const id of ['stock','reason','metric','note'])$(id).textContent=''
 $('kind').textContent=lid?'Round lid · diameter':(wrap?'Wrap':flat?'Flat panel':'Front sticker')+' · width × height'
 const svg=$('proof').querySelector('svg')
 svg.style.visibility='hidden'
 if(!Number.isFinite(w+h)||edge<0||wrap&&gap<0||w<.01||h<.01||Math.max(w,h)>1000){
 $('answer').textContent='Check measurements'
 $('reason').textContent='Use positive dimensions. Insets and gaps can be zero. Check that each finished side is between 0.01 and 1,000 inches.'
 return
 }
 const tapered=!flat&&!lid&&diff>1e-8
 const delta=+(diff*unit).toFixed(4)
 const warning='The readings differ by '+(delta||'less than 0.0001')+(unit===1?' in':' mm')+'. '
 if(wrap&&tapered){
 $('answer').textContent='Check for taper'
 $('reason').textContent=warning+'Remeasure both edges. If the difference remains, choose a narrow front sticker or a lid. A rectangular wrap may wrinkle.'
 return
 }

 svg.style.visibility='visible'
 const dims=(factor,suffix,precision=2)=>{
 const f=n=>+(n*factor).toFixed(precision)
 return (lid?'Ø '+f(w):f(w)+' × '+f(h))+' '+suffix
 }
 $('answer').textContent=unit===1?dims(1,'in'):dims(25.4,'mm')
 $('metric').textContent=(unit===1?dims(25.4,'mm'):dims(1,'in'))+' · '+Math.round(w*300)+' × '+Math.round(h*300)+' px at 300 ppi'
 const scale=Math.min(312/w,148/h),a=w*scale,b=h*scale
 for(const id of ['paper','line']){
 const pad=id==='paper'?0:Math.min(5,a/8,b/8)
 Object.entries({x:170-a/2+pad,y:85-b/2+pad,width:a-2*pad,height:b-2*pad,rx:lid?a/2:0}).forEach(([k,v])=>$(id).setAttribute(k,v))
 }
 $('art').setAttribute('transform','translate(170 85) scale('+Math.min(a/164,b/130)+')')

 $('reason').textContent=lid?'Flat diameter minus two rim insets.':flat?'Insets deducted on all four sides.':tapered?warning+'Using the smaller reading. Try ¼ coverage and test on paper.':wrap?'Equal readings. One seam gap deducted.':'Equal readings. Test the selected coverage on paper.'
 const match=(lid?[[2.5,2.5,5294],[2,2,22807]]:[[4,2,5163],[2,2,22806]]).find(([x,y])=>x<=w+1e-9&&y<=h+1e-9)
 if(!wrap&&!tapered&&match){
 const [x,y,num]=match
 const link=document.createElement('a')
 link.href='/avery-'+(num===5163?'5163-8163':num)+'-canva-template/'
 link.textContent='Avery '+num+' ('+x+(lid?' in round':' × '+y+' in')+')'
 $('stock').append('Fits within this area: ',link,'. Check stock compatibility.')
 }else $('stock').textContent='Cut a paper sample to size.'
 if(!(w<=7.5&&h<=9||w<=10&&h<=6.5)){
 $('note').textContent='Too large for this US Letter proof. Mark these dimensions on a longer paper strip.'
 return
 }
 geometry={w,h,lid}
 $('note').textContent='Blank outline · US Letter · print at 100%'
 $('pdf').disabled=false
}
$('calculator').addEventListener('input',e=>{
 const {id,value}=e.target
 if(e.target.matches('input'))state[id]=value===''?NaN:+value/unit
 if(id==='unit'){unit=val('unit');populate()}
 render()
})
$('reset').onclick=()=>{
 document.querySelectorAll('#calculator select').forEach(el=>el.selectedIndex=el.id==='share'?1:0)
 Object.assign(state,defaults)
 unit=1;populate();render()
}

$('pdf').onclick=async()=>{
 if(!geometry)return
 const {w,h,lid}=geometry
 try{
 const doc=await window.PBCode.PDFDocument.create(),page=doc.addPage(w>7.5?[792,612]:[612,792])
 const x=page.getWidth()/2,y=page.getHeight()/2+24
 if(lid)page.drawCircle({x,y,size:w*36,borderWidth:.6,borderColor:{type:'RGB',red:0,green:0,blue:0}})
 else page.drawRectangle({x:x-w*36,y:y-h*36,width:w*72,height:h*72,borderWidth:.6,borderColor:{type:'RGB',red:0,green:0,blue:0}})
 page.drawLine({start:{x:36,y:49},end:{x:108,y:49},thickness:1})
 page.drawText('1 inch   |   Print at 100%   |   Paper & Batch   |   '+(lid?'Diameter '+w.toFixed(3):w.toFixed(3)+' x '+h.toFixed(3))+' in',{x:120,y:46,size:10})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
 a.download='jar-fit-test.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{$('note').textContent='Could not build the PDF. Reload and try again.'}
}
render()
})()
