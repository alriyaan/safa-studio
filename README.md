# Safa Studio WooCommerce storefront demo

## What is included

- Homepage with a split editorial hero and seven category selectors. Each category selector shows its own first five products, rotating every five seconds (unless the visitor has reduced-motion enabled). The hero keeps the product cutout transparent, centers its name under the image, hides the price, and reveals arrows only on hover/focus.
- Seven separate category pages: Ladies Shoes, Handbags, Artificial Jewellery, Women’s Clothing, Beauty Products, Nails & Accessories, and Fashion Accessories.
- Ten distinct sample listings per category (70 total), each with its own product image and PKR demo price. Homepage category cards link to their category pages; the Nails tile uses the supplied image with its photo background removed.
- Product search, category/campaign/price/color/size filters that update immediately, a Clear filters action beside Recommended, six sort choices, 20-product pagination, persistent icon-based grid controls (1–2 columns on mobile and 1–4 on desktop), live filtered item counts, favorites, dedicated full product-detail pages, a browser-local shopping bag, and a separate demo checkout page. The Clear filters action appears only while a filter is active. Top Sellers uses the sample Popular badge as a preview until real sales data is connected. Each category currently has 10 sample items.
- Add to bag saves immediately without an option pop-up. Size and color are optional on the product page; selected values are stored as separate cart lines, while unselected options are marked “Not selected” in the bag and checkout preview. The seller may choose or contact the buyer about missing choices. Product details now include category-specific fields for review; unknown seller facts are explicitly marked as needing confirmation rather than being invented. `product-review-template.csv` contains one review row for each of the 70 sample listings.
- Product listings show PKR formatting, catalog/stock review states, and configurable delivery, returns, and contact details. The checkout colors now use Safa Studio's burgundy, rose, and copper palette. The product-detail gallery is constrained to its image frame with `object-fit: contain` to show the full source image.
- Responsive desktop/mobile layout. Photo sources and licensing notes are in `image-credits.html`.

## Preview

Extract the ZIP, keep the `assets` and `categories` folders alongside `index.html`, then open `index.html` in a modern browser. The links between local pages are relative.

## Product filter data

Size and color facets are populated with illustrative demo values so the filter controls can be tested. Confirm and replace these values with actual product variants before launch. The filter menu derives available choices and per-choice product counts from `assets/products.js` (keep the matching `assets/products.json` copy in sync). The demo has no connected admin/CMS to collect this data; for a live store, connect/import the product catalog from WooCommerce or another source.

## Before a real launch

This is an interactive front-end prototype—not a WordPress theme, installed WooCommerce store, or hosted site. The bag and checkout are demo-only; the full-page checkout preview does not create real orders or take payment. Seventy sample listings, sample prices, and illustrative size/color options are supplied for layout testing. Sample product names, images, prices, variants, and descriptive details are not approved inventory. Some sample catalog photos do not state a commercial-use license. Before launch, use the review CSV to replace/confirm every item, add client-owned or properly licensed photos, and confirm SKUs, stock, prices, product-specific facts, shipping, returns, payment, contact, and account settings.

`assets/store-config.js` contains public display settings only. Add confirmed WhatsApp/phone/email, shipping fee, delivery estimate, return policy, and account URL there. A contact-form endpoint may be configured there only after a trusted server-side endpoint is deployed. Never put payment secrets, API keys, or private credentials in a browser file. Real checkout, order creation, payment, delivery, and inventory require a connected commerce backend; do not treat the preview order flow as live.

The logo wordmark is colored to match the supplied rose-gold/burgundy brand artwork.
