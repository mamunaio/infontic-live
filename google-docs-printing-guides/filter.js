(()=>{
 const job=document.getElementById('job');
 const guides=[...document.querySelectorAll('.entry')];
 function filter(){
  for(const row of guides)row.hidden=!!job.value&&!row.dataset.job.split(' ').includes(job.value);
  document.getElementById('count').textContent=guides.filter(row=>!row.hidden).length+' of '+guides.length+' guides';
 }
 job.addEventListener('change',filter);
 document.querySelector('.quick .button').addEventListener('click',()=>{
  job.value='';
  filter();
 });
 window.addEventListener('pageshow',filter);
 filter();
 document.getElementById('filters').hidden=false;
})();
