// User order 2026-12-17: page refresh/reload par hamesha TOP se khule,
// jahan refresh kiya wahin na ruke. Anchor link (#shop, #categories)
// par anchor wali jagah hi khulegi. Back/forward (swipe back sameet)
// par purani jagah waisi hi rahegi, is liye scrollRestoration manual
// NAHI kiya (woh back par bhi jagah bhool jata hai); sirf reload aur
// nayi navigation par top par le jate hain.
(() => {
  const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || null;
  const type = nav ? nav.type : (performance.navigation && performance.navigation.type === 1 ? 'reload' : 'navigate');
  if (type === 'back_forward') return;
  if (location.hash && location.hash.length > 1) return;
  let userMoved = false;
  ['wheel', 'touchstart', 'keydown'].forEach((name) =>
    window.addEventListener(name, () => { userMoved = true; }, { passive: true, once: true }));
  const toTop = () => { if (!userMoved) window.scrollTo(0, 0); };
  toTop();
  document.addEventListener('DOMContentLoaded', toTop);
  window.addEventListener('load', toTop);
  window.addEventListener('pageshow', (event) => { if (!event.persisted) toTop(); });
  requestAnimationFrame(toTop);
  // Kuch pages par content late banta hai aur browser chand pixel
  // neeche rok deta hai; reload par thodi der baad phir top pakka karo.
  if (type === 'reload') { setTimeout(toTop, 60); setTimeout(toTop, 300); }
})();
