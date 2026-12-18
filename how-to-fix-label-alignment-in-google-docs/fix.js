(()=>{
const $=id=>document.getElementById(id);
const steps={
 shift:['Check the starting position','Inspect the top and left page margins, table alignment and any paragraph above the table.','Confirm the tray and page size. Check for a printer offset before editing the margins.','All four corners should move together without changing the gaps.'],
 down:['Compare the first and last rows','Check minimum row heights, spacer rows and the first wrapped address.','Print at 100% and measure the distance between the top and bottom marks. Check the feed if it varies.','The last row should line up without moving the first.'],
 across:['Measure the column gaps','Compare the widths of label cells and narrow spacers. Avoid distributing columns evenly.','Check horizontal scaling and confirm that the printer uses the same paper width as Docs.','Compare the first and last columns in two different rows.'],
 scale:['Check the physical scale','Confirm Pages mode and compare page dimensions with the package. Check for a resized table.','Turn off Fit or Shrink. Print one page per sheet at Actual Size.','A known 100 mm span should measure 100 mm on paper.'],
 wrap:['Isolate the affected cell','Paste without formatting. Compare padding, font size and blank lines with a working cell.','Check the printable area near paper edges. Print the PDF at actual size and compare the same address in a middle cell.','The longest address should fit without changing the next row.'],
 page:['Find what crossed the page break','Inspect the final paragraph for a blank page. If labels moved, check row heights and wrapping.','Compare PDF page count with print preview. Check paper size, poster or tile mode and the copy count.','One sheet of labels should produce one page in both previews.'],
 skew:['Check for rotation or feed movement','Check rotated images and compare the left and right cell alignment. Inspect the imported template.','Square the stack, set the guides snugly and repeat the same proof twice. Avoid correcting a variable shift with a fixed margin.','Two proofs should overlap when their paper edges match.']
};
function diagram(key){
 const c=$('diagram'),g=c.getContext('2d');
 c.setAttribute('aria-label','Simulation: '+$('pattern').selectedOptions[0].textContent);
 g.fillStyle='white';g.fillRect(0,0,450,560);
 for(let r=0;r<5;r++)for(let col=0;col<3;col++){
  const x=85+140*col,y=72+104*r;
  g.fillStyle='#e5eee5';g.fillRect(x-65,y-46,130,92);
  g.fillStyle='#19543f';g.fillRect(x-14,y-2,28,4);g.fillRect(x-2,y-14,4,28);
  const [dx,dy]=({shift:[18,17],down:[0,r*8],across:[col*15,0],scale:[(1-col)*25,(2-r)*16],skew:[(2-r)*10,(col-1)*15],wrap:[0,0],page:[0,0]})[key];
  g.fillStyle='#bc4818';
  if(key==='page'&&r===4){g.font='bold 40px Arial';g.fillText('↓',x-10,y+36);continue}
  if(key==='wrap'&&r===2&&col===1){for(let i=0;i<4;i++)g.fillRect(x-48,y-10+i*17,96,8);continue}
  g.beginPath();g.arc(x+dx,y+dy,7,0,Math.PI*2);g.fill();
 }
}
function estimate(){
 const [n,a,b]=['n','start','end'].map(id=>$(id).valueAsNumber),v=$('axis').value==='v';
 const result=$('estimate');
 if(!Number.isSafeInteger(n)||n<2||![a,b].every(x=>Number.isFinite(x)&&Math.abs(x)<=100)){
  result.textContent='Enter a whole count of at least 2 and both offsets within ±100 mm.';return;
 }
 const delta=(b-a)/(n-1),fmt=x=>Math.abs(x)<.001?'under 0.001':Number(Math.abs(x).toFixed(3));
 const origin=a?'First mark: '+fmt(a)+' mm '+(v?(a>0?'low':'high'):(a>0?'right':'left'))+'. ':'First mark centered. ';
 result.textContent=origin+(a===b?(a?'Uniform offset. Check the starting position.':'Both marks are centered.'):'Average drift: '+fmt(delta)+' mm '+(v?(delta>0?'down':'up'):(delta>0?'right':'left'))+' per '+(v?'row':'column')+' interval. Check scaling before changing spacing.');
}
function defaults(){
 $('n').value=$('axis').value==='v'?10:3;
 $('units').textContent=$('axis').value==='v'?'Label rows':'Label columns';
 $('start').value=$('pattern').value==='shift'?1:0;
 $('end').value=$('pattern').value==='shift'?1:$('axis').value==='v'?1.8:1;
 estimate();
}
function advice(){
 const [title,docs,paper,verify]=steps[$('pattern').value],stage=$('stage').value;
 $('title').textContent=title;
 $('first').textContent=stage==='unknown'?'Compare the exported PDF with a plain-paper proof. Then select where the error begins.':stage==='docs'?'Start in Google Docs.':'Start with the print dialog.';
 $('fix').textContent=stage==='unknown'?'In Docs: '+docs+' On paper: '+paper:stage==='docs'?docs:paper;
 $('verify').textContent=verify;
}
function update(){
 const key=$('pattern').value;
 $('meter').hidden=!['shift','down','across'].includes(key);
 $('axis').value=key==='across'?'h':'v';
 diagram(key);advice();defaults();
}
$('pattern').onchange=update;$('stage').onchange=advice;$('axis').onchange=defaults;
for(const id of ['n','start','end'])$(id).oninput=estimate;
$('reset').onclick=()=>{$('pattern').value='shift';$('stage').value='unknown';update()};
update();
})();
