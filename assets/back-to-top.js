(()=>{if(document.querySelector('.safa-back-top'))return;
const css=document.createElement('style');css.textContent=`
/* User order 2026-12-22: button page ke bilkul CENTER bottom mein,
   width/height aur bottom gap WhatsApp button ke bilkul barabar
   (WhatsApp: 50x50, bottom 6px). Arrow sirf hover par. */
.safa-back-top{position:fixed;left:50%;right:auto;bottom:6px;width:50px;height:50px;box-sizing:border-box;border-radius:50%;border:2px solid #d89c7e;background:linear-gradient(145deg,#5a1220,#3b0b14);display:grid;place-items:center;box-shadow:0 8px 24px rgba(59,11,20,.35);z-index:91;cursor:pointer;padding:0;opacity:0;visibility:hidden;transform:translateX(-50%) translateY(12px);transition:opacity .25s ease,transform .25s ease,visibility .25s}
.safa-back-top.show{opacity:1;visibility:visible;transform:translateX(-50%) translateY(0)}
.safa-back-top svg{width:22px;height:22px;fill:none;stroke:#f3d9c8;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:0;transition:opacity .2s ease}
.safa-back-top:hover svg,.safa-back-top:focus-visible svg,.safa-back-top:active svg{opacity:1}
.safa-back-top:active{transform:translateX(-50%) scale(.94)}
body:has(#overlay.open,#cartDrawer.open,#modal.open) .safa-back-top{display:none}
`;document.head.appendChild(css);
const b=document.createElement('button');b.type='button';b.className='safa-back-top';b.setAttribute('aria-label','Back to top');
b.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
b.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
document.body.appendChild(b);
/* User order 2026-12-22: page scroll 50% se pehle button bilkul na dikhe.
   50% par halka fade-in shuru, 60/70/80/90% par barhta bright,
   100% (page ke end) par poora bright. Upar scroll par waisa hi fade-out. */
const onScroll=()=>{
const max=document.documentElement.scrollHeight-window.innerHeight;
const pct=max>0?(window.scrollY/max)*100:0;
if(pct<50){b.classList.remove('show');b.style.opacity='0';return;}
b.classList.add('show');
b.style.opacity=String(Math.min(1,0.15+0.85*((pct-50)/50)));
};
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',onScroll);onScroll();})();
