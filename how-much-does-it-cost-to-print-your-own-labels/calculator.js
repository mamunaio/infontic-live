(()=>{
const $=id=>document.getElementById(id)
const colors=['#255845','#c07543','#5c7692','#a381ac']
let rows
function calculate(){
 const currency=$('currency').value
 const money=(x,digits=2)=>x.toLocaleString('en-US',{style:'currency',currency,minimumFractionDigits:digits,maximumFractionDigits:digits})
 const value={}
 $('error').textContent=''
 $('results').hidden=true
 rows=null
 for(const input of document.querySelectorAll('#calculator input')){
 const {id,value:raw}=input
 const n=Number(raw)
 input.removeAttribute('aria-invalid')
 if(id==='quote'&&raw===''&&!input.validity.badInput)continue
 const count=['pack','qty','yield'].includes(id)
 const min=Number(input.min),max=Number(input.max||1000000)
 if(!raw||!Number.isFinite(n)||n<min||n>max||(count&&!Number.isInteger(n))||(id==='waste'&&input.validity.stepMismatch)){
 $('error').textContent=input.parentNode.firstChild.textContent+': enter '+(count?'a whole number ':id==='waste'?'a percentage with up to two decimal places ':'a number ')+'from '+min+' to '+max+'.'
 input.setAttribute('aria-invalid','true')
 return
 }
 value[id]=n
 }
 const {qty,pack,price,waste,ink,other,minutes,rate,quote}=value
 const per=value.yield,usable=10000-Math.round(waste*100)
 const sheets=Math.ceil(qty*10000/(per*usable)),positions=sheets*per,good=Math.floor(positions*usable/10000)
 const packs=Math.ceil(sheets/pack),stock=price/pack*sheets,printing=ink*sheets,labor=minutes*rate/60
 const costs=[['Label stock',stock],['Ink or toner',printing],['Other batch costs',other],['Labor',labor]]
 const total=stock+printing+other+labor
 const cents=n=>Math.round((n+Number.EPSILON)*100)
 const diff=quote===undefined?null:(cents(quote)-cents(total))/100
 $('total').textContent=money(total)
 $('unit').textContent=money(total/qty,total>0&&total/qty<.001?6:4)+' per requested label'
 $('volume').textContent=sheets.toLocaleString('en-US')+' sheet'+(sheets===1?'':'s')+' · '+positions.toLocaleString('en-US')+' positions · about '+good.toLocaleString('en-US')+' usable'
 $('breakdown').replaceChildren()
 $('bar').replaceChildren()
 costs.forEach(([name,amount],i)=>{
 const line=document.createElement('div'),label=document.createElement('dt'),num=document.createElement('dd'),seg=document.createElement('span')
 label.textContent=name;num.textContent=money(amount)
 label.style.borderLeft='8px solid '+colors[i]
 line.append(label,num);$('breakdown').append(line)
 seg.style.background=colors[i];seg.style.width=(total?100*amount/total:0)+'%';$('bar').append(seg)
 })
 $('compare').textContent=diff===null?'Break-even shop quote: '+money(total):diff===0?'Both options cost the same to the nearest cent.':(diff>0?'Printing at home':'The print shop')+' costs '+money(Math.abs(diff))+' less for this order.'
 if(quote!==undefined&&rate>0){
 const budget=quote-(stock+printing+other)
 if(budget>=0){
 const time=budget*60/rate
 const hint=document.createElement('div')
 hint.textContent='Break-even work time: '+(time<0.01&&time>0?'under 0.01':time.toLocaleString('en-US',{maximumFractionDigits:2}))+' min at this hourly rate.'
 $('compare').append(hint)
 }
 }
 $('buy').textContent='Starting with no stock? Buy '+packs+' pack'+(packs===1?'':'s')+' for '+money(packs*price)+'. Unused full sheets: '+(packs*pack-sheets)+'. Only the sheets used are charged above.'
 rows=[['Item','Value'],['Currency',currency],['Labels requested',qty],['Labels per sheet',per],['Waste percent',waste],['Pack price',price],['Sheets per pack',pack],['Ink per sheet',ink],['Minutes',minutes],['Hourly rate',rate],['Sheets needed',sheets],['Positions',positions],['Estimated usable',good],...costs.map(([k,v])=>[k,v.toFixed(6)]),['Home total',total.toFixed(6)],['Cost per requested label',(total/qty).toFixed(8)],['Packs from empty',packs],['Pack purchase cost',(packs*price).toFixed(2)],['Unused sheets',packs*pack-sheets],['Shop quote',quote??''],['Shop minus home',diff===null?'':diff.toFixed(2)]]
 $('results').hidden=false
}
$('calculator').addEventListener('input',({target})=>{
 if(target.id==='layout'){
 if(target.value==='custom')$('yield').focus()
 else $('yield').value=target.value
 }
 if(target.id==='yield')$('layout').value='custom'
 calculate()
})
$('reset').onclick=()=>{
 document.querySelectorAll('#calculator input').forEach(el=>el.value=el.defaultValue)
 document.querySelectorAll('#calculator select').forEach(el=>el.selectedIndex=0)
 calculate()
}
$('csv').onclick=()=>{
 if(!rows)return
 const url=URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url;a.download='label-printing-cost.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
calculate()
})()
