(()=>{if(document.querySelector('.masthead'))return;const P=location.pathname.includes('/categories/')?'../':'';
const css=document.createElement('style');css.textContent=`
.safa-mtop{display:none}
@media(max-width:760px){
body>header,.masthead{display:none!important}
.safa-mtop{font-family:Arial,sans-serif;display:flex;align-items:center;gap:2px;height:72px;padding:0 0 0 12px;background:#FAF7F4;border-bottom:1px solid #dcc0b2;position:sticky;top:0;z-index:60}
.safa-mtop .brand{display:flex;flex-direction:column;align-items:center;line-height:1;text-decoration:none;margin-right:auto}
.safa-mtop .brand img{width:94px;height:51px;object-fit:contain;display:block}
.safa-mtop .brand small{font-size:6.6px;letter-spacing:.14em;color:#8a5647;margin-top:5px;white-space:nowrap;text-align:center}
.safa-mtop .ic{height:42px;min-width:38px;border:0;background:transparent;color:#3B0B14;display:inline-flex;align-items:center;justify-content:center;position:relative;border-radius:50%;cursor:pointer;padding:0;text-decoration:none}
.safa-mtop .ic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.safa-mtop .wish-on{color:#d62031}
.safa-mtop .wish-on svg{fill:#d62031}
.safa-mtop .cnt{position:absolute;top:2px;right:0;min-width:17px;height:17px;border-radius:50%;background:#3B0B14;color:#fff;font-size:10px;display:grid;place-items:center;padding:0 4px;font-family:Arial,sans-serif}
.safa-mnav{position:absolute;right:8px;top:76px;width:220px;background:#fff;border:1px solid #eadfd9;border-radius:16px;box-shadow:0 16px 40px rgba(59,11,20,.16);overflow:hidden;z-index:61}
.safa-mnav a{display:block;padding:13px 16px;color:#3B0B14;text-decoration:none;font-weight:600;font-family:Arial,sans-serif;font-size:15px;border-bottom:1px solid #f3e8e2}
}`;document.head.appendChild(css);
let cart=0,wish=0;try{const c=JSON.parse(localStorage.getItem('safa-studio-cart-v3')||'[]');cart=Array.isArray(c)?c.reduce((s,x)=>s+(Number(x.q||x.qty||1)||1),0):Object.values(c||{}).reduce((s,q)=>s+(Number(q)||0),0)}catch{}try{const w=JSON.parse(localStorage.getItem('safa-studio-wishlist-v1')||'[]');wish=Array.isArray(w)?w.length:0}catch{}
const bar=document.createElement('div');bar.className='safa-mtop';
bar.innerHTML=`<a class="brand" href="${P}index.html" aria-label="Safa Studio home"><img src="${P}assets/safa-rose-wordmark.png" alt="Safa"><small>STUDIO · BEAUTY &amp; LIFESTYLE</small></a>
<a class="ic" href="${P}index.html#shop" aria-label="Search products"><svg viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4.4 4.4"/></svg></a>
<a class="ic${wish?' wish-on':''}" href="${P}index.html" aria-label="Wishlist"><svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></a>
<a class="ic" href="${P}bag.html" aria-label="Shopping bag"><svg viewBox="0 0 24 24"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg><span class="cnt">${cart}</span></a>
<button class="ic" id="safaMMenuBtn" aria-label="Open navigation"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
<nav class="safa-mnav" id="safaMNav" hidden>
<a href="${P}index.html#shop">Shop all</a><a href="${P}index.html?new=1#shop">New arrivals</a><a href="${P}index.html#categories">Categories</a><a href="${P}my-orders.html">My Orders</a><a href="${P}track-order.html">Track order</a><a href="${P}returns.html">Returns &amp; exchanges</a>
</nav>`;
const ann=document.querySelector('.announce');if(ann&&ann.parentElement===document.body)ann.after(bar);else document.body.insertBefore(bar,document.body.firstChild);
const rb=document.querySelector('.wrap .safa-brand');if(rb&&window.innerWidth<=760){const row=rb.parentElement;if(row)row.style.display='none'}
bar.querySelector('#safaMMenuBtn').addEventListener('click',e=>{e.stopPropagation();const n=bar.querySelector('#safaMNav');n.hidden=!n.hidden});
document.addEventListener('click',()=>{const n=bar.querySelector('#safaMNav');if(n)n.hidden=true});
})();
(function(){try{var o=JSON.parse(localStorage.getItem('safa-my-orders-v1')||'[]');if(!o||!o.length){document.querySelectorAll('a[href*="my-orders.html"]').forEach(function(a){a.style.display='none'})}}catch(e){}})();

/* Header Categories dropdown (user order 2026-12-17): Categories par
   click home ke neeche scroll nahi karta, list khulti hai aur har
   category par click se seedha usi category ka page khulta hai. */
(function(){
  var P = location.pathname.includes('/categories/') ? '../' : '';
  var cats = [
    ['Ladies Shoes','ladies-shoes.html'],
    ['Handbags','handbags.html'],
    ["Women's Clothing",'womens-clothing.html'],
    ['Artificial Jewellery','artificial-jewellery.html'],
    ['Beauty Products','beauty-products.html'],
    ['Fashion Accessories','fashion-accessories.html'],
    ['Nails & Accessories','nails-accessories.html']
  ];
  var css = document.createElement('style');
  css.textContent = `
  .cat-drop-wrap{position:relative;display:inline-flex}
  .cat-drop-menu{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);min-width:230px;background:#fff;border:1px solid #eadfd9;border-radius:16px;box-shadow:0 18px 42px rgba(59,11,20,.16);padding:8px;z-index:80;display:none}
  .cat-drop-wrap.open .cat-drop-menu{display:block}
  @media(min-width:761px){.cat-drop-wrap:hover .cat-drop-menu{display:block}}
  .cat-drop-menu a{display:block!important;padding:11px 14px!important;border-radius:10px;font-size:13px!important;letter-spacing:.04em!important;text-transform:none!important;color:#3B0B14!important;text-decoration:none;white-space:nowrap}
  .cat-drop-menu a:hover{background:#f7eee8;color:#8d4c38!important}
  @media(max-width:760px){
    .cat-drop-wrap{display:block}
    .cat-drop-menu{position:static;transform:none;min-width:0;box-shadow:none;border:0;border-radius:0;padding:0 0 6px 14px}
  }`;
  document.head.appendChild(css);
  document.querySelectorAll('nav a[href*="#categories"]').forEach(function(a){
    if (a.textContent.trim() !== 'Categories') return;
    var wrap = document.createElement('span');
    wrap.className = 'cat-drop-wrap';
    a.parentNode.insertBefore(wrap, a);
    wrap.appendChild(a);
    var menu = document.createElement('div');
    menu.className = 'cat-drop-menu';
    menu.innerHTML = cats.map(function(c){
      return '<a href="' + P + 'categories/' + c[1] + '">' + c[0] + '</a>';
    }).join('');
    wrap.appendChild(menu);
    a.setAttribute('aria-haspopup','true');
    a.addEventListener('click', function(e){
      e.preventDefault(); e.stopPropagation();
      var open = wrap.classList.contains('open');
      document.querySelectorAll('.cat-drop-wrap.open').forEach(function(w){w.classList.remove('open')});
      if (!open) wrap.classList.add('open');
    });
  });
  document.addEventListener('click', function(){
    document.querySelectorAll('.cat-drop-wrap.open').forEach(function(w){w.classList.remove('open')});
  });
})();
