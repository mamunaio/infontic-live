(() => {
  // Distances between the first and last rows of the matching proof, in PDF points.
  const formats = {
    5160: ['address-labels',648,10],
    5163: ['5163-8163',576,5],
    22806: ['22806',558,4],
    22807: ['22807',558,4]
  };
  const $ = id => document.getElementById(id);
  const product=$('format'), grid=$('grid'), design=$('design');
  const methods = {
    both:['Check the print path first','Both prints are short by a similar amount. Check US Letter in the viewer and printer driver. Turn off Fit or Shrink, select Actual Size, and print the grid again before editing Canva.'],
    canva:['Check the Canva layout first','The reference spacing is close, but the design differs. Check that the exported page is US Letter. Compare the first and last text box positions with a fresh template before moving any artwork.'],
    grid:['Recheck the reference sheet','The design spacing is close but the grid differs. Verify the product number and print the grid in the same viewer at the same settings as the design. Check that you measured the same edge on both rows.'],
    close:['Look for a shift or a local text problem','Both vertical spans are close. Compare the left and top edges against the stock. If only one name clips, check its font and line breaks. Matching spans alone cannot rule out a sideways shift or skew.'],
    mixed:['Repeat the comparison','The two spans differ from the target and from each other. Recheck the sheet number and measure again in one column. Print the reference at actual size first, then check the Canva file.']
  };
  function check() {
    const [file,span,rows]=formats[product.value];
    const target=span*25.4/72;
    $('proof').href='/downloads/avery-'+file+'-alignment.pdf';
    $('span-info').textContent='Row 1 to row '+rows+' · expected span '+target.toFixed(2)+' mm';
    const a=grid.valueAsNumber,b=design.valueAsNumber;
    const result=$('finding');
    if(![a,b].every(v=>Number.isFinite(v)&&v>0&&v<=279.4)){
      result.textContent='Enter both distances in millimeters, above 0 and up to 279.4.';
      return;
    }
    const near=v=>Math.abs(v-target)<=1.00001;
    const key=near(a)?(near(b)?'close':'canva'):near(b)?'grid':Math.abs(a-b)<=1?'both':'mixed';
    const [heading,advice]=methods[key];
    const h=document.createElement('strong'),stats=document.createElement('p');
    h.textContent=heading;
    const percent=v=>(100*v/target).toFixed(1)+'%';
    stats.textContent='Grid '+percent(a)+' · Canva '+percent(b)+' of the expected span.';
    result.replaceChildren(h,stats,document.createTextNode(key==='both'&&a>target?advice.replace('short','long'):advice));
  }
  function example(){
    const expected=formats[product.value][1]*25.4/72;
    grid.value=expected.toFixed(2);design.value=(expected*.98).toFixed(2);check();
  }
  product.onchange=()=>{grid.value=design.value='';check()};
  grid.oninput=design.oninput=check;
  $('example').onclick=example;
  $('clear').onclick=()=>{grid.value=design.value='';check();grid.focus()};
  check();$('compare').hidden=false;
})();
