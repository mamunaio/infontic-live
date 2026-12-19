(()=>{
const $=id=>document.getElementById(id)
const names=['Direct thermal','Inkjet','Laser']
const fields=[
 ['purchase','Printer purchase',[150,0,220]],
 ['media','Media per label',[.04,.08,.08]],
 ['supply','Ink / toner per label',[0,.05,.02]],
 ['waste','Waste (%)',[0,0,0]],
 ['seconds','Seconds per label',[10,30,30]],
 ['extras','Monthly extras',[0,0,0]]
]
const machines=$('machines')
names.forEach((name,i)=>{
 const group=document.createElement('fieldset')
 const legend=document.createElement('legend');legend.textContent=name;group.append(legend)
 fields.forEach(([key,title,defaults])=>{
 const label=document.createElement('label'),input=document.createElement('input')
 label.textContent=key==='supply'&&i===0?'Ink / toner (none)':title
 input.type='number';input.min=0;input.step=key==='waste'?'0.01':'any';input.max=key==='waste'?99:1000000
 input.id=key+i;input.defaultValue=defaults[i]
 input.readOnly=key==='supply'&&i===0
 label.append(input);group.append(label)
 })
 machines.append(group)
})
let rows
const num=id=>$(id).valueAsNumber
function compute(){
 $('error').textContent='';$('results').hidden=true;$('csv').disabled=true;rows=null
 for(const el of document.querySelectorAll('#calculator input')){
 el.removeAttribute('aria-invalid')
 if(!Number.isFinite(el.valueAsNumber)||!el.validity.valid||el.valueAsNumber>1000000){
 const label=el.parentElement.firstChild.textContent,model=el.closest('fieldset')?.querySelector('legend').textContent
 $('error').textContent=(model?model+' · ':'')+label+': enter '+(el.step===''?'a whole number ':el.step==='0.01'?'a percentage with up to two decimals ':'a number ')+'from '+el.min+' to '+(el.max||1000000)+'.'
 el.setAttribute('aria-invalid','true');return
 }
 }
 const qty=num('qty'),months=num('months'),rate=num('rate'),count=qty*months,currency=$('currency').value
 const money=(n,d=2)=>n.toLocaleString('en-US',{style:'currency',currency,minimumFractionDigits:d,maximumFractionDigits:d})
 const data=names.map((name,i)=>{
 const inputs=fields.map(([key])=>num(key+i))
 const [purchase,media,supply,waste,seconds,extras]=inputs
 const yieldPoints=10000-Math.round(waste*100)
 const attempts=Math.ceil(count*10000/yieldPoints)
 const labor=seconds/3600*rate*count
 const run=attempts*(media+supply)+labor+months*extras
 const monthly=qty*((media+supply)*10000/yieldPoints+seconds/3600*rate)+extras
 const total=purchase+run
 return {name,inputs,purchase,attempts,labor,run,monthly,total,avg:total/count,cents:Math.round(total*100)}
 })
 const low=Math.min(...data.map(d=>d.cents)),top=Math.max(...data.map(d=>d.total)),best=data.filter(d=>d.cents===low)
 const amount=document.createElement('strong')
 amount.textContent=money(best[0].total)
 $('winner').replaceChildren((best.length>1?'Tied at displayed precision: ':'Lowest estimated cost: ')+best.map(d=>d.name).join(' & '),amount,count.toLocaleString('en-US')+' labels over '+months+(months===1?' month':' months')+' · '+currency)
 $('bars').replaceChildren()
 data.forEach((d,i)=>{
 const section=document.createElement('div')
 section.className='item'
 const row=document.createElement('div'),title=document.createElement('b'),price=document.createElement('b')
 title.textContent=d.name;price.textContent=money(d.total);row.append(title,price)
 const track=document.createElement('div'),bar=document.createElement('div')
 track.className='track';bar.style.width=(top?d.total/top*100:0)+'%';track.append(bar)
 const hint=document.createElement('small')
 hint.textContent=money(d.avg,4)+' per label · '+money(d.run/months)+'/month running · '+d.attempts.toLocaleString('en-US')+' attempts'
 section.append(row,track,hint);$('bars').append(section)
 })
 $('payback').replaceChildren()
 const heading=document.createElement('h3');heading.textContent='When do the costs cross?';$('payback').append(heading)
 for(const [i,j] of [[0,1],[0,2],[1,2]]){
 const [a,b]=[data[i],data[j]].sort((a,b)=>b.purchase-a.purchase)
 const extra=a.purchase-b.purchase,saving=b.monthly-a.monthly
 let message
 if(extra===0)message=Math.abs(saving)<1e-9?'Same purchase and average running costs.':(saving>0?a:b).name+' costs less to run from the start.'
 else if(saving<=1e-9)message=a.name+' does not recover its higher purchase cost at this volume.'
 else{
 const t=extra/saving
 message=a.name+' recovers '+money(extra)+' after '+(t<.01?'under 0.01':t.toLocaleString('en-US',{maximumFractionDigits:2}))+' months'+(t>months?' (beyond this period)':'')+'.'
 }
 const p=document.createElement('p'),pair=document.createElement('b')
 pair.textContent=names[i]+' vs '+names[j]+': ';p.append(pair,message);$('payback').append(p)
 }
 rows=[['Currency',currency],['Labels per month',qty],['Months',months],['Hourly labor cost',rate],['Requested labels',count],['Printer',...fields.map(f=>f[1]),'Print attempts','Labor total','Running cost','Total','Cost per usable label'],...data.map(d=>[d.name,...d.inputs,d.attempts,d.labor.toFixed(4),d.run.toFixed(4),d.total.toFixed(4),d.avg.toFixed(8)])]
 $('results').hidden=false;$('csv').disabled=false
}
$('calculator').addEventListener('input',compute)
$('reset').onclick=()=>{
 document.querySelectorAll('#calculator input').forEach(el=>el.value=el.defaultValue)
 $('currency').selectedIndex=0;compute()
}
$('csv').onclick=()=>{
 if(!rows)return
 const url=URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download='printer-cost-comparison.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
compute()
})()
