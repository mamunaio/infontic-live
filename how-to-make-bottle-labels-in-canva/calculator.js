(()=>{
const $=id=>document.getElementById(id)
const defaults={size:8.5,wall:3,seam:.25,edge:.125}
const state={...defaults}
let unit=1,geometry
const diameter=()=>$('method').value==='diameter'
function populate(){
 for(const [key,n] of Object.entries(state))$(key).value=Number.isFinite(n)?+(n*unit/(key==='size'&&diameter()?Math.PI:1)).toFixed(7):''
}
function render(){
 const mode=$('mode').value,over=mode==='over',meet=mode==='meet'
 $('measure').textContent=diameter()?'Outside diameter':'Distance around'
 $('seamField').hidden=meet
 $('seamName').textContent=over?'Overlap width':'Gap width'
 const {size,wall,edge,seam}=state,w=meet?size:size+(over?seam:-seam),h=wall-2*edge
 const svg=$('proof').querySelector('svg')
 geometry=null
 $('pdf').disabled=true
 for(const id of ['stock','reason','metric','note'])$(id).textContent=''
 if(!Number.isFinite(w+h)||!(size>0)||edge<0||!meet&&(!(seam>=0)||seam>=size)||w<.01||h<.01||Math.max(w,h)>1000){
 svg.style.visibility='hidden'
 $('answer').textContent='Check measurements'
 $('reason').textContent='Use a positive band height and circumference. Leave room after both insets. Gap or overlap must be zero or more and smaller than the circumference. Finished dimensions must be 0.01–1,000 inches.'
 return
 }
 svg.style.visibility='visible'
 const f=(n,u=unit)=>+(n*u).toFixed(4)+(u===1?' in':' mm')
 const dims=u=> +(w*u).toFixed(4)+' × '+f(h,u)
 $('answer').textContent=dims(unit)
 $('metric').textContent=dims(unit===1?25.4:1)+' · '+Math.round(w*300)+' × '+Math.round(h*300)+' px at 300 ppi'
 const scale=Math.min(312/w,148/h),a=w*scale,b=h*scale
 function attr(id,props){for(const [key,value] of Object.entries(props))$(id).setAttribute(key,value)}
 const r={x:170-a/2,y:85-b/2,width:a,height:b}
 attr('paper',r);attr('hiddenEnd',{...r,width:over?seam*scale:0})
 attr('axis',{x1:170,x2:170,y1:r.y-6,y2:r.y+b+6})
 attr('art',{transform:'translate(170 85) scale('+Math.min((over?size-seam:w)*scale/174,b/125)+')'})
 $('reason').textContent='Circumference '+f(size)+(meet?' (edges meet)':(over?' + ':' − ')+f(seam))+' = '+f(w)+' wide. Front center at '+f(w/2)+' from the left.'
 $('stock').textContent=over?'Apply left edge first. The right end covers '+f(seam)+' on the left.':'Center the dashed guide on the front of your bottle.'
 if(!(w<=7.5&&h<=9||w<=10&&h<=6.5)){
 $('note').textContent='Too large for the US Letter proof. Mark these dimensions on longer paper.'
 return
 }
 geometry={w,h}
 $('note').textContent='US Letter · blank outline with center marks · print at 100%'
 $('pdf').disabled=false
}
$('calculator').addEventListener('input',e=>{
 const {id,value}=e.target
 if(e.target.matches('input'))state[id]=value===''?NaN:+value/unit*(id==='size'&&diameter()?Math.PI:1)
 if(id==='unit'||id==='method'){unit=+$('unit').value;populate()}
 render()
})
$('reset').onclick=()=>{
 document.querySelectorAll('#calculator select').forEach(el=>el.selectedIndex=0)
 Object.assign(state,defaults)
 unit=1;populate();render()
}

$('pdf').onclick=async()=>{
 if(!geometry)return
 const {w,h}=geometry
 try{
 const doc=await window.PBCode.PDFDocument.create(),page=doc.addPage(w>7.5?[792,612]:[612,792])
 const x=page.getWidth()/2,y=page.getHeight()/2+24
 for(const sign of [-1,1])page.drawLine({start:{x,y:y+sign*h*36},end:{x,y:y+sign*(h*36-Math.min(7,h*12))},thickness:.6})
 page.drawRectangle({x:x-w*36,y:y-h*36,width:w*72,height:h*72,borderWidth:.6,borderColor:{type:'RGB',red:0,green:0,blue:0}})
 page.drawLine({start:{x:36,y:49},end:{x:108,y:49},thickness:1})
 page.drawText('1 inch   |   Print at 100%   |   Paper & Batch   |   '+w.toFixed(4)+' x '+h.toFixed(4)+' in',{x:120,y:46,size:10})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
 a.download='bottle-fit-test.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{$('note').textContent='Could not build the PDF. Reload and try again.'}
}
render()
})()
