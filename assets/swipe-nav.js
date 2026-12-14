/* Mobile swipe (user order 2026-12-14, sirf mobile, PC par band):
   bag <-> checkout address <-> checkout payment.
   Swipe right = pehle page par wapas. Swipe left = agle page par,
   lekin sirf jab wo page pehle khul chuka ho; jo page khula hi
   nahi, swipe se wahan nahi ja sakte. Order swipe se kabhi
   submit nahi hota, order sirf submit button se hota hai.
   Lamba horizontal swipe hi page badalta hai, vertical scroll
   disturb nahi hota. Form typing/selection, horizontal scroll
   areas aur Bayana slider par swipe page nahi badalta. */
(function(){
 if(!window.matchMedia||!matchMedia('(max-width:760px)').matches)return;
 var KEY='safa-swipe-opened-v1';
 function flags(){try{return JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch(e){return{}}}
 function mark(name){var f=flags();f[name]=true;try{sessionStorage.setItem(KEY,JSON.stringify(f))}catch(e){}}
 var page=/bag\.html/.test(location.pathname)?'bag':/checkout\.html/.test(location.pathname)?'checkout':null;
 if(!page)return;
 function step(){var b=document.querySelector('.steps button[aria-current="step"]');return b?Number(b.dataset.goto)||1:1}
 if(page==='bag')mark('bag');
 if(page==='checkout'){mark('address');if(step()>=2)mark('payment');
  new MutationObserver(function(){if(step()>=2)mark('payment')}).observe(document.querySelector('.steps'),{attributes:true,subtree:true,attributeFilter:['aria-current']});}
 function setStep(n){if(window.SAFA_SWIPE_STEP)window.SAFA_SWIPE_STEP(n);}
 function go(dir){ /* dir: 1 = agla (swipe left), -1 = pehla (swipe right) */
  var f=flags();
  if(page==='bag'){if(dir===1&&f.address)location.href='checkout.html?selected=1';return;}
  var s=step();
  if(dir===-1){
   if(s===1){try{sessionStorage.setItem('safa-checkout-bag-return','1')}catch(e){}location.href='bag.html';}
   else setStep(s-1);
  }else{
   if(s===1&&f.payment)setStep(2);
   /* step 2/3 par swipe left kuch nahi karta: order swipe se
      kabhi submit nahi hoga. */
  }
 }
 var sx=0,sy=0,st=0,blocked=false;
 function guard(t){
  if(!t||!t.closest)return false;
  if(t.closest('input,textarea,select,[contenteditable="true"],.bayana-range,dialog[open],.drawer.open,.modal.open'))return true;
  var el=t;
  while(el&&el!==document.body){
   if(el.scrollWidth>el.clientWidth+4){var o=getComputedStyle(el).overflowX;if(o==='auto'||o==='scroll')return true;}
   el=el.parentElement;
  }
  if(window.getSelection&&String(window.getSelection()).length)return true;
  return false;
 }
 document.addEventListener('touchstart',function(e){
  if(e.touches.length!==1){blocked=true;return;}
  blocked=guard(e.target);
  sx=e.touches[0].clientX;sy=e.touches[0].clientY;st=Date.now();
 },{passive:true});
 document.addEventListener('touchend',function(e){
  if(blocked||!e.changedTouches.length)return;
  var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
  if(Date.now()-st>1000)return;
  if(Math.abs(dx)<70||Math.abs(dx)<Math.abs(dy)*1.8)return;
  go(dx<0?1:-1);
 },{passive:true});
})();
