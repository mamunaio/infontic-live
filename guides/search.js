(()=>{
'use strict';
const $=id=>document.getElementById(id);
const input=$('query'),category=$('category');
const clean=s=>s.toLowerCase().replace(/(\d)\s*[x×]\s*(?=\d)/g,'$1x').replace(/[^a-z0-9]+/g,' ').trim();
const sections=[...document.querySelectorAll('[data-topic]')].map(section=>{
 const topic=section.dataset.topic;
 const rows=[...section.querySelectorAll('li')].map(el=>{
  const link=el.querySelector('a');
  return {el,terms:clean(link.textContent+' '+link.pathname+' '+(link.pathname==='/how-to-calculate-shipping-cost-per-product/'?'postage shipping cost calculator ':'')+section.querySelector('h2').textContent)};
 });
 return {section,topic,rows};
});
function update(){
 const terms=clean(input.value).split(' ').filter(Boolean);
 let total=0,shown=0;
 for(const {section,topic,rows} of sections){
  let matches=0;
  for(const {el,terms:words} of rows){
   el.hidden=!!(category.value&&topic!==category.value)||!terms.every(t=>words.includes(t));
   if(!el.hidden)matches++;
  }
  section.hidden=matches===0;
  total+=rows.length;shown+=matches;
 }
 $('count').textContent=shown+' of '+total+' resources';
 $('empty').hidden=shown!==0;
}
input.oninput=category.onchange=update;
$('clear').onclick=()=>{input.value=category.value='';update();input.focus()};
$('controls').hidden=false;
window.addEventListener('pageshow',update);
update();
})();
