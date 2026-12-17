(()=>{
const $=id=>document.getElementById(id),data=$('data'),pattern=$('pattern'),stock=$('stock');
let list=[],start=0;
const perView=3;
function display(){
 const end=Math.min(start+perView,list.length);
 $('labels').replaceChildren();
 list.slice(start,end).forEach(({num,text},i)=>{
  const card=document.createElement('div'),title=document.createElement('strong'),body=document.createElement('div');
  title.textContent='Row '+num+' · Label '+(start+i+1);
  const slot=document.createElement('small'),position=start+i,capacity=Number(stock.value);
  slot.textContent='Sheet '+(Math.floor(position/capacity)+1)+' · Position '+(position%capacity+1);
  body.textContent=text;card.append(title,body,slot);$('labels').append(card);
 });
 $('range').textContent=(start+1)+'–'+end+' of '+list.length;
 $('prev').disabled=start===0;$('next').disabled=end===list.length;
}
function render(rebuild=false){
 start=0;list=[];$('output').hidden=true;$('note').textContent='';$('copy').disabled=true;
 if(rebuild)$('fields').replaceChildren();
 const status=$('status');
 status.className='warn';
 const stop=msg=>{status.textContent=msg};
 if(data.value.length>100000)return stop('Use a range with no more than 100,000 characters.');
 const lines=data.value.replace(/\r\n?/g,'\n').split('\n');
 while(lines.length&&!lines.at(-1).trim())lines.pop();
 if(!lines.length)return stop('Paste your sheet with a header row or restore the sample.');
 if(lines.length>201)return stop('Use up to 200 data rows. Preview a smaller selection.');
 const headers=lines.shift().split('\t').map(s=>s.trim());
 if(headers.length>20||headers.some(h=>!h||/[<>]/.test(h))||new Set(headers.map(h=>h.toLowerCase())).size!==headers.length)return stop('Use up to 20 unique, nonempty headers without angle brackets.');
 if(headers.length===1&&headers[0].includes(','))return stop('Copy cells directly from Sheets. Use tabs between columns instead of CSV commas.');
 if(rebuild)headers.forEach(h=>{
  const b=document.createElement('button');b.textContent=h;
  b.onclick=()=>{
   const token='<<'+h+'>>';
   if(pattern.value.length+token.length-(pattern.selectionEnd-pattern.selectionStart)>pattern.maxLength)return stop('Shorten the layout before adding more fields.');
   pattern.setRangeText(token,pattern.selectionStart,pattern.selectionEnd,'end');pattern.focus();render();
  };
  $('fields').append(b);
 });
 const re=/<<([^<>]+)>>/g;
 const fields=[...pattern.value.matchAll(re)].map(m=>m[1]);
 if(/[<>]/.test(pattern.value.replace(re,'')))return stop('Check the brackets. Each field needs << and >>.');
 if(!fields.length)return stop('Insert at least one field. Plain text alone repeats on every label.');
 const missing=[...new Set(fields.filter(f=>!headers.includes(f)))];
 if(missing.length)return stop('Unknown fields: '+missing.join(', ')+'. Use the header buttons above.');
 const blank=[],zip=[],seen=new Set(),duplicates=[];
 let skipped=0;
 for(const [i,line] of lines.entries()){
  if(!line.trim()){skipped++;continue}
  const values=line.split('\t').map(v=>v.trim()),num=i+2;
  if(values.length!==headers.length)return stop('Row '+num+' has '+values.length+' cells. Expected '+headers.length+'. Copy the full rectangle without line breaks inside cells.');
  const value=f=>values[headers.indexOf(f)];
  if(fields.some(f=>!value(f)))blank.push(num);
  if(fields.some(f=>/^zip( code)?$/i.test(f)&&value(f)&&!/^\d{5}(-\d{4})?$/.test(value(f))))zip.push(num);
  const text=pattern.value.replace(re,(_,f)=>value(f));
  if(text.length>2000)return stop('Label text in row '+num+' is over 2,000 characters. Check the fields.');
  if(seen.has(text))duplicates.push(num);
  seen.add(text);list.push({num,text});
 }
 if(!list.length)return stop('Add at least one recipient below the headers.');
 const pages=Math.ceil(list.length/Number(stock.value));
 status.className='';status.textContent=list.length+' labels · '+pages+(pages===1?' sheet':' sheets')+' · '+stock.value+' per sheet';
 const issues=[];
 if(skipped)issues.push('Blank rows skipped: '+skipped+'.');
 for(const [label,nums] of [['Empty merge fields',blank],['Check US ZIP format',zip],['Repeated label text',duplicates]]){
  if(nums.length)issues.push(label+' in row(s) '+nums.slice(0,8).join(', ')+(nums.length>8?' and '+(nums.length-8)+' more':'')+'.');
 }
 $('issues').textContent=issues.join(' ');$('issues').hidden=!issues.length;
 $('output').hidden=false;$('copy').disabled=false;display();
}
data.oninput=()=>render(true);pattern.oninput=stock.onchange=()=>render();
$('prev').onclick=()=>{start=Math.max(0,start-perView);display()};
$('next').onclick=()=>{if(start+perView<list.length)start+=perView;display()};
$('empty').onclick=()=>{pattern.value='';pattern.focus();render()};
$('clear').onclick=()=>{data.value='';data.focus();render(true)};
$('sample').onclick=()=>{
 if(data.value.trim()&&data.value!==data.defaultValue&&!confirm('Replace the pasted list and layout with the sample?'))return;
 data.value=data.defaultValue;pattern.value=pattern.defaultValue;stock.selectedIndex=0;render(true);
};
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(pattern.value);$('note').textContent='Layout copied.'}
 catch{pattern.select();$('note').textContent='Layout selected. Copy manually.'}
};
render(true);
})();
