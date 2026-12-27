(()=>{
'use strict'
const $=id=>document.getElementById(id)
const states=new Map()
for(const item of ('AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming|PR Puerto Rico|GU Guam|VI Virgin Islands|AS American Samoa|MP Northern Mariana Islands').toUpperCase().split('|')){
 const code=item.slice(0,2)
 states.set(code,code);states.set(item.slice(3),code)
}
const endings=new Map(Object.entries({STREET:'ST',AVENUE:'AVE',ROAD:'RD',DRIVE:'DR',BOULEVARD:'BLVD',LANE:'LN',COURT:'CT',PLACE:'PL',TERRACE:'TER',PARKWAY:'PKWY',CIRCLE:'CIR',HIGHWAY:'HWY',TRAIL:'TRL',SQUARE:'SQ'}))
const fields=['name','street','kind','num','city','state','zip']
const clean=v=>v.trim().toUpperCase().replace(/\s+/g,' ')
const value=id=>clean($(id).value)
const buttons=['copy','save','send']
const notify=(msg,bad=false)=>{$('message').textContent=msg;$('message').classList.toggle('problem',bad)}
let output=null
function render(){
 output=null
 buttons.forEach(b=>$(b).disabled=true)
 $('result').textContent=''
 const po=$('type').value==='po'
 $('units').hidden=po
 $('caption').textContent=po?'PO Box number':'Street number and name'
 $('street').placeholder=po?'217':'18 Sample Street'
 let [name,street,kind,num,city,state,zip]=fields.map(value)
 if(!po&&kind&&!num)return notify('Enter the unit number or choose None.',true)
 if(!po&&!kind&&num)return notify('Select a unit type for this number.',true)
 if(!name||!street||!city||!state||!zip)return notify('Enter the recipient, destination, city, state and ZIP for a preview.')
 if([name,street,city].some(t=>/^[=+\-@]/.test(t)))return notify('Remove formula prefixes from your entries.',true)
 state=states.get(state.replaceAll('.',''))
 if(!state)return notify('Check the state name or two-letter code.',true)
 if(!/^\d{5}(-?\d{4})?$/.test(zip))return notify('Use five ZIP digits or ZIP+4. Check for a missing leading zero.',true)
 if(zip.length===9)zip=zip.slice(0,5)+'-'+zip.slice(5)
 if(po){
  street=street.replace(/^(?:P\.?\s*O\.?|POST OFFICE)\s*BOX\s*/,'')
  if(!/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(street))return notify('Enter only the box identifier, such as 217 or A12.',true)
  street='PO BOX '+street
 }else{
  if(/^(?:P\.?\s*O\.?|POST OFFICE)\s*BOX\b/.test(street))return notify('Choose PO Box above and enter the box number.',true)
  if(kind&&/(?:\s|,)(?:APT|APARTMENT|STE|SUITE|UNIT|ROOM|RM|FLOOR|FL|BUILDING|BLDG)\.?\s+\S+|#\s*\S+/.test(street))return notify('The street already appears to contain a unit. Enter it only once.',true)
  if(kind&&/^(?:APT|STE|SUITE|APARTMENT|UNIT|RM|FL|BLDG)\.?\s+|^#/.test(num))return notify('Enter just the unit identifier, such as 4B.',true)
  street=street.replace(/[.,]+$/,'').trim()
  if(!street||!/[A-Z0-9]/.test(street))return notify('Check the street name.',true)
  if($('short').checked)street=street.replace(/ ([A-Z]+)$/,(m,v)=>' '+(endings.get(v)||v))
  if(kind)street+=' '+kind+' '+num
 }
 city=city.replace(/,+$/,'').trim()
 if(!city||/^[=+\-@]/.test(city))return notify('Check the city.',true)
 const lines=[name,street,city+' '+state+'  '+zip]
 output={lines,values:[name,street,city,state,zip]}
 $('result').textContent=lines.join('\n')
 buttons.forEach(b=>$(b).disabled=false)
 notify(lines.some(t=>t.length>32)?'Long line. Check the label preview for wrapping before printing.':'Formatted. Check the original address before mailing.')
}
$('entry').onsubmit=e=>e.preventDefault()
$('entry').oninput=render
$('type').onchange=()=>{for(const id of ['street','kind','num'])$(id).value='';render();$('street').focus()}
const samples={
 apt:['Maya Chen','18 Sample Street','APT','4B','Boston','Massachusetts','02108'],
 office:['Cedar Studio','42 Example Avenue','STE','210','Austin','tx','787011234'],
 box:['Noah Patel','217','','','Portland','Maine','04101']
}
for(const [id,row] of Object.entries(samples))$(id).onclick=()=>{
 $('type').value=id==='box'?'po':'street'
 $('short').checked=true
 fields.forEach((k,i)=>$(k).value=row[i]);render()
}
$('reset').onclick=()=>{$('entry').reset();render();$('name').focus()}
$('copy').onclick=async()=>{
 const current=output
 try{await navigator.clipboard.writeText(current.lines.join('\n'));if(current===output)notify('Address copied.')}
 catch{if(current===output){getSelection().selectAllChildren($('result'));notify('Use your device’s Copy command to copy the selected text.')}}
}
$('save').onclick=()=>{
 const text='Name,Street,City,State,ZIP\r\n'+output.values.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));a.download='us-address.csv';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('send').onclick=()=>{
 const tab=window.open('about:blank','_blank')
 try{
  tab.opener=null
  tab.sessionStorage.setItem('pb-sheets-v1',JSON.stringify({at:Date.now(),addresses:[output.lines],offset:0}))
  tab.location.replace('/avery-5160-canva-template/#sheets-import')
 }catch{tab?.close();notify('Could not open the maker. Save the Label CSV and import it manually.',true)}
}
render()
})()
