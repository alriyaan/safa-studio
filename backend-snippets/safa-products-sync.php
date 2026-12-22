<?php
// Safa products sync (user order 2026-12-23)
// Panel mein colour/size/price/stock badle to website har browser
// mein wohi dikhaye. Code Snippets mein naya PHP snippet
// "Safa products sync" bana kar ye code paste karein aur Activate
// kar dein. Upar wali <?php line paste na karein agar Code Snippets
// khud pehle se <?php dikha raha ho.
//
// Routes:
//   GET  /wp-json/safa/v1/products        public, website padhti hai
//        sirf id/name/price/sale/colors/sizes/stock/visible jata hai,
//        cost kabhi bahar nahi jata.
//   GET  /wp-json/safa/v1/panel/products  panel token, owner/products
//   POST /wp-json/safa/v1/panel/products  panel token, owner/products
// Data option 'safa_panel_products' mein save hota hai. Save par
// WooCommerce product (SKU se) ke Colour/Size attributes bhi update
// ho jate hain taake filter/backend ek hi baat kahe.

add_filter('rest_pre_serve_request', function ($served, $result, $request) {
  $route = $request->get_route();
  if (strpos($route, '/safa/v1/products') === 0 || strpos($route, '/safa/v1/panel/products') === 0) {
    $origin = get_http_origin();
    $allowed = [
      'https://woolly-violet-ram-59.hostingersite.com',
      'https://safastudio.pk',
      'https://www.safastudio.pk',
    ];
    if ($origin && in_array($origin, $allowed, true)) {
      header('Access-Control-Allow-Origin: ' . $origin);
      header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
      header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Safa-Token');
      header('Vary: Origin');
    }
  }
  return $served;
}, 10, 3);

add_action('rest_api_init', function () {

  // Panel token check: wahi tareeqa jo Safa panel snippet (ID 18)
  // login par token banate waqt istemal karta hai.
  $auth = function ($req) {
    $token = (string) $req->get_header('x-safa-token');
    if ($token === '') {
      $h = (string) $req->get_header('authorization');
      if (stripos($h, 'Bearer ') === 0) $token = trim(substr($h, 7));
    }
    if ($token === '') return null;
    $tokens = get_option('safa_panel_tokens', []);
    if (!is_array($tokens)) return null;
    $key = hash('sha256', $token);
    if (!isset($tokens[$key])) return null;
    $row = $tokens[$key];
    if (empty($row['exp']) || (int) $row['exp'] < time()) return null;
    return ['uid' => (string) ($row['uid'] ?? ''), 'role' => (string) ($row['role'] ?? '')];
  };

  $need = function ($req) use ($auth) {
    $me = $auth($req);
    if (!$me) return new WP_Error('safa_panel_unauthorized', 'Login required', ['status' => 401]);
    if (!in_array($me['role'], ['owner', 'products'], true)) {
      return new WP_Error('safa_panel_no_role', 'This login cannot open this part', ['status' => 403]);
    }
    return $me;
  };

  $clean_list = function ($raw) {
    if (!is_array($raw)) return [];
    $out = [];
    foreach ($raw as $v) {
      $v = sanitize_text_field((string) $v);
      if ($v !== '' && !in_array($v, $out, true)) $out[] = $v;
    }
    return $out;
  };

  // WooCommerce product ke Colour/Size attributes panel jaisay karo.
  $sync_woo = function ($products) {
    if (!function_exists('wc_get_product_id_by_sku')) return;
    foreach ($products as $p) {
      $sku = strtoupper(sanitize_text_field((string) ($p['sku'] ?? '')));
      if ($sku === '' && !empty($p['id'])) $sku = strtoupper(sanitize_text_field((string) $p['id']));
      if ($sku === '') continue;
      $pid = wc_get_product_id_by_sku($sku);
      if (!$pid) continue;
      $product = wc_get_product($pid);
      if (!$product) continue;
      $attrs = $product->get_attributes();
      foreach (['Colour' => $p['colors'] ?? [], 'Size' => $p['sizes'] ?? []] as $name => $values) {
        $values = is_array($values) ? array_values(array_filter(array_map('sanitize_text_field', $values))) : [];
        $key = sanitize_title($name);
        if (!$values) {
          unset($attrs[$key]);
          continue;
        }
        $attr = new WC_Product_Attribute();
        $attr->set_name($name);
        $attr->set_options($values);
        $attr->set_visible(true);
        $attr->set_variation(false);
        $attrs[$key] = $attr;
      }
      $product->set_attributes($attrs);
      $product->save();
    }
  };

  // Public: website home/category/product/filter yahan se padhti hai.
  register_rest_route('safa/v1', '/products', [
    'methods' => 'GET',
    'permission_callback' => '__return_true',
    'callback' => function () use ($clean_list) {
      $products = get_option('safa_panel_products', []);
      if (!is_array($products)) $products = [];
      $out = [];
      foreach ($products as $p) {
        if (!is_array($p) || empty($p['id'])) continue;
        $out[] = [
          'id' => sanitize_text_field((string) $p['id']),
          'name' => sanitize_text_field((string) ($p['name'] ?? '')),
          'price' => isset($p['price']) ? (float) $p['price'] : null,
          'sale' => isset($p['sale']) ? (float) $p['sale'] : null,
          'colors' => $clean_list($p['colors'] ?? []),
          'sizes' => $clean_list($p['sizes'] ?? []),
          'stock' => isset($p['siteStock']) ? (int) $p['siteStock'] : (isset($p['stock']) ? (int) $p['stock'] : null),
          'visible' => !isset($p['visible']) || (bool) $p['visible'],
        ];
      }
      return ['ok' => true, 'products' => $out];
    },
  ]);

  // Panel: poora products data load/save (cost sirf token ke saath).
  register_rest_route('safa/v1', '/panel/products', [
    [
      'methods' => 'GET',
      'permission_callback' => '__return_true',
      'callback' => function ($req) use ($need) {
        $me = $need($req);
        if ($me instanceof WP_Error) return $me;
        $products = get_option('safa_panel_products', null);
        return ['ok' => true, 'products' => is_array($products) ? $products : null];
      },
    ],
    [
      'methods' => 'POST',
      'permission_callback' => '__return_true',
      'callback' => function ($req) use ($need, $sync_woo) {
        $me = $need($req);
        if ($me instanceof WP_Error) return $me;
        $products = $req->get_param('products');
        if (!is_array($products) || count($products) > 500) {
          return new WP_Error('bad', 'Products data theek nahi', ['status' => 400]);
        }
        $json = wp_json_encode($products);
        if ($json === false || strlen($json) > 4 * 1024 * 1024) {
          return new WP_Error('too_big', 'Products data bohat bara hai, photo chhoti karein', ['status' => 400]);
        }
        update_option('safa_panel_products', $products, false);
        $sync_woo($products);
        return ['ok' => true, 'count' => count($products)];
      },
    ],
  ]);
});
