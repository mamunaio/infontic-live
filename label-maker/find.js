(() => {
  const panel=document.querySelector('.finder');
  const search=document.querySelector('#query');
  const csv=document.querySelector('#csv');
  const cards=[...document.querySelectorAll('#tools .maker-card')];
  const normalize=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const entries=cards.map(card=>({
    card,
    terms:normalize(card.innerText+' '+card.dataset.keywords),
    bulk:!!card.querySelector('.csv-tag')
  }));
  function filter(){
    const words=normalize(search.value).split(' ');
    let visible=0;
    for(const {card,terms,bulk} of entries){
      card.hidden=(csv.checked&&!bulk)||!words.every(word=>terms.includes(word));
      if(!card.hidden)visible++;
    }
    document.querySelector('#total').textContent=visible+' of '+cards.length;
    document.querySelector('#empty').hidden=visible!==0;
  }
  panel.hidden=false;
  search.addEventListener('input',filter);
  csv.addEventListener('change',filter);
  document.querySelector('#clear').onclick=()=>{
    search.value='';
    csv.checked=false;
    filter();
    search.focus();
  };
  window.addEventListener('pageshow',filter);
  filter();
})();
