(() => {
  if(location.hash!=='#from-sheets')return;
  const get=id=>document.getElementById(id);
  const compact=!!get('ra-count'),stock=compact?'5167':'5195';
  const section=get(compact?'address-preview':'bulk-maker');
  const key='pb-return-'+stock;
  try{
    const pending=JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    const {lines,at,first,n}=pending;
    if(!Number.isFinite(at)||Date.now()-at>300000||!Array.isArray(lines)||lines.length!==4||
      !lines.every(s=>typeof s==='string')||!Number.isInteger(first)||!Number.isInteger(n)||
      first<1||n<1||first+n-1>(compact?80:60))throw Error();
    const [name,unit,street,city]=lines;
    if(compact)get('single-mode').click();else get('one').click();
    const inputs=compact?['ra-name','ra-street','ra-city'].map(get):[...get('entries').querySelectorAll('input')];
    const values=compact?[name,[street,unit].filter(Boolean).join(' '),city]:lines;
    if(inputs.length!==values.length)throw Error();
    get('positions').children[first-1].click();
    const quantity=get(compact?'ra-count':'copies');
    [...inputs,quantity].forEach((input,i)=>{
      input.value=i===values.length?n:values[i];
      input.dispatchEvent(new Event('input',{bubbles:true}));
    });
  }catch{
    const warning=document.createElement('p');
    warning.setAttribute('role','alert');
    warning.textContent='Your sender could not be loaded. Return to the Google Sheets guide or enter the address manually.';
    section.prepend(warning);
    if(compact)get('ra-clear').click();else get('clear').click();
  }
  history.replaceState(null,'','#'+section.id);
  section.scrollIntoView();
})();
