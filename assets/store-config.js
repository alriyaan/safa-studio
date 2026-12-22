/*
 * Public storefront settings only.
 * Never place payment secrets, API keys, or private credentials in this file.
 * The current bundle remains a preview until the real store integrations are connected.
 */
window.SAFA_STORE_CONFIG = Object.freeze({
  currency: 'PKR',
  wooStoreApiBase: 'https://sage-mediumslateblue-lapwing-66.hostingersite.com/wp-json/wc/store/v1',
  contactFormEndpoint: 'https://sage-mediumslateblue-lapwing-66.hostingersite.com/wp-json/safa/v1/contact',
  accountUrl: '',
  whatsappNumber: '923324873084',
  businessPhone: '',
  businessAddress: '5-KM Shop # 8, Kohinoor Plaza One, 1st Floor, Main Jaranwala Road, Faisalabad, Pakistan',
  businessEmail: '',
  shippingFeePKR: null,
  deliveryEstimate: '',
  returnsPolicy: ''
});
/*
 * Scrolling announcement bar - one offer at a time.
 * Each offer scrolls right-to-left across the bar on its own, disappears
 * completely, then (after a short pause) the next offer starts.
 * Pauses while the cursor hovers over it. Only the announce strip changes.
 * No mask or fade on the bar itself, so the burgundy background stays solid.
 */
(function () {
  var OFFERS = [
    'NEW HERE? 10% OFF YOUR FIRST ORDER  \u2022  CODE: WELCOME10',
    'FREE DELIVERY OVER PKR 2,499  \u2022  CASH ON DELIVERY AVAILABLE',
    'NEW ARRIVALS JUST LANDED  \u2022  SHOP THE LATEST STYLES'
  ];
  var SPEED_PX_S = 80;
  var GAP_MS = 1200;
  var idx = 0;
  var bars = [];
  var spans = [];
  var anims = [];
  var gapTimer = null;
  var gapPending = false;
  var hoverPaused = false;
  var touchPaused = false;
  var lastBarW = 0;

  function paused() { return hoverPaused || touchPaused; }

  function applyState() {
    if (paused()) {
      anims.forEach(function (a) { if (a) a.pause(); });
      if (gapTimer) { clearTimeout(gapTimer); gapTimer = null; gapPending = true; }
    } else {
      anims.forEach(function (a) { if (a) a.play(); });
      if (gapPending) { gapPending = false; gapTimer = setTimeout(playOffer, GAP_MS); }
    }
  }

  function playOffer() {
    gapPending = false;
    if (gapTimer) { clearTimeout(gapTimer); gapTimer = null; }
    bars.forEach(function (bar, b) {
      var span = spans[b];
      span.textContent = OFFERS[idx];
      span.style.visibility = 'visible';
      if (anims[b]) { anims[b].cancel(); }
      var barW = bar.clientWidth;
      lastBarW = barW;
      var spanW = span.offsetWidth;
      span.style.transform = 'translate(' + barW + 'px,-50%)';
      var dur = Math.max(4000, (barW + spanW) / SPEED_PX_S * 1000);
      var a = span.animate(
        [
          { transform: 'translate(' + barW + 'px,-50%)' },
          { transform: 'translate(' + (-spanW) + 'px,-50%)' }
        ],
        { duration: dur, easing: 'linear', fill: 'forwards' }
      );
      anims[b] = a;
      if (paused()) a.pause();
      a.onfinish = function () {
        if (b !== 0) return;
        spans.forEach(function (s) { s.style.visibility = 'hidden'; });
        anims = [];
        idx = (idx + 1) % OFFERS.length;
        if (paused()) { gapPending = true; return; }
        gapTimer = setTimeout(playOffer, GAP_MS);
      };
    });
  }

  function init() {
    bars = Array.prototype.slice.call(document.querySelectorAll('.announce'));
    if (!bars.length) return;
    if (!document.getElementById('safa-marquee-style')) {
      var st = document.createElement('style');
      st.id = 'safa-marquee-style';
      st.textContent =
        '.announce{overflow:hidden;white-space:nowrap;text-align:left;position:relative;}' +
        '.safa-marquee{position:absolute;left:0;top:50%;transform:translateY(-50%);white-space:nowrap;will-change:transform;}';
      document.head.appendChild(st);
    }
    bars.forEach(function (bar) {
      bar.innerHTML = '<span class="safa-marquee"></span>';
      bar.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        hoverPaused = true;
        applyState();
      });
      bar.addEventListener('pointerleave', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        hoverPaused = false;
        applyState();
      });
      var tapX = 0, tapY = 0, tapT = 0;
      bar.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'touch') return;
        tapX = e.clientX; tapY = e.clientY; tapT = Date.now();
      });
      bar.addEventListener('pointerup', function (e) {
        if (e.pointerType !== 'touch') return;
        var dx = e.clientX - tapX, dy = e.clientY - tapY;
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && Date.now() - tapT < 500) {
          touchPaused = !touchPaused;
          applyState();
        }
      });
    });
    spans = bars.map(function (bar) { return bar.querySelector('.safa-marquee'); });
    playOffer();
    var rt = null;
    window.addEventListener('resize', function () {
      if (rt) clearTimeout(rt);
      rt = setTimeout(function () {
        if (!bars.length) return;
        var w = bars[0].clientWidth;
        if (Math.abs(w - lastBarW) <= 2) return;
        anims.forEach(function (a) { if (a) a.cancel(); });
        if (gapTimer) { clearTimeout(gapTimer); gapTimer = null; }
        playOffer();
      }, 250);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
