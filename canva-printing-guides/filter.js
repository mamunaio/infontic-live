(() => {
  const get=id=>document.getElementById(id);
  const guides=[...document.querySelectorAll('[data-job]')];
  const packs=[...document.querySelectorAll('[data-codes]')];
  function filter(){
    const job=get('job').value;
    for(const row of guides)row.hidden=!!job&&!row.dataset.job.split(' ').includes(job);
    const n=guides.filter(row=>!row.hidden).length;
    get('count').textContent=n+' of '+guides.length+' guides';
  }
  function search(){
    const q=get('code').value.trim().replace(/^avery\s*/i,'').replace(/^#\s*/,'');
    for(const pack of packs)pack.hidden=!pack.dataset.codes.split(' ').some(code=>code.startsWith(q));
    const n=packs.filter(row=>!row.hidden).length;
    get('result').textContent=n?n+' matching layout'+(n===1?'':'s'):'No matching number. Check the package or clear the search.';
  }
  get('job').onchange=filter;
  get('code').oninput=search;
  get('clear').onclick=()=>{get('code').value='';search();get('code').focus()};
  window.addEventListener('pageshow',()=>{filter();search()});
  filter();search();get('filters').hidden=get('search').hidden=false;
})();
