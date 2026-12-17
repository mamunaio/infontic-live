(()=>{
const catalog=[
 {
  "id": 5160,
  "title": "White address labels",
  "label": "2⅝ × 1 in",
  "cols": 3,
  "rows": 10,
  "shape": "Rectangle",
  "group": "Address",
  "maker": "/avery-5160-canva-template/#bulk-maker"
 },
 {
  "id": 5260,
  "title": "White address labels",
  "label": "2⅝ × 1 in",
  "cols": 3,
  "rows": 10,
  "shape": "Rectangle",
  "group": "Address",
  "maker": null
 },
 {
  "id": 8160,
  "title": "Inkjet address labels",
  "label": "2⅝ × 1 in",
  "cols": 3,
  "rows": 10,
  "shape": "Rectangle",
  "group": "Address",
  "maker": null
 },
 {
  "id": 18660,
  "title": "Clear address labels",
  "label": "2⅝ × 1 in",
  "cols": 3,
  "rows": 10,
  "shape": "Rectangle",
  "group": "Address",
  "maker": null
 },
 {
  "id": 5161,
  "title": "Wide address labels",
  "label": "4 × 1 in",
  "cols": 2,
  "rows": 10,
  "shape": "Rectangle",
  "group": "Address",
  "maker": "/avery-5161-canva-template/#address-preview"
 },
 {
  "id": 8161,
  "title": "Wide address labels",
  "label": "4 × 1 in",
  "cols": 2,
  "rows": 10,
  "shape": "Rectangle",
  "group": "Address",
  "maker": null
 },
 {
  "id": 5162,
  "title": "Tall address labels",
  "label": "4 × 1⅓ in",
  "cols": 2,
  "rows": 7,
  "shape": "Rectangle",
  "group": "Address",
  "maker": "/avery-5162-canva-template/#bulk-maker"
 },
 {
  "id": 8162,
  "title": "Tall address labels",
  "label": "4 × 1⅓ in",
  "cols": 2,
  "rows": 7,
  "shape": "Rectangle",
  "group": "Address",
  "maker": null
 },
 {
  "id": 5163,
  "title": "Shipping labels",
  "label": "4 × 2 in",
  "cols": 2,
  "rows": 5,
  "shape": "Rectangle",
  "group": "Shipping",
  "maker": "/avery-5163-8163-canva-template/#shipping-preview"
 },
 {
  "id": 8163,
  "title": "Shipping labels",
  "label": "4 × 2 in",
  "cols": 2,
  "rows": 5,
  "shape": "Rectangle",
  "group": "Shipping",
  "maker": "/avery-5163-8163-canva-template/#shipping-preview"
 },
 {
  "id": 5164,
  "title": "Shipping labels",
  "label": "4 × 3⅓ in",
  "cols": 2,
  "rows": 3,
  "shape": "Rectangle",
  "group": "Shipping",
  "maker": "/avery-5164-canva-template/#bulk-maker"
 },
 {
  "id": 5167,
  "title": "Small return addresses",
  "label": "1¾ × ½ in",
  "cols": 4,
  "rows": 20,
  "shape": "Rectangle",
  "group": "Return address",
  "maker": "/avery-5167-canva-template/#address-preview"
 },
 {
  "id": 8167,
  "title": "Small return addresses",
  "label": "1¾ × ½ in",
  "cols": 4,
  "rows": 20,
  "shape": "Rectangle",
  "group": "Return address",
  "maker": null
 },
 {
  "id": 5195,
  "title": "Return addresses",
  "label": "1¾ × ⅔ in",
  "cols": 4,
  "rows": 15,
  "shape": "Rectangle",
  "group": "Return address",
  "maker": "/avery-5195-canva-template/#bulk-maker"
 },
 {
  "id": 5168,
  "title": "Large shipping labels",
  "label": "3½ × 5 in",
  "cols": 2,
  "rows": 2,
  "shape": "Rectangle",
  "group": "Shipping",
  "maker": null
 },
 {
  "id": 5126,
  "title": "Half-sheet shipping labels",
  "label": "8½ × 5½ in",
  "cols": 1,
  "rows": 2,
  "shape": "Rectangle",
  "group": "Shipping",
  "maker": null
 },
 {
  "id": 5266,
  "title": "Assorted file folder labels",
  "label": "3 7/16 × ⅔ in",
  "cols": 2,
  "rows": 15,
  "shape": "Rectangle",
  "group": "File folders",
  "maker": null
 },
 {
  "id": 5366,
  "title": "White file folder labels",
  "label": "3 7/16 × ⅔ in",
  "cols": 2,
  "rows": 15,
  "shape": "Rectangle",
  "group": "File folders",
  "maker": null
 },
 {
  "id": 5395,
  "title": "Adhesive name badges",
  "label": "3⅜ × 2⅓ in",
  "cols": 2,
  "rows": 4,
  "shape": "Rectangle",
  "group": "Name badges",
  "maker": "/avery-5395-canva-template/#badge-maker"
 },
 {
  "id": 22806,
  "title": "Square product labels",
  "label": "2 × 2 in",
  "cols": 3,
  "rows": 4,
  "shape": "Square",
  "group": "Product labels",
  "maker": null
 },
 {
  "id": 22807,
  "title": "Round product labels",
  "label": "2 in diameter",
  "cols": 3,
  "rows": 4,
  "shape": "Round",
  "group": "Product labels",
  "maker": "/avery-22807-canva-template/#round-designer"
 },
 {
  "id": 5294,
  "title": "Round labels · 12-up",
  "label": "2½ in diameter",
  "cols": 3,
  "rows": 4,
  "shape": "Round",
  "group": "Product labels",
  "maker": null
 },
 {
  "id": 22830,
  "title": "Round labels · 9-up",
  "label": "2½ in diameter",
  "cols": 3,
  "rows": 3,
  "shape": "Round",
  "group": "Product labels",
  "maker": null
 }
];
const $=id=>document.getElementById(id),number=$('number'),category=$('category'),size=$('size'),match=$('match');
for(const [select,key] of [[category,'group'],[size,'label']]){
 for(const val of new Set(catalog.map(o=>o[key])))select.add(new Option(val,val));
}
function display(){
 const o=catalog.find(o=>String(o.id)===match.value);
 $('result').hidden=!o;
 if(!o)return;
 const n=o.rows*o.cols;
 $('product').textContent='Avery '+o.id;
 $('spec').textContent=o.title+' · '+o.label;
 $('grid').textContent=o.cols+' across × '+o.rows+' down · '+n+' labels per sheet';
 $('settings').textContent=[5160,5260,8160,18660].includes(o.id)?
 'Letter portrait · 2.625 in wide × 1 in high. For a manual table use 5 columns including two 0.125 in spacers, and 10 rows.':
 'Letter portrait · '+o.label+' per label. Check '+o.cols+' label positions per row and '+o.rows+' rows. Keep the imported template’s margins and spacers.'+(o.shape==='Round'?' Keep text inside the circle.':'');
 $('official').href='https://www.avery.com/templates/'+o.id;
 $('maker').href=o.maker||'/label-maker/';
 $('maker').textContent=o.maker?'Open matching PDF maker':'Browse available PDF makers';
 const sheet=$('sheet');
 sheet.style.setProperty('--columns',o.cols);
 sheet.style.setProperty('--rows',o.rows);
 sheet.className=o.shape;
 sheet.replaceChildren(...Array.from({length:n},()=>document.createElement('i')));
 $('caption').textContent='US Letter · '+n+' positions';
}
function filter(){
 const query=number.value.trim().replace(/^avery\s*/i,'').replace(/^#\s*/,'').trim();
 const items=catalog.filter(o=>(!query||String(o.id).startsWith(query))&&(!category.value||category.value===o.group)&&(!size.value||size.value===o.label));
 const previous=match.value;
 match.replaceChildren(...items.map(o=>new Option('Avery '+o.id+' · '+o.cols*o.rows+' up',o.id)));
 if(items.some(o=>String(o.id)===previous))match.value=previous;
 match.disabled=!items.length;
 $('count').textContent=items.length?items.length+(items.length===1?' match':' matches'):'No match. Clear the filters or check the package number.';
 display();
}
number.oninput=category.onchange=size.onchange=filter;
match.onchange=display;
$('reset').onclick=()=>{number.value=category.value=size.value='';match.value='';filter()};
filter();
})();
