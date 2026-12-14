/* Mobile swipe (user order 2026-12-14, sirf mobile, PC par band):
   bag <-> checkout address <-> checkout payment.
   Swipe right = pehle page par wapas. Swipe left = agle page par,
   lekin sirf jab wo page pehle khul chuka ho; jo page khula hi
   nahi, swipe se wahan nahi ja sakte. Order swipe se kabhi
   submit nahi hota, order sirf submit button se hota hai.
   FIX 2026-12-14 (user complaint): swipe sirf page badalta hai,
   scroll par nahi laga. Jo touch zara bhi upar-neeche scroll
   kare, wo touch usi waqt cancel ho jata hai aur page kabhi
   nahi badalta. Sirf saaf dayein-bayein swipe, jis mein
   upar-neeche harkat na honay ke barabar ho, page badalta hai.
   Page badaltay waqt page dayein-bayein slide hota hai,
   upar-neeche scroll nahi hota. Form typing/selection,
   horizontal scroll areas aur Bayana slider par swipe page
   nahi badalta. */
(function(){
 if(!window.matchMedia||!matchMedia('(max-width:760px)').matches)return;
 var KEY='safa-swipe-opened-v1';
 function flags(){try{return JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch(e){return{}}}
 function mark(name){var f=flags();f[name]=true;try{sessionStorage.setItem(KEY,JSON.stringify(f))}catch(e){}}
 var page=/bag\.html/.test(location.pathname)?'bag':/checkout\.html/.test(location.pathname)?'checkout':null;
 if(!page)return;
 function step(){var b=document.querySelector('.steps button[aria-current="step"]');return b?Number(b.dataset.goto)||1:1}
 /* Swipe hint (user order 2026-12-14): pehli baar har step
    khule to halki si hint, side arrows ke saath "Swipe" likha,
    2 second mein fade ho jati hai. Sirf bag/address/payment
    steps par, scroll/touch mein koi rukawat nahi
    (pointer-events none). Site English hai, hint English mein. */
 var HINTKEY='safa-swipe-hint-v1';
 function hintSeen(){try{return JSON.parse(sessionStorage.getItem(HINTKEY)||'{}')}catch(e){return{}}}
 function showHint(name){
  var seen=hintSeen();if(seen[name])return;seen[name]=true;
  try{sessionStorage.setItem(HINTKEY,JSON.stringify(seen))}catch(e){}
  setTimeout(function(){
   if(document.querySelector('.safa-swipe-hint'))return;
   var h=document.createElement('div');
   h.className='safa-swipe-hint';h.setAttribute('aria-hidden','true');
   h.textContent='\u2039  Swipe  \u203A';
   h.style.cssText='position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:9999;pointer-events:none;background:rgba(59,11,20,.88);color:#FAF7F4;font:600 13px/1 system-ui,sans-serif;letter-spacing:.14em;padding:10px 18px;border-radius:999px;border:1px solid rgba(216,156,126,.65);opacity:0;transition:opacity .45s ease;white-space:nowrap';
   document.body.appendChild(h);
   requestAnimationFrame(function(){h.style.opacity='1';});
   setTimeout(function(){h.style.opacity='0';setTimeout(function(){h.remove();},500);},2000);
  },600);
 }
 function hintForStep(){showHint(page==='bag'?'bag':step()>=2?'payment':'address');}
 if(page==='bag'){mark('bag');hintForStep();}
 if(page==='checkout'){mark('address');if(step()>=2)mark('payment');hintForStep();
  var stepsEl=document.querySelector('.steps');
  if(stepsEl)new MutationObserver(function(){if(step()>=2)mark('payment');hintForStep();}).observe(stepsEl,{attributes:true,subtree:true,attributeFilter:['aria-current']});}
 function setStep(n){if(window.SAFA_SWIPE_STEP)window.SAFA_SWIPE_STEP(n);}
 /* Page dayein-bayein slide karke badlo, scroll bilkul nahi. */
 function slide(dir,done){
  var el=document.querySelector('main')||document.body;
  el.style.transition='transform .18s ease,opacity .18s ease';
  el.style.transform='translateX('+(dir===-1?60:-60)+'px)';
  el.style.opacity='0.25';
  setTimeout(function(){
   done();
   el.style.transition='none';
   el.style.transform='translateX('+(dir===-1?-60:60)+'px)';
   requestAnimationFrame(function(){
    el.style.transition='transform .18s ease,opacity .18s ease';
    el.style.transform='';el.style.opacity='';
    setTimeout(function(){el.style.transition='';},200);
   });
  },185);
 }
 function go(dir){ /* dir: 1 = agla (swipe left), -1 = pehla (swipe right) */
  var f=flags();
  if(page==='bag'){
   if(dir===1&&f.address)slide(dir,function(){location.href='checkout.html?selected=1';});
   return;
  }
  var s=step();
  if(dir===-1){
   if(s===1)slide(dir,function(){try{sessionStorage.setItem('safa-checkout-bag-return','1')}catch(e){}location.href='bag.html';});
   else slide(dir,function(){setStep(s-1);});
  }else{
   if(s===1&&f.payment)slide(dir,function(){setStep(2);});
   /* step 2/3 par swipe left kuch nahi karta: order swipe se
      kabhi submit nahi hoga. */
  }
 }
 var sx=0,sy=0,st=0,scrollY0=0,blocked=false,locked=false;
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
  blocked=guard(e.target);locked=false;
  sx=e.touches[0].clientX;sy=e.touches[0].clientY;st=Date.now();
  scrollY0=window.scrollY;
 },{passive:true});
 document.addEventListener('touchmove',function(e){
  if(blocked||e.touches.length!==1)return;
  var dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;
  /* Page zara bhi scroll hua to ye touch scroll hai, swipe nahi:
     isi waqt cancel, page kabhi nahi badlega. */
  if(Math.abs(window.scrollY-scrollY0)>3){blocked=true;return;}
  if(!locked){
   /* Shuru ki harkat hi faisla karti hai: upar-neeche harkat
      dayein-bayein se zyada ya barabar hui to scroll hai, cancel.
      Sirf saaf dayein-bayein harkat swipe lock karti hai. */
   if(Math.abs(dy)>12&&Math.abs(dy)>=Math.abs(dx)*0.6){blocked=true;return;}
   if(Math.abs(dx)>24&&Math.abs(dx)>Math.abs(dy)*2.5)locked=true;
  }else if(Math.abs(dy)>45){blocked=true;}
 },{passive:true});
 document.addEventListener('touchend',function(e){
  if(blocked||!locked||!e.changedTouches.length)return;
  if(Math.abs(window.scrollY-scrollY0)>3)return;
  var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
  if(Date.now()-st>800)return;
  /* Lamba saaf swipe hi page badalta hai: dayein-bayein kam az
     kam 90, upar-neeche 40 se zyada bilkul nahi. */
  if(Math.abs(dx)<90||Math.abs(dy)>40||Math.abs(dx)<Math.abs(dy)*3)return;
  go(dx<0?1:-1);
 },{passive:true});
 document.addEventListener('touchcancel',function(){blocked=true;locked=false;},{passive:true});
})();
