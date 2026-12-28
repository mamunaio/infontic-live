const $=s=>document.querySelector(s),links=[...document.querySelectorAll('details')],nav=$('#nav'),mob=$('#mobile'),dlg=$('dialog'),q=$('#q')
function closeMenu(){links.forEach(d=>d.open=false);nav.classList.remove('open');mob.setAttribute('aria-expanded','false')}
links.forEach(d=>d.addEventListener('toggle',()=>{if(d.open)links.forEach(o=>{if(o!==d)o.open=false})}))
mob.onclick=()=>{if(nav.classList.contains('open'))closeMenu();else{nav.classList.add('open');mob.setAttribute('aria-expanded','true')}}
document.addEventListener('click',e=>{if(!e.target.closest('header')||e.target.closest('a'))closeMenu()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();if(dlg.open){e.preventDefault();dlg.close()}}})
const norm=t=>t.toLowerCase().replaceAll('×','x').replace(/[^a-z0-9]+/g,' ').trim()
function show(){
const result=$('#results');result.replaceChildren()
const words=norm(q.value).split(' ')
const seen=new Set(),blank=q.value.trim()&&!words[0]
for(const [title,url] of blank?[]:window.pbSearchPages || []){
if(seen.has(url)||!words.every(w=>norm(title+' '+url).includes(w)))continue
seen.add(url)
const a=document.createElement('a');a.href=url;a.textContent=title;result.append(a)
if(!q.value&&seen.size===7)break
}
if(!seen.size)result.textContent='No matches. Try a product number or a shorter search.'
result.scrollTop=0
}
$('#search').onclick=()=>{closeMenu();q.value='';show();dlg.showModal();q.focus()}
q.oninput=show
q.onkeydown=e=>{if(e.key==='Enter')$('#results a')?.click()}
$('dialog button').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
