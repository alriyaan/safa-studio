# Safa Studio — final preparation

This bundle is prepared for review, not publication. The storefront is still a static preview; no order, payment, delivery, contact message, or customer account is connected.

## What is ready to review

- Mobile and desktop product listing pagination is set to 20 items per page.
- Variant selections are saved by product, size, and color in the bag and shown again in checkout.
- One-size placeholders have been removed from product types that do not use a selectable size.
- Product-detail pages use a non-cropping image fit and list category-specific product facts that still need seller confirmation.
- Checkout styling now follows Safa Studio's burgundy, rose, and copper palette.
- Prices display as PKR. Delivery, return, availability, and contact details do not claim unprovided facts.
- Legacy browser-local cart entries are migrated to the variant-aware format.
- `product-review-template.csv` has a row for each sample product and fields appropriate to that product type.

## Owner information needed before a genuine final catalog

For each actual item, replace the sample listing and confirm:

- approved product name, SKU, category, description, PKR price, stock, and photo rights;
- actual selectable colors and sizes/measurements, including which combinations are in stock;
- material, dimensions, fit, ingredients, volume, care, safety, or technical details as appropriate to the item type;
- multiple client-owned/licensed product photos and which image should be the main product image.

Do not treat blank attribute fields, current size/color values, sample names, prices, or photos as facts about sale inventory.

## Store and integration details needed before launch

- Business WhatsApp/phone/email and the approved customer-support process.
- Delivery areas, fee rules, delivery estimates, returns/refunds policy, and stock rules.
- The commerce platform/store URL and a server-side integration for cart handoff, order creation, inventory, payment, and delivery.
- A trusted contact-form endpoint and, only if needed, the account/login destination.
- Payment credentials must be connected through the commerce provider's secure setup—not placed in `assets/store-config.js`.

## Configuration

`assets/store-config.js` is for public display details only. Leave unknown values empty until the owner confirms them. The current checkout remains explicitly marked as a preview and should not be represented as accepting real orders.