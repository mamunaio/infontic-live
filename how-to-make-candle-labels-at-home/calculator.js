(()=>{
const $=id=>document.getElementById(id), val=id=>+$(id).value
let unit=1,previous='front',geometry
const initial={jar:3,lid:2.75,wall:2.5,edge:.125,rim:.125,gap:.25,upper:NaN,lower:NaN}
const state={...initial}
function keyFor(id){
 if(id==='size')return previous==='lid'?'lid':'jar'
 return id==='edge'&&previous==='lid'?'rim':id
}
const modes=['front','wrap','lid']
const cards=modes.map(mode=>{
 const b=document.createElement('button')
 b.onclick=()=>{previous=mode;$('mode').value=mode;populate();render()}
 $('comparison').append(b)
 return b
})
function compare(){
 const {jar,wall,edge,rim,lid,gap,upper,lower}=state
 const around=jar*Math.PI,height=wall-2*edge,width=around-gap,diam=lid-2*rim
 const fmt=x=>+(x*unit).toFixed(2)+(unit===1?' in':' mm')
 const pairs=[[around*val('share'),height,edge],[width,height,Math.min(edge,gap)],[diam,diam,rim]]
 pairs.forEach(([w,h,pad],i)=>{
  const ok=pad>=0&&w>=.01&&h>=.01&&Math.max(w,h)<=1000
  const label=i===2?'Ø '+fmt(w):+(w*unit).toFixed(2)+' × '+fmt(h)
  cards[i].textContent=['Front','Wrap','Lid'][i]+'\n'+(ok?label:'Check size')
  cards[i].setAttribute('aria-pressed',String(previous===modes[i]))
 })
 const taper=$('taper')
 taper.textContent=''
 if(Number.isNaN(upper)&&Number.isNaN(lower))return
 if(!(upper>0&&lower>0)){taper.textContent='Enter both positive circumferences to compare the edges.';return}
 const seam=n=>Math.abs(n-width)<1e-7?'edges meet':fmt(Math.abs(n-width))+(n<width?' overlap':' gap')
 taper.textContent='Difference: '+fmt(Math.abs(upper-lower))+'. '+
  (width>0&&gap>=0?'Wrap estimate — top: '+seam(upper)+', bottom: '+seam(lower)+'. ':'Check the wrap width and seam gap. ')+
  (Math.abs(upper-lower)>1e-7?'Recheck for taper before cutting. Try a front panel if the paper wrinkles.':'Equal readings. Check the middle for a bulge too.')
}

function populate(){
 for(const key of ['wall','edge','gap','size','upper','lower','lid','rim']){
 let n=state[keyFor(key)]
 if(key==='size'&&previous!=='lid'&&$('method').value==='circ')n*=Math.PI
 $(key).value=Number.isFinite(n)?+((n*unit).toFixed(6)):''
 }
}
function render(){
 const lid=previous==='lid',wrap=previous==='wrap',circ=$('method').value==='circ'
 document.querySelectorAll('[data-for]').forEach(el=>el.hidden=!el.dataset.for.split(' ').includes(previous))
 $('sizeName').textContent=lid?'Flat lid diameter':circ?'Circumference':'Outside diameter'
 $('edgeName').textContent=lid?'Inset from rim per side':'Clearance at top and bottom (each)'
 compare()
 const edge=lid?state.rim:state.edge
 const {jar,wall,gap}=state,c=jar*Math.PI,w=lid?state.lid-2*edge:wrap?c-gap:c*val('share'),h=lid?w:wall-2*edge
 geometry=null
 $('pdf').disabled=true
 for(const id of ['stock','reason','metric','note'])$(id).textContent=''
 $('kind').textContent=lid?'Round lid · diameter':wrap?'Flat wrap · width × height':'Front panel · width × height'
 const svg=$('proof').querySelector('svg')
 svg.style.visibility='hidden'
 if(!Number.isFinite(w+h)||edge<0||wrap&&gap<0||w<.01||h<.01||Math.max(w,h)>1000){
 $('answer').textContent='Check measurements'
 $('reason').textContent='Enter positive dimensions. Leave at least 0.01 inch of label after subtracting the clearances and gap. Use zero for no gap or inset. Maximum dimension is 1,000 inches.'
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
 $('art').setAttribute('transform','translate(170 85) scale('+Math.min(a/156,b/116)+')')
 $('reason').textContent=lid?'Flat diameter minus two rim insets.':('Around jar: '+ +(c*unit).toFixed(3)+(unit===1?' in':' mm')+(wrap?'. One seam gap deducted.':'. Coverage is a starting point.'))
 const match=(lid?[[2.5,2.5,5294],[2,2,22807]]:[[4,2,5163],[2,2,22806]]).find(([x,y])=>x<=w+1e-9&&y<=h+1e-9)
 if(!wrap&&match){
 const [x,y,num]=match
 const link=document.createElement('a')
 link.href='/avery-'+(num===5163?'5163-8163':num)+'-canva-template/'
 link.textContent='Avery '+num+' ('+x+(lid?' in round':' × '+y+' in')+')'
 $('stock').append('Fits within this area: ',link,'. Check stock compatibility.')
 }else $('stock').textContent='Use full-sheet stock cut to size.'
 const sheet=$('format').value
 const [pw,ph]=sheet==='A4'?[210/25.4,297/25.4]:[8.5,11]
 const fits=(x,y)=>w<=x-1+1e-8&&h<=y-2+1e-8
 const landscape=!fits(pw,ph)
 if(landscape&&!fits(ph,pw)){
 $('note').textContent='Too large for this '+sheet+' proof. Try a different paper size or mark a longer strip by hand.'
 return
 }
 geometry={w,h,lid,pageSize:(landscape?[ph,pw]:[pw,ph]).map(n=>n*72)}
 $('note').textContent='Blank outline · '+sheet+(landscape?' landscape':' portrait')+' · print at 100%'
 $('pdf').disabled=false
}
$('calculator').addEventListener('input',e=>{
 const {id,value}=e.target
 if(e.target.matches('input')){
 let n=value===''?NaN:+value/unit
 if(id==='size'&&previous!=='lid'&&$('method').value==='circ')n/=Math.PI
 state[keyFor(id)]=n
 }else{
 unit=val('unit');previous=$('mode').value;populate()
 }
 render()
})
$('reset').onclick=()=>{
 document.querySelectorAll('#calculator select').forEach(el=>el.selectedIndex=el.id==='share'?1:0)
 Object.assign(state,initial)
 previous='front';unit=1;populate();render()
}
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{
 const example=b.dataset.example
 const sheet=$('format').selectedIndex
 $('reset').click()
 $('format').selectedIndex=sheet
 if(example==='tin')Object.assign(state,{jar:3.5,wall:1.5,lid:NaN})
 if(example==='metric'){
  unit=25.4;$('unit').value='25.4';$('method').value='circ'
  Object.assign(state,{jar:220/unit/Math.PI,wall:55/unit,edge:3/unit,gap:6/unit,lid:NaN,rim:3/unit})
  previous='wrap'
 }
 if(example==='lid')previous='lid'
 $('mode').value=previous;populate();render()
})
$('pdf').onclick=async()=>{
 if(!geometry)return
 const {w,h,lid,pageSize}=geometry
 try{
 const doc=await window.PBCode.PDFDocument.create(),page=doc.addPage(pageSize)
 const x=page.getWidth()/2,y=page.getHeight()/2+24
 if(lid)page.drawCircle({x,y,size:w*36,borderWidth:.6,borderColor:{type:'RGB',red:0,green:0,blue:0}})
 else page.drawRectangle({x:x-w*36,y:y-h*36,width:w*72,height:h*72,borderWidth:.6,borderColor:{type:'RGB',red:0,green:0,blue:0}})
 page.drawLine({start:{x:36,y:49},end:{x:108,y:49},thickness:1})
 page.drawText('1 inch   |   Print at 100%   |   Paper & Batch   |   '+(lid?'Diameter '+w.toFixed(3):w.toFixed(3)+' x '+h.toFixed(3))+' in',{x:120,y:46,size:10})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([await doc.save()],{type:'application/pdf'}))
 a.download='candle-fit-test.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{$('note').textContent='Could not build the PDF. Reload and try again.'}
}
render()
})()
