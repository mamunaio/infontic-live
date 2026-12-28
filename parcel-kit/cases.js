'use strict';
for (const button of document.querySelectorAll('[data-settings]')) {
  if ($('desk').hidden) break;
  button.hidden=false;
  button.onclick=()=>{
    $('reset').click();
    for (const [key,value] of Object.entries(JSON.parse(button.dataset.settings))) $(key).value=value;
    $('fields').dispatchEvent(new Event('input'));
    $('answer').tabIndex=-1;
    $('answer').focus({preventScroll:true});
    ($('desk').offsetWidth<740?$('answer'):$('calculator')).scrollIntoView({block:'center'});
  };
}
