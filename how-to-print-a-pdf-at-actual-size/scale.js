(()=>{
const $=id=>document.getElementById(id),put=(id,t)=>$(id).textContent=t,fmt=v=>String(+v.toFixed(4));
function draw(w,h,x,y){
 const k=Math.min(268/Math.max(w,x),178/Math.max(h,y));
 for(const [id,a,b] of [['target',w,h],['actual',x,y]]){
  for(const [attr,value] of Object.entries({x:150-k*a/2,y:105-k*b/2,width:k*a,height:k*b}))$(id).setAttribute(attr,value)
 }
}
function update(){
 const unit=$('unit').value,mm=unit==='mm',paper=$('paper').value;
 $('proof').href=paper+'-'+unit+'.pdf';put('proof','Download '+(paper==='a4'?'A4':'Letter')+' PDF · '+(mm?'100 mm':'4 in')+' square ↓');
 const [w,h,x,y,u,t]=['w','h','x','y','used','tol'].map(i=>$(i).valueAsNumber);
 $('details').hidden=true;draw(w>0&&h>0?w:1,w>0&&h>0?h:1,0,0);
 const say=(a,b)=>{put('result',a);put('advice',b)};
 if(![w,h,x,y].every(a=>a>=.001&&a<=100000)||!(u>=1&&u<=1000)||!(t>=0&&t<Math.min(w,h))){
 say('Enter your measurements','Enter four positive lengths in '+unit+', a scale from 1 to 1,000%, and an allowance from zero up to (but less than) the shorter target side.');return
 }
 draw(w,h,x,y);$('details').hidden=false;
 const a=w*u/x,b=h*u/y,lo=Math.max((w-t)*u/x,(h-t)*u/y),hi=Math.min((w+t)*u/x,(h+t)*u/y);
 put('wide','Width alone → '+fmt(a)+'%');put('high','Height alone → '+fmt(b)+'%');
 put('estimate','');put('rounded','');
 if(lo>hi+1e-9){say('One scale cannot fix both sides','Remeasure and check the paper feed. The two percentages below would each fix only one direction.');return}
 const ok=v=>v>=lo-1e-9&&v<=hi+1e-9;
 const ideal=(w+h)*u/(x+y),v=ok(u)?u:Math.min(Math.floor(hi*100+1e-8),Math.max(Math.ceil(lo*100-1e-8),Math.round(ideal*100)))/100;
 if(v<1||v>1000||!ok(v)){say('Check the available precision','No setting between 1% and 1,000% in steps of 0.01% fits. Check the original PDF and your measurements.');return}
 say(ok(u)?'Keep '+fmt(v)+'%':'Try '+fmt(v)+'% custom scale',ok(u)?'Both sides are within your allowance.':'Test one sheet at this setting and measure again.'+(v>100?' Check the edges for clipping.':''));
 function predict(z){return fmt(x*z/u)+' × '+fmt(y*z/u)+' '+unit}
 put('estimate','At '+fmt(v)+'% → '+predict(v));
 const whole=Math.min(Math.floor(hi+1e-9),Math.max(Math.ceil(lo-1e-9),Math.round(v)));
 put('rounded',ok(whole)?'Whole-number setting → '+whole+'% gives '+predict(whole):'No whole percentage meets both limits.')
}
function clear(){
 const mm=$('unit').value==='mm',fixed=$('ref').value==='square';
 for(const id of ['w','h']){$(id).readOnly=fixed;$(id).value=fixed?(mm?100:4):''}
 $('used').value=100;$('tol').value=mm?.5:.02;$('x').value=$('y').value='';update()
}
$('sample').onclick=()=>{$('unit').value='mm';$('ref').value='square';clear();$('x').value=$('y').value=98;update()};
$('reset').onclick=()=>{$('unit').value='in';$('ref').value='square';$('paper').value='letter';clear()};
$('ref').onchange=$('unit').onchange=$('paper').onchange=clear;
document.querySelectorAll('#maker input').forEach(el=>el.oninput=update);clear()
})();
