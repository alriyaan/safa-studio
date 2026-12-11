// Demonstration only: final offers must be configured and verified on the backend.
window.SAFA_PROMO_PREVIEW = function(subtotal) {
  subtotal = Math.max(0, Number(subtotal) || 0);
  const discount = subtotal >= 10000 ? 1200 : subtotal >= 5000 ? 500 : 0;
  const goal = subtotal >= 5000 ? 10000 : 5000;
  const nextDiscount = subtotal >= 5000 ? 1200 : 500;
  return { subtotal, discount, total: subtotal - discount, goal, nextDiscount, remaining: Math.max(0, goal-subtotal), progress: Math.min(100, subtotal / goal * 100), achievedMax: subtotal >= 10000 };
};
