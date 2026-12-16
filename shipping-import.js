(() => {
  if(location.hash!=='#sheets-shipping')return;
  const $=id=>document.getElementById(id);
  const large=!!$('bulk-maker'),section=$(large?'bulk-maker':'shipping-preview');
  const key='pb-shipping-'+(large?'5164':'5163');
  if(large)$('mail').click();
  $(large?'csv':'csv-mode').click();
  try{
    const pending=JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    const {at,first,csv}=pending;
    if(!Number.isFinite(at)||Date.now()-at>300000||typeof csv!=='string'||!Number.isInteger(first)||first<1||first>(large?6:10))throw Error();
    $('positions').children[first-1].click();
    const file=$(large?'file':'csv-file'),transfer=new DataTransfer();
    transfer.items.add(new File([csv],'shipping.csv',{type:'text/csv'}));
    file.files=transfer.files;
    file.dispatchEvent(new Event('change',{bubbles:true}));
  }catch{
    const alert=document.createElement('p');
    alert.setAttribute('role','alert');
    alert.textContent='List unavailable. Send the list from the Google Sheets planner again or import a CSV here.';
    section.prepend(alert);
  }
  history.replaceState(null,'','#'+section.id);
  section.scrollIntoView();
})();
