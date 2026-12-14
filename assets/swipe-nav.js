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
 /* Demo mein amount patti hide (user order 2026-12-14 18:28):
    swipe demo ke dauran neeche amount/payment wali patti bilkul
    nahi dikhegi, sirf page dikhega. Demo khatam hotay hi patti
    normal wapis. Asal (bina demo) page par patti waisi hi hai. */
 var demoActive=false;
 function setDemoBarsHidden(on){
  var el=document.getElementById('safa-demo-hide-bars');
  if(on&&!el){
   el=document.createElement('style');el.id='safa-demo-hide-bars';
   el.textContent='.bottom-bar,.bag-checkout-bar{display:none!important}';
   document.head.appendChild(el);
  }else if(!on&&el)el.remove();
 }
 if(/safademoframe=1/.test(location.search)){
  /* Transition preview iframe, asal page nahi. Demo preview mein
     patti iframe ke andar se hi hide, slide ke doran bhi nahi
     dikhegi. Asal swipe preview mein patti waisi hi dikhti hai. */
  var _hide=/safademohidebar=1/.test(location.search);
  if(!_hide){try{
   var _st=JSON.parse(sessionStorage.getItem('safa-swipe-demo-stage-v4')||'null');
   _hide=!!(_st&&Date.now()-_st.t<60000);
  }catch(e){}}
  if(_hide)setDemoBarsHidden(true);
  return;
 }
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
 /* Stage wala page khultay hi, paint se pehle, patti hide kar
    do taake aik frame ke liye bhi nazar na aaye. */
 try{
  var _ds=JSON.parse(sessionStorage.getItem('safa-swipe-demo-stage-v4')||'null');
  if(_ds&&Date.now()-_ds.t<60000&&
     ((_ds.s==='bag'||_ds.s==='back')&&/bag\.html/.test(location.pathname)||
      _ds.s==='pay'&&/checkout\.html/.test(location.pathname)))
   setDemoBarsHidden(true);
 }catch(e){}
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
  /* Demo chal raha ho ya homepage par demo aana ho to chhoti
     hint nahi dikhti, sirf haath dikhta hai. TESTING MODE
     (user order 2026-12-14): demo har dafa show hota hai,
     single-time wali setting filhal band hai. */
  try{
   if(sessionStorage.getItem('safa-swipe-demo-stage-v4'))return;
   if(/(^|\/)(index\.html)?$/.test(location.pathname))return;
  }catch(e){}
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
   /* Demo mein patti clone mein bhi nahi aayegi (18:28 order). */
   if(!orig||demoActive)return;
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
    page ke liye. onProgress(e) haath ko saath chalanay ke liye. */
 var preloads={};
 function preloadPage(url){
  if(!url||preloads[url])return;
  var f=document.createElement('iframe');
  f.setAttribute('aria-hidden','true');
  f.style.cssText='position:fixed;left:-9999px;top:0;width:'+window.innerWidth+'px;height:'+window.innerHeight+'px;border:0;visibility:hidden;pointer-events:none';
  f.src=url+(url.indexOf('?')>-1?'&':'?')+'safademoframe=1'+(demoActive?'&safademohidebar=1':'');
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
    var ob=demoActive?null:document.querySelector('.bottom-bar,.bag-checkout-bar');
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
        purana page (demo ke aakhir mein checkout) aik dafa phir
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
   if(!incoming.src)incoming.src=targetUrl+(targetUrl.indexOf('?')>-1?'&':'?')+'safademoframe=1'+(demoActive?'&safademohidebar=1':'');
   if(!incoming.parentNode)document.documentElement.appendChild(incoming);
   var loaded=false;
   var onIncomingLoad=function(){
    loaded=true;
    /* START fix (user phone 2026-12-14 16:40): saved address ki
       wajah se checkout khud payment step par khulta hai, is liye
       click ke baad pehle payment page nazar aata tha. Preview
       iframe ko slide se pehle majbooran usi step par rakho jo
       dikhana hai: demo mein pehla page checkout/address step. */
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
      if(amt&&/PKR\s*0\b/.test(amt.textContent)&&!demoActive)ready=false;
      var bar=d&&d.querySelector('.bottom-bar,.bag-checkout-bar');
      if(bar&&demoActive){bar.style.setProperty('display','none','important');}
      else if(bar){bar.style.setProperty('position','fixed','important');bar.style.setProperty('left','0','important');bar.style.setProperty('right','0','important');bar.style.setProperty('bottom','0','important');bar.style.setProperty('visibility','visible','important');bar.style.setProperty('opacity','1','important');}
      else if(/bag\.html|checkout\.html/.test(targetUrl)&&!demoActive)ready=false;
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
 /* Swipe sikhane wali animation (user final scope 2026-12-14,
    Option 3 wala bara haath, haath ki back hamari taraf):
    HOMEPAGE se pehli dafa shuru. Haath right swipe karay to asal
    checkout page, phir right swipe payment page, phir right
    swipe final payment page (naam pill mein dikhta hai). Phir
    left swipe wapis payment, left swipe wapis checkout, left
    swipe wapis homepage. Poori der user ka touch band, khatam
    par touch khul jata hai. Demo mein asal order kabhi nahi
    banta, sirf pages dikhte hain: demo item/address aarzi lagta
    hai aur khatam par user ka asal cart/address wapis aa jata
    hai. TESTING MODE (user order 2026-12-14): single-time
    wali setting hata di hai, demo har dafa show hota hai
    multiple times taake user test kar sakay. Sirf mobile. */
 var DEMOKEY='safa-swipe-demo-v4';
 var STAGEKEY='safa-swipe-demo-stage-v4';
 var BACKUPKEY='safa-swipe-demo-backup-v3';
 var scriptSrc=(document.currentScript&&document.currentScript.src)||'';
 var isHome=/(^|\/)(index\.html)?$/.test(location.pathname);
 var isCheckout=/\/checkout\.html$/.test(location.pathname);
 var isBag=/\/bag\.html$/.test(location.pathname);
 var isFinal=/\/manual-payment\.html$/.test(location.pathname);
 function isReload(){
  try{
   var n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
   if(n)return n.type==='reload';
   return !!(performance.navigation&&performance.navigation.type===1);
  }catch(e){return false;}
 }
 function demoStage(){
  try{
   var raw=sessionStorage.getItem(STAGEKEY);if(!raw)return '';
   var o=JSON.parse(raw);
   if(!o||Date.now()-o.t>60000){sessionStorage.removeItem(STAGEKEY);return '';}
   return o.s||'';
  }catch(e){return '';}
 }
 function setStage(v){
  try{
   if(v)sessionStorage.setItem(STAGEKEY,JSON.stringify({s:v,t:Date.now()}));
   else sessionStorage.removeItem(STAGEKEY);
  }catch(e){}
 }
 function seedDemoData(){
  try{
   var backup={
    sel:sessionStorage.getItem('safa-selected-cart-v1'),
    state:sessionStorage.getItem('safa-checkout-preview-state-v1'),
    manS:sessionStorage.getItem('safa-manual-preview'),
    manL:localStorage.getItem('safa-manual-preview'),
    book:localStorage.getItem('safa-local-address-book-v1'),
    cart:localStorage.getItem('safa-studio-cart-v3')
   };
   sessionStorage.setItem(BACKUPKEY,JSON.stringify(backup));
   /* Demo mein hamesha aik hi demo item (2026-12-14 amount
      match fix): pehle user ke cart/selection se bag par aik
      amount aur checkout par doosra (10 guna) aa sakta tha.
      Ab bag aur checkout dono par wahi aik item, wahi amount.
      Cart khaali ho to bhi koi masla nahi. User ka asal cart
      demo khatam honay par restoreDemoData se wapis aa jata hai. */
   var selObj={'jewellery-02':1};
   sessionStorage.setItem('safa-selected-cart-v1',JSON.stringify(selObj));
   localStorage.setItem('safa-studio-cart-v3',JSON.stringify(selObj));
   sessionStorage.removeItem('safa-checkout-preview-state-v1');
   var book=[];try{book=JSON.parse(backup.book||'[]');}catch(e){}
   if(!Array.isArray(book)||!book.length){
    localStorage.setItem('safa-local-address-book-v1',JSON.stringify([{
     id:'safa-demo-addr',name:'Demo',phone:'03000000000',city:'Faisalabad',
     area:'Demo Area',address:'Demo address, sirf swipe demo ke liye',
     landmark:'',isDefault:true
    }]));
   }
   var preview=JSON.stringify({
    items:[{id:'jewellery-02',name:'Oval Greenstone Earrings',
     image:'assets/products/jewellery-02.webp',price:1850,q:1,size:'',color:''}],
    gross:1850,cartDiscount:0,couponDiscount:0,total:1850,partial:false,
    method:'jazzcash',orderNumber:'DEMO',orderTotal:2049,phone:''
   });
   sessionStorage.setItem('safa-manual-preview',preview);
   localStorage.setItem('safa-manual-preview',preview);
  }catch(e){}
 }
 function restoreDemoData(){
  try{
   var b=JSON.parse(sessionStorage.getItem(BACKUPKEY)||'null');
   sessionStorage.removeItem(BACKUPKEY);
   if(!b)return;
   function put(store,k,v){if(v===null||v===undefined)store.removeItem(k);else store.setItem(k,v);}
   put(sessionStorage,'safa-selected-cart-v1',b.sel);
   put(sessionStorage,'safa-checkout-preview-state-v1',b.state);
   put(sessionStorage,'safa-manual-preview',b.manS);
   put(localStorage,'safa-manual-preview',b.manL);
   put(localStorage,'safa-local-address-book-v1',b.book);
   put(localStorage,'safa-studio-cart-v3',b.cart);
  }catch(e){}
 }
 function markDemoDone(){
  /* Testing mode: koi single-time nishan nahi lagta, purana
     nishan bhi saaf kar do taake demo sirf refresh par aaye, bina refresh nahi. */
  try{localStorage.removeItem(DEMOKEY);}catch(e){}
  setStage('');restoreDemoData();setDemoBarsHidden(false);
 }
 function swipeDemo(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var stage=demoStage(),mode='';
  if(isHome&&stage==='arrive')mode='arrive';
  else if(isBag&&stage==='bag')mode='bag';
  else if(isCheckout&&stage==='pay')mode='pay';
  else if(isBag&&stage==='back')mode='back';
  else if(isHome&&!stage&&isReload())mode='home';
  /* User order 2026-12-14 16:24: demo SIRF page refresh par.
     Bina refresh homepage par wapis aane (navigate/back) se
     demo bilkul nahi aata. Testing mode mein bhi sirf refresh. */
  else{if(stage){setStage('');restoreDemoData();}setDemoBarsHidden(false);return;}
  /* Patti preload se pehle hi hide, taake preview iframe mein
     bhi slide ke doran nazar na aaye. */
  demoActive=true;setDemoBarsHidden(true);
  var handUrl=(scriptSrc?scriptSrc.replace(/swipe-nav\.js.*$/,'swipe-hand.webp?v=3'):'assets/swipe-hand.webp?v=3');
  var img=new Image();img.src=handUrl;
  if(mode==='home'){seedDemoData();preloadPage('bag.html');}
  else if(mode==='bag')preloadPage('checkout.html?selected=1');
  else if(mode==='pay'||mode==='back')preloadPage(mode==='pay'?'bag.html':'index.html');
  setTimeout(function(){runDemo(mode,handUrl);},mode==='home'?150:120);
  function runDemo(mode,handUrl){
   /* Sequence (user final 2026-12-14): pehle sirf "Swipe right"
      likha aata hai, finger smooth khari rehti hai, kuch nahi
      karti. Phir finger move shuru karti hai, arrow movement ke
      END par show hota hai, front par nahi. Poora page aik hi
      smooth slide mein next page par jata hai, koi jhatka nahi.
      Aise hi "Swipe left" par left wala page. Do pages right,
      do pages left wapis homepage. Haath preview-backhand wala,
      chhota size. */
   var DEMOW=window.innerWidth,DEMOH=window.innerHeight;
   var arriveName={co:'Checkout',final:'Final payment',back:'Payment',arrive:''}[mode]||'';
   var ov=document.createElement('div');
   ov.setAttribute('aria-hidden','true');
   ov.style.cssText='position:fixed;left:0;top:0;width:'+DEMOW+'px;height:'+DEMOH+'px;z-index:10000;touch-action:none;opacity:0;transition:opacity .25s ease;overflow:hidden';
   ov.innerHTML='<div class="safa-demo-pill" style="position:absolute;left:'+(DEMOW/2)+'px;top:'+Math.round(DEMOH*.12)+'px;transform:translateX(-50%);background:rgba(59,11,20,.95);color:#fff;font:700 24px/1 system-ui,sans-serif;padding:14px 34px;border-radius:999px;letter-spacing:.01em;white-space:nowrap;opacity:0;transition:opacity .25s ease"></div>'
    +'<div class="safa-demo-arrow" style="position:absolute;top:'+Math.round(DEMOH*.44)+'px;color:#3B0B14;font:700 40px/1 system-ui,sans-serif;opacity:0"></div>'
    +'<div class="safa-demo-hand" style="position:absolute;top:'+Math.round(DEMOH*.46)+'px;width:80px;opacity:0;filter:drop-shadow(4px 8px 12px rgba(59,11,20,.30));transform-origin:50% 0">'
    +'<img src="'+handUrl+'" alt="" style="display:block;width:100%;height:auto"></div>'
    /* End wala good tick + text, page ke bilkul CENTER mein
       (user 2026-12-14 16:54: You can shop now center mein
       aaye, upar good ka tick stylish bane, neeche text). */
    +'<div class="safa-demo-done" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.85);display:flex;flex-direction:column;align-items:center;gap:16px;opacity:0;transition:opacity .35s ease,transform .5s cubic-bezier(.22,1.4,.36,1);pointer-events:none">'
    +'<svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true" style="filter:drop-shadow(0 10px 22px rgba(30,125,50,.35))">'
    +'<circle class="safa-done-ring" cx="60" cy="60" r="54" fill="rgba(255,255,255,.96)" stroke="#1E7D32" stroke-width="5" stroke-linecap="round" transform="rotate(-90 60 60)"/>'
    +'<path class="safa-done-tick" d="M34 62 L52 80 L88 40" fill="none" stroke="#1E7D32" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>'
    +'</svg>'
    +'<div style="background:rgba(30,125,50,.96);color:#fff;font:700 24px/1 system-ui,sans-serif;padding:14px 34px;border-radius:999px;letter-spacing:.01em;white-space:nowrap">You can shop now</div>'
    +'</div>';
   document.documentElement.appendChild(ov);
   /* Haath/text aik hi jagah: page slide ke doran layout
      viewport phailnay se overlay ki jagah badal sakti hai,
      is liye html/body dono ka overflow band rakho. */
   var prevOverflow=document.documentElement.style.overflow;
   var prevBodyOverflow=document.body.style.overflow;
   document.documentElement.style.overflow='hidden';
   document.body.style.overflow='hidden';
   function blockEv(e){e.preventDefault();e.stopPropagation();}
   ['touchstart','touchmove','touchend','wheel','click'].forEach(function(t){
    document.addEventListener(t,blockEv,{capture:true,passive:false});
   });
   function cleanup(){
    /* Demo khatam: amount patti normal wapis (18:28 order). */
    demoActive=false;setDemoBarsHidden(false);
    ov.remove();
    document.documentElement.style.overflow=prevOverflow;
    document.body.style.overflow=prevBodyOverflow;
    ['touchstart','touchmove','touchend','wheel','click'].forEach(function(t){
     document.removeEventListener(t,blockEv,{capture:true,passive:false});
    });
    document.body.getAnimations&&document.body.getAnimations().forEach(function(a){a.cancel();});
    document.body.style.transition='';document.body.style.transform='';document.body.style.willChange='';
   }
   requestAnimationFrame(function(){ov.style.opacity='1';});
   var hand=ov.querySelector('.safa-demo-hand');
   var pill=ov.querySelector('.safa-demo-pill');
   var arrow=ov.querySelector('.safa-demo-arrow');
   var EASE='cubic-bezier(.22,.61,.36,1)';
   function showPill(text){
    pill.textContent=text;
    pill.style.opacity=text?'1':'0';
   }
   /* Preview-backhand wala haath (user pick 2026-12-14): peeth
      hamari taraf, nakhun screen par, chhota size, burgundy
      sleeve rose-gold bangle. Haath ki position kabhi upar
      neeche nahi hoti, haath aik hi jagah (top 46%) par rehta
      hai, Swipe right / Swipe left text bhi aik hi jagah
      (top 12%) par rehta hai. Haath sirf dayein-bayein chalta
      hai: darmiyan se aik qadam left se shuru, right swipe par
      darmiyan, doosray right par aik qadam right, phir left
      swipe par wapis darmiyan, doosray left par wapis shuru
      wali jagah. Slow hai, jaldi nahi. */
   var TRAVEL=130;
   function placeHand(pos,visible){
    if(hand.getAnimations)hand.getAnimations().forEach(function(a){a.cancel();});
    hand.style.left=(Math.round(DEMOW/2)-40)+'px'; /* haath hamesha center se start (user 2026-12-14) */
    hand.style.right='auto';
    hand.style.transform='translateX(0)';
    hand.style.opacity=visible?'1':'0';
    hand.style.transition='none';
    hand.style.willChange='transform';
   }
   /* Aik swipe slow: pehle text likha aata hai, thaharta hai,
      haath khara rehta hai, phir haath swipe karta hai aur page
      usi taraf smooth ho jata hai, arrow movement ke END par. */
   function doSwipe(dir,pos,apply,targetUrl,done){
    showPill(dir===1?'Swipe right':'Swipe left');
    hand.style.left=(Math.round(DEMOW/2)-40)+'px'; /* center se right/left */
    hand.style.opacity='1';hand.style.transition='none';
    arrow.textContent=dir===1?'\u203A':'\u2039';
    arrow.style.left=dir===1?'auto':'30px';
    arrow.style.right=dir===1?'30px':'auto';
    arrow.style.opacity='0';
    /* FIX2 2026-12-14 (user phone: haath still, sirf page swipe):
       CSS transition par bharosa khatam. Haath overlay page-slide
       (body transform) se BAHAR fixed hai aur uski left har frame
       JS requestAnimationFrame se badalti hai, is liye visual x
       lazmi badalta hai. Page bhi usi progress par usi direction
       mein slide hota hai. Swipe right = haath right, left = left.
       Haath screen ke andar rehta hai, bahar nahi nikalta. */
    setTimeout(function(){
     /* Dono page aik saath: purana clone slide out, naya page/
        step usi waqt slide in, haath same direction same speed.
        Khaali/ghaib wala pal nahi (user 2026-12-14 16:33). */
     var startX=Math.round(DEMOW/2)-40;
     pageTransition(dir,1150,apply,targetUrl,function(e){
      hand.style.left=Math.round(startX+dir*TRAVEL*e)+'px';
      if(e>.75)arrow.style.opacity='1';
     },function(){setTimeout(done,300);});
    },1000);
   }
   /* Checkout click step (user sequence 2026-12-14): haath aata
      hai, "Checkout" likha aata hai, haath bakayda tap/click
      karta hai (dabta hai, ring phailti hai), phir checkout
      page khul jata hai. */
   function tapCheckout(done){
    /* Tap timing (user order 2026-12-14 18:28): page pehle
       aakar rukay, foran animation nahi. Phir haath center par
       aaye, thahray, tap/click animation POORI mukammal ho,
       uske BAAD page change ho. Pehle ring 280ms mein khatam
       hokar page tap se pehle khul jata tha, maza nahi aata tha.
       Zoom-out jhatka bilkul nahi, haath sirf halka dabta hai. */
    showPill('');
    placeHand(0,false);
    arrow.style.opacity='0';
    var ring=document.createElement('div');
    ring.style.cssText='position:absolute;top:'+Math.round(DEMOH*.46)+'px;width:80px;height:80px;border:3px solid #D89C7E;border-radius:50%;opacity:0;pointer-events:none';
    ring.style.left=(Math.round(DEMOW/2)-40)+'px';
    ov.appendChild(ring);
    setTimeout(function(){ /* page ruk gaya, ab haath aaye */
     hand.style.transition='opacity .45s ease';
     hand.style.opacity='1';
     setTimeout(function(){ /* haath thahra, ab tap shuru */
      var t0=null,D=750;
      function frame(ts){
       if(!t0)t0=ts;
       var k=Math.min(1,(ts-t0)/D);
       /* Dabna: pehle 35% mein haath halka neeche dabay,
          phir wapis uthay. Ring tap ke saath phail kar khatam. */
       var press=k<.35?k/.35:1-(k-.35)/.65;
       hand.style.transform='translateY('+Math.round(7*press)+'px) scale('+(1-.06*press).toFixed(3)+')';
       ring.style.transform='scale('+(0.55+1.05*k).toFixed(3)+')';
       ring.style.opacity=String(Math.max(0,.95*(1-k)));
       if(k<1)requestAnimationFrame(frame);
       else{ /* tap animation mukammal, AB page change */
        ring.remove();
        hand.style.transform='translateY(0) scale(1)';
        setTimeout(done,180);
       }
      }
      requestAnimationFrame(frame);
     },550);
    },700);
   }
   /* Naya page/step doosri taraf se smooth andar aata hai,
      naam usi text wali jagah par dikhta hai, haath usi jagah
      khara rehta hai, phir thahar kar agla swipe. */
   function slideIn(dir,name,pos,done){
    /* Naya page pehle hi apni jagah par hai (transition mein
       dono page saath chalay thay), yahan offset jump nahi,
       sirf haath saaf jagah par fade-in hota hai. */
    showPill('');
    placeHand(pos,false);
    arrow.style.transition='none';
    arrow.style.opacity='0';
    document.body.style.transform='';document.body.style.willChange='';
    /* Page pehle aakar rukay (18:28 order), phir haath aaye. */
    setTimeout(function(){
     hand.style.transition='opacity .45s ease';
     hand.style.opacity='1';
     setTimeout(done,900);
    },450);
   }
   /* Finger lift: haath ghayab ho kar nayi start jagah par
      aata hai, screen par aagay peeche ghaseet-ta nahi. */
   function reposition(pos,done){
    hand.style.transition='opacity .4s ease';hand.style.opacity='0';
    setTimeout(function(){
     hand.style.left=(Math.round(DEMOW/2)-40)+'px';
     hand.style.opacity='1';
     setTimeout(done,350);
    },350);
   }
   function swipeToPage(dir,pos,targetUrl,nextStage){
    doSwipe(dir,pos,null,targetUrl,function(){setStage(nextStage);location.href=targetUrl;});
   }
   /* Naya sequence (user 2026-12-14 16:24-16:27, slow smooth):
      Checkout click -> checkout page -> "Swipe left" (aagay)
      payment page, processing par NAHI jana -> "Swipe right"
      (peeche) checkout -> "Swipe right" homepage. Haath har
      swipe se pehle saaf start jagah par fade-in hota hai
      (finger lift), phir aik hi direction mein slow chalta hai,
      aagay peeche bhatakta nahi. pos .5 = center se 65px. */
   /* User sequence 16:52, bilkul seedha asal pages:
      homepage click -> checkout wala page (bag, Checkout
      button wala asal page) -> Swipe left -> payment wala
      page (checkout.html asal poora, address aur payment
      option saath) -> wait, Swipe right -> checkout wala
      page wapis -> wait, Swipe right -> homepage ->
      You can shop now. Koi hissa chhupana nahi. */
   if(mode==='home'){
    tapCheckout(function(){pageTransition(-1,900,null,'bag.html',null,function(){setStage('bag');location.href='bag.html';});});
   }else if(mode==='bag'){
    preloadPage('checkout.html?selected=1');
    slideIn(1,'',.5,function(){
     swipeToPage(-1,.5,'checkout.html?selected=1','pay');
    });
   }else if(mode==='pay'){
    preloadPage('bag.html');
    slideIn(-1,'',-.5,function(){
     swipeToPage(1,-.5,'bag.html','back');
    });
   }else if(mode==='back'){
    preloadPage('index.html');
    slideIn(1,'',.5,function(){
     reposition(-.5,function(){
      restoreDemoData();
      doSwipe(1,-.5,null,'index.html',function(){setStage('arrive');location.href='index.html';});
     });
    });
   }else{ /* arrive: homepage wapis, OK text, demo khatam */
    slideIn(1,'',.5,function(){
     hand.style.transition='opacity .5s ease';
     hand.style.opacity='0';
     arrow.style.opacity='0';
     /* User order 2026-12-14 16:54-16:55: end par good tick
        page ke CENTER mein stylish bane, tick ki line pehle
        neeche ko jaye phir upar proper, neeche likha aaye
        You can shop now. Upar wala pill yahan nahi aayega. */
     showPill('');
     var doneBox=ov.querySelector('.safa-demo-done');
     var ring=ov.querySelector('.safa-done-ring');
     var tick=ov.querySelector('.safa-done-tick');
     var ringLen=2*Math.PI*54,tickLen=tick.getTotalLength();
     ring.style.strokeDasharray=ringLen;
     ring.style.strokeDashoffset=ringLen;
     tick.style.strokeDasharray=tickLen;
     tick.style.strokeDashoffset=tickLen;
     requestAnimationFrame(function(){
      doneBox.style.opacity='1';
      doneBox.style.transform='translate(-50%,-50%) scale(1)';
      ring.style.transition='stroke-dashoffset .8s cubic-bezier(.22,.61,.36,1)';
      ring.style.strokeDashoffset='0';
      setTimeout(function(){
       /* Tick drawing: pehle neeche wali line, phir upar wali
          lambi line, smooth aik hi harkat mein. */
       tick.style.transition='stroke-dashoffset .65s cubic-bezier(.65,0,.35,1)';
       tick.style.strokeDashoffset='0';
      },450);
     });
     setTimeout(function(){
      ov.style.opacity='0';
      setTimeout(function(){cleanup();markDemoDone();},450);
     },2400);
    });
   }
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',swipeDemo);
 else swipeDemo();
})();
