window.setupInvoiceSheets=function({$,v,add,render,calculate,value,check}){
 const copy=$('copyGrid'),terms=$('terms'),status=$('copyStatus'),raw=$('manualCopy')
 const notify=text=>{status.textContent=text}
 const clear=()=>{raw.hidden=true;raw.value='';notify('')}
 $('generator').addEventListener('input',clear)
 $('generator').addEventListener('click',e=>{if(e.target.closest('button')&&e.target!==copy)clear()})
 function setDue(){
  if(!terms.value||!v('date'))return
  const date=new Date(v('date')+'T00:00:00Z')
  date.setUTCDate(date.getUTCDate()+Number(terms.value))
  $('due').value=date.toISOString().slice(0,10)
 }
 terms.oninput=$('date').oninput=setDue
 $('due').oninput=()=>terms.value=''
 $('importRows').onclick=()=>{
  const info=$('importStatus')
  try{
   const lines=$('pasteRows').value.split(/\r?\n/).filter(line=>line.trim())
   check(lines.length>0&&lines.length<=50,'Paste between 1 and 50 rows.')
   const rows=lines.map((line,i)=>{
    const fields=line.split('\t').map(x=>x.trim())
    const [name,q,price]=fields,tag='Row '+(i+1)
    check(fields.length===3&&name&&name.length<=95,tag+' needs a description (up to 95 characters), quantity and price in separate columns.')
    check(value(q,tag+' quantity',999999)>0,tag+' needs a positive quantity.')
    value(price,tag+' price')
    return [name,q,price]
   })
   if([...$('items').querySelectorAll('input')].some((x,i)=>i%3===1?x.value!=='1':x.value)&&!confirm('Replace the current invoice items with these rows?'))return
   $('items').replaceChildren()
   rows.forEach(row=>add(row));$('pasteRows').value=''
   info.textContent='Loaded '+rows.length+' item(s). Check the amounts below.'
   render()
  }catch(e){info.textContent=e.message}
 }
 // Only formulas created by the template may become executable cells.
 function asText(s){
  const text=String(s).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g,' ').trim()
  return text?"'"+text:''
 }
 function grid(){
  const model=calculate()
  check(!model.error,model.error)
  const ws=buildInvoiceSheet(model,null,v).worksheets[0]
  const comma=v('locale')==='comma'
  const output=[]
  for(let i=1;i<=ws.rowCount;i++){
   const row=[]
   for(let j=1;j<=5;j++){
    const c=ws.getCell(i,j),val=c.value
    let text=''
    if(c.master===c&&val!=null){
     if(c.formula)text='='+c.formula
     else if(val instanceof Date)text='=DATE('+val.getUTCFullYear()+','+(val.getUTCMonth()+1)+','+val.getUTCDate()+')'
     else if(typeof val==='number')text=c.numFmt.includes('%')?Number((val*100).toFixed(2))+'%':String(val)
     else text=j===2&&i===ws.rowCount-4&&['Yes','No'].includes(val)?val:asText(val)
     if(comma)text=text.startsWith('=')?text.replaceAll(',',';'):typeof val==='number'?text.replace('.',','):text
    }
    row.push(text)
   }
   output.push(row.join('\t'))
  }
  return output.join('\n')
 }
 copy.onclick=async()=>{
  clear()
  let data
  try{data=grid()}catch(e){notify('Could not prepare the cells. Check your entries or refresh after saving a PDF.');return}
  try{
   await navigator.clipboard.writeText(data)
   notify('Copied. Select A1 in a blank sheet and paste normally. Format B6 and E6 as dates if needed.')
  }catch{
   raw.value=data;raw.hidden=false;raw.focus();raw.select()
   notify('Automatic copy is unavailable. Copy the selected text, then paste into A1.')
  }
 }
 return {copy,reset(sample){
  clear();terms.value=sample?'14':'';$('pasteRows').value='';$('importStatus').textContent=''
  if(!sample){add();return}
  $('ref').value='GS-0042';$('buyer').value='Oak Market';$('notes').value='Please include GS-0042 with your payment.'
  add(['Printed tote bags','100','0.70']);add(['Design time (hours)','2.5','24'])
 }}
}
