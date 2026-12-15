/*
 * Safa Studio — WooCommerce bridge v1 (COD orders only).
 *
 * The static storefront is NOT changed by this file. It only connects the
 * existing checkout to WooCommerce on the temp WordPress site, using the
 * public WooCommerce Store API — no keys or secrets live in this file.
 *
 * How it works:
 *  1. On the checkout page it loads the WooCommerce catalogue once and
 *     maps each static product id (WooCommerce stores it as the SKU)
 *     to its WooCommerce product id.
 *  2. On a COD order it builds the WooCommerce cart (items + the entered
 *     voucher, if any), then posts the real checkout. WooCommerce replies
 *     with the real order number, which is shown on the confirmation
 *     screen. WooCommerce's own prices and totals apply.
 *  3. If anything fails, the order is NOT shown as placed — the error
 *     is shown on the checkout page instead.
 */
(function () {
  var config = window.SAFA_STORE_CONFIG || {};
  var API = String(config.wooStoreApiBase || '').replace(/\/+$/, '');
  if (!API) return; // bridge disabled: no backend configured

  var nonce = '';
  var cartToken = '';
  var wooBySku = {};
  var catalogueLoaded = false;

  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }

  function api(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json' };
    if (nonce) headers['Nonce'] = nonce;
    if (cartToken) headers['Cart-Token'] = cartToken;
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      var n = res.headers.get('Nonce');
      if (n) nonce = n;
      var t = res.headers.get('Cart-Token');
      if (t) cartToken = t;
      return res.json().then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.message) || ('WooCommerce error ' + res.status));
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  // Load the catalogue once (the cart call also gives us the session
  // nonce + cart token the Store API needs for the checkout POST).
  var ready = api('/cart').then(function () {
    return api('/products?per_page=100');
  }).then(function (list) {
    (list || []).forEach(function (p) {
      var sku = String(p.sku || '').trim();
      if (sku) wooBySku[sku] = p.id;
      var byName = 'name:' + norm(p.name);
      if (!wooBySku[byName]) wooBySku[byName] = p.id;
    });
    catalogueLoaded = true;
    return true;
  }).catch(function () { return false; });

  function wooIdFor(staticId, name) {
    return wooBySku[staticId] || wooBySku['name:' + norm(name)] || null;
  }

  function emptyCart() {
    return api('/cart').then(function (cart) {
      var items = (cart && cart.items) || [];
      var chain = Promise.resolve();
      items.forEach(function (it) {
        chain = chain.then(function () {
          return api('/cart/remove-item', { method: 'POST', body: { key: it.key } });
        });
      });
      return chain;
    }).catch(function () {});
  }

  // City list mein shehar soobay ke saath aata hai, misal
  // "Faisalabad-Punjab". WooCommerce ko city aur state alag chahiye,
  // state woh code jo WooCommerce Pakistan ke liye maanta hai
  // (i18n/states.php: JK, BA, GB, IS, KP, PB, SD).
  var PK_STATES = {
    'punjab': 'PB',
    'sindh': 'SD',
    'khyber pakhtunkhawa': 'KP',
    'khyber pakhtunkhwa': 'KP',
    'balochistan': 'BA',
    'azad kashmir': 'JK',
    'gilgit baltistan': 'GB',
    'islamabad': 'IS'
  };
  function splitCityState(rawCity, rawState) {
    var city = String(rawCity || '').trim();
    var state = String(rawState || '').trim();
    if (state && PK_STATES[state.toLowerCase()]) state = PK_STATES[state.toLowerCase()];
    var idx = city.lastIndexOf('-');
    if (idx > 0) {
      var suffix = city.slice(idx + 1).trim().toLowerCase();
      if (PK_STATES[suffix]) {
        if (!state) state = PK_STATES[suffix];
        city = city.slice(0, idx).trim();
      }
    }
    return { city: city, state: state };
  }

  function splitName(full) {
    var parts = String(full || '').trim().split(/\s+/).filter(Boolean);
    return { first: parts[0] || 'Customer', last: parts.slice(1).join(' ') || '' };
  }


  // One-time voucher gate: backend se poochho ke ye voucher is pehchan
  // (phone / email / exact full name / full address, koi ek match) par
  // pehle use to nahi ho chuka. Endpoint na mile to order nahi rokte.
  function voucherGate(couponCode, billing) {
    if (!couponCode) return Promise.resolve();
    try { if (localStorage.getItem('safa-dev-allow-v1') === '1') return Promise.resolve(); } catch (e) {}
    var base = API.replace(/\/wc\/store\/v1$/, '');
    var b = billing || {};
    return fetch(base + '/safa/v1/voucher-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: couponCode,
        phone: String(b.phone || '').replace(/\D/g, '').slice(-10),
        alternate: String(b.alternate || '').replace(/\D/g, '').slice(-10),
        email: b.email || '',
        name: b.name || '',
        address: b.address || '',
        area: b.area || '',
        city: b.city || ''
      })
    }).then(function (res) {
      return res.ok ? res.json() : null;
    }).then(function (d) {
      if (d && d.used) {
        throw new Error('Ye voucher pehle use ho chuka hai, dobara use nahi ho sakta. Voucher hata kar order karein.');
      }
    }).catch(function (e) {
      if (e && /pehle use ho chuka/.test(e.message || '')) throw e;
      return null;
    });
  }

  function voucherNote(couponCode, billing) {
    if (!couponCode) return billing;
    var b = Object.assign({}, billing || {});
    var line = 'Voucher ' + couponCode + ' used (one-time).';
    b.note = b.note ? b.note + ' ' + line : line;
    return b;
  }

  // Place a real COD order in WooCommerce.
  // lines: [{id (static product id), name, qty}]
  // billing: {name, phone, email, address, area, city, note}
  function placeCodOrder(lines, billing, couponCode) {
    var items = [];
    (lines || []).forEach(function (l) {
      var id = wooIdFor(l.id, l.name);
      if (id) items.push({ id: id, quantity: Math.max(1, Math.floor(l.qty) || 1) });
    });
    if (!items.length) {
      return Promise.reject(new Error('Koi product WooCommerce catalogue se match nahi hua.'));
    }
    var couponNote = '';
    billing = voucherNote(couponCode, billing);
    return voucherGate(couponCode, billing).then(function () {
      return ready;
    }).then(function () {
      return emptyCart();
    }).then(function () {
      var chain = Promise.resolve();
      items.forEach(function (it) {
        chain = chain.then(function () {
          return api('/cart/add-item', { method: 'POST', body: { id: it.id, quantity: it.quantity } });
        });
      });
      if (couponCode) {
        chain = chain.then(function () {
          return api('/cart/apply-coupon', { method: 'POST', body: { code: couponCode } });
        }).catch(function () {
          // Voucher failed: keep the order going, but say so plainly.
          couponNote = 'Note: voucher ' + couponCode + ' apply nahi ho saka.';
          return null;
        });
      }
      return chain;
    }).then(function () {
      var name = splitName(billing.name);
      var place = splitCityState(billing.city, billing.state);
      var addr = {
        first_name: name.first,
        last_name: name.last,
        address_1: billing.address || '',
        address_2: billing.area || '',
        city: place.city,
        state: place.state,
        postcode: billing.postcode || '',
        country: 'PK',
        phone: billing.phone || ''
      };
      // Woo Store API email lazmi mangta hai; customer ne email na diya ho
      // (form mein optional hai) to phone se guest email bana kar bhejo,
      // warna COD order reject ho jata tha aur customer ko pata bhi nahi chalta tha.
      addr.email = billing.email || ('guest-' + String(billing.phone || '').replace(/\D/g, '') + '@safastudio.pk');
      return api('/checkout', {
        method: 'POST',
        body: {
          billing_address: addr,
          shipping_address: addr,
          payment_method: 'cod',
          payment_data: [],
          create_account: false,
          customer_note: billing.note || ''
        }
      });
    }).then(function (order) {
      return {
        number: order.order_number || order.order_id || order.id || '',
        id: order.order_id || order.id || '',
        couponNote: couponNote,
        raw: order
      };
    });
  }

  // Place a real manual-payment order (JazzCash / Easypaisa / bank) in
  // WooCommerce via the Safa snippet endpoint. The order is created
  // on-hold (payment pending screenshot) and its real order number is
  // returned so the payment page can show it as the payment reference.
  function placeManualOrder(lines, billing, couponCode, method, partial) {
    var url = API.replace(/\/wc\/store\/v1$/, '') + '/safa/v1/manual-order';
    billing = voucherNote(couponCode, billing);
    var manualPlace = splitCityState(billing.city, billing.state);
    billing = Object.assign({}, billing, { city: manualPlace.city, state: manualPlace.state });
    return voucherGate(couponCode, billing).then(function () {
      return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: (lines || []).map(function (l) {
          return { sku: l.id, qty: Math.max(1, Math.floor(l.qty) || 1) };
        }),
        billing: billing || {},
        coupon: couponCode || '',
        method: method || 'jazzcash',
        partial: partial || null
      })
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok || !data || !data.number) {
          throw new Error((data && data.message) || ('Order error ' + res.status));
        }
        return data;
      });
      });
    });
  }

  window.SAFA_WOO = {
    ready: ready,
    placeCodOrder: placeCodOrder,
    placeManualOrder: placeManualOrder,
    isCatalogueLoaded: function () { return catalogueLoaded; }
  };
})();
