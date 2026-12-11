(() => {
  const products = window.SAFA_PRODUCTS || [];
  const categories = window.SAFA_CATEGORIES || [];
  const buyNow = new URLSearchParams(location.search).get('buyNow') === '1';
  const selected = !buyNow && new URLSearchParams(location.search).get('selected') === '1';
  const cartKey = buyNow ? 'safa-buy-now-v1' : selected ? 'safa-selected-cart-v1' : 'safa-studio-cart-v3';
  const cartStorage = (buyNow || selected) ? sessionStorage : localStorage;
  const storeConfig = window.SAFA_STORE_CONFIG || {};
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = value => 'PKR ' + Number(value || 0).toLocaleString('en-PK');
  const categoryName = id => categories.find(item => item.id === id)?.name || 'Safa Studio';
  const stepSections = [...document.querySelectorAll('[data-checkout-step]')];
  const stepIndicators = [...document.querySelectorAll('[data-step-indicator]')];
  const heroTrack = $('#checkoutHeroProducts');
  let cart = {};
  let currentStep = 1;
  let heroStart = 0;

  try {
    const saved = JSON.parse(cartStorage.getItem(cartKey) || '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      Object.entries(saved).forEach(([key, quantity]) => {
        const variant = parseCartIdentity(key);
        if (!isVariantCartKey(key)) {
          const product = products.find(item => item.id === variant.id);
          if (product) {
            // Legacy entries without choices remain in the bag as unspecified.
          }
        }
        const identity = cartIdentity(variant.id, variant.size, variant.color);
        const amount = Math.max(0, Math.floor(Number(quantity) || 0));
        if (variant.id && amount) cart[identity] = (cart[identity] || 0) + amount;
      });
    }
  } catch {}

  const originalSelectedKeys = new Set(Object.keys(cart));

  function parseCartIdentity(key) {
    try {
      const value = JSON.parse(key);
      if (Array.isArray(value) && value.length === 3 && value[0]) {
        return {id:String(value[0]), size:String(value[1] || ''), color:String(value[2] || '')};
      }
    } catch {}
    return {id:String(key), size:'', color:''};
  }
  function isVariantCartKey(key) {
    try {
      const value = JSON.parse(key);
      return Array.isArray(value) && value.length === 3 && Boolean(value[0]);
    } catch { return false; }
  }
  function cartIdentity(id, size = '', color = '') { return JSON.stringify([String(id), String(size || ''), String(color || '')]); }
  function hasShippingFee() {
    return storeConfig.shippingFeePKR !== null && storeConfig.shippingFeePKR !== '' && Number.isFinite(Number(storeConfig.shippingFeePKR));
  }
  function lines() {
    return Object.entries(cart)
      .map(([key, quantity]) => {
        const variant = parseCartIdentity(key);
        return {key, product:products.find(item => item.id === variant.id), size:variant.size, color:variant.color, quantity:Math.max(0, Math.floor(Number(quantity) || 0))};
      })
      .filter(line => line.product && line.quantity > 0);
  }
  function subtotal() { return lines().reduce((sum, line) => sum + Number(line.product.price || 0) * line.quantity, 0); }
  function total() { return subtotal() + (hasShippingFee() ? Number(storeConfig.shippingFeePKR) : 0); }
  function save() {
    try {
      cartStorage.setItem(cartKey, JSON.stringify(cart));
      if (selected) {
        const bag = JSON.parse(localStorage.getItem('safa-studio-cart-v3') || '{}');
        originalSelectedKeys.forEach(key => { if (cart[key]) bag[key] = cart[key]; else delete bag[key]; });
        localStorage.setItem('safa-studio-cart-v3', JSON.stringify(bag));
      }
    } catch {}
  }
  save();

  function renderHeroCards(current) {
    const maxStart = Math.max(0, current.length - 3);
    heroStart = Math.min(heroStart, maxStart);
    const visible = current.slice(heroStart, heroStart + 3);
    const slots = visible.length === 1 ? ['orbit-product-two'] : visible.length === 2 ? ['orbit-product-two', 'orbit-product-three'] : ['orbit-product-one', 'orbit-product-two', 'orbit-product-three'];
    heroTrack.dataset.count = String(visible.length);
    heroTrack.innerHTML = visible.map(({product:p, quantity:q}, slot) => `
      <figure class="orbit-product ${slots[slot]}" role="listitem">
        <span class="orbit-product-number">${String(heroStart + slot + 1).padStart(2, '0')}</span>
        <img src="${esc(window.SAFA_CHECKOUT_HERO?.[p.id] || p.image)}" alt="${esc(p.name)}" loading="lazy">
        <figcaption class="orbit-product-quantity" aria-label="Quantity ${q}">Qty ${q}</figcaption>
      </figure>`).join('');
    const canBrowse = current.length > 3;
    $('#heroCarouselControls').hidden = !canBrowse;
    $('#heroCarouselStatus').textContent = current.length ? `${heroStart + 1}–${heroStart + visible.length} of ${current.length}` : '0 of 0';
    $('#heroPrev').disabled = heroStart === 0;
    $('#heroNext').disabled = heroStart >= maxStart;
  }

  function updateStepState() {
    stepSections.forEach(section => {
      const step = Number(section.dataset.checkoutStep);
      const active = step === currentStep;
      const future = step > currentStep;
      const completed = step < currentStep;
      section.classList.toggle('is-active', active);
      section.classList.toggle('is-complete', completed);
      section.classList.toggle('is-locked', future);
      section.classList.toggle('is-readonly', completed);
      if (active) section.setAttribute('aria-current', 'step');
      else section.removeAttribute('aria-current');
      section.setAttribute('aria-disabled', String(!active));
      section.removeAttribute('aria-describedby');
      section.querySelectorAll('input, textarea, select, button').forEach(control => {
        control.disabled = !active;
      });
    });

    stepIndicators.forEach(indicator => {
      const step = Number(indicator.dataset.stepIndicator);
      const future = step > currentStep;
      indicator.classList.toggle('is-complete', step < currentStep);
      indicator.classList.toggle('is-locked', future);
      indicator.setAttribute('aria-disabled', String(future));
      const button = indicator.querySelector('button');
      button.disabled = step > currentStep;
      if (step === currentStep) indicator.setAttribute('aria-current', 'step');
      else indicator.removeAttribute('aria-current');
    });
    $('#placeOrderButton').disabled = currentStep !== 4;
    $('#checkoutSubmitMessage').hidden = true;
  }

  function validateStep(step) {
    const section = stepSections.find(item => Number(item.dataset.checkoutStep) === step);
    const controls = [...section.querySelectorAll('input, textarea, select')].filter(control => !control.disabled);
    for (const control of controls) {
      if (!control.checkValidity()) {
        control.reportValidity();
        control.focus();
        return false;
      }
    }
    return true;
  }

  function goToStep(step) {
    currentStep = step;
    if (step === 4) {
      $('#reviewName').textContent = $('#customerName').value;
      $('#reviewPhone').textContent = $('#customerPhone').value;
      $('#reviewAddress').textContent = [$('#customerAddress').value, $('#customerCity').value].filter(Boolean).join(', ');
      $('#reviewPayment').textContent = ({cod:'Cash on delivery',wallet:'Mobile wallet',bank:'Bank transfer'})[document.querySelector('input[name=payment]:checked')?.value] || '';
    }
    updateStepState();
    const section = stepSections.find(item => Number(item.dataset.checkoutStep) === step);
    section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'center'});
    const firstField = section.querySelector('input:not([type="radio"]):not([disabled]), textarea:not([disabled]), select:not([disabled])');
    if (firstField) firstField.focus({preventScroll:true});
  }

  function render() {
    const current = lines();
    const empty = current.length === 0;
    $('#checkoutLayout').hidden = empty;
    $('#checkoutEmpty').hidden = !empty;
    $('#checkoutProgress').hidden = empty;
    renderHeroCards(current);
    if (empty) { $('#checkoutItems').innerHTML = ''; return; }

    $('#checkoutItems').innerHTML = current.map(({key, product:p, size, color, quantity:q}) => `
      <article class="checkout-item">
        <img src="${esc(p.image)}" alt="${esc(p.name)}">
        <div class="checkout-item-copy"><small>${esc(categoryName(p.category))}</small><strong>${esc(p.name)}</strong>${p.size?.length || p.color?.length ? `<span class="checkout-item-variant">${[p.size?.length && `Size: ${size ? esc(size) : 'Not selected'}`, p.color?.length && `Color: ${color ? esc(color) : 'Not selected'}`].filter(Boolean).join(' · ')}</span>` : ''}${(p.size?.length && !size) || (p.color?.length && !color) ? '<span class="checkout-item-variant">Unselected options: seller may choose or contact you.</span>' : ''}<div class="checkout-item-actions">
          <div class="checkout-quantity" role="group" aria-label="Quantity for ${esc(p.name)}${size ? `, size ${esc(size)}` : ''}${color ? `, color ${esc(color)}` : ''}">
            <button type="button" data-checkout-qty="${esc(key)}" data-delta="-1" aria-label="Decrease quantity of ${esc(p.name)}" ${q === 1 ? 'disabled' : ''}>−</button>
            <span aria-label="Quantity ${q}">${q}</span>
            <button type="button" data-checkout-qty="${esc(key)}" data-delta="1" aria-label="Increase quantity of ${esc(p.name)}">+</button>
          </div>
          <button type="button" class="checkout-remove" data-checkout-remove="${esc(key)}" aria-label="Remove ${esc(p.name)} from bag">Remove</button>
        </div></div>
        <strong class="checkout-item-price">${money(p.price * q)}</strong>
      </article>`).join('');
    const feeConfigured = hasShippingFee();
    const delivery = $('#checkoutDelivery');
    if (delivery) delivery.textContent = feeConfigured ? money(storeConfig.shippingFeePKR) : 'To be confirmed';
    const totalLabel = $('#checkoutGrandTotalLabel');
    if (totalLabel) totalLabel.textContent = feeConfigured ? 'Total' : 'Subtotal before delivery';
    const count = current.reduce((sum, line) => sum + line.quantity, 0);
    $('#checkoutItemCount').textContent = `${count} ${count === 1 ? 'ITEM' : 'ITEMS'}`;
    $('#checkoutSubtotal').textContent = money(subtotal());
    $('#checkoutTotal').textContent = feeConfigured ? money(total()) : money(subtotal());
    const payment = document.querySelector('input[name="payment"]:checked')?.value;
    $('#payButtonLabel').textContent = 'Preview order confirmation';
    $('#bankPreviewNote').hidden = payment !== 'bank' && payment !== 'wallet';
  }

  document.addEventListener('click', event => {
    const quantityButton = event.target.closest('[data-checkout-qty]');
    if (quantityButton) {
      const key = quantityButton.dataset.checkoutQty;
      if (!Object.hasOwn(cart, key)) return;
      cart[key] = Math.max(1, cart[key] + Number(quantityButton.dataset.delta));
      save();
      render();
      // Preserve keyboard focus after the summary is rebuilt.
      const updated = [...document.querySelectorAll('[data-checkout-qty]')].find(button =>
        button.dataset.checkoutQty === key && button.dataset.delta === quantityButton.dataset.delta);
      (updated && !updated.disabled ? updated : [...document.querySelectorAll('[data-checkout-qty]')].find(button => button.dataset.checkoutQty === key && button.dataset.delta === '1'))?.focus();
      return;
    }
    const removeButton = event.target.closest('[data-checkout-remove]');
    if (removeButton) {
      const key = removeButton.dataset.checkoutRemove;
      delete cart[key];
      save();
      render();
      if (lines().length) document.querySelector('[data-checkout-remove]')?.focus();
      else $('#checkoutEmpty a')?.focus();
      return;
    }
    const indicator = event.target.closest('[data-go-step]');
    if (indicator) {
      const target = Number(indicator.dataset.goStep);
      if (target < currentStep) goToStep(target);
      return;
    }
    const next = event.target.closest('[data-step-next]');
    if (next) {
      if (Number(next.dataset.stepNext) !== currentStep + 1 || !validateStep(currentStep)) return;
      goToStep(currentStep + 1);
      return;
    }
    const back = event.target.closest('[data-step-back]');
    if (back && Number(back.dataset.stepBack) === currentStep - 1) goToStep(currentStep - 1);
  });

  $('#heroPrev').addEventListener('click', () => {
    heroStart = Math.max(0, heroStart - 1);
    renderHeroCards(lines());
  });
  $('#heroNext').addEventListener('click', () => {
    heroStart = Math.min(Math.max(0, lines().length - 3), heroStart + 1);
    renderHeroCards(lines());
  });

  document.querySelectorAll('input[name="payment"]').forEach(option => option.addEventListener('change', render));

  $('#checkoutForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!lines().length) { render(); return; }
    if (currentStep !== 4 || !event.currentTarget.reportValidity()) return;
    const payment = document.querySelector('input[name=payment]:checked')?.value || 'cod';
    if (payment !== 'cod') {
      sessionStorage.setItem('safa-preview-method', payment);
      location.href = 'payment-preview.html' + (buyNow ? '?buyNow=1' : selected ? '?selected=1' : '');
      return;
    }
    $('#checkoutLayout').hidden = true;
    $('#checkoutProgress').hidden = true;
    $('#checkoutSuccess').hidden = false;
    $('#checkoutSuccess').scrollIntoView({block:'start'});
  });

  $('#returnToCheckout').addEventListener('click', () => {
    $('#checkoutSuccess').hidden = true;
    $('#checkoutLayout').hidden = false;
    $('#checkoutProgress').hidden = false;
    goToStep(4);
  });
  updateStepState();
  render();
})();
