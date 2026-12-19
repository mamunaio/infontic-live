(()=>{
'use strict';
const $=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll('[data-group]')];
const cards=[...document.querySelectorAll('[data-groups]')];
const clean=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const index=cards.map(c=>clean(c.textContent+' '+c.dataset.tags+(/\b\d{4}\b/.test(c.dataset.tags)?' avery':'')));
let active='all';
function update(){
 const query=clean($('search').value);
 const terms=query.split(' ').filter(Boolean);
 let count=0;
 cards.forEach((card,i)=>{
  card.hidden=(active!=='all'&&!card.dataset.groups.split(' ').includes(active))||!terms.every(t=>index[i].includes(t)||index[i].replaceAll(' ','').includes(t));
  if(!card.hidden)count++;
 });
 buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===active)));
 $('total').textContent=count+' of '+cards.length+' guides with tools';
 $('reset').hidden=active==='all'&&!$('search').value;
 $('empty').hidden=count!==0;
}
buttons.forEach(b=>b.onclick=()=>{active=b.dataset.group;update()});
$('search').oninput=update;
$('reset').onclick=()=>{active='all';$('search').value='';update();buttons[0].focus()};
window.addEventListener('pageshow',update);
update();$('toolbar').hidden=false;
})();
