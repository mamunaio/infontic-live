// Browser export. ExcelJS 4.4.0 is served locally under its MIT license.
function buildInvoiceSheet(model,logo,v){
 const book=new ExcelJS.Workbook()
 book.calcProperties.fullCalcOnLoad=true
 const {items,sums,currency,status}=model
 const theme=v('theme'),font=v('font'),accent='FF'+v('color').slice(1).toUpperCase()
 const ink='FF162E35',white='FFFFFFFF',blue='FF10558A',pale='FFEAF2EF'
 const [r,g,b]=v('color').match(/\w\w/g).map(h=>parseInt(h,16))
 const contrast=r*.299+g*.587+b*.114>145?ink:white
 const end=9+Math.max(10,items.length),t=end+1
 const ws=book.addWorksheet('Invoice',{views:[{showGridLines:false}],pageSetup:{
  paperSize:v('paper')==='A4'?9:1,orientation:'portrait',fitToPage:items.length<=10,fitToWidth:1,fitToHeight:1,scale:70,
  printTitlesRow:'1:9',printArea:'A1:E'+(t+7),horizontalCentered:true,
  margins:{left:.3,right:.3,top:.4,bottom:.4,header:.15,footer:.15}
 }})
 ws.columns=[32,14,14,18,22].map(width=>({width}))
 const amt='#,##0.00;[Red](#,##0.00);0.00'
 function put(addr,value,opts={}){
  if(addr.includes(':'))ws.mergeCells(addr)
  const cell=ws.getCell(addr.split(':')[0])
  cell.value=value
  cell.font={name:font,size:opts.size||10,bold:!!opts.bold,color:{argb:opts.color||(opts.edit?blue:ink)}}
  cell.alignment={vertical:'middle',horizontal:opts.right?'right':'left',wrapText:true,indent:1}
  if(opts.bg)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:opts.bg}}
  if(opts.format)cell.numFmt=opts.format
  return cell
 }
 const calc=(formula,result)=>({formula,result})
 const input={edit:true},numeric={right:true,format:amt},entry={...numeric,...input}
 const band={bold:true,bg:accent,color:contrast},soft={bold:true,bg:pale}
 const stripe=theme==='Minimal'?soft:band
 for(let i=1;i<=t+7;i++)ws.getRow(i).height=21
 ws.getRow(1).height=39
 put('A1:B1','INVOICE',{...(theme==='Banner'?band:{}),bold:true,size:21})
 put('C1:E1',v('ref'),{...input,bold:true,size:15,right:true})
 put('A2:B2','FROM',theme==='Studio'?band:soft)
 put('C2:E2','BILL TO',theme==='Studio'?band:soft)
 put('A3:B3',v('business'),{...input,bold:true,size:12})
 put('C3:E3',v('buyer'),{...input,bold:true,size:12})
 ws.getRow(3).height=Math.max(v('business').length,v('buyer').length)>48?63:39
 for(const [addr,id] of [['A4:B5','shop'],['C4:E5','contact']])put(addr,v(id),input)
 ws.getRow(4).height=37;ws.getRow(5).height=37
 put('A6','Issued',soft);put('B6:C6',new Date(v('date')+'T00:00:00Z'),{...input,format:'yyyy-mm-dd'})
 put('D6','Due',soft);put('E6',new Date(v('due')+'T00:00:00Z'),{...input,format:'yyyy-mm-dd'})
 put('A7','Currency',soft);put('B7',currency,input)
 put('C7','Status',soft)
 put('D7:E7',calc('IF(E'+(t+6)+'<0,"Overpaid",IF(E'+(t+6)+'=0,"Paid",IF(E'+(t+5)+'>0,"Partially paid","Unpaid")))',status),{bold:true})
 ws.getRow(8).height=9
 put('A9:B9','Product or service',stripe)
 for(const [col,label] of [['C','Quantity'],['D','Unit price'],['E','Amount']])put(col+9,label,{...stripe,right:true})
 for(let i=10;i<=end;i++){
  const x=items[i-10],bg=theme==='Ledger'||theme==='Studio'?(i%2?pale:white):'FFF5F8FA'
  ws.getRow(i).height=x?Math.max(22,Math.ceil(x.name.length/29)*16):21
  put('A'+i+':B'+i,x?.name??null,{...input,bg})
  put('C'+i,x?.qty??null,{...entry,bg})
  put('D'+i,x?x.rate/100:null,{...entry,bg})
  put('E'+i,calc('IF(COUNT(C'+i+':D'+i+')=2,ROUND(C'+i+'*D'+i+',2),"")',x?x.total/100:''),{...numeric,bg:theme==='Classic'?pale:bg})
  for(const col of ['C','D'])ws.getCell(col+i).dataValidation={type:'decimal',operator:col==='C'?'greaterThan':'greaterThanOrEqual',formulae:[0],allowBlank:true,showErrorMessage:true,error:'Enter a positive quantity or a nonnegative unit price.'}
 }
 const pct=v('mode')==='Percent',taxShip=document.getElementById('taxShip').checked
 put('A'+t+':B'+t,'Adjustments',soft)
 put('A'+(t+1),pct?'Discount rate':'Fixed discount')
 put('B'+(t+1),Number(v('discount'))/(pct?100:1),{...entry,format:pct?'0.00%':amt})
 put('A'+(t+2),'Tax rate');put('B'+(t+2),Number(v('tax'))/100,{...entry,format:'0.00%'})
 put('A'+(t+3),'Tax shipping?');put('B'+(t+3),taxShip?'Yes':'No',input).dataValidation={type:'list',formulae:['"Yes,No"'],showErrorMessage:true}
 put('A'+(t+4)+':B'+(t+4),'Payment instructions',soft)
 put('A'+(t+5)+':B'+(t+7),v('notes'),input)
 ws.getRow(t+7).height=Math.max(66,16*v('notes').split('\n').reduce((a,s)=>a+Math.max(1,Math.ceil(s.length/31)),0)-42)
 const formulas=[
  'ROUND(SUM(E10:E'+end+'),2)',
  'ROUND('+(pct?'E'+t+'*':'')+'B'+(t+1)+',2)',null,
  'ROUND((E'+t+'-E'+(t+1)+'+IF(B'+(t+3)+'="Yes",E'+(t+2)+',0))*B'+(t+2)+',2)',
  'ROUND(E'+t+'-E'+(t+1)+'+E'+(t+2)+'+E'+(t+3)+',2)',null,
  'ROUND(E'+(t+4)+'-E'+(t+5)+',2)'
 ]
 formulas.forEach((formula,j)=>{
  const row=t+j,n=Math.abs(sums[j][1])/100,style=j===6?band:j===4?soft:{}
  put('C'+row+':D'+row,['Subtotal','Less discount','Shipping','Tax','Total','Paid','Balance due'][j],style)
  put('E'+row,formula?calc(formula,n):n,{...(formula?numeric:entry),...style})
 })
 if(logo){
  const canvas=document.createElement('canvas'),scale=Math.min(150/logo.width,42/logo.height)
  canvas.width=Math.ceil(logo.width*scale*2);canvas.height=Math.ceil(logo.height*scale*2)
  canvas.getContext('2d').drawImage(logo,0,0,canvas.width,canvas.height)
  const image=book.addImage({base64:canvas.toDataURL(),extension:'png'})
  ws.addImage(image,{tl:{col:0,row:0},br:{nativeCol:0,nativeRow:0,nativeColOff:Math.round(canvas.width*9525/2),nativeRowOff:Math.round(canvas.height*9525/2)},editAs:'oneCell'})
  ws.getCell('A1').alignment={horizontal:'right',vertical:'middle'}
 }
 // Excel may ignore manual breaks in Fit To mode. Reserve the full
 // summary on the last page, accounting for the repeated header.
 if(items.length>10){
  let used=0
  for(let i=10;i<=end;i++){
   const height=ws.getRow(i).height
   if(used+height>620){ws.getRow(i-1).addPageBreak();used=0}
   used+=height
  }
  let summary=0
  for(let i=t;i<=t+7;i++)summary+=ws.getRow(i).height
  if(used+summary>620)ws.getRow(end).addPageBreak()
 }
 return book
}
window.previewInvoiceSheet=function(model,logo,v){
 const target=document.getElementById('sheetGrid')
 target.replaceChildren()
 if(!model||!window.ExcelJS)return
 const book=buildInvoiceSheet(model,logo,v),ws=book.worksheets[0]
 const grid=document.createElement('table')
 const header=grid.createTHead().insertRow()
 for(const k of ['','A','B','C','D','E']){
  const th=document.createElement('th')
  th.textContent=k
  if(k)th.style.width=ws.getColumn(k).width*.95+'%'
  header.append(th)
 }
 const body=grid.createTBody()
 ws.eachRow({includeEmpty:true},(row,num)=>{
  const tr=body.insertRow(),th=document.createElement('th')
  th.textContent=num;tr.append(th)
  for(let i=1;i<=5;i++){
   const c=row.getCell(i)
   if(c.master!==c)continue
   const td=tr.insertCell()
   while(i+td.colSpan<=5&&row.getCell(i+td.colSpan).master===c)td.colSpan++
   if(num===4)td.rowSpan=2
   if(num===ws.rowCount-2&&i===1)td.rowSpan=3
   const val=c.formula?c.result:c.value
   td.textContent=val instanceof Date?val.toISOString().slice(0,10):typeof val==='number'?
    (c.numFmt.includes('%')?(val*100).toFixed(2)+'%':val.toFixed(2)):val??''
   td.title=c.address+(c.formula?' ='+c.formula:'')
   td.style.color='#'+(c.font?.color?.argb||'FF162E35').slice(2)
   td.style.backgroundColor='#'+(c.fill?.fgColor?.argb||'FFFFFFFF').slice(2)
   td.style.textAlign=c.alignment?.horizontal||'left'
   if(c.font?.bold)td.style.fontWeight='bold'
   if(num===1&&i===1&&logo){
    const img=new Image();img.src=book.getImage(0).base64
    img.style.cssText='float:left;max-height:32px;max-width:45%;margin:0'
    td.prepend(img)
   }
  }
 })
 grid.style.fontFamily=v('font')
 target.append(grid)
}
window.exportInvoiceSheet=async function(model,logo,v){
 const book=buildInvoiceSheet(model,logo,v)
 const url=URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 const a=document.createElement('a');a.href=url;a.download='invoice-'+v('ref').replace(/[^a-z0-9_-]/gi,'-')+'.xlsx';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
