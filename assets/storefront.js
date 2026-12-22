(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const allProducts = window.SAFA_PRODUCTS || [];
  const categories = window.SAFA_CATEGORIES || [];
  const pageCategory = document.body.dataset.pageCategory || 'all';
  const assetBase = location.pathname.includes('/categories/') ? '../' : '';
  const pageParams = new URLSearchParams(location.search);
  let searchTerm = '', showNew = pageCategory === 'all' && pageParams.get('new') === '1';
  if (pageParams.has('new')) {
    pageParams.delete('new');
    const cleanQuery = pageParams.toString();
    history.replaceState(null, '', location.pathname + (cleanQuery ? '?' + cleanQuery : '') + location.hash);
  }
  let selectedCategories = new Set(), selectedCampaigns = new Set(), selectedAttributes = {
    size: new Set(), color: new Set(), fabric: new Set()
  }, priceMin = null, priceMax = null, priceFloor = 0, priceCeiling = 0, sortMode = 'featured';
  const mobileLayout = matchMedia('(max-width: 760px)');
  function layoutStorageKey() { return mobileLayout.matches ? 'safa-grid-mobile-v2' : 'safa-grid-desktop-v3'; }
  function readLayoutColumns() {
    const max = mobileLayout.matches ? 2 : 6;
    const saved = Number(load(layoutStorageKey(), max));
    return Number.isInteger(saved) && saved >= 1 && saved <= max ? saved : max;
  }
  let perPage = (!mobileLayout.matches && pageCategory === 'all') ? 60 : 24, columns = mobileLayout.matches ? 2 : 6, currentPage = 1, toastTimer;
  let cart = normalizeCart(load('safa-studio-cart-v3', {})), wishlist = load('safa-studio-wishlist-v1', []);
  const storeConfig = window.SAFA_STORE_CONFIG || {};
  const savedBagSelection = load('safa-bag-selection-v1', null);
  let selectedBagKeys = Array.isArray(savedBagSelection)
    ? new Set(savedBagSelection.filter(key => Number(cart[key]) > 0))
    : new Set(Object.keys(cart));

  function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  function money(value) { return 'PKR ' + Number(value).toLocaleString('en-PK'); }
  function cartIdentity(id, size = '', color = '') { return JSON.stringify([String(id), String(size || ''), String(color || '')]); }
  function parseCartIdentity(key) {
    try {
      const value = JSON.parse(key);
      if (Array.isArray(value) && value.length === 3 && value[0]) {
        return {id: String(value[0]), size: String(value[1] || ''), color: String(value[2] || '')};
      }
    } catch {}
    return {id: String(key), size: '', color: ''};
  }
  function isVariantCartKey(key) {
    try {
      const value = JSON.parse(key);
      return Array.isArray(value) && value.length === 3 && Boolean(value[0]);
    } catch { return false; }
  }
  function normalizeCart(saved) {
    const normalized = {};
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return normalized;
    Object.entries(saved).forEach(([key, quantity]) => {
      const line = parseCartIdentity(key);
      const product = allProducts.find(item => item.id === line.id);
      if (!isVariantCartKey(key) && product) {
        // Legacy cart entries did not capture choices; preserve them as unspecified.
      }
      const amount = Math.max(0, Math.floor(Number(quantity) || 0));
      if (product && amount) {
        const identity = cartIdentity(line.id, line.size, line.color);
        normalized[identity] = (normalized[identity] || 0) + amount;
      }
    });
    return normalized;
  }
  function categoryName(id) { return categories.find(c => c.id === id)?.name || 'Collection'; }
  function imagePath(product) { return assetBase + product.image; }
  // Trim transparent padding only for product-card previews; original product photos are unchanged.
  const cardImagePaths = {"assets/products/shoes-01.webp":"assets/card-images/shoes-01.webp","assets/products/shoes-02.webp":"assets/card-images/shoes-02.webp","assets/products/shoes-03.webp":"assets/card-images/shoes-03.webp","assets/products/shoes-04.webp":"assets/card-images/shoes-04.webp","assets/products/shoes-05.webp":"assets/card-images/shoes-05.webp","assets/products/clothing-01.webp":"assets/card-images/clothing-01.webp","assets/products/clothing-02.webp":"assets/card-images/clothing-02.webp","assets/products/clothing-03.webp":"assets/card-images/clothing-03.webp","assets/products/clothing-04.webp":"assets/card-images/clothing-04.webp","assets/products/clothing-05.webp":"assets/card-images/clothing-05.webp","assets/products/clothing-06.webp":"assets/card-images/clothing-06.webp","assets/products/clothing-07.webp":"assets/card-images/clothing-07.webp","assets/products/clothing-08.webp":"assets/card-images/clothing-08.webp","assets/products/clothing-09.webp":"assets/card-images/clothing-09.webp","assets/products/clothing-10.webp":"assets/card-images/clothing-10.webp","assets/products/handbags-01.webp":"assets/card-images/handbags-01.webp","assets/products/handbags-02.webp":"assets/card-images/handbags-02.webp","assets/products/handbags-03.webp":"assets/card-images/handbags-03.webp","assets/products/handbags-04.webp":"assets/card-images/handbags-04.webp","assets/products/handbags-05.webp":"assets/card-images/handbags-05.webp","assets/products/jewellery-01.webp":"assets/card-images/jewellery-01.webp","assets/products/jewellery-02.webp":"assets/card-images/jewellery-02.webp","assets/products/jewellery-03.webp":"assets/card-images/jewellery-03.webp"};
  function cardImagePath(product) { return assetBase + (cardImagePaths[product.image] || product.image); }
  function initHeroCarousel() {
    const stage = $('#homeHeroImage');
    if (!stage) return;
    const image = $('#heroProductImage');
    const link = $('#heroProductLink');
    const categoryLabel = $('#heroProductCategory');
    const name = $('#heroProductName');
    const price = $('#heroProductPrice');
    const cta = $('#heroProductCta');
    const dots = $('#heroCarouselDots');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    // PERMANENT RULE (user order 2026-12-17): home hero mein jo bhi
    // picture lagegi us ka background gayab hoga, hamesha ke liye.
    // Sirf wohi images hero mein aayengi jo verified transparent
    // (alpha channel, transparent corners) hain aur neeche wali list
    // mein hain. Jis picture ke peeche background hai woh hero mein
    // show hi nahi hogi, beshak woh slide skip ho jaye.
    // (jewellery-05 ka white background hata kar transparent
    // jewellery-05-transparent.webp bana diya gaya hai, user order
    // par woh picture hero mein wapas hai.) Nayi hero picture lagani ho
    // to pehle transparent bana kar is list mein add karo.
    const transparentHeroImages = new Set(["assets/products/shoes-01.webp", "assets/products/shoes-02.webp", "assets/products/shoes-03.webp", "assets/products/shoes-04.webp", "assets/products/shoes-05.webp", "assets/products/handbags-01.webp", "assets/products/handbags-02.webp", "assets/products/handbags-03.webp", "assets/products/handbags-04.webp", "assets/products/handbags-05.webp", "assets/products/jewellery-01.webp", "assets/products/jewellery-02.webp", "assets/products/jewellery-03.webp", "assets/products/jewellery-04-transparent.webp", "assets/products/jewellery-05-transparent.webp", "assets/products/clothing-01.webp", "assets/products/clothing-02.webp", "assets/products/clothing-03.webp", "assets/products/clothing-04.webp", "assets/products/clothing-05.webp"]);
    // Ek picture ek hi title ke saath hero mein aayegi (user order
    // 2026-12-17): same image dobara kisi doosre title par nahi.
    const seenHeroImages = new Set();
    const groups = categories.map(category => ({
      category,
      products: allProducts.filter(product => {
        if (product.category !== category.id || !transparentHeroImages.has(product.image)) return false;
        if (seenHeroImages.has(product.image)) return false;
        seenHeroImages.add(product.image);
        return true;
      }).slice(0, 5)
    })).filter(group => group.products.length);
    if (!groups.length) return;
    let activeCategoryIndex = 0;
    let activeProductIndex = 0;
    let timer;
    const productUrl = product => `product.html?id=${encodeURIComponent(product.id)}`;
    dots.innerHTML = groups.map((group, index) => `<button type="button" class="hero-dot" data-hero-category="${index}" aria-label="Show ${esc(group.category.name)} products" aria-pressed="${index === activeCategoryIndex}"><span></span></button>`).join('');
    function showProduct(index) {
      const group = groups[activeCategoryIndex];
      activeProductIndex = (index + group.products.length) % group.products.length;
      const product = group.products[activeProductIndex];
      image.classList.add('is-changing');
      image.src = imagePath(product);
      image.alt = `${product.name}, ${group.category.name}`;
      link.href = productUrl(product);
      link.setAttribute('aria-label', `Explore ${product.name} in ${group.category.name}`);
      name.href = productUrl(product);
      cta.href = productUrl(product);
      cta.setAttribute('aria-label', `Shop ${product.name} for ${money(product.price)}`);
      categoryLabel.textContent = group.category.name;
      name.textContent = product.name;
      price.textContent = money(product.price);
      requestAnimationFrame(() => image.classList.remove('is-changing'));
    }
    function chooseCategory(index) {
      activeCategoryIndex = (index + groups.length) % groups.length;
      activeProductIndex = 0;
      dots.querySelectorAll('[data-hero-category]').forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === activeCategoryIndex)));
      showProduct(activeProductIndex);
      scheduleRotation();
    }
    function canAutoRotate() { return !reducedMotion && !document.hidden; }
    // User order 2026-12-22: ek category ki paanch images dikhne ke
    // baad hero khud agli category par shift ho jaye (doosri, teesri,
    // chauthi, phir wapas pehli) — ek hi category par ruka na rahe.
    function advanceHero() {
      const group = groups[activeCategoryIndex];
      if (activeProductIndex < group.products.length - 1) showProduct(activeProductIndex + 1);
      else chooseCategory(activeCategoryIndex + 1);
    }
    function scheduleRotation() {
      clearInterval(timer);
      if (reducedMotion) return;
      // User order 2026-12-23: hero image har 3 second baad change ho.
      timer = setInterval(() => { if (canAutoRotate()) advanceHero(); }, 3000);
    }
    $('#heroPrev')?.addEventListener('click', () => { showProduct(activeProductIndex - 1); scheduleRotation(); });
    $('#heroNext')?.addEventListener('click', () => { showProduct(activeProductIndex + 1); scheduleRotation(); });
    dots.addEventListener('click', event => {
      const button = event.target.closest('[data-hero-category]');
      if (button) chooseCategory(Number(button.dataset.heroCategory));
    });
    let touchStartX = null, touchStartY = null, touchLastX = null, touchLastY = null;
    stage.addEventListener('touchstart', event => {
      const t = event.changedTouches[0];
      touchStartX = touchLastX = t.clientX; touchStartY = touchLastY = t.clientY;
    }, { passive: true });
    stage.addEventListener('touchmove', event => {
      const t = event.changedTouches[0];
      touchLastX = t.clientX; touchLastY = t.clientY;
    }, { passive: true });
    const finishSwipe = () => {
      if (touchStartX === null) return;
      const dx = touchLastX - touchStartX;
      const dy = touchLastY - touchStartY;
      touchStartX = null;
      if (Math.abs(dx) < 30 || Math.abs(dx) < Math.abs(dy)) return;
      showProduct(activeProductIndex + (dx < 0 ? 1 : -1));
      scheduleRotation();
    };
    stage.addEventListener('touchend', finishSwipe, { passive: true });
    stage.addEventListener('touchcancel', finishSwipe, { passive: true });
    document.addEventListener('visibilitychange', scheduleRotation);
    showProduct(activeProductIndex);
    scheduleRotation();
  }
  function initFilters() {
    const categoryOptions = $('#categoryOptions');
    const campaignOptions = $('#campaignOptions');
    if (categoryOptions && pageCategory === 'all') {
      categoryOptions.innerHTML = categories.map(category => {
        const count = allProducts.filter(product => product.category === category.id).length;
        return `<label class="filter-option"><input type="checkbox" data-category-filter="${esc(category.id)}"><span>${esc(category.name)}</span><small>${count}</small></label>`;
      }).join('');
    }
    if (campaignOptions) {
      const badges = [...new Set(allProducts.map(product => product.badge).filter(Boolean))];
      campaignOptions.innerHTML = badges.map(badge => {
        const label = badge === 'New' ? 'New Arrival' : badge;
        return `<label class="filter-option"><input type="checkbox" data-campaign-filter="${esc(badge)}"><span>${esc(label)}</span><small>${allProducts.filter(product => product.badge === badge).length}</small></label>`;
      }).join('');
    }
    // Price range is automatic from actual product prices: home uses the whole
    // shop, a category page uses only that category's products.
    const priceScope = pageCategory === 'all' ? allProducts : allProducts.filter(product => product.category === pageCategory);
    const prices = (priceScope.length ? priceScope : allProducts).map(product => Number(product.price)).filter(Number.isFinite);
    priceFloor = prices.length ? Math.floor(Math.min(...prices)) : 0;
    priceCeiling = prices.length ? Math.ceil(Math.max(...prices)) : 0;
    // Largest tidy step that still lands exactly on both ends (500-50,000 -> 100,
    // 950-8,900 -> 50, odd prices -> 1), so min/max are always reachable.
    const priceStep = [100, 50, 10, 1].find(step => priceFloor % step === 0 && priceCeiling % step === 0) || 1;
    // Hide "Under PKR ..." presets that cannot match anything in this range.
    $$('input[name="quickPriceUnder"]').forEach(input => {
      const value = Number(input.value);
      const label = input.closest('label');
      if (label) label.hidden = !(value > priceFloor && value < priceCeiling);
    });
    const minRange = $('#minPriceRange'), maxRange = $('#maxPriceRange');
    const quickMinRange = $('#quickMinRange'), quickMaxRange = $('#quickMaxRange');
    if (minRange && maxRange) {
      [minRange, maxRange, quickMinRange, quickMaxRange].filter(Boolean).forEach(input => {
        input.min = String(priceFloor);
        input.max = String(priceCeiling);
        input.step = String(priceStep);
      });
      minRange.value = String(priceFloor);
      maxRange.value = String(priceCeiling);
      if (quickMinRange) quickMinRange.value = String(priceFloor);
      if (quickMaxRange) quickMaxRange.value = String(priceCeiling);
      updatePriceRangeDisplay(priceFloor, priceCeiling);
      updateQuickPriceDisplay(priceFloor, priceCeiling);
    }
    for (const key of ['size', 'color', 'fabric']) {
      const group = $(`[data-attribute-group="${key}"]`);
      const options = $(`#${key}Options`);
      if (!group || !options) continue;
      const filterScope = pageCategory === 'all' ? allProducts : allProducts.filter(product => product.category === pageCategory);
      const values = [...new Set(filterScope.flatMap(product => attributeValues(product, key)))].sort((a, b) => a.localeCompare(b));
      group.hidden = values.length === 0;
      if (!values.length) continue;
      options.innerHTML = values.map(value => {
        const count = filterScope.filter(product => attributeValues(product, key).includes(value)).length;
        return `<label class="filter-option"><input type="checkbox" data-attribute-filter="${key}" value="${esc(value)}"><span>${esc(value)}</span><small>${count}</small></label>`;
      }).join('');
    }
  }
  // Filter colour/size ka asal source admin/backend hai, static list nahi:
  // panel mein jo colour/size save hai sirf wohi filter mein aayega; naya
  // add ho to khud aa jayega, hata diya jaye to filter se bhi gayab.
  // WooCommerce product par Colour/Size attribute ho to woh panel par
  // tarjeeh rakhta hai. Panel data na ho to hi static seed fallback hai.
  let panelProductsById = {}, panelColourOverrides = {}, backendAttributesById = {};
  function refreshPanelAttributes() {
    panelProductsById = {}; panelColourOverrides = {};
    const stored = load('safa-admin-panel-products-v2', null) || load('safa-admin-panel-products-v1', null);
    if (Array.isArray(stored)) stored.forEach(item => { if (item && item.id) panelProductsById[String(item.id)] = item; });
    const overrides = load('safa-product-colours-v1', null);
    if (overrides && typeof overrides === 'object' && !Array.isArray(overrides)) panelColourOverrides = overrides;
  }
  refreshPanelAttributes();
  function cleanAttributeValues(raw) {
    if (Array.isArray(raw)) return [...new Set(raw.map(value => String(value).trim()).filter(Boolean))];
    return typeof raw === 'string' ? [...new Set(raw.split(',').map(value => value.trim()).filter(Boolean))] : [];
  }
  function attributeValues(product, key) {
    if (key === 'color' || key === 'size') {
      const backend = backendAttributesById[String(product.id)];
      if (backend && Array.isArray(backend[key])) return cleanAttributeValues(backend[key]);
      if (key === 'color' && Array.isArray(panelColourOverrides[product.id])) return cleanAttributeValues(panelColourOverrides[product.id]);
      const panelProduct = panelProductsById[String(product.id)];
      const panelRaw = panelProduct ? (key === 'color' ? panelProduct.colors : panelProduct.sizes) : undefined;
      if (Array.isArray(panelRaw)) return cleanAttributeValues(panelRaw);
    }
    return cleanAttributeValues(product[key] ?? product[`${key}s`]);
  }
  function syncQuickAttributeOptions() {
    for (const key of ['Color','Size']) { const source=$(`#${key.toLowerCase()}Options`), target=$(`#quick${key}Options`); if (target && source) target.innerHTML=source.innerHTML || '<p>No options available.</p>'; }
  }
  function refreshAttributeFilters() {
    refreshPanelAttributes();
    const scope = pageCategory === 'all' ? allProducts : allProducts.filter(product => product.category === pageCategory);
    for (const key of ['color', 'size']) {
      const available = new Set(scope.flatMap(product => attributeValues(product, key)));
      selectedAttributes[key] = new Set([...selectedAttributes[key]].filter(value => available.has(value)));
    }
    initFilters(); syncQuickAttributeOptions(); renderProducts();
  }
  function loadBackendAttributes() {
    const api = String(storeConfig.wooStoreApiBase || '').replace(/\/+$/, '');
    if (!api || typeof fetch !== 'function') return;
    fetch(api + '/products?per_page=100').then(response => response.ok ? response.json() : []).then(list => {
      const next = {};
      (Array.isArray(list) ? list : []).forEach(item => {
        const sku = String(item?.sku || '').trim().toLowerCase();
        if (!sku || !Array.isArray(item.attributes) || !item.attributes.length) return;
        const found = {};
        item.attributes.forEach(attribute => {
          const name = String(attribute?.name || attribute?.taxonomy || '').toLowerCase();
          const terms = (Array.isArray(attribute?.terms) ? attribute.terms : []).map(term => term?.name || term).filter(Boolean);
          if (/colou?r/.test(name)) found.color = terms;
          if (/size/.test(name)) found.size = terms;
        });
        if (Array.isArray(found.color) || Array.isArray(found.size)) next[sku] = found;
      });
      if (Object.keys(next).length) { backendAttributesById = next; refreshAttributeFilters(); }
    }).catch(() => {});
  }
  // Backend (panel) products: panel mein colour/size/price badle to
  // website har browser mein wohi dikhaye. Route na mile to static
  // seed waisa hi rehta hai, site kabhi khaali nahi hoti.
  function loadBackendProducts() {
    if (typeof fetch !== 'function') return;
    fetch('https://sage-mediumslateblue-lapwing-66.hostingersite.com/wp-json/safa/v1/products')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        const list = Array.isArray(data?.products) ? data.products : (Array.isArray(data) ? data : []);
        if (!list.length) return;
        let changed = false;
        list.forEach(item => {
          const product = allProducts.find(x => String(x.id) === String(item?.id || ''));
          if (!product) return;
          if (Array.isArray(item.colors)) { product.color = cleanAttributeValues(item.colors); changed = true; }
          if (item.colorHex && typeof item.colorHex === 'object') { product.colorHex = item.colorHex; changed = true; }
          if (Array.isArray(item.sizes)) { product.size = cleanAttributeValues(item.sizes); changed = true; }
          const sale = Number(item.sale ?? item.price);
          if (Number.isFinite(sale) && sale > 0) { product.price = sale; changed = true; }
          backendAttributesById[String(product.id)] = {
            color: Array.isArray(item.colors) ? cleanAttributeValues(item.colors) : undefined,
            size: Array.isArray(item.sizes) ? cleanAttributeValues(item.sizes) : undefined
          };
        });
        if (changed) refreshAttributeFilters();
      }).catch(() => {});
  }
  function setFilterPanel(open) {
    const panel = $('#filterPanel'), toggle = $('#filterToggle');
    if (!panel || !toggle) return;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  function positionSortMenu() {
    const menu = $('#sortMenu');
    if (!menu || menu.hidden) return;
    if (!mobileLayout.matches) { menu.style.left = ''; menu.style.width = ''; return; }
    const wrap = menu.closest('.sort-control-wrap');
    const toolbar = menu.closest('.shop-toolbar');
    if (!wrap || !toolbar) return;
    const wrapRect = wrap.getBoundingClientRect();
    const toolbarRect = toolbar.getBoundingClientRect();
    menu.style.left = `${toolbarRect.left - wrapRect.left}px`;
    menu.style.width = `${toolbarRect.width}px`;
  }
  function setSortMenu(open) {
    const menu = $('#sortMenu'), toggle = $('#sortToggle');
    if (!menu || !toggle) return;
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) positionSortMenu();
  }
  function updateFilterCount() {
    const count = selectedCategories.size + selectedCampaigns.size
      + Object.values(selectedAttributes).reduce((sum, values) => sum + values.size, 0)
      + (priceMin !== null || priceMax !== null ? 1 : 0) + (showNew ? 1 : 0) + (searchTerm ? 1 : 0);
    const badge = $('#filterCount');
    if (badge) { badge.hidden = count === 0; badge.textContent = count ? String(count) : ''; }
    const clear = $('#clearFilters');
    if (clear) clear.hidden = count === 0;
    const min=$('#quickPriceMin'), max=$('#quickPriceMax'); if(min) min.value=priceMin ?? ''; if(max) max.value=priceMax ?? ''; 
  }
  function resetFilters() {
    selectedCategories.clear(); selectedCampaigns.clear();
    Object.values(selectedAttributes).forEach(values => values.clear());
    priceMin = null; priceMax = null; showNew = false; searchTerm = ''; sortMode = 'featured';
    const sortLabel = $('#sortLabel'); if (sortLabel) sortLabel.textContent = 'Recommended';
    $$('.sort-option').forEach(button => button.classList.toggle('is-selected', button.dataset.sort === 'featured'));
    if ($('#searchInput')) $('#searchInput').value = '';
    if ($('#minPriceRange')) $('#minPriceRange').value = String(priceFloor);
    if ($('#maxPriceRange')) $('#maxPriceRange').value = String(priceCeiling);
    updatePriceRangeDisplay(priceFloor, priceCeiling);
    syncPriceControls();
    $$('[data-category-filter],[data-campaign-filter],[data-attribute-filter]').forEach(input => { input.checked = false; });
    currentPage = 1; updateFilterCount(); renderProducts(); setFilterPanel(false); setSortMenu(false);
  }
  // Shop All / category par jate hi purana filter khatam: same page par
  // browser reload nahi karta (maslan New arrivals ke baad Shop all),
  // is liye wahan click par khud reset karna parta hai. New arrivals
  // (?new=1) is se bahar hai, woh khud ek filter hai.
  function shopDestination(url) {
    if (url.origin !== location.origin || url.searchParams.get('new') === '1') return false;
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (/\/categories\/[^/]+\.html$/.test(path)) return true;
    const isHome = path === '/' || path.endsWith('/index.html');
    return isHome && ['', '#shop', '#categories'].includes(url.hash);
  }
  function sameShopPage(url) {
    const normalize = path => {
      const clean = path.replace(/\/+$/, '') || '/';
      return clean === '/' ? '/index.html' : clean;
    };
    return normalize(url.pathname) === normalize(location.pathname);
  }
  function updatePriceRangeDisplay(low, high) {
    const minOutput = $('#minPriceOutput'), maxOutput = $('#maxPriceOutput');
    if (minOutput) minOutput.textContent = `PKR ${Number(low).toLocaleString('en-PK')}`;
    if (maxOutput) maxOutput.textContent = `PKR ${Number(high).toLocaleString('en-PK')}`;
    const track = $('#priceRangeTrack');
    if (track && priceCeiling > priceFloor) {
      const start = Math.max(0, Math.min(100, ((low - priceFloor) / (priceCeiling - priceFloor)) * 100));
      const end = Math.max(0, Math.min(100, ((high - priceFloor) / (priceCeiling - priceFloor)) * 100));
      track.style.setProperty('--range-start', `${start}%`);
      track.style.setProperty('--range-end', `${end}%`);
    }
  }
  function updateQuickPriceDisplay(low, high) {
    const minOutput = $('#quickMinOutput'), maxOutput = $('#quickMaxOutput');
    if (minOutput) minOutput.textContent = `PKR ${Number(low).toLocaleString('en-PK')}`;
    if (maxOutput) maxOutput.textContent = `PKR ${Number(high).toLocaleString('en-PK')}`;
    const track = $('#quickPriceTrack');
    if (track && priceCeiling > priceFloor) {
      const start = Math.max(0, Math.min(100, ((low - priceFloor) / (priceCeiling - priceFloor)) * 100));
      const end = Math.max(0, Math.min(100, ((high - priceFloor) / (priceCeiling - priceFloor)) * 100));
      track.style.setProperty('--range-start', `${start}%`);
      track.style.setProperty('--range-end', `${end}%`);
    }
  }
  function syncPriceControls() {
    const low = priceMin ?? priceFloor, high = priceMax ?? priceCeiling;
    if ($('#minPriceRange')) $('#minPriceRange').value = String(low);
    if ($('#maxPriceRange')) $('#maxPriceRange').value = String(high);
    if ($('#quickMinRange')) $('#quickMinRange').value = String(low);
    if ($('#quickMaxRange')) $('#quickMaxRange').value = String(high);
    updatePriceRangeDisplay(low, high);
    updateQuickPriceDisplay(low, high);
    $$('input[name="quickPriceUnder"]').forEach(input => { input.checked = priceMin === null && priceMax === Number(input.value); input.dataset.wasChecked = input.checked ? '1' : ''; });
  }
  function applyQuickPriceRange(changed) {
    const minRange = $('#quickMinRange'), maxRange = $('#quickMaxRange');
    if (!minRange || !maxRange) return;
    let low = Number(minRange.value), high = Number(maxRange.value);
    const step = Number(minRange.step) || 1;
    if (low > high - step) {
      if (changed === minRange) low = high - step;
      else high = low + step;
    }
    low = Math.max(priceFloor, low);
    high = Math.min(priceCeiling, high);
    priceMin = low > priceFloor ? low : null;
    priceMax = high < priceCeiling ? high : null;
    syncPriceControls();
    currentPage = 1;
    updateFilterCount();
    renderProducts();
  }
  function applyPriceRange(changed) {
    const minRange = $('#minPriceRange'), maxRange = $('#maxPriceRange');
    if (!minRange || !maxRange) return;
    let low = Number(minRange.value), high = Number(maxRange.value);
    const step = Number(minRange.step) || 1;
    if (low > high - step) {
      if (changed === minRange) low = high - step;
      else high = low + step;
    }
    low = Math.max(priceFloor, low);
    high = Math.min(priceCeiling, high);
    minRange.value = String(low);
    maxRange.value = String(high);
    priceMin = low > priceFloor ? low : null;
    priceMax = high < priceCeiling ? high : null;
    updatePriceRangeDisplay(low, high);
    currentPage = 1;
    renderProducts();
  }
  function homeProducts() {
    const ordered = [];
    for (let i = 1; i <= 10; i++) {
      for (const c of categories) {
        const p = allProducts.find(x => x.category === c.id && x.id.endsWith(String(i).padStart(2, '0')));
        if (p) ordered.push(p);
      }
    }
    return ordered;
  }
  function candidates() {
    let base = pageCategory === 'all' ? homeProducts() : allProducts.filter(product => product.category === pageCategory);
    if (selectedCategories.size) base = base.filter(product => selectedCategories.has(product.category));
    if (selectedCampaigns.size) base = base.filter(product => selectedCampaigns.has(product.badge));
    for (const [key, values] of Object.entries(selectedAttributes)) {
      if (values.size) base = base.filter(product => attributeValues(product, key).some(value => values.has(value)));
    }
    base = base.filter(product => (!showNew || product.badge === 'New')
      && (!searchTerm || `${product.name} ${categoryName(product.category)}`.toLowerCase().includes(searchTerm.toLowerCase()))
      && (priceMin === null || product.price >= priceMin)
      && (priceMax === null || product.price <= priceMax));
    if (sortMode === 'low') base.sort((a,b) => a.price - b.price);
    if (sortMode === 'high') base.sort((a,b) => b.price - a.price);
    // The sample catalog has badges but no order history; use Popular as a demo proxy.
    if (sortMode === 'topsellers' || sortMode === 'popular') base.sort((a,b) => Number(b.badge === 'Popular') - Number(a.badge === 'Popular'));
    if (sortMode === 'new') base.sort((a,b) => Number(b.badge === 'New') - Number(a.badge === 'New'));
    return base;
  }
  const selectedCardColours = {};
  const colourHex = {Black:'#1c1c1c',White:'#ffffff',Red:'#c1272d',Brown:'#7a4a2b',Beige:'#d9c3a5',Gold:'#c9a227',Pink:'#e8a2b8',Blue:'#2f5aa6',Silver:'#c0c4cc','Rose Gold':'#d89c7e',Green:'#2e7d4f',Rose:'#d67a8c',Purple:'#7a4a9e',Ivory:'#f3ecd9',Grey:'#8a8a8a',Gray:'#8a8a8a',Maroon:'#6b1828',Navy:'#1f2a5a',Cream:'#f1e6d2',Tan:'#c19a6b',Teal:'#00838f',Olive:'#6b7c3f',Orange:'#ef6c00',Burgundy:'#3B0B14',Coral:'#ff7f50',Turquoise:'#40e0d0',Lavender:'#b57edc',Mustard:'#d4a017',Peach:'#ffdab9',Mint:'#98ffcc',Charcoal:'#36454f',Khaki:'#c3b091',Magenta:'#c2188b',Cyan:'#00acc1',Yellow:'#f9a825'};
  // Card colour tasveer pehli card tasveer ke barabar size/frame mein
  // rakhi hai (assets/card-images/variants-v3/): har colour tasveer pehli card
  // tasveer ke exact size aur item ki exact jagah (alpha bbox) par
  // banayi gayi hai, taake colour select par sirf rang badle, item
  // ek pixel bhi chota/bara ya idhar udhar na ho (2026-12-22). Product page aur
  // Quick View asal bari variant tasveer hi istemal karte hain.
  function dotHex(p,c){ if(p&&p.colorHex&&p.colorHex[c])return p.colorHex[c]; try{const m=JSON.parse(localStorage.getItem('safa-colour-hex-v1')||'{}');if(m&&m[c])return m[c];}catch{} if(colourHex[c])return colourHex[c]; const css=String(c).toLowerCase().replace(/[^a-z]/g,''); try{if(window.CSS&&CSS.supports&&CSS.supports('color',css))return css;}catch{} return '#cccccc'; }
  function cardColourImage(p, c) {
    const full = p.colorImages && p.colorImages[c];
    return full ? assetBase + 'assets/card-images/variants-v3/' + full.split('/').pop() + '?v=511' : cardImagePath(p);
  }
  function cardColours(p) {
    const colours = attributeValues(p, 'color').slice(0, 5); // Card par zyada se zyada 5 colour, baqi sirf product page par
    if (!colours.length) return '';
    const picked = selectedCardColours[p.id];
    const dots = colours.map(c => `<button type="button" class="card-colour-dot${c === picked ? ' is-selected' : ''}" data-card-colour="${esc(c)}" data-card-product="${esc(p.id)}" data-card-image="${esc(cardColourImage(p, c))}" style="background:${dotHex(p,c)}" title="${esc(c)}" aria-label="${esc(p.name)} colour ${esc(c)}" aria-pressed="${c === picked}"></button>`).join('');
    return `<div class="card-colours" aria-label="Available colours">${dots}<span class="card-colour-name" aria-live="polite">${picked ? esc(picked) : ''}</span></div>`;
  }
  function renderProducts() {
    const filtered = candidates();
    const count = filtered.length;
    const pages = Math.max(1, Math.ceil(count / perPage));
    currentPage = Math.min(currentPage, pages);
    const start = (currentPage - 1) * perPage;
    const visible = filtered.slice(start, start + perPage);
    const title = $('#shopTitle');
    const sub = $('#shopSub');
    const singleCategory = pageCategory === 'all' && selectedCategories.size === 1 ? [...selectedCategories][0] : null;
    if (title) title.textContent = searchTerm ? `Search results for “${searchTerm}”` : showNew ? 'New arrivals' : singleCategory ? categoryName(singleCategory) : 'Beautiful things, picked for you';
    if (sub) sub.textContent = searchTerm ? 'Explore matching pieces.' : singleCategory ? `Explore ${categoryName(singleCategory)}.` : 'A little detail can change the whole look.';
    const countEl = $('#resultCount');
    if (countEl) countEl.textContent = `${String(count).padStart(2,'0')} items`;
    const grid = $('#productGrid');
    if (!grid) return;
    grid.dataset.columns = columns;
    grid.innerHTML = visible.length ? visible.map(p => {
      const saved = wishlist.includes(p.id);
      const href = `${assetBase}product.html?id=${encodeURIComponent(p.id)}`;
      return `
      <article class="product-card">
        <div class="product-photo ${p.fit === 'contain' ? 'contain' : ''}">
          <a class="product-image-link" href="${href}" aria-label="View ${esc(p.name)} details"><img src="${esc(selectedCardColours[p.id] ? cardColourImage(p, selectedCardColours[p.id]) : cardImagePath(p))}" alt="${esc(p.name)}${selectedCardColours[p.id] ? ' — ' + esc(selectedCardColours[p.id]) : ''}" loading="lazy"></a>
          <button type="button" class="card-wish" data-wish="${esc(p.id)}" aria-label="${saved ? 'Remove' : 'Add'} ${esc(p.name)} ${saved ? 'from' : 'to'} wishlist" aria-pressed="${saved}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/></svg></button>
          <button type="button" class="card-quick-view" data-view="${esc(p.id)}" aria-label="Quick view ${esc(p.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button>
          ${cardColours(p)}
        </div>
        <div class="product-info"><h3><a href="${href}">${esc(p.name)}</a></h3><span class="price">${money(p.price)}<span class="price-stars" data-stars="${esc(p.id)}" hidden></span></span></div>
      </article>`;
    }).join('') : `<div class="empty-state"><strong>No pieces found just yet</strong>Try another search or clear the filters.<br><button class="text-link" data-clear>Show all products</button></div>`;
    $$('.view-columns-button').forEach(b => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.columns) === columns));
      const n = Number(b.dataset.columns);
      b.setAttribute('aria-label', `Show ${n} ${n === 1 ? 'product' : 'products'} per row`);
    });
    $$('[data-category-filter]').forEach(input => { input.checked = selectedCategories.has(input.dataset.categoryFilter); });
    $$('[data-campaign-filter]').forEach(input => { input.checked = selectedCampaigns.has(input.dataset.campaignFilter); });
    $$('[data-attribute-filter]').forEach(input => {
      input.checked = selectedAttributes[input.dataset.attributeFilter]?.has(input.value) || false;
    });
    updateFilterCount();
    applyRatings();
    const pagination = $('#pagination');
    if (pagination) pagination.innerHTML = pages > 1 ? Array.from({length: pages}, (_, i) => i + 1).map(n => `<button type="button" class="page-number${n === currentPage ? ' is-current' : ''}" data-page-to="${n}" ${n === currentPage ? 'aria-current="page"' : ''} aria-label="Page ${n}">${n}</button>`).join('') + `<button type="button" class="page-next" data-page-to="${Math.min(pages, currentPage + 1)}" ${currentPage === pages ? 'disabled' : ''}>Next</button>` : '';
  }

  let ratingsMap = null;
  function applyRatings() {
    if (!ratingsMap) return;
    $$('[data-stars]').forEach(el => {
      const r = ratingsMap[el.dataset.stars];
      if (!r || !r.count) { el.textContent = ''; el.hidden = true; el.classList.remove('has-rating'); el.removeAttribute('aria-label'); return; }
      const filled = Math.max(0, Math.min(5, Math.round(r.average)));
      el.textContent = '★'.repeat(filled) + '☆'.repeat(5 - filled);
      el.hidden = false;
      el.classList.add('has-rating');
      el.setAttribute('aria-label', `Rated ${r.average} out of 5 from ${r.count} ${r.count === 1 ? 'rating' : 'ratings'}`);
    });
  }
  fetch('https://sage-mediumslateblue-lapwing-66.hostingersite.com/wp-json/wc/store/v1/products?per_page=100')
    .then(r => r.ok ? r.json() : [])
    .then(list => {
      ratingsMap = {};
      (Array.isArray(list) ? list : []).forEach(item => {
        if (item.sku) ratingsMap[item.sku] = { average: Number(item.average_rating) || 0, count: Number(item.review_count) || 0 };
      });
      applyRatings();
    })
    .catch(() => {});
  function esc(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function toast(message) { const el = $('#toast'); if (!el) return; el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200); }
  function cartCount() { return Object.values(cart).reduce((n, q) => n + Number(q || 0), 0); }
  function updateWishlistIcon() {
    const button = $('#wishlistButton');
    if (button) button.classList.toggle('has-items', wishlist.length > 0);
  }
  function ensureDrawerTrust() {
    const bottom = document.querySelector('.drawer .drawer-bottom');
    if (!bottom || bottom.querySelector('.drawer-trust')) return;
    const trust = document.createElement('div');
    trust.className = 'drawer-trust';
    trust.innerHTML = '<span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5h.01M18 14.5h.01"/></svg>Cash on delivery</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 8.5A9 9 0 1 1 3 13.5"/><path d="M3.5 3.8v4.7h4.7"/></svg>7-day returns</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 2.6v5.2c0 4.6-3 8-7 9.7-4-1.7-7-5.1-7-9.7V5.6Z"/><path d="m9 11.8 2.1 2.1L15.4 9.6"/></svg>Secure checkout</span>';
    bottom.prepend(trust);
  }
  function updateCart() {
    ensureDrawerTrust();
    const count = cartCount();
    const badge = $('#bagCount'); const button = $('#bagButton');
    if (badge) badge.textContent = count;
    if (button) button.setAttribute('aria-label', `Shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`);
    const label = $('#bagLabel'); if (label) label.textContent = `· ${count} ${count === 1 ? 'item' : 'items'}`;

    const rows = Object.entries(cart).filter(([,q]) => Number(q) > 0).map(([key,q]) => {
      const variant = parseCartIdentity(key);
      return {key, variant, p:allProducts.find(p => p.id === variant.id), q:Number(q)};
    }).filter(x => x.p);
    const html = rows.length ? rows.map(({key,variant,p,q}) => {
      const choices = [p.size?.length && `Size: ${variant.size ? esc(variant.size) : 'Not selected'}`, p.color?.length && `Color: ${variant.color ? esc(variant.color) : 'Not selected'}`].filter(Boolean).join(' · ');
      const simpleChoices = [variant.size && esc(variant.size), variant.color && esc(variant.color)].filter(Boolean).join(' · ') || 'Standard Size';
      const decrease = q === 1 ? `<button type="button" data-remove-cart="${esc(key)}" aria-label="Remove ${esc(p.name)} from bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v6m4-6v6"/></svg></button>` : `<button type="button" data-cart-qty="${esc(key)}" data-delta="-1" aria-label="Decrease quantity">−</button>`;
      return `<article class="cart-line"><img src="${imagePath(p)}" alt=""><div class="cart-line-main"><h3><a href="${assetBase}product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>${choices ? `<small class="cart-variant"><span class="cv-full">${choices}</span><span class="cv-simple">${simpleChoices}</span></small>` : `<small class="cart-variant"><span class="cv-simple">${simpleChoices}</span></small>`}${(p.size?.length && !variant.size) || (p.color?.length && !variant.color) ? '<small class="cart-variant cart-variant-note">Unselected options: seller may choose or contact you.</small>' : ''}<div class="cart-row-bottom"><strong>${money(p.price)}</strong><div class="qty">${decrease}<span>${q}</span><button type="button" data-cart-qty="${esc(key)}" data-delta="1" aria-label="Increase quantity">+</button></div></div></div></article>`;
    }).join('') : '<div class="empty-state"><strong>Your bag is waiting</strong>Add something lovely.</div>';
    const list = $('#cartList'); if (list) list.innerHTML = html;
    const fullList = $('#fullBagList');
    if (fullList) {
      fullList.innerHTML = html;
      rows.forEach(({key,p,q}, i) => { const line = fullList.querySelectorAll('.cart-line')[i]; if (!line) return; const linePrice = line.querySelector('.cart-row-bottom strong'); if (linePrice) linePrice.textContent = money(p.price * q); const label = document.createElement('label'); label.className = 'bag-item-check'; const check = document.createElement('input'); check.type = 'checkbox'; check.dataset.bagSelect = key; check.checked = selectedBagKeys.has(key); check.setAttribute('aria-label', `Select ${p.name} for checkout`); label.appendChild(check); line.prepend(label); const remove = document.createElement('button'); remove.type='button'; remove.className='full-bag-remove'; remove.dataset.removeCart=key; remove.setAttribute('aria-label', `Remove ${p.name} from bag`); remove.textContent='Remove'; line.querySelector('.cart-line-main').appendChild(remove); });
      const selectedRows = rows.filter(row => selectedBagKeys.has(row.key));
      const selectedCount = selectedRows.reduce((sum,row) => sum + row.q, 0);
      const selectedSubtotal = selectedRows.reduce((sum,row) => sum + row.q*row.p.price, 0);
      const fullCount = $('#fullBagCount'); if (fullCount) fullCount.textContent = `${count} ${count===1?'item':'items'} · ${selectedCount} selected`;
      [$('#selectAllBag'), $('#selectStoreBag')].forEach(selectAll => { if (selectAll) { selectAll.checked = rows.length > 0 && selectedRows.length === rows.length; selectAll.indeterminate = selectedRows.length > 0 && selectedRows.length < rows.length; selectAll.disabled = !rows.length; } });
      const promo = window.SAFA_PROMO_PREVIEW(selectedSubtotal);
      const offer = $('.bag-offer'); if (offer) offer.classList.toggle('is-unlocked', promo.discount > 0);
      const rewardLabel = $('#rewardLabel'); if (rewardLabel) rewardLabel.hidden = !promo.discount;
      const headline = $('#offerHeadline'); if (headline) headline.textContent = promo.discount ? `You unlocked ${money(promo.discount)} off!` : `Add ${money(promo.remaining)} more to your bag`;
      const offerMessage = $('#offerMessage'); if (offerMessage) offerMessage.textContent = promo.achievedMax ? 'Highest discount unlocked.' : promo.discount ? `Add ${money(promo.remaining)} more to get ${money(promo.nextDiscount)} off` : `Offer: get ${money(promo.nextDiscount)} off your bag`;
      const offerSubtotal = $('#offerSubtotal'); if (offerSubtotal) offerSubtotal.textContent = money(selectedSubtotal);
      const goal = $('#offerGoal'); if (goal) goal.innerHTML = promo.achievedMax ? `<b>${money(promo.discount)} OFF</b>` : `Goal <strong>${money(promo.goal)}</strong> · <b>${money(promo.nextDiscount)} OFF</b>`;
      const footer = $('#offerFooter'); if (footer) footer.textContent = `Add ${money(promo.remaining)} more`;
      const footerGoal = $('#offerFooterGoal'); if (footerGoal) footerGoal.textContent = `${money(promo.nextDiscount)} OFF`;
      [$('#offerProgress'), $('#offerFooterProgress')].forEach(el => { if (el) el.style.width = `${promo.progress}%`; });
      const unlocked = $('#unlockedDiscount'); if (unlocked) unlocked.hidden = !promo.achievedMax;
      const pending = $('#offerPending'); if (pending) pending.hidden = !!promo.achievedMax;
      const track = $('#offerFooterTrack'); if (track) track.hidden = !!promo.achievedMax;
      const discountAmount = $('#discountAmount'); if (discountAmount) discountAmount.textContent = `− ${money(promo.discount)}`;
      const original = $('#originalSubtotal'); if (original) { original.hidden = !promo.discount; original.textContent = money(selectedSubtotal); }
      const amount = $('#fullBagSubtotal'); if (amount) amount.textContent = money(promo.total);
      const delLabel = document.querySelector('.subtotal-old-row small'); if (delLabel) { const free = promo.total >= 2499; delLabel.textContent = free ? '+ FREE delivery' : '+ delivery'; delLabel.style.color = free ? '#1e7d46' : ''; delLabel.style.fontWeight = free ? '700' : ''; }
      const payDeliveryAmt = selectedRows.length ? (promo.total >= 2499 ? 0 : 199) : 0;
      const payGrand = promo.total + payDeliveryAmt;
      const payItems = $('#payItems'); if (payItems) payItems.textContent = money(selectedSubtotal);
      const payDiscRow = $('#payDiscountRow'); if (payDiscRow) payDiscRow.hidden = !promo.discount;
      const payDisc = $('#payDiscount'); if (payDisc) payDisc.textContent = `− ${money(promo.discount)}`;
      const payDel = $('#payDelivery'); if (payDel) { payDel.textContent = payDeliveryAmt ? money(payDeliveryAmt) : 'FREE'; payDel.classList.toggle('pay-box-free', !payDeliveryAmt && !!selectedRows.length); }
      const payTotal = $('#payTotal'); if (payTotal) payTotal.textContent = money(payGrand);
      const payBoxTotal = $('#payBoxTotal'); if (payBoxTotal) payBoxTotal.textContent = money(payGrand);
      const breakdown = $('#fullBagBreakdown'); if (breakdown) breakdown.textContent = money(promo.total);
      const breakdownRow = $('#breakdownDiscountRow'); if (breakdownRow) breakdownRow.hidden = !promo.discount;
      const breakdownDiscount = $('#breakdownDiscount'); if (breakdownDiscount) breakdownDiscount.textContent = `− ${money(promo.discount)}`;
      const fullButton = $('#fullBagCheckout'); if (fullButton) { fullButton.disabled = !selectedRows.length; fullButton.style.opacity = selectedRows.length ? '1' : '.55'; fullButton.textContent = `Checkout (${selectedCount})`; }
    }
    $$('.cart-full-link').forEach(a => { a.hidden = !rows.length; });
    const subtotal = rows.reduce((sum,x) => sum + x.p.price * x.q, 0);
    if ($('#subtotal')) $('#subtotal').textContent = money(subtotal);
    const drawerCheckout = $('#checkoutButton'); if (drawerCheckout) { drawerCheckout.disabled = !rows.length; drawerCheckout.style.opacity = rows.length ? '1' : '.55'; }
    save('safa-studio-cart-v3', cart);
    // Selection yahan save NAHI hoti: render har page/tab par chalta hai, aur purana
    // khula tab apni purani all-select halat se saved selection overwrite kar deta tha.
    // Selection sirf asal change par save hoti hai (checkbox/select-all/add/remove).
  }
  function openDrawer() {
    const overlay = $('#overlay'), drawer = $('#cartDrawer'); if (!overlay || !drawer) return;
    $('#modal')?.classList.remove('open'); $('#modal')?.setAttribute('aria-hidden','true');
    overlay.classList.add('open'); drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; drawer.querySelector('.close')?.focus();
  }
  let quickViewTrigger = null;
  function closeUI() {
    const quickView = $('#quickViewDrawer');
    if (quickView && !quickView.hidden) { quickView.hidden = true; quickView.setAttribute('aria-hidden','true'); quickViewTrigger?.focus(); quickViewTrigger = null; }
    $('#overlay')?.classList.remove('open'); $('#cartDrawer')?.classList.remove('open'); $('#cartDrawer')?.setAttribute('aria-hidden','true');
    $('#modal')?.classList.remove('open'); $('#modal')?.setAttribute('aria-hidden','true'); document.body.style.overflow='';
  }
  function showModal(title, body) {
    const modal=$('#modal'); if (!modal) return;
    $('#modalTitle').textContent=title; $('#modalContent').innerHTML=body;
    $('#overlay')?.classList.add('open'); modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; modal.querySelector('.close')?.focus();
  }
  function openAccount() {
    $('#mainNav')?.classList.remove('open');
    $('#menuToggle')?.setAttribute('aria-expanded','false');
    if (storeConfig.accountUrl) location.href = storeConfig.accountUrl;
    else showModal('My account','<p>Account sign-in is not connected yet.</p>');
  }
  function wishlistItems() {
    return wishlist.map(id => allProducts.find(p => p.id === id)).filter(Boolean);
  }
  function renderWishlistModal() {
    const items = wishlistItems();
    if (!items.length) return '<div class="empty-state"><strong>Your wishlist is waiting</strong>Tap the heart on a piece to save it here.</div>';
    return items.map(p => `<article class="cart-line"><img src="${imagePath(p)}" alt=""><div class="cart-line-main"><h3><a href="${assetBase}product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3><p>${money(p.price)}</p></div><button type="button" class="remove" data-wishlist-remove="${esc(p.id)}" aria-label="Remove ${esc(p.name)} from wishlist">\u00d7</button></article>`).join('');
  }
  function openWishlist() {
    $('#mainNav')?.classList.remove('open');
    $('#menuToggle')?.setAttribute('aria-expanded','false');
    showModal('Wishlist', renderWishlistModal());
  }
  function showProduct(id) {
    const p = allProducts.find(x => x.id === id); if (!p) return;
    let drawer = $('#quickViewDrawer');
    if (!drawer) {
      drawer = document.createElement('section');
      drawer.id = 'quickViewDrawer'; drawer.className = 'quick-view-drawer';
      drawer.setAttribute('role','dialog'); drawer.setAttribute('aria-modal','true');
      drawer.setAttribute('aria-labelledby','quickViewTitle');
      document.body.append(drawer);
    }
    quickViewTrigger = document.activeElement;
    const href = `${assetBase}product.html?id=${encodeURIComponent(p.id)}`;
    const pickedColour = selectedCardColours[p.id]; const img = esc(pickedColour && p.colorImages && p.colorImages[pickedColour] ? assetBase + p.colorImages[pickedColour] : cardImagePath(p));
    drawer.innerHTML = `<div class="quick-view-head"><span id="quickViewTitle">Quick view</span><button type="button" data-close class="quick-view-close" aria-label="Close quick view">×</button></div>
      <div class="quick-view-scroll"><div class="quick-view-image"><img src="${img}" alt="${esc(p.name)}"></div>
      <div class="quick-view-thumbnails"><button type="button" aria-label="Show image 1" aria-pressed="true"><img src="${img}" alt=""></button></div>
      <div class="quick-view-details"><div class="qv-title-price"><h2>${esc(p.name)}</h2><strong>${money(p.price)}</strong></div>
      <div class="qv-cards">
        <div class="qv-card qv-cod"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg><strong>COD</strong><span>Pay on delivery</span></div>
        <div class="qv-card qv-jazz"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg><strong>JAZZCASH</strong><span>Pay online</span></div>
        <div class="qv-card qv-ship"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 8h13v9H1z"/><path d="M14 11h4l3 3v3h-7z"/><circle cx="6" cy="19" r="1.8"/><circle cx="17" cy="19" r="1.8"/></svg><strong>FAST SHIP</strong><span>3-5 day delivery</span></div>
        <div class="qv-card qv-returns"><svg viewBox="0 0 24 24" aria-hidden="true" class="qv-icon-filled"><path d="M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L6.7 14.8c-.45-.83-.7-1.78-.7-2.8 0-3.31 2.69-6 6-6zm6.76 1.74L17.3 9.2c.45.83.7 1.78.7 2.8 0 3.31-2.69 6-6 6v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z"/></svg><strong>RETURNS</strong><span>7-day window</span></div>
      </div>
      <p>${esc(p.description || '')}</p></div></div>
      <div class="quick-view-footer"><a href="${href}">View full details</a><button type="button" class="quick-view-add" data-add="${esc(p.id)}">Add to Bag</button><small>Variant selection and add-to-bag on the full product page.</small></div>`;
    drawer.hidden = false; drawer.setAttribute('aria-hidden','false');
    $('#overlay')?.classList.add('open'); document.body.style.overflow = 'hidden';
    drawer.querySelector('.quick-view-close')?.focus();
  }
  // Listing buttons add immediately without choosing options.
  function quickAdd(id) {
    if (addToCart(id) && $('#modal')?.classList.contains('open')) closeUI();
  }
  function addToCart(id, quantity = 1, variant = {}) {
    const product = allProducts.find(item => item.id === id);
    if (!product) return false;
    const sizes = Array.isArray(product.size) ? product.size : [];
    let colors = Array.isArray(product.color) ? product.color : [];
    // Panel se set kiye hue colour bhi qabool karo: product page wohi dikhata
    // hai, pehle add yahan chup chaap ruk jata tha aur bag mein kuch nahi jata tha.
    try { const saved = JSON.parse(localStorage.getItem('safa-product-colours-v1') || 'null'); if (saved && Array.isArray(saved[product.id])) colors = [...new Set([...colors, ...saved[product.id].filter(c => typeof c === 'string' && c)])]; } catch {}
    const color = String(variant.color || '');
    const size = String(variant.size || '');
    if ((size && !sizes.includes(size)) || (color && !colors.includes(color))) {
      toast('Choose the available size and color first');
      return false;
    }
    const identity = cartIdentity(id, size, color);
    reloadSavedSelection(); cart[identity]=(cart[identity]||0)+Math.max(1,Number(quantity)||1); selectedBagKeys.add(identity); saveBagSelection();
    updateCart(); toast('Added to your bag'); return true;
  }
  window.SAFA_ADD_TO_CART = addToCart;
  function checkout() {
    const rows=Object.entries(cart).filter(([,q])=>Number(q)>0);
    if (!rows.length) return;
    const prefix=location.pathname.includes('/categories/')?'../':'';
    location.href=`${prefix}bag.html`;
  }
  function trendingTerms() {
    const terms = [];
    const seen = new Set();
    const add = term => {
      const clean = String(term || '').trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) return;
      const matches = allProducts.some(product => `${product.name} ${categoryName(product.category)}`.toLowerCase().includes(key));
      if (!matches) return;
      seen.add(key);
      terms.push(clean);
    };
    const history = load('safa-studio-search-history-v1', {});
    Object.entries(history)
      .sort((a, b) => ((b[1].count || 0) - (a[1].count || 0)) || ((b[1].last || 0) - (a[1].last || 0)))
      .forEach(([term]) => add(term));
    const stopWords = new Set(['collection', 'set', 'kit', 'pack', 'combo']);
    const keywords = allProducts.filter(product => product.badge === 'Popular').map(product => {
      const words = product.name.split(/\s+/).filter(Boolean);
      let word = words[words.length - 1] || '';
      if (stopWords.has(word.toLowerCase()) && words.length > 1) word = words[words.length - 2];
      return word;
    });
    const dayIndex = Math.floor(Date.now() / 86400000);
    for (let i = 0; i < keywords.length && terms.length < 5; i++) {
      add(keywords[(dayIndex + i) % keywords.length]);
    }
    return terms.slice(0, 5);
  }
  function renderTrendingChips() {
    const box = $('#searchChips');
    if (!box) return;
    box.innerHTML = trendingTerms().map(term => `<button type="button" class="search-chip" data-search-term="${esc(term)}">${esc(term)}</button>`).join('');
    box.querySelectorAll('.search-chip').forEach(chip => chip.addEventListener('click', () => { const input = $('#searchInput'); if (input) input.value = chip.dataset.searchTerm; runSearch(); }));
  }
  function runSearch() {
    searchTerm=$('#searchInput')?.value.trim()||'';
    if (searchTerm) {
      const history = load('safa-studio-search-history-v1', {});
      history[searchTerm] = { count: (history[searchTerm]?.count || 0) + 1, last: Date.now() };
      save('safa-studio-search-history-v1', history);
    }
    showNew=false; currentPage=1; renderProducts(); $('#shop')?.scrollIntoView({behavior:'smooth'}); $('#searchPanel')?.classList.remove('open');
  }
  function closeQuickMenus() { $$('[data-quick-menu]').forEach(m=>m.hidden=true); $$('[data-quick-toggle]').forEach(b=>b.setAttribute('aria-expanded','false')); }
  function positionQuickMenu() {
    for (const name of ['rating', 'price', 'color', 'size']) {
      const menu = $(`[data-quick-menu="${name}"]`);
      if (!menu || menu.hidden) continue;
      if (!mobileLayout.matches) { menu.style.left = ''; menu.style.width = ''; continue; }
      const wrap = menu.closest('.quick-filter-wrap');
      const controls = menu.closest('.shop-toolbar') || menu.closest('.controls');
      if (!wrap || !controls) continue;
      const wrapRect = wrap.getBoundingClientRect();
      const controlsRect = controls.getBoundingClientRect();
      menu.style.left = `${controlsRect.left - wrapRect.left}px`;
      menu.style.width = `${controlsRect.width}px`;
    }
  }
  function setSort(mode) {
    sortMode = mode;
    const labels = {featured:'Recommended',topsellers:'Top Sellers',popular:'Most Popular',new:'New Arrival',low:'Price: Low to High',high:'Price: High to Low'};
    const label = $('#sortLabel'); if (label) label.textContent = labels[mode] || labels.featured;
    $$('.sort-option').forEach(button => button.classList.toggle('is-selected', button.dataset.sort === mode));
    currentPage = 1; renderProducts(); setSortMenu(false);
  }

  const closeMobileNav = () => { $('#mainNav')?.classList.remove('open'); const b=$('#menuToggle'); b?.setAttribute('aria-expanded','false'); b?.setAttribute('aria-label','Open navigation'); };
  $('#menuToggle')?.addEventListener('click', () => { const nav=$('#mainNav'), b=$('#menuToggle'); const open=!nav.classList.contains('open'); nav.classList.toggle('open',open); b.setAttribute('aria-expanded',String(open)); b.setAttribute('aria-label',open?'Close navigation':'Open navigation'); });
  $$('#mainNav a').forEach(link => link.addEventListener('click', closeMobileNav));
  document.addEventListener('click', e => { if ($('#mainNav')?.classList.contains('open') && !e.target.closest('#mainNav, #menuToggle')) closeMobileNav(); }, true);
  $('#searchToggle')?.addEventListener('click', () => { const panel=$('#searchPanel'); panel.classList.toggle('open'); if(panel.classList.contains('open')) { renderTrendingChips(); $('#searchInput')?.focus(); } });
  $('#searchGo')?.addEventListener('click', runSearch);
  $('#searchInput')?.addEventListener('keydown', e => { if(e.key==='Enter'){e.preventDefault();runSearch();} });
  $('#searchClose')?.addEventListener('click', () => $('#searchPanel')?.classList.remove('open'));
  $('#searchPanel')?.addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#searchPanel')?.classList.remove('open'); });
  renderTrendingChips();

  $('#bagButton')?.addEventListener('click', () => {
    // Mobile par cart popup extra step tha: seedha bag page kholo. Desktop par popup rehne do.
    if (mobileLayout.matches) { location.href = (location.pathname.includes('/categories/') ? '../' : '') + 'bag.html'; return; }
    openDrawer();
  });
  $('#wishlistButton')?.addEventListener('click', openWishlist);
  $('#accountNavButton')?.addEventListener('click', openAccount);
  $('#checkoutButton')?.addEventListener('click', checkout);
  $('#payBoxToggle')?.addEventListener('click', () => {
    const box = $('#payBox'); if (!box) return;
    const closed = box.classList.toggle('is-closed');
    $('#payBoxToggle').setAttribute('aria-expanded', String(!closed));
    const hide = $('#payBoxHide'); if (hide) hide.textContent = closed ? 'View breakdown' : 'Hide breakdown';
  });
  $('#fullBagCheckout')?.addEventListener('click', () => {
    const selected = Object.fromEntries(Object.entries(cart).filter(([key,q]) => selectedBagKeys.has(key) && Number(q) > 0));
    if (!Object.keys(selected).length) return;
    try { sessionStorage.setItem('safa-selected-cart-v1', JSON.stringify(selected)); } catch { toast('Unable to start checkout'); return; }
    location.href = 'checkout.html?selected=1&v=cache2';
  });
  $('.bag-breakdown')?.addEventListener('toggle', event => { const toggle = $('#breakdownToggle'); if (toggle) toggle.textContent = event.currentTarget.open ? 'Hide' : 'View breakdown'; });
  function saveBagSelection() { save('safa-bag-selection-v1', [...selectedBagKeys].filter(key => Number(cart[key]) > 0)); }
  function reloadSavedSelection() {
    cart = normalizeCart(load('safa-studio-cart-v3', {}));
    const savedSelection = load('safa-bag-selection-v1', null);
    selectedBagKeys = Array.isArray(savedSelection)
      ? new Set(savedSelection.filter(key => Number(cart[key]) > 0))
      : new Set(Object.keys(cart));
  }
  document.addEventListener('change', event => {
    if (event.target.id === 'selectAllBag' || event.target.id === 'selectStoreBag') { selectedBagKeys = event.target.checked ? new Set(Object.keys(cart)) : new Set(); saveBagSelection(); updateCart(); }
    else if (event.target.matches('[data-bag-select]')) { event.target.checked ? selectedBagKeys.add(event.target.dataset.bagSelect) : selectedBagKeys.delete(event.target.dataset.bagSelect); saveBagSelection(); updateCart(); }
  });
  // Back (bfcache) par page purani memory ke saath wapas aata hai jahan sab select thay;
  // saved selection storage se dobara parh kar lagao, warna purani halat saved selection ko overwrite kar deti hai.
  window.addEventListener('pageshow', () => { reloadSavedSelection(); updateCart(); });
  // Dusra tab selection badle to is tab ki purani halat peeche na rahe.
  window.addEventListener('storage', event => {
    if (event.key === 'safa-bag-selection-v1' || event.key === 'safa-studio-cart-v3') { reloadSavedSelection(); updateCart(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { reloadSavedSelection(); updateCart(); }
  });
  const contactForm = $('#contactForm');
  contactForm?.addEventListener('submit', async event => {
    event.preventDefault();
    const status = $('#contactStatus');
    const endpoint = String(storeConfig.contactFormEndpoint || '').trim();
    if (!endpoint) {
      if (status) status.textContent = 'Not sent: the contact form is not connected yet.';
      return;
    }
    const submit = contactForm.querySelector('[type="submit"]');
    if (submit) submit.disabled = true;
    if (status) status.textContent = 'Sending your message…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(Object.fromEntries(new FormData(contactForm)))
      });
      if (!response.ok) throw new Error('Contact request failed');
      contactForm.reset();
      if (status) status.textContent = 'Your message has been sent.';
    } catch {
      if (status) status.textContent = 'Message could not be sent. Please try again or use the contact details shown on this page.';
    } finally {
      if (submit) submit.disabled = false;
    }
  });
  const contactDetails = $('#businessContactDetails');
  if (contactDetails) {
    const details = [];
    if (storeConfig.whatsappNumber) {
      const digits = String(storeConfig.whatsappNumber).replace(/\D/g, '');
      if (digits) details.push(`<a href="https://wa.me/${digits}" target="_blank" rel="noreferrer" style="display:inline-flex;align-items:center;gap:8px;background:#25d366;color:#fff;font-weight:700;padding:10px 18px;border-radius:999px;text-decoration:none"><svg viewBox="0 0 32 32" width="22" height="22" fill="#fff"><path d="M16 3C8.8 3 3 8.8 3 16c0 2.3.6 4.5 1.7 6.5L3 29l6.7-1.7c1.9 1 4 1.6 6.3 1.6 7.2 0 13-5.8 13-13S23.2 3 16 3Zm6 15.7c-.3-.2-1.9-1-2.2-1.1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.6l.5-.6c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.9-.8 2.1-1.5.3-.8.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4Z"/></svg>WhatsApp 0332 4873084</a>`);
    }
    if (storeConfig.businessPhone) details.push(`<a href="tel:${esc(storeConfig.businessPhone)}">${esc(storeConfig.businessPhone)}</a>`);
    if (storeConfig.businessEmail) details.push(`<a href="mailto:${esc(storeConfig.businessEmail)}">${esc(storeConfig.businessEmail)}</a>`);
    contactDetails.innerHTML = details.length ? details.join(' · ') : '';
  }
  document.addEventListener('click', e => {
    const navLink = e.target.closest('a[href]');
    if (navLink && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
        && (!navLink.target || navLink.target === '_self')) {
      let url = null;
      try { url = new URL(navLink.href, location.href); } catch {}
      const isNewArrivals = url && url.origin === location.origin
        && url.searchParams.get('new') === '1' && pageCategory === 'all';
      if (url && (shopDestination(url) || isNewArrivals)) {
        resetFilters();
        closeQuickMenus();
        $('#mainNav')?.classList.remove('open');
        $('#menuToggle')?.setAttribute('aria-expanded', 'false');
        const mobileNav = $('#safaMNav'); if (mobileNav) mobileNav.hidden = true;
        if (sameShopPage(url)) {
          e.preventDefault();
          if (isNewArrivals) {
            showNew = true; currentPage = 1; renderProducts();
            history.replaceState(null, '', location.pathname + '#shop');
            $('#shop')?.scrollIntoView({behavior: 'instant', block: 'start'});
            return;
          }
          const next = url.pathname + url.hash;
          if (next !== location.pathname + location.hash) history.pushState(null, '', next);
          const target = url.hash ? document.querySelector(url.hash) : null;
          if (target) target.scrollIntoView({behavior: 'instant', block: 'start'});
          else window.scrollTo({top: 0, behavior: 'instant'});
          return;
        }
      }
    }
    const colourDot=e.target.closest('[data-card-colour]'); if(colourDot){e.preventDefault();e.stopPropagation();const row=colourDot.closest('.card-colours');row.querySelectorAll('.card-colour-dot').forEach(d=>{d.classList.toggle('is-selected',d===colourDot);d.setAttribute('aria-pressed',String(d===colourDot));});const label=row.querySelector('.card-colour-name');if(label)label.textContent=colourDot.dataset.cardColour;const card=colourDot.closest('.product-card');const img=card?.querySelector('.product-image-link img');if(img&&colourDot.dataset.cardImage){img.removeAttribute('srcset');img.src=colourDot.dataset.cardImage;img.alt=`${img.alt.split(' — ')[0]} — ${colourDot.dataset.cardColour}`;}if(colourDot.dataset.cardProduct)selectedCardColours[colourDot.dataset.cardProduct]=colourDot.dataset.cardColour;return;}
    const quickToggle=e.target.closest('[data-quick-toggle]');
    if (quickToggle) { const menu=$(`[data-quick-menu="${quickToggle.dataset.quickToggle}"]`), wasOpen=!menu.hidden; closeQuickMenus(); setFilterPanel(false); setSortMenu(false); menu.hidden=wasOpen; quickToggle.setAttribute('aria-expanded', String(!wasOpen)); if (!wasOpen && ['rating','price','color','size'].includes(quickToggle.dataset.quickToggle)) positionQuickMenu(); return; }
    if(e.target.closest('.quick-price-apply')) { const min=$('#quickPriceMin').value.trim(), max=$('#quickPriceMax').value.trim(); const lo=min===''?priceFloor:Number(min), hi=max===''?priceCeiling:Number(max); const error=$('.quick-price-error'); if(!Number.isFinite(lo)||!Number.isFinite(hi)||lo<priceFloor||hi>priceCeiling||lo>hi){error.hidden=false;return;} error.hidden=true; priceMin=lo>priceFloor?lo:null;priceMax=hi<priceCeiling?hi:null;$('#minPriceRange').value=String(lo);$('#maxPriceRange').value=String(hi);updatePriceRangeDisplay(lo,hi);currentPage=1;renderProducts();closeQuickMenus();return; }
    if(!e.target.closest('.quick-filter-wrap')) closeQuickMenus();
    const sortChoice = e.target.closest('[data-sort]'); if (sortChoice) { setSort(sortChoice.dataset.sort); return; }
    if (e.target.closest('#filterToggle')) { closeQuickMenus(); setFilterPanel($('#filterPanel')?.hidden); setSortMenu(false); return; }
    if (e.target.closest('#sortToggle')) { closeQuickMenus(); setSortMenu($('#sortMenu')?.hidden); setFilterPanel(false); return; }
    if (e.target.closest('[data-close-filters]')) { setFilterPanel(false); return; }
    if (e.target.closest('[data-filter-section]')) {
      const button = e.target.closest('[data-filter-section]');
      const key = button.dataset.filterSection; const panel = $(`#${key}Options`);
      if (panel) { panel.hidden = !panel.hidden; button.setAttribute('aria-expanded', String(!panel.hidden)); }
      return;
    }
    const categoryInput = e.target.closest('[data-category-filter]');
    if (categoryInput) {
      categoryInput.checked ? selectedCategories.add(categoryInput.dataset.categoryFilter) : selectedCategories.delete(categoryInput.dataset.categoryFilter);
      showNew = false; currentPage = 1; renderProducts(); return;
    }
    const campaignInput = e.target.closest('[data-campaign-filter]');
    if (campaignInput) {
      campaignInput.checked ? selectedCampaigns.add(campaignInput.dataset.campaignFilter) : selectedCampaigns.delete(campaignInput.dataset.campaignFilter);
      showNew = false; currentPage = 1; renderProducts(); return;
    }
    const attributeInput = e.target.closest('[data-attribute-filter]');
    if (attributeInput) {
      const values = selectedAttributes[attributeInput.dataset.attributeFilter];
      if (values) attributeInput.checked ? values.add(attributeInput.value) : values.delete(attributeInput.value);
      currentPage = 1; renderProducts(); return;
    }
    if (e.target.closest('#clearFilters') || e.target.closest('[data-clear]')) { resetFilters(); return; }
    if (e.target.closest('#applyFilters')) { setFilterPanel(false); return; }
    if (!e.target.closest('.filter-control-wrap')) setFilterPanel(false);
    if (!e.target.closest('.sort-control-wrap')) setSortMenu(false);
    const size=e.target.closest('.view-columns-button[data-columns]'); if(size){const max=mobileLayout.matches?2:4;columns=Math.min(max,Math.max(1,Number(size.dataset.columns)||max));save(layoutStorageKey(),columns);renderProducts();return;}
    const pg=e.target.closest('[data-page-to]'); if(pg){currentPage=Number(pg.dataset.pageTo);renderProducts();$('#shop')?.scrollIntoView({behavior:'smooth'});return;}
    const add=e.target.closest('[data-add]'); if(add){quickAdd(add.dataset.add);return;}
    const view=e.target.closest('[data-view]'); if(view){showProduct(view.dataset.view);return;}
    const wish=e.target.closest('[data-wish]'); if(wish){const id=wish.dataset.wish;wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];save('safa-studio-wishlist-v1',wishlist);renderProducts();updateWishlistIcon();toast(wishlist.includes(id)?'Saved to wishlist':'Removed from wishlist');return;}
    const qty=e.target.closest('[data-cart-qty]'); if(qty){const key=qty.dataset.cartQty;reloadSavedSelection();cart[key]=Math.max(0,(cart[key]||0)+Number(qty.dataset.delta));if(!cart[key])delete cart[key];saveBagSelection();updateCart();return;}
    const rem=e.target.closest('[data-remove-cart]'); if(rem){reloadSavedSelection();delete cart[rem.dataset.removeCart];selectedBagKeys.delete(rem.dataset.removeCart);saveBagSelection();updateCart();return;}
    const wrem=e.target.closest('[data-wishlist-remove]'); if(wrem){const id=wrem.dataset.wishlistRemove;wishlist=wishlist.filter(x=>x!==id);save('safa-studio-wishlist-v1',wishlist);renderProducts();updateWishlistIcon();if($('#modalTitle')?.textContent==='Wishlist'){$('#modalContent').innerHTML=renderWishlistModal();}toast('Removed from wishlist');return;}
    if(e.target.closest('[data-close]')){closeUI();return;}
    if(e.target===$('#overlay')){closeUI();}
  });
  $('#minPriceRange')?.addEventListener('input', event => applyPriceRange(event.currentTarget));
  $('#maxPriceRange')?.addEventListener('input', event => applyPriceRange(event.currentTarget));
  addEventListener('resize', () => { positionQuickMenu(); positionSortMenu(); });
  $('#quickMinRange')?.addEventListener('input', event => applyQuickPriceRange(event.currentTarget));
  $('#quickMaxRange')?.addEventListener('input', event => applyQuickPriceRange(event.currentTarget));
  $$('input[name="quickPriceUnder"]').forEach(input => input.addEventListener('click', () => {
    if (priceMin === null && priceMax === Number(input.value) && input.dataset.wasChecked === '1') {
      priceMin = null; priceMax = null;
    } else {
      priceMin = null; priceMax = Number(input.value);
    }
    syncPriceControls();
    currentPage = 1;
    updateFilterCount();
    renderProducts();
  }));
  document.addEventListener('submit', e => { if (e.target.id !== 'checkoutForm') return; e.preventDefault(); cart={}; updateCart(); const homeHref=location.pathname.includes('/categories/')?'../index.html':'index.html'; showModal('Demo order complete', `<div class="success"><div class="check">✓</div><h3>Order preview saved</h3><p>No payment was taken and no real order was placed.</p><a class="primary-button" style="display:grid;place-items:center;text-decoration:none" href="${homeHref}">Continue shopping</a></div>`); });
  document.addEventListener('keydown', event => {
    const drawer = $('#quickViewDrawer');
    if (!drawer || drawer.hidden) return;
    if (event.key === 'Escape') { closeUI(); return; }
    if (event.key === 'Tab') {
      const items = [...drawer.querySelectorAll('button:not([disabled]),a[href]')];
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  mobileLayout.addEventListener('change', () => { columns = mobileLayout.matches ? 2 : 6; perPage = (!mobileLayout.matches && pageCategory === 'all') ? 60 : 24; currentPage = 1; renderProducts(); });
  initHeroCarousel();
  initFilters();
  syncQuickAttributeOptions();
  loadBackendAttributes();
  loadBackendProducts();
  addEventListener('storage', event => {
    if (['safa-admin-panel-products-v2','safa-admin-panel-products-v1','safa-product-colours-v1'].includes(event.key)) refreshAttributeFilters();
  });
  function initCategoryAutoScroll() {
    const grid = $('.home-category-grid');
    if (!grid) return;
    let direction = 1;
    let position = 0;
    let pausedUntil = 0;
    let pointerDown = false;
    let lastTime = null;
    grid.scrollLeft = 0;
    grid.addEventListener('pointerdown', () => { pointerDown = true; }, { passive: true });
    const release = () => { if (pointerDown) { pointerDown = false; position = grid.scrollLeft; pausedUntil = Date.now() + 3000; } };
    addEventListener('pointerup', release, { passive: true });
    addEventListener('pointercancel', release, { passive: true });
    grid.addEventListener('wheel', () => { position = grid.scrollLeft; pausedUntil = Date.now() + 3000; }, { passive: true });
    function step(time) {
      requestAnimationFrame(step);
      if (!mobileLayout.matches || pointerDown || Date.now() < pausedUntil) { lastTime = time; return; }
      const max = grid.scrollWidth - grid.clientWidth;
      if (max <= 0) { lastTime = time; return; }
      if (lastTime === null) lastTime = time;
      const dt = Math.min(time - lastTime, 50);
      lastTime = time;
      position += direction * 0.025 * dt;
      if (position >= max) { position = max; direction = -1; pausedUntil = Date.now() + 1000; }
      else if (position <= 0) { position = 0; direction = 1; pausedUntil = Date.now() + 1000; }
      grid.scrollLeft = position;
    }
    requestAnimationFrame(step);
  }
  initCategoryAutoScroll();
  renderProducts(); updateCart(); updateWishlistIcon();
  if(showNew) $('#shop')?.scrollIntoView({behavior:'instant'});
})();
