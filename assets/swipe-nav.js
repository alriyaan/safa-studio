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
  /* Demo chal raha ho ya homepage par pehli dafa demo aana ho to
     chhoti hint nahi dikhti, sirf bara haath dikhta hai. */
  try{
   if(sessionStorage.getItem('safa-swipe-demo-stage-v3'))return;
   if(/(^|\/)(index\.html)?$/.test(location.pathname)&&!localStorage.getItem('safa-swipe-demo-v3'))return;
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
   if(dir===-1)slide(dir,function(){location.href='checkout.html'+(/buyNow=1/.test(location.search)?'?buyNow=1':'?selected=1');});
   return;
  }
  var s=step();if(s===prevStep)return;
   if(s>=2){mark('payment');showHint('payment-back',BACK);}
   else if(s<prevStep)showHint('address-fwd',FWD);
   prevStep=s;
  }).observe(stepsEl,{attributes:true,subtree:true,attributeFilter:['aria-current']});}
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
  if(page==='site'){
   var st2=stackState();
   if(dir===-1&&st2.idx>0)slide(dir,function(){location.href=st2.stack[st2.idx-1];});
   else if(dir===1&&st2.idx<st2.stack.length-1)slide(dir,function(){location.href=st2.stack[st2.idx+1];});
   return;
  }
  if(page==='bag'){
   if(dir===1&&f.address)slide(dir,function(){location.href='checkout.html?selected=1';});
   else if(dir===-1){var st3=stackState();if(st3.idx>0)slide(dir,function(){location.href=st3.stack[st3.idx-1];});}
   return;
  }
  if(page==='final'){
   /* Final page se swipe right = checkout par wapas.
      Swipe left kuch nahi karta: order swipe se kabhi
      submit nahi hoga. */
   if(dir===-1)slide(dir,function(){location.href='checkout.html'+(/buyNow=1/.test(location.search)?'?buyNow=1':'?selected=1');});
   return;
  }
  var s=step();
  if(dir===-1){
   if(s===1)slide(dir,function(){try{sessionStorage.setItem('safa-checkout-bag-return','1')}catch(e){}location.href='bag.html';});
   else slide(dir,function(){setStep(s-1);});
  }else{
   if(s===1&&f.payment)slide(dir,function(){setStep(2);});
   else if(s>=2&&f.final)slide(dir,function(){location.href='manual-payment.html'+(/buyNow=1/.test(location.search)?'?buyNow=1':'?selected=1');});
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
    hai. localStorage nishan, sirf pehli dafa, sirf mobile. */
 var DEMOKEY='safa-swipe-demo-v3';
 var STAGEKEY='safa-swipe-demo-stage-v3';
 var BACKUPKEY='safa-swipe-demo-backup-v3';
 var scriptSrc=(document.currentScript&&document.currentScript.src)||'';
 var isHome=/(^|\/)(index\.html)?$/.test(location.pathname);
 var isCheckout=/\/checkout\.html$/.test(location.pathname);
 var isFinal=/\/manual-payment\.html$/.test(location.pathname);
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
 function demoDone(){try{return !!localStorage.getItem(DEMOKEY);}catch(e){return true;}}
 function seedDemoData(){
  try{
   var backup={
    sel:sessionStorage.getItem('safa-selected-cart-v1'),
    state:sessionStorage.getItem('safa-checkout-preview-state-v1'),
    manS:sessionStorage.getItem('safa-manual-preview'),
    manL:localStorage.getItem('safa-manual-preview'),
    book:localStorage.getItem('safa-local-address-book-v1')
   };
   sessionStorage.setItem(BACKUPKEY,JSON.stringify(backup));
   sessionStorage.setItem('safa-selected-cart-v1',JSON.stringify({'jewellery-02':1}));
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
  }catch(e){}
 }
 function markDemoDone(){
  try{localStorage.setItem(DEMOKEY,'1');}catch(e){}
  setStage('');restoreDemoData();
 }
 function swipeDemo(){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){
   if(!demoDone())markDemoDone();return;
  }
  var stage=demoStage(),mode='';
  if(isHome&&stage==='arrive')mode='arrive';
  else if(isCheckout&&stage==='co')mode='co';
  else if(isFinal&&stage==='final')mode='final';
  else if(isCheckout&&stage==='back')mode='back';
  else if(isHome&&!stage&&(!demoDone()||/[?&]swipe-demo=1/.test(location.search)))mode='home';
  /* Test link: homepage par ?swipe-demo=1 laganay se demo dobara
     chal jata hai, user apnay mobile par bar bar test kar sakta
     hai. Aam user ko ye link nahi milta, usay sirf aik dafa
     dikhta hai, cache/data clear ho to phir aik dafa. */
  else{if(stage){setStage('');restoreDemoData();}return;}
  var handUrl=scriptSrc?scriptSrc.replace(/swipe-nav\.js.*$/,'swipe-hand.webp'):'assets/swipe-hand.webp';
  var img=new Image();img.src=handUrl;
  setTimeout(function(){runDemo(mode,handUrl);},mode==='home'?700:60);
  function runDemo(mode,handUrl){
   var pillText={home:'Swipe',co:'Checkout',final:'Final payment',back:'Payment',arrive:'Swipe'}[mode];
   var ov=document.createElement('div');
   ov.setAttribute('aria-hidden','true');
   ov.style.cssText='position:fixed;inset:0;z-index:10000;touch-action:none;background:rgba(250,247,244,.28);opacity:0;transition:opacity .3s ease;overflow:hidden';
   ov.innerHTML='<div class="safa-demo-pill" style="position:absolute;left:50%;top:13%;transform:translateX(-50%);background:rgba(59,11,20,.95);color:#fff;font:700 28px/1 system-ui,sans-serif;padding:16px 42px;border-radius:999px;letter-spacing:.01em;white-space:nowrap">'+pillText+'</div>'
    +'<div class="safa-demo-hand" style="position:absolute;left:50%;top:30%;width:140px;margin-left:-70px;filter:drop-shadow(6px 10px 14px rgba(59,11,20,.35))">'
    +'<div style="position:absolute;left:42%;top:1%;width:64px;height:64px;margin:-32px 0 0 -32px;border:4px solid rgba(216,156,126,.9);border-radius:50%;box-shadow:0 0 0 14px rgba(216,156,126,.22)"></div>'
    +'<img src="'+handUrl+'" alt="" style="display:block;width:100%;height:auto"></div>'
    +'<div style="position:absolute;left:26px;top:32%;color:#3B0B14;font:700 44px/1 system-ui,sans-serif">&#8592;</div>'
    +'<div style="position:absolute;right:26px;top:32%;color:#3B0B14;font:700 44px/1 system-ui,sans-serif">&#8594;</div>';
   document.documentElement.appendChild(ov);
   var prevOverflow=document.documentElement.style.overflowX;
   document.documentElement.style.overflowX='hidden';
   function blockEv(e){e.preventDefault();e.stopPropagation();}
   ['touchstart','touchmove','touchend','wheel','click'].forEach(function(t){
    document.addEventListener(t,blockEv,{capture:true,passive:false});
   });
   function cleanup(){
    ov.remove();
    document.documentElement.style.overflowX=prevOverflow;
    ['touchstart','touchmove','touchend','wheel','click'].forEach(function(t){
     document.removeEventListener(t,blockEv,{capture:true,passive:false});
    });
   }
   requestAnimationFrame(function(){ov.style.opacity='1';});
   var hand=ov.querySelector('.safa-demo-hand');
   var pill=ov.querySelector('.safa-demo-pill');
   /* Aik swipe: haath dir taraf jata hai, poora page usi taraf
      nikalta hai, phir done() asal agla page/step laata hai. */
   function swipe(dir,done){
    var fromX=dir===-1?64:-64,toX=-fromX,D=1150;
    hand.animate([
     {transform:'translateX('+fromX+'px)',opacity:1,offset:0},
     {transform:'translateX('+fromX+'px)',opacity:1,offset:.28},
     {transform:'translateX('+toX+'px)',opacity:1,offset:.85},
     {transform:'translateX('+toX+'px)',opacity:1,offset:1}
    ],{duration:D,easing:'ease-in-out',fill:'forwards'});
    document.body.animate([
     {transform:'translateX(0)',offset:0},
     {transform:'translateX(0)',offset:.28},
     {transform:'translateX('+(dir*window.innerWidth)+'px)',offset:.94},
     {transform:'translateX('+(dir*window.innerWidth)+'px)',offset:1}
    ],{duration:D,easing:'ease-in-out',fill:'forwards'});
    setTimeout(done,D-50);
   }
   /* Page ke andar step badlo: page nikalta hai, step badalta
      hai, page doosri taraf se wapis aata hai. */
   function swipeStep(dir,stepNo,label,done){
    swipe(dir,function(){
     if(window.SAFA_SWIPE_STEP)window.SAFA_SWIPE_STEP(stepNo);
     pill.textContent=label;
     document.body.animate([
      {transform:'translateX('+(-dir*window.innerWidth)+'px)',offset:0},
      {transform:'translateX(0)',offset:1}
     ],{duration:520,easing:'ease-out',fill:'forwards'});
     hand.animate([
      {transform:'translateX('+(dir===-1?-64:64)+'px)',opacity:0,offset:0},
      {transform:'translateX('+(dir===-1?64:-64)+'px)',opacity:1,offset:1}
     ],{duration:520,easing:'ease-out',fill:'forwards'});
     setTimeout(done,900);
    });
   }
   if(mode==='home'){
    seedDemoData();
    swipe(1,function(){setStage('co');location.href='checkout.html?selected=1';});
   }else if(mode==='co'){
    setTimeout(function(){
     swipeStep(1,2,'Payment',function(){
      swipe(1,function(){setStage('final');location.href='manual-payment.html?selected=1';});
     });
    },650);
   }else if(mode==='final'){
    setTimeout(function(){
     swipe(-1,function(){setStage('back');location.href='checkout.html?selected=1';});
    },950);
   }else if(mode==='back'){
    /* Payment step par wapis aaye hain (saved step), left swipe
       checkout address, phir left swipe homepage. */
    if(window.SAFA_SWIPE_STEP)window.SAFA_SWIPE_STEP(2);
    setTimeout(function(){
     swipeStep(-1,1,'Checkout',function(){
      swipe(-1,function(){setStage('arrive');location.href='index.html';});
     });
    },650);
   }else{ /* arrive: homepage wapis, demo khatam, touch khula */
    hand.animate([
     {transform:'translateX(40px)',opacity:1,offset:0},
     {transform:'translateX(0)',opacity:1,offset:.55},
     {transform:'translateX(0)',opacity:0,offset:1}
    ],{duration:750,easing:'ease-in-out',fill:'forwards'});
    setTimeout(function(){
     ov.style.opacity='0';
     setTimeout(function(){cleanup();markDemoDone();},320);
    },700);
   }
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',swipeDemo);
 else swipeDemo();
})();
