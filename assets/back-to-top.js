(()=>{if(document.querySelector('.safa-back-top'))return;
const css=document.createElement('style');css.textContent=`
.safa-back-top{position:fixed;right:56px;bottom:8px;width:46px;height:46px;border-radius:50%;border:2px solid #d89c7e;background:linear-gradient(145deg,#5a1220,#3b0b14);display:grid;place-items:center;box-shadow:0 8px 24px rgba(59,11,20,.35);z-index:91;cursor:pointer;padding:0;opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity .25s ease,transform .25s ease,visibility .25s}
.safa-back-top.show{opacity:1;visibility:visible;transform:translateY(0)}
.safa-back-top svg{width:22px;height:22px;fill:none;stroke:#f3d9c8;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:0;transition:opacity .2s ease}
.safa-back-top:hover svg,.safa-back-top:focus-visible svg,.safa-back-top:active svg{opacity:1}
.safa-back-top:active{transform:scale(.94)}
body:has(#overlay.open,#cartDrawer.open,#modal.open) .safa-back-top{display:none}
@media(max-width:640px){.safa-back-top{width:44px;height:44px;bottom:9px}}
`;document.head.appendChild(css);
const b=document.createElement('button');b.type='button';b.className='safa-back-top';b.setAttribute('aria-label','Back to top');
b.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
b.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
document.body.appendChild(b);
const place=()=>{const wa=document.querySelector('.safa-wa-float');
if(wa){const r=wa.getBoundingClientRect();b.style.right=(window.innerWidth-r.left)+'px';b.style.bottom=(window.innerHeight-r.bottom+(r.height-b.offsetHeight)/2)+'px';}
else{b.style.right='6px';b.style.bottom='8px';}};
place();window.addEventListener('resize',place);
const onScroll=()=>b.classList.toggle('show',window.scrollY>400);
window.addEventListener('scroll',onScroll,{passive:true});onScroll();})();
