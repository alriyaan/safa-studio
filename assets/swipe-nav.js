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
 /* Slide preview iframe, asal page nahi: andar swipe logic
    dobara nahi chalti. */
 if(/safademoframe=1/.test(location.search))return;
 var KEY='safa-swipe-opened-v1';
 function flags(){try{return JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch(e){return{}}}
 function mark(name){var f=flags();f[name]=true;try{sessionStorage.setItem(KEY,JSON.stringify(f))}catch(e){}}
 var page=/bag\.html/.test(location.pathname)?'bag':/checkout\.html/.test(location.pathname)?'checkout':/manual-payment\.html/.test(location.pathname)?'final':'site';
 if(!page)return;
 /* Box ke andar se swipe (2026-12-14 user order): page/cards par
    touch-action pan-y, taake browser upar-neeche scroll khud
    sambhale aur dayein-bayein swipe JS ko mile, beech mein
    touchcancel na ho. Horizontal scrollers aur slider/input
    apni jagah waisay hi rehte hain. */
 var taStyle=document.createElement('style');
 taStyle.textContent='main,section,article,.checkout-card,.order-card,.bayana,.payment-options,.steps,.bag-page,.bag-brief,.full-bag-list,.card,.wrap,.product-card,.shop-grid,.products-grid{touch-action:pan-y}input,textarea,select,.bayana-range{touch-action:auto}';
 document.head.appendChild(taStyle);
 /* Poori website swipe (2026-12-14 user order): har mobile page
    par swipe right = peeche khulay hue page par, swipe left =
    aagay sirf tab jab wo page pehle khul chuka ho aur user
    peeche aaya ho. Session stack se pata chalta hai. */
 var STACKKEY='safa-swipe-stack-v1';
 function stackState(){try{return JSON.parse(sessionStorage.getItem(STACKKEY)||'{"stack":[],"idx":-1}')}catch(e){return{stack:[],idx:-1}}}
 function saveStack(st){try{sessionStorage.setItem(STACKKEY,JSON.stringify(st))}catch(e){}}
 var curUrl=location.pathname+location.search;
 var st=stackState();
 if(st.stack[st.idx]===curUrl){}
 else if(st.stack[st.idx-1]===curUrl)st.idx--;
 else if(st.stack[st.idx+1]===curUrl)st.idx++;
 else{st.stack=st.stack.slice(0,st.idx+1);st.stack.push(curUrl);st.idx=st.stack.length-1;}
 if(st.stack.length>40){st.stack=st.stack.slice(st.stack.length-40);st.idx=st.stack.length-1;}
 saveStack(st);
 function step(){var b=document.querySelector('.steps button[aria-current="step"]');return b?Number(b.dataset.goto)||1:1}
 /* Swipe hint LOGIC (user final 2026-12-14): user jis page
    par hai sirf BACK hint; agla page band hai to next hint
    bilkul nahi. Jab wo peeche aa jaye kisi page se, tab
    FORWARD hint dikhao kyunke agla page khula hai (mostly
    user peeche hi aata hai). Bag pehla page hai: pehli baar
    koi hint nahi, checkout se peeche aane par forward hint.
    Address/payment par pehli baar sirf back hint. Har step
    par har direction ki hint session mein sirf ek baar.
    2 second mein fade, scroll/touch mein rukawat nahi
    (pointer-events none). Site English, hint English mein.
    Swipe right = back, swipe left = next page. */
 var HINTKEY='safa-swipe-hint-v2';
 function hintSeen(){try{return JSON.parse(sessionStorage.getItem(HINTKEY)||'{}')}catch(e){return{}}}
 function showHint(name,text){
  /* Homepage par bara swipe text aata hai, chhoti hint nahi. */
  if(/(^|\/)(index\.html)?$/.test(location.pathname))return;
  var seen=hintSeen();if(seen[name])return;seen[name]=true;
  try{sessionStorage.setItem(HINTKEY,JSON.stringify(seen))}catch(e){}
  setTimeout(function(){
   var old=document.querySelector('.safa-swipe-hint');if(old)old.remove();
   var h=document.createElement('div');
   h.className='safa-swipe-hint';h.setAttribute('aria-hidden','true');
   h.textContent=text;
   h.style.cssText='position:fixed;left:50%;bottom:104px;transform:translateX(-50%);z-index:9999;pointer-events:none;background:rgba(59,11,20,.88);color:#FAF7F4;font:600 13px/1 system-ui,sans-serif;letter-spacing:.08em;padding:10px 18px;border-radius:999px;border:1px solid rgba(216,156,126,.65);opacity:0;transition:opacity .45s ease;white-space:nowrap';
   document.body.appendChild(h);
   requestAnimationFrame(function(){h.style.opacity='1';});
   setTimeout(function(){h.style.opacity='0';setTimeout(function(){h.remove();},500);},2000);
  },600);
 }
 var BACK='Swipe right to go back  \u203A';
 var FWD='\u2039  Swipe left for next page';
 if(page==='bag'){
  var wasCheckout=!!flags().address;
  mark('bag');
  /* Pehli baar bag par koi hint nahi (peeche kuch nahi,
     agla band hai). Checkout khul chuka hai matlab user
     peeche aaya hai: tab forward hint. */
  if(wasCheckout)showHint('bag-fwd',FWD);
 }
 if(page==='final'){
  mark('final');
  showHint('final-back',BACK);
 }
 if(page==='site'){
  if(st.idx<st.stack.length-1)showHint('site-fwd-'+location.pathname,FWD);
  else if(st.idx>0)showHint('site-back-'+location.pathname,BACK);
 }
 if(page==='checkout'){
  var prevStep=step();
  mark('address');if(prevStep>=2)mark('payment');
  /* Payment pehle khul chuka aur ab address par hain matlab
     peeche aaye hain: forward hint. Warna sirf back hint.
     Payment step par sirf back hint, next kabhi nahi
     (order swipe se submit nahi hota). */
  if(prevStep>=2)showHint('payment-back',BACK);
  else if(flags().payment)showHint('address-fwd',FWD);
  else showHint('address-back',BACK);
  var stepsEl=document.querySelector('.steps');
  if(stepsEl)new MutationObserver(function(){
   if(page==='final'){
   /* Final page se swipe right = checkout par wapas.
      Swipe left kuch nahi karta: order swipe se kabhi
      submit nahi hoga. */
   if(dir===-1)slide(dir,null,'checkout.html'+(/buyNow=1/.test(location.search)?'?buyNow=1':'?selected=1'));
   return;
  }
  var s=step();if(s===prevStep)return;
   if(s>=2){mark('payment');showHint('payment-back',BACK);}
   else if(s<prevStep)showHint('address-fwd',FWD);
   prevStep=s;
  }).observe(stepsEl,{attributes:true,subtree:true,attributeFilter:['aria-current']});}
 function setStep(n){if(window.SAFA_SWIPE_STEP)window.SAFA_SWIPE_STEP(n);}
 /* Page-change smoothness (user order 2026-12-14 16:33): page
    ghaib ho ke nahi aayega. Puranay page ki copy (clone) aik
    taraf slide out hoti hai aur naya page/step usi waqt doosri
    taraf se us ki jagah slide in hota hai, dono transition ke
    doran aik saath screen par nazar aatay hain, khaali/ghaib
    wala pal bilkul nahi. Doosray page ke liye naya page pehle
    chhupay iframe mein load hota hai, phir dono saath chaltay
    hain, aakhir mein asal navigation hota hai aur naya page
    apni jagah par khara milta hai, jump nahi. */
 function pageClone(){
  var W=window.innerWidth,H=window.innerHeight;
  var wrap=document.createElement('div');
  wrap.setAttribute('aria-hidden','true');
  wrap.style.cssText='position:fixed;left:0;top:0;width:'+W+'px;height:'+H+'px;z-index:9990;overflow:hidden;pointer-events:none;background:#FAF7F4';
  var inner=document.createElement('div');
  inner.style.cssText='width:'+W+'px;transform:translateY('+(-window.scrollY)+'px)';
  Array.prototype.slice.call(document.body.childNodes).forEach(function(n){
   if(n.nodeType!==1)return;
   if(n.tagName==='SCRIPT')return;
   if(n.classList&&(n.classList.contains('safa-swipe-hint')))return;
   inner.appendChild(n.cloneNode(true));
  });
  /* Chhupay hue modal/success/drawer clone mein na aayen,
     sirf jo screen par dikh raha hai wahi slide ho. */
  inner.querySelectorAll('[hidden],dialog,.modal,.drawer,.toast,#checkoutSuccess').forEach(function(n){n.remove();});
  wrap.appendChild(inner);
  /* Amount wali patti page ke saath (user 2026-12-14 16:58):
     bottom bar fixed hoti hai, clone ke andar wo page ki poori
     lambai ke neeche chali jati thi, is liye slide ke doran
     neeche khaali hota tha aur amount baad mein achanak aata
     tha. Asal bar ki copy ko clone wrap mein bilkul usi jagah
     pin karo jahan screen par hai, taake patti page ke saath
     hi slide kare, kisi frame mein neeche khaali na ho. */
  ['.bottom-bar','.bag-checkout-bar'].forEach(function(sel){
   var orig=document.querySelector(sel);
   var copy=inner.querySelector(sel);
   if(copy)copy.remove();
   if(!orig)return;
   var r=orig.getBoundingClientRect();
   if(r.height<10||r.bottom<0||r.top>H)return;
   var bar=orig.cloneNode(true);
   bar.style.cssText+=';position:absolute!important;left:'+Math.round(r.left)+'px!important;top:'+Math.round(r.top)+'px!important;right:auto!important;bottom:auto!important;width:'+Math.round(r.width)+'px!important;margin:0!important;transform:none!important';
   wrap.appendChild(bar);
  });
  document.documentElement.appendChild(wrap);
  return wrap;
 }
 function easeIO(k){return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;}
 /* dir: 1 = naya page left se aaye, purana right jaye (swipe
    right/back). -1 = naya right se, purana left (swipe left/
    aagay). apply() step change ke liye, targetUrl doosray
    page ke liye. onProgress(e) transition progress ke liye. */
 var preloads={};
 function preloadPage(url){
  if(!url||preloads[url])return;
  var f=document.createElement('iframe');
  f.setAttribute('aria-hidden','true');
  f.style.cssText='position:fixed;left:-9999px;top:0;width:'+window.innerWidth+'px;height:'+window.innerHeight+'px;border:0;visibility:hidden;pointer-events:none';
  f.src=url+(url.indexOf('?')>-1?'&':'?')+'safademoframe=1';
  document.documentElement.appendChild(f);
  preloads[url]=f;
 }
 function pageTransition(dir,dur,apply,targetUrl,onProgress,done,previewStep){
  var W=window.innerWidth,H=window.innerHeight;
  var clone=pageClone();
  var incoming=null,started=false,inBar=null;
  function begin(){
   if(started)return;started=true;
   if(apply)apply();
   if(!targetUrl){
    document.body.style.transition='none';
    document.body.style.willChange='transform';
    document.body.style.transform='translateX('+(-dir*W)+'px)';
    /* Step change mein body transform se asal fixed bottom bar
       page ke neeche chali jati hai. Us ki copy fixed overlay
       mein page ke saath slide karo (user 16:58 amount patti). */
    var ob=document.querySelector('.bottom-bar,.bag-checkout-bar');
    if(ob){
     var br=ob.getBoundingClientRect();
     if(br.height>=10){
      inBar=ob.cloneNode(true);
      inBar.style.cssText+=';position:fixed!important;left:'+Math.round(br.left)+'px!important;top:'+Math.round(br.top)+'px!important;right:auto!important;bottom:auto!important;width:'+Math.round(br.width)+'px!important;margin:0!important;z-index:9991;pointer-events:none;transform:translateX('+(-dir*W)+'px)';
      document.documentElement.appendChild(inBar);
     }
    }
   }
   var t0=null;
   function frame(ts){
    if(!t0)t0=ts;
    var k=Math.min(1,(ts-t0)/dur),e=easeIO(k);
    clone.style.transform='translateX('+Math.round(dir*W*e)+'px)';
    if(incoming)incoming.style.transform='translateX('+Math.round(-dir*W*(1-e))+'px)';
    else{document.body.style.transform='translateX('+Math.round(-dir*W*(1-e))+'px)';
     if(inBar)inBar.style.transform='translateX('+Math.round(-dir*W*(1-e))+'px)';}
    if(onProgress)onProgress(e);
    if(k<1)requestAnimationFrame(frame);
    else{
     clone.remove();if(inBar)inBar.remove();
     document.body.style.transform='';document.body.style.willChange='';
     /* END flash fix (user phone 2026-12-14 16:39): doosray page
        par jatay waqt incoming iframe NAHI hatana. Pehle iframe
        hat jata tha aur asal navigation se pehle peeche wala
        purana page aik dafa phir
        nazar aa kar ghaib hota tha. Ab naya page iframe mein
        apni jagah khara rehta hai, done() asal navigation karta
        hai, browser naya page paint karne tak yahi dikhta hai,
        puranay page ki jhalak bilkul nahi. Navigation kisi wajah
        se na ho to 6 second baad safai ho jati hai. */
     if(incoming)setTimeout(function(){if(incoming.parentNode)incoming.remove();},6000);
     if(done)done();
    }
   }
   requestAnimationFrame(frame);
  }
  if(targetUrl){
   incoming=preloads[targetUrl]||document.createElement('iframe');
   delete preloads[targetUrl];
   incoming.setAttribute('aria-hidden','true');
   incoming.style.cssText='position:fixed;left:0;top:0;width:'+W+'px;height:'+H+'px;border:0;z-index:9989;pointer-events:none;background:#FAF7F4;visibility:visible;transform:translateX('+(-dir*W)+'px)';
   if(!incoming.src)incoming.src=targetUrl+(targetUrl.indexOf('?')>-1?'&':'?')+'safademoframe=1';
   if(!incoming.parentNode)document.documentElement.appendChild(incoming);
   var loaded=false;
   var onIncomingLoad=function(){
    loaded=true;
    /* START fix (user phone 2026-12-14 16:40): saved address ki
       wajah se checkout khud payment step par khulta hai, is liye
       click ke baad pehle payment page nazar aata tha. Preview
       iframe ko slide se pehle majbooran usi step par rakho jo
       dikhana hai. */
    /* ASAL page poora (user 16:52): preview mein koi hissa
       chhupana nahi, koi simple page nahi. Page jaisa asal
       khulta hai waisa hi slide mein aata hai. */
    try{if(incoming.contentWindow)incoming.contentWindow.scrollTo(0,0);}catch(e){}
    /* Amount patti tayyar ho tab slide shuru karo (user 16:58):
       naye page ki bottom bar mein amount bhar jaye, phir page
       move ho, taake pehle khaali phir amount wala jhatka na ho. */
    var tries=0;
    (function waitBar(){
     var ready=true;
     try{
      var d=incoming.contentDocument;
      var amt=d&&d.querySelector('#bottomSubtotal,#fullBagSubtotal,.bag-checkout-bar .subtotal strong,.bag-checkout-bar strong');
      if(amt&&/PKR\s*0\b/.test(amt.textContent))ready=false;
      var bar=d&&d.querySelector('.bottom-bar,.bag-checkout-bar');
      if(bar){bar.style.setProperty('position','fixed','important');bar.style.setProperty('left','0','important');bar.style.setProperty('right','0','important');bar.style.setProperty('bottom','0','important');bar.style.setProperty('visibility','visible','important');bar.style.setProperty('opacity','1','important');}
      else if(/bag\.html|checkout\.html/.test(targetUrl))ready=false;
     }catch(e){}
     if(ready||++tries>10)setTimeout(begin,30);
     else setTimeout(waitBar,50);
    })();
   };
   incoming.onload=onIncomingLoad;
   try{
    if(incoming.contentDocument&&incoming.contentDocument.readyState==='complete'&&incoming.contentWindow&&incoming.contentWindow.location.href!=='about:blank')onIncomingLoad();
   }catch(e){}
   setTimeout(function(){if(!loaded)begin();},1500);
  }else begin();
 }
 /* Asal swipe: wahi smooth dono-page transition, fade/ghaib nahi. */
 function slide(dir,apply,targetUrl){
  pageTransition(-dir,340,apply,targetUrl,null,function(){
   if(targetUrl)location.href=targetUrl;
  },/checkout\.html/.test(targetUrl||'')?(page==='final'?2:1):0);
 }
 function go(dir){ /* dir: 1 = agla (swipe left), -1 = pehla (swipe right) */
  var f=flags();
  if(page==='site'){
   var st2=stackState();
   if(dir===-1&&st2.idx>0)slide(dir,null,st2.stack[st2.idx-1]);
   else if(dir===1&&st2.idx<st2.stack.length-1)slide(dir,null,st2.stack[st2.idx+1]);
   return;
  }
  if(page==='bag'){
   if(dir===1&&f.address)slide(dir,null,'checkout.html?selected=1');
   else if(dir===-1){var st3=stackState();if(st3.idx>0)slide(dir,null,st3.stack[st3.idx-1]);}
   return;
  }
  if(page==='final'){
   /* Final page se swipe right = checkout par wapas.
      Swipe left kuch nahi karta: order swipe se kabhi
      submit nahi hoga. */
   if(dir===-1)slide(dir,null,'checkout.html'+(/buyNow=1/.test(location.search)?'?buyNow=1':'?selected=1'));
   return;
  }
  var s=step();
  if(dir===-1){
   if(s===1)slide(dir,function(){try{sessionStorage.setItem('safa-checkout-bag-return','1')}catch(e){}},'bag.html');
   else slide(dir,function(){setStep(s-1);});
  }else{
   if(s===1&&f.payment)slide(dir,function(){setStep(2);});
   else if(s>=2&&f.final)slide(dir,null,'manual-payment.html'+(/buyNow=1/.test(location.search)?'?buyNow=1':'?selected=1'));
   /* Final page pehle khula ho tabhi aagay jata hai; order
      swipe se kabhi submit nahi hota. */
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
  if(!locked&&Math.abs(window.scrollY-scrollY0)>10){blocked=true;return;}
  if(!locked){
   /* Shuru ki harkat hi faisla karti hai: upar-neeche harkat
      dayein-bayein se zyada ya barabar hui to scroll hai, cancel.
      Sirf saaf dayein-bayein harkat swipe lock karti hai. */
   if(Math.abs(dy)>16&&Math.abs(dy)>=Math.abs(dx)){blocked=true;return;}
   if(Math.abs(dx)>18&&Math.abs(dx)>Math.abs(dy)*1.8)locked=true;
  }else if(Math.abs(dy)>60){blocked=true;}
 },{passive:true});
 document.addEventListener('touchend',function(e){
  if(blocked||!locked||!e.changedTouches.length)return;
  if(!locked&&Math.abs(window.scrollY-scrollY0)>10)return;
  var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
  if(Date.now()-st>900)return;
  /* Lamba saaf swipe hi page badalta hai: dayein-bayein kam az
     kam 90, upar-neeche 40 se zyada bilkul nahi. */
  if(Math.abs(dx)<80||Math.abs(dy)>55||Math.abs(dx)<Math.abs(dy)*2.2)return;
  var suppress=function(ev){ev.preventDefault();ev.stopPropagation();document.removeEventListener('click',suppress,true);};
  document.addEventListener('click',suppress,true);
  setTimeout(function(){document.removeEventListener('click',suppress,true);},400);
  go(dx<0?1:-1);
 },{passive:true});
 document.addEventListener('touchcancel',function(){blocked=true;locked=false;},{passive:true});
 /* Start wala swipe text (user order 2026-12-17): lamba haath
    wala demo khatam. Mobile homepage khultay hi sirf bara sa
    text beech mein aata hai, 3 second rehta hai taake user
    parh le, phir khud gayab. Tap karne par foran band.
    Page ka kaam nahi rukta (pointer-events sirf overlay par,
    band hotay hi hat jata hai). Sirf mobile (upar wali
    max-width check), PC par bilkul nahi. Asal swipe page
    badalna bilkul waisa hi hai. */
 function swipeStartText(){
  if(!/(^|\/)(index\.html)?$/.test(location.pathname))return;
  var ov=document.createElement('div');
  ov.setAttribute('aria-hidden','true');
  ov.style.cssText='position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(59,11,20,.45);opacity:0;transition:opacity .3s ease';
  ov.innerHTML='<div style="background:#3B0B14;color:#FAF7F4;border:1px solid rgba(216,156,126,.7);border-radius:20px;padding:26px 28px;text-align:center;font:700 28px/1.35 system-ui,sans-serif;letter-spacing:.01em;max-width:320px;box-shadow:0 18px 44px rgba(59,11,20,.45)">Swipe left or right to move between pages</div>';
  document.documentElement.appendChild(ov);
  requestAnimationFrame(function(){ov.style.opacity='1';});
  var gone=false;
  function hide(){
   if(gone)return;gone=true;
   ov.style.opacity='0';
   setTimeout(function(){ov.remove();},320);
  }
  ov.addEventListener('touchstart',hide,{passive:true});
  ov.addEventListener('click',hide);
  setTimeout(hide,3000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',swipeStartText);
 else swipeStartText();
})();
