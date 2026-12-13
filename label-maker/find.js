(() => {
  const panel=document.querySelector('.finder');
  const search=document.querySelector('#query');
  const buttons=[...panel.querySelectorAll('[data-filter]')];
  let category='all';
  const cards=[...document.querySelectorAll('#tools .maker-card')];
  const normalize=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const entries=cards.map(card=>({
    card,
    terms:normalize(card.innerText+' '+card.dataset.keywords),
    type:card.dataset.category
  }));
  function filter(){
    const words=normalize(search.value).split(' ');
    let visible=0;
    for(const {card,terms,type} of entries){
      card.hidden=(category!=='all'&&type!==category)||!words.every(word=>terms.includes(word));
      if(!card.hidden)visible++;
    }
    document.querySelector('#total').textContent=visible+' of '+cards.length+' tools';
    document.querySelector('#empty').hidden=visible!==0;
  }
  panel.hidden=false;
  search.addEventListener('input',filter);
  function select(value){
    category=value;
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===value)));
    filter();
  }
  buttons.forEach(button=>button.onclick=()=>select(button.dataset.filter));
  document.querySelector('#clear').onclick=()=>{
    search.value='';
    select('all');
    search.focus();
  };
  window.addEventListener('pageshow',filter);
  filter();
})();
