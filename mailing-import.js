(()=>{
 if(location.hash!=='#mailing-import')return
 const get=id=>document.getElementById(id)
 const mode=get('csv-mode')||get('csv')
 const input=get('csv-file')||get('file')
 if(!mode||!input)return
 try{
  const item=JSON.parse(sessionStorage.getItem('pb-mail-v1'))
  sessionStorage.removeItem('pb-mail-v1')
  if(!item||!(Date.now()-item.at<300000)||location.pathname!=='/avery-'+item.stock+'-canva-template/'||typeof item.csv!=='string')throw Error()
  mode.click()
  const files=new DataTransfer()
  files.items.add(new File([item.csv],'mailing-list.csv',{type:'text/csv'}))
  input.files=files.files
  input.dispatchEvent(new Event('change',{bubbles:true}))
  input.closest('section')?.scrollIntoView()
 }catch{
  const p=document.createElement('p')
  p.setAttribute('role','alert')
  p.textContent='Mailing list unavailable. Open a fresh batch or import your Label CSV.'
  mode.parentElement.before(p)
  p.scrollIntoView()
 }
 history.replaceState(null,'',location.pathname)
})()
