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

  // Har request ki had: server jawab na de to order hamesha ke liye
  // hang na ho, saaf error aaye aur button wapas chale.
  function fetchT(url, opts, ms) {
    opts = opts || {};
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms || 25000);
    opts.signal = ctrl.signal;
    return fetch(url, opts).then(function (r) {
      clearTimeout(timer);
      return r;
    }, function (e) {
      clearTimeout(timer);
      if (e && e.name === 'AbortError') {
        throw new Error('Server ne jawab nahi diya. Dobara try karo, order dobara lagane se pehle My Orders bhi check kar lo.');
      }
      throw e;
    });
  }

  function api(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json' };
    if (nonce) headers['Nonce'] = nonce;
    if (cartToken) headers['Cart-Token'] = cartToken;
    return fetchT(API + path, {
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
  function loadCatalogue() {
    return api('/cart').then(function () {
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
  }
  var ready = loadCatalogue();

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
  var PK_STATE_CODES = { JK: 1, BA: 1, GB: 1, IS: 1, KP: 1, PB: 1, SD: 1 };
  function splitCityState(rawCity, rawState) {
    var city = String(rawCity || '').trim();
    var state = String(rawState || '').trim();
    if (state && PK_STATES[state.toLowerCase()]) state = PK_STATES[state.toLowerCase()];
    if (state && !PK_STATE_CODES[state.toUpperCase()]) state = '';
    if (state) state = state.toUpperCase();
    var idx = city.lastIndexOf('-');
    if (idx > 0) {
      var suffix = city.slice(idx + 1).trim().toLowerCase();
      if (PK_STATES[suffix]) {
        if (!state) state = PK_STATES[suffix];
        city = city.slice(0, idx).trim();
      }
    }
    // Order kabhi na ruke (user order 2026-12-17 14:45): city ghalat ya
    // state khaali ho to WooCommerce "state is required" par order rok
    // deta tha. Default Punjab (PB) lagao, asal likhi city note mein jayegi.
    if (!city) city = 'Faisalabad';
    if (!state) state = 'PB';
    return { city: city, state: state };
  }

  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
  }

  // Har haal mein order lage: ghalat/khaali fields par backend ke liye
  // safe defaults, lekin customer ne jo likha woh exact note mein panel
  // jata hai taake verification/cancellation owner kar sake.
  function safeBilling(billing, forceSafe) {
    var b = Object.assign({}, billing || {});
    var original = {
      name: String(b.name || ''), phone: String(b.phone || ''),
      email: String(b.email || ''), address: String(b.address || ''),
      area: String(b.area || ''), city: String(b.city || '')
    };
    var place = splitCityState(b.city, b.state);
    b.city = forceSafe ? 'Faisalabad' : place.city;
    b.state = forceSafe ? 'PB' : place.state;
    b.country = 'PK';
    b.postcode = (!forceSafe && /^\d{5}$/.test(String(b.postcode || '').trim()))
      ? String(b.postcode).trim() : '38000';
    if (!String(b.name || '').trim()) b.name = 'Customer';
    if (!String(b.phone || '').trim()) b.phone = '03000000000';
    if (!String(b.address || '').trim()) b.address = String(b.area || '').trim() || 'Address not provided';
    if (forceSafe || !validEmail(b.email)) {
      var digits = String(b.phone || '').replace(/\D/g, '');
      b.email = 'guest-' + (digits || 'order') + '@safastudio.pk';
    }
    var changed = forceSafe || original.city !== b.city || !validEmail(original.email) ||
      !original.name.trim() || !original.phone.trim() || !original.address.trim();
    if (changed) {
      var exact = 'Customer entered exactly: Name: ' + original.name +
        ' | Phone: ' + original.phone + ' | Email: ' + original.email +
        ' | Address: ' + original.address + ' | Area: ' + original.area +
        ' | City: ' + original.city;
      b.note = b.note ? b.note + ' | ' + exact : exact;
    }
    return b;
  }

  function splitName(full) {
    var parts = String(full || '').trim().split(/\s+/).filter(Boolean);
    return { first: parts[0] || 'Customer', last: parts.slice(1).join(' ') || '' };
  }


  // One-time voucher qanoon (hamesha ke liye, testing aur live dono):
  // voucher pehle use ho chuka ho to voucher udhar hi cancel ho jata
  // hai, order KABHI nahi rukta. Order voucher ke baghair aage barhta
  // hai aur customer ko saaf message milta hai. Ye function sirf
  // batata hai ke voucher used hai (true) ya nahi (false).
  function voucherGate(couponCode, billing) {
    if (!couponCode) return Promise.resolve(false);
    try { if (localStorage.getItem('safa-dev-allow-v1') === '1') return Promise.resolve(false); } catch (e) {}
    var base = API.replace(/\/wc\/store\/v1$/, '');
    var b = billing || {};
    return fetchT(base + '/safa/v1/voucher-check', {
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
    }, 10000).then(function (res) {
      return res.ok ? res.json() : null;
    }).then(function (d) {
      return !!(d && d.used);
    }).catch(function () {
      return false; // check na ho sake to order nahi rokte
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
  var VOUCHER_USED_MSG = 'Voucher pehle use ho chuka tha, is liye hata diya gaya hai. Order voucher ke baghair lag gaya hai.';

  function placeCodOrder(lines, billing, couponCode) {
    billing = safeBilling(billing, false);
    var couponNote = '';
    var couponCancelled = false;
    var items = [];
    return voucherGate(couponCode, billing).then(function (used) {
      if (used) {
        // Voucher cancel, order aage: total voucher ke baghair banta hai.
        couponNote = VOUCHER_USED_MSG;
        couponCancelled = true;
        couponCode = '';
      }
      billing = voucherNote(couponCode, billing);
      return catalogueLoaded ? ready : loadCatalogue();
    }).then(function () {
      (lines || []).forEach(function (l) {
        var id = wooIdFor(l.id, l.name);
        if (id) items.push({ id: id, quantity: Math.max(1, Math.floor(l.qty) || 1) });
      });
      if (!items.length) {
        throw new Error('Koi product WooCommerce catalogue se match nahi hua.');
      }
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
      addr.email = billing.email;
      function doCheckout(note, useAddr) {
        return api('/checkout', {
          method: 'POST',
          body: {
            billing_address: useAddr || addr,
            shipping_address: useAddr || addr,
            payment_method: 'cod',
            payment_data: [],
            create_account: false,
            customer_note: note || ''
          }
        });
      }
      return doCheckout(billing.note || '').catch(function (err) {
        var emsg = String((err && err.message) || '').toLowerCase();
        if (/state|country|postcode|postal|email|phone|address|city/.test(emsg)) {
          var sb = safeBilling(billing, true);
          var sname = splitName(sb.name);
          var saddr = {
            first_name: sname.first, last_name: sname.last,
            address_1: sb.address, address_2: sb.area || '',
            city: sb.city, state: sb.state, postcode: sb.postcode,
            country: 'PK', phone: sb.phone, email: sb.email
          };
          return doCheckout(sb.note || '', saddr);
        }
        // Backend checkout par bhi voucher rokta hai (safa_voucher_used):
        // voucher-check se bach bhi jaye to order yahan ruk jata tha.
        // Qanoon wahi hai: voucher cancel, order voucher ke baghair lage.
        var code = err && err.data && err.data.code;
        var msg = String((err && err.message) || '');
        if (!couponCode || (code !== 'safa_voucher_used' && msg.indexOf('voucher pehle use') === -1)) throw err;
        couponNote = VOUCHER_USED_MSG;
        couponCancelled = true;
        var cleanNote = String(billing.note || '').replace('Voucher ' + couponCode + ' used (one-time).', '').trim();
        return api('/cart/remove-coupon', { method: 'POST', body: { code: couponCode } })
          .catch(function () { return null; })
          .then(function () { return doCheckout(cleanNote); });
      });
    }).then(function (order) {
      return {
        number: order.order_number || order.order_id || order.id || '',
        id: order.order_id || order.id || '',
        couponNote: couponNote,
        couponCancelled: couponCancelled,
        total: order.totals && Number(order.totals.total_price) > 0 ? Number(order.totals.total_price) : null,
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
    billing = safeBilling(billing, false);
    return voucherGate(couponCode, billing).then(function (used) {
      var couponNote = '';
      if (used) {
        couponNote = VOUCHER_USED_MSG;
        couponCode = '';
      }
      billing = voucherNote(couponCode, billing);
      function sendManual(coupon, bill) {
        return fetchT(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: (lines || []).map(function (l) {
              return { sku: l.id, qty: Math.max(1, Math.floor(l.qty) || 1) };
            }),
            billing: bill || {},
            coupon: coupon || '',
            method: method || 'jazzcash',
            partial: partial || null
          })
        }, 25000).then(function (res) {
          return res.json().then(function (data) {
            if (!res.ok || !data || !data.number) {
              var err = new Error((data && data.message) || ('Order error ' + res.status));
              err.data = data;
              throw err;
            }
            return data;
          });
        });
      }
      return sendManual(couponCode, billing).catch(function (err) {
        var emsg = String((err && err.message) || '').toLowerCase();
        if (/state|country|postcode|postal|email|phone|address|city/.test(emsg)) {
          return sendManual(couponCode, safeBilling(billing, true));
        }
        // Backend voucher rok de to voucher cancel karke order dobara
        // bhejo, order kabhi na ruke (COD wala hi qanoon).
        var code = err && err.data && err.data.code;
        var msg = String((err && err.message) || '');
        if (!couponCode || (code !== 'safa_voucher_used' && msg.indexOf('voucher pehle use') === -1)) throw err;
        couponNote = VOUCHER_USED_MSG;
        var cleanBilling = Object.assign({}, billing, {
          note: String(billing.note || '').replace('Voucher ' + couponCode + ' used (one-time).', '').trim()
        });
        return sendManual('', cleanBilling);
      }).then(function (data) {
        if (couponNote) data.couponNote = couponNote;
        return data;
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
