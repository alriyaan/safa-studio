(() => {
 const $=s=>document.querySelector(s), products=window.SAFA_PRODUCTS||[], categories=window.SAFA_CATEGORIES||[], config=window.SAFA_STORE_CONFIG||{};
 const product=products.find(x=>x.id===new URLSearchParams(location.search).get('id'));
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=n=>'PKR '+Number(n||0).toLocaleString('en-PK');
 if(!product){$('#pdpError').hidden=false;document.title='Product not found — Safa Studio';return}
 $('#pdpLayout').hidden=false;$('#pdpDetails').hidden=false;$('#pdpRelated').hidden=false;
 const collection=categories.find(c=>c.id===product.category), categoryName=collection?.name||'Collection', categoryUrl=collection?`categories/${collection.slug}.html`:'index.html#shop';
 document.title=`${product.name} — Safa Studio`;
 $('#pdpBreadcrumb').innerHTML=`<a href="index.html">Home</a><span>›</span><a href="index.html#shop">Shop</a><span>›</span><a href="${categoryUrl}">${esc(categoryName)}</a><span>›</span><span>${esc(product.name)}</span>`;
 $('#pdpTitle').textContent=product.name;$('#pdpPrice').textContent=money(product.price);$('#pdpFullDescription').textContent=product.description?.includes('sample')?'Cash on delivery available across Pakistan. Delivery in 3–5 working days, delivery fee PKR 199, free on orders over PKR 2,499.':(product.description||'Cash on delivery available across Pakistan.');
 const hasSocial=typeof product.rating==='number' && product.rating>=0 && product.rating<=5 && Number.isFinite(Number(product.ratingCount)) && product.ratingCount!=null && Number(product.ratingCount)>=0 && Number.isFinite(Number(product.lovedCount)) && product.lovedCount!=null && Number(product.lovedCount)>=0;
 const rating=hasSocial?product.rating.toFixed(1):'4.3', reviews=hasSocial?Number(product.ratingCount):8, loved=hasSocial?Number(product.lovedCount).toLocaleString('en-PK'):'805+';
 const stars=Math.max(0,Math.min(5,Math.round(Number(rating))));
 $('#pdpSocialProof').innerHTML=`<div class="pdp-rating-line"><strong>${esc(rating)}</strong><span class="pdp-stars" aria-label="${esc(rating)} out of 5 stars">${'★'.repeat(stars)}<span class="pdp-empty-stars">${'☆'.repeat(5-stars)}</span></span><a href="#productReviews">${reviews} ${reviews===1?'Rating':'Ratings'}</a>${hasSocial?'':'<span class="pdp-proof-demo">Demo numbers</span>'}</div><p class="pdp-loved"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.7a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.1a5.4 5.4 0 0 0-7.6 7.6l1.1 1.1L12 21l7.7-7.6 1.1-1.1a5.4 5.4 0 0 0 0-7.6Z"/></svg> Loved by <strong>${esc(loved)}</strong></p>`;
 if(!hasSocial)$('#pdpSocialProof').hidden=true;
 $('#pdpStickyTitle').textContent=product.name;$('#pdpStickyPrice').textContent=money(product.price);$('#pdpStickyImage').src=product.image;
 $('#pdpReviewFlag').textContent='Cash on delivery available across Pakistan.';
 const variantColours=(Array.isArray(product.color)?product.color:[]).filter(c=>product.colorImages&&product.colorImages[c]); const images=(variantColours.length?variantColours.map(c=>product.colorImages[c]):[product.image,...(Array.isArray(product.images)?product.images:[])]).filter((v,i,a)=>typeof v==='string'&&v&&a.indexOf(v)===i);let active=0;
 const main=$('#pdpMainImage'),thumbs=$('#pdpThumbnails');
 thumbs.innerHTML=images.map((url,i)=>`<button type="button" class="pdp-thumb" data-index="${i}" aria-label="Show product image ${i+1}" aria-pressed="${i===0}"><img src="${esc(url)}" alt=""></button>`).join('');
 function showImage(i){active=(i+images.length)%images.length;main.onload=()=>{main.style.visibility='visible'};main.onerror=()=>{main.style.visibility='hidden'};main.src=images[active];main.alt=product.name;$('#pdpImageCount').textContent=`${active+1} / ${images.length}`;thumbs.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===active)))}
 showImage(0);$('#pdpImagePrev').hidden=images.length<2;$('#pdpImageNext').hidden=images.length<2;thumbs.addEventListener('click',e=>{const b=e.target.closest('[data-index]');if(b)showImage(Number(b.dataset.index))});$('#pdpImagePrev').addEventListener('click',()=>showImage(active-1));$('#pdpImageNext').addEventListener('click',()=>showImage(active+1));
 $('#pdpZoom').addEventListener('click',()=>{$('#pdpDialogImage').src=images[active];$('#pdpDialogImage').alt=product.name;$('#pdpImageDialog').showModal()});$('#pdpDialogClose').addEventListener('click',()=>$('#pdpImageDialog').close());
 let colourOverride=null;
 try{const savedColours=JSON.parse(localStorage.getItem('safa-product-colours-v1')||'null');if(savedColours&&Object.prototype.hasOwnProperty.call(savedColours,product.id)&&Array.isArray(savedColours[product.id]))colourOverride=savedColours[product.id].filter(c=>typeof c==='string'&&c);}catch{}
 let colors=colourOverride!==null?colourOverride:(Array.isArray(product.color)?product.color:[]), sizes=Array.isArray(product.size)?product.size:[];let selectedColor=colors.length===1?colors[0]:'',selectedSize=sizes.length===1?sizes[0]:'';
 $('#pdpColorOption').hidden=!colors.length&&colourOverride===null;$('#pdpSizeOption').hidden=!sizes.length;
 if(!colors.length){const lbl=$('#pdpColorOption .pdp-option-label');if(lbl)lbl.style.display='none';$('#pdpColorSwatches').style.display='none';}
 const COLOR_HEX={Black:'#1a1a1a',White:'#ffffff',Red:'#c62828',Orange:'#ef6c00',Pink:'#f48fb1',Maroon:'#6d1a2d',Burgundy:'#3B0B14',Brown:'#6d4c41',Beige:'#e3d3b8',Gold:'#c9a227','Rose Gold':'#d89c7e',Silver:'#bdbdbd',Blue:'#1565c0',Green:'#2e7d32',Purple:'#6a1b9a',Grey:'#757575',Rose:'#d4838f',Ivory:'#f5efe0',Teal:'#00838f',Olive:'#6b7c3f',Navy:'#1f2a5a',Cream:'#f1e6d2',Tan:'#c19a6b',Coral:'#ff7f50',Turquoise:'#40e0d0',Lavender:'#b57edc',Mustard:'#d4a017',Peach:'#ffdab9',Mint:'#98ffcc',Charcoal:'#36454f',Khaki:'#c3b091',Magenta:'#c2188b',Cyan:'#00acc1',Yellow:'#f9a825'};
 function dotHex(c){try{const m=JSON.parse(localStorage.getItem('safa-colour-hex-v1')||'{}');if(m&&m[c])return m[c];}catch{} if(window.__safaColorHex&&window.__safaColorHex[c])return window.__safaColorHex[c]; if(COLOR_HEX[c])return COLOR_HEX[c]; const css=String(c).toLowerCase().replace(/[^a-z]/g,''); try{if(window.CSS&&CSS.supports&&CSS.supports('color',css))return css;}catch{} return '#d9ccc4';}
 $('#pdpColorSwatches').innerHTML=colors.map(c=>`<button type="button" class="pdp-choice pdp-color-choice" data-color="${esc(c)}" aria-pressed="${colors.length===1}"><span class="pdp-color-dot" style="background:${dotHex(c)}"></span>${esc(c)}</button>`).join('');
 const askBtn=$('#pdpAskColours');if(askBtn){const msg=`Assalam-o-Alaikum, mujhe "${product.name}" mein aur colour chahiye. Jo colour stock mein hain woh bata dein.`;askBtn.href='https://wa.me/923324873084?text='+encodeURIComponent(msg);}
 $('#pdpSizePills').innerHTML=sizes.map(s=>`<button type="button" class="pdp-choice" data-size="${esc(s)}" aria-pressed="${sizes.length===1}">${esc(s)}</button>`).join('');
 $('#pdpColorSwatches').addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b)return;selectedColor=b.dataset.color;$('#pdpColorCurrent').textContent=`· ${selectedColor}`;$('#pdpColorSwatches').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#pdpVariantHint').hidden=true;const vi=variantColours.indexOf(selectedColor);if(vi>=0){showImage(vi);$('#pdpStickyImage').src=images[vi];}});
 $('#pdpSizePills').addEventListener('click',e=>{const b=e.target.closest('[data-size]');if(!b)return;selectedSize=b.dataset.size;$('#pdpSizeCurrent').textContent=`· ${selectedSize}`;$('#pdpSizePills').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#pdpVariantHint').hidden=true});
 if(selectedColor)$('#pdpColorCurrent').textContent=`· ${selectedColor}`;if(selectedSize)$('#pdpSizeCurrent').textContent=`· ${selectedSize}`;
 let quantity=1;function qty(n){quantity=Math.max(1,Math.min(99,n));$('#pdpQuantity').textContent=String(quantity)}$('#pdpQtyDown').addEventListener('click',()=>qty(quantity-1));$('#pdpQtyUp').addEventListener('click',()=>qty(quantity+1));
 function valid(){const missing=[];if(colors.length&&!selectedColor)missing.push('color');if(sizes.length&&!selectedSize)missing.push('size');if(missing.length){const hint=$('#pdpVariantHint');hint.textContent=`Please choose ${missing.join(' and ')} before continuing.`;hint.hidden=false;hint.scrollIntoView({block:'center',behavior:'smooth'});return false}return true}
 function add(){if(valid())window.SAFA_ADD_TO_CART?.(product.id,quantity,{size:selectedSize,color:selectedColor})}
 function buy(){if(!valid())return;const key=JSON.stringify([String(product.id),selectedSize,selectedColor]);try{sessionStorage.setItem('safa-buy-now-v1',JSON.stringify({[key]:quantity}));location.href='checkout.html?buyNow=1&v=cache2'}catch{$('#pdpVariantHint').textContent='Checkout is not available in this browser.';$('#pdpVariantHint').hidden=false}}
 $('#pdpAdd').addEventListener('click',add);$('#pdpBuyNow').addEventListener('click',buy);$('#pdpStickyAdd').addEventListener('click',add);$('#pdpStickyBuy').addEventListener('click',buy);
 const waBtn=$('#pdpWhatsAppOrder');function waOrder(){if(!waBtn)return;const parts=[`Assalam-o-Alaikum, I want to order: ${product.name} — ${money(product.price)}`];if(selectedColor)parts.push(`Colour: ${selectedColor}`);if(selectedSize)parts.push(`Size: ${selectedSize}`);if(quantity>1)parts.push(`Quantity: ${quantity}`);waBtn.href='https://wa.me/923324873084?text='+encodeURIComponent(parts.join('\n'))}waOrder();['#pdpColorSwatches','#pdpSizePills','#pdpQtyDown','#pdpQtyUp'].forEach(s=>{const el=$(s);if(el)el.addEventListener('click',waOrder)});
 const wish=$('#pdpWishlist');let saved=[];try{saved=JSON.parse(localStorage.getItem('safa-studio-wishlist-v1')||'[]')}catch{}function renderWish(){const yes=saved.includes(product.id);wish.setAttribute('aria-pressed',String(yes));wish.textContent=yes?'♥ Saved':'♡ Save';wish.setAttribute('aria-label',yes?'Remove from wishlist':'Add to wishlist')}renderWish();wish.addEventListener('click',()=>{saved=saved.includes(product.id)?saved.filter(x=>x!==product.id):[...saved,product.id];try{localStorage.setItem('safa-studio-wishlist-v1',JSON.stringify(saved))}catch{}renderWish();document.querySelector('#wishlistButton')?.classList.toggle('has-items',saved.length>0)});
 $('#pdpShare').addEventListener('click',async()=>{try{if(navigator.share)await navigator.share({title:product.name,url:location.href});else if(navigator.clipboard){await navigator.clipboard.writeText(location.href);$('#pdpShareStatus').textContent='Link copied'}else $('#pdpShareStatus').textContent='Copy the page address to share.'}catch(e){if(e.name!=='AbortError')$('#pdpShareStatus').textContent='Copy the page address to share.'}});
 const stock=product.stockStatus==='in_stock'?'In stock':product.stockStatus==='out_of_stock'?'Out of stock':product.stockQuantity!==null&&product.stockQuantity!==''&&Number.isFinite(Number(product.stockQuantity))?(Number(product.stockQuantity)>0?`${Number(product.stockQuantity)} in stock`:'Out of stock'):'In stock — ready to dispatch';$('#pdpStock').textContent=stock;
 const hasFee=config.shippingFeePKR!==null&&config.shippingFeePKR!==''&&Number.isFinite(Number(config.shippingFeePKR));const delivery=[config.deliveryEstimate,hasFee?`Delivery fee: ${money(config.shippingFeePKR)}`:'Delivery fee PKR 199, free over PKR 2,499'].filter(Boolean).join(' · ');
 const services=[['Delivery',delivery],['Returns',config.returnsPolicy||'7-day easy returns — damaged, defective or wrong item replaced or refunded'],['Availability',stock],['Contact','Contact Safa Studio for assistance']];$('#pdpServiceInfo').innerHTML=services.map(([label,value])=>`<div class="pdp-service-card"><strong>${esc(label)}</strong><span>${esc(value)}</span>${label==='Contact'?'<a href="contact.html">Contact us →</a>':''}</div>`).join('');
 const specs=[['Category',categoryName],...(colors.length?[['Colour options',colors.join(', ')]]:[]),...(sizes.length?[['Size options',sizes.join(', ')]]:[]),...Object.entries(product.productDetails||{}).filter(([,v])=>v!==null&&v!=='')];$('#pdpSpecs').innerHTML=specs.map(([k,v])=>`<div class="pdp-spec"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('');
 const related=products.filter(x=>x.category===product.category&&x.id!==product.id).slice(0,6);$('#pdpRelatedGrid').innerHTML=related.map(x=>`<a class="pdp-related-card" href="product.html?id=${encodeURIComponent(x.id)}"><img src="${esc(x.image)}" alt="${esc(x.name)}" loading="lazy"><div><strong>${esc(x.name)}</strong><b>${money(x.price)}</b></div></a>`).join('');
 if('IntersectionObserver' in window){const sticky=$('#pdpSticky');let buyPast=false,footerShowing=false;const syncSticky=()=>{sticky.hidden=!buyPast||footerShowing};new IntersectionObserver(entries=>{buyPast=!entries[0].isIntersecting&&entries[0].boundingClientRect.top<=0;syncSticky()},{threshold:0}).observe($('#pdpBuyRow'));const footer=$('#footer');if(footer)new IntersectionObserver(entries=>{footerShowing=entries[0].isIntersecting;syncSticky()},{threshold:0}).observe(footer)}

 // Real buyer ratings from WooCommerce backend
 const BACKEND='https://sage-mediumslateblue-lapwing-66.hostingersite.com';
 function starRow(avg){const f=Math.max(0,Math.min(5,Math.round(avg)));return '★'.repeat(f)+'<span class="pdp-empty-stars">'+'☆'.repeat(5-f)+'</span>'}
 function renderRating(avg,count){
   const el=$('#pdpSocialProof'); if(!el) return;
   if(!count){el.hidden=true;el.innerHTML='';return}
   el.hidden=false;
   el.innerHTML=`<div class="pdp-rating-line"><strong>${avg.toFixed(1)}</strong><span class="pdp-stars" aria-label="${avg} out of 5 stars">${starRow(avg)}</span><a href="#productReviews">${count} ${count===1?'Rating':'Ratings'}</a></div>`;
 }
 async function loadReviews(){
   try{
     const list=await (await fetch(BACKEND+'/wp-json/wc/store/v1/products?per_page=100')).json();
     const item=(Array.isArray(list)?list:[]).find(x=>x.sku===product.id);
     if(!item){renderRating(0,0);return}
     renderRating(Number(item.average_rating)||0,Number(item.review_count)||0);
     const reviews=await (await fetch(BACKEND+'/wp-json/wc/store/v1/products/reviews?product_id='+item.id+'&per_page=20')).json();
     const box=document.querySelector('.pdp-review-empty');
     if(box&&Array.isArray(reviews)&&reviews.length){
       box.outerHTML=reviews.map(r=>`<div class="pdp-review-item"><span class="pdp-stars">${starRow(Number(r.rating)||0)}</span> <strong>${esc(r.reviewer||'Customer')}</strong><p>${esc(String(r.review||'').replace(/<[^>]*>/g,''))}</p></div>`).join('');
     }
   }catch(e){renderRating(0,0)}
 }
 function buildReviewForm(){
   const heading=$('#productReviews'); if(!heading||$('#pdpReviewForm'))return;
   const form=document.createElement('form');
   form.id='pdpReviewForm'; form.className='pdp-review-form';
   form.innerHTML=`<strong>Rate this product</strong>
     <div class="pdp-review-stars" role="radiogroup" aria-label="Your rating">${[1,2,3,4,5].map(n=>`<button type="button" data-rate="${n}" aria-label="${n} star${n>1?'s':''}">☆</button>`).join('')}</div>
     <label>Your name<input name="name" required autocomplete="name" placeholder="Your name"></label>
     <label>Email (optional)<input name="email" type="email" autocomplete="email" placeholder="you@example.com"></label>
     <label>Your review<textarea name="review" rows="3" placeholder="How was this product?"></textarea></label>
     <button type="submit" class="pdp-review-submit">Submit rating</button>
     <p class="pdp-review-status" aria-live="polite"></p>`;
   heading.after(form);
   let chosen=0;
   form.querySelectorAll('[data-rate]').forEach(b=>b.addEventListener('click',()=>{
     chosen=Number(b.dataset.rate);
     form.querySelectorAll('[data-rate]').forEach(x=>{const on=Number(x.dataset.rate)<=chosen;x.classList.toggle('active',on);x.textContent=on?'★':'☆'});
   }));
   form.addEventListener('submit',async e=>{
     e.preventDefault();
     const status=form.querySelector('.pdp-review-status');
     if(!chosen){status.textContent='Please tap the stars first.';return}
     const data=new FormData(form);
     status.textContent='Submitting…';
     try{
       const res=await fetch(BACKEND+'/wp-json/safa/v1/review',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sku:product.id,name:data.get('name'),email:data.get('email'),rating:chosen,review:data.get('review')})});
       const out=await res.json().catch(()=>({}));
       if(!res.ok)throw new Error(out.message||'Failed');
       status.textContent='Thank you! Your rating is live.';
       renderRating(Number(out.average_rating)||chosen,Number(out.review_count)||1);
       form.reset();chosen=0;
       form.querySelectorAll('[data-rate]').forEach(x=>{x.classList.remove('active');x.textContent='☆'});
       loadReviews();
     }catch(err){status.textContent='Rating could not be submitted. Please try again.'}
   });
 }
 // Backend (panel) colours/sizes: panel se colour hata/add ho to
 // product page har browser mein wohi dikhaye, saare colours yahan.
 fetch('https://sage-mediumslateblue-lapwing-66.hostingersite.com/wp-json/safa/v1/products')
  .then(r=>r.ok?r.json():null)
  .then(data=>{
   const list=Array.isArray(data?.products)?data.products:(Array.isArray(data)?data:[]);
   const item=list.find(x=>String(x?.id||'')===String(product.id));
   if(!item)return;
   if(Array.isArray(item.colors))colors=item.colors.filter(c=>typeof c==='string'&&c);
   if(item.colorHex&&typeof item.colorHex==='object')window.__safaColorHex=item.colorHex;
   if(Array.isArray(item.sizes))sizes=item.sizes.filter(c=>typeof c==='string'&&c);
   selectedColor=colors.length===1?colors[0]:'';selectedSize=sizes.length===1?sizes[0]:'';
   $('#pdpColorOption').hidden=false;$('#pdpSizeOption').hidden=!sizes.length;
   const lbl=$('#pdpColorOption .pdp-option-label');if(lbl)lbl.style.display=colors.length?'':'none';
   $('#pdpColorSwatches').style.display=colors.length?'':'none';
   $('#pdpColorSwatches').innerHTML=colors.map(c=>`<button type="button" class="pdp-choice pdp-color-choice" data-color="${esc(c)}" aria-pressed="${colors.length===1}"><span class="pdp-color-dot" style="background:${dotHex(c)}"></span>${esc(c)}</button>`).join('');
   $('#pdpSizePills').innerHTML=sizes.map(x=>`<button type="button" class="pdp-choice" data-size="${esc(x)}" aria-pressed="${sizes.length===1}">${esc(x)}</button>`).join('');
   $('#pdpColorCurrent').textContent=selectedColor?`· ${selectedColor}`:'';
   $('#pdpSizeCurrent').textContent=selectedSize?`· ${selectedSize}`:'';
   const sale=Number(item.sale??item.price);
   if(Number.isFinite(sale)&&sale>0){product.price=sale;$('#pdpPrice').textContent=money(sale);$('#pdpStickyPrice').textContent=money(sale);}
   const specRows=[['Category',categoryName],...(colors.length?[['Colour options',colors.join(', ')]]:[]),...(sizes.length?[['Size options',sizes.join(', ')]]:[]),...Object.entries(product.productDetails||{}).filter(([,v])=>v!==null&&v!=='')];
   $('#pdpSpecs').innerHTML=specRows.map(([k,v])=>`<div class="pdp-spec"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('');
   waOrder();
  }).catch(()=>{});
 buildReviewForm();
 loadReviews();
})();
