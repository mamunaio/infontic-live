(() => {
  const select=document.querySelector('#pack');
  const guides=[...document.querySelectorAll('[data-packs]')];
  for(const guide of guides){
    guide.dataset.fullSpec=guide.querySelector('.meta').textContent;
  }
  function filter(){
    let shown=0;
    for(const guide of guides){
      guide.hidden=!!select.value&&!guide.dataset.packs.split(' ').includes(select.value);
      if(guide.hidden)continue;
      shown++;
      if(guide.dataset.prep)continue;
      const mini=guide.querySelector('.mini');
      const spec=guide.querySelector('.meta');
      const cols=Number(mini.style.getPropertyValue('--cols'));
      const pack=select.value||guide.dataset.packs.split(' ')[0];
      const total={'5160':30,'5395':8,'5167':80,'5195':60,'5163':10,'8163':10,'5164':6}[pack];
      spec.textContent=select.value?'Avery '+pack+' · '+total+' per sheet':guide.dataset.fullSpec;
      if(mini.childElementCount!==total){
        mini.style.setProperty('--rows',total/cols);
        mini.replaceChildren(...Array.from({length:total},()=>document.createElement('i')));
      }
    }
    document.querySelector('#matches').textContent=shown===guides.length?'All '+guides.length+' guides':shown+(shown===1?' matching guide':' matching guides');
  }
  select.addEventListener('change',filter);
  window.addEventListener('pageshow',filter);
  filter();
  document.querySelector('.chooser').hidden=false;
})();
