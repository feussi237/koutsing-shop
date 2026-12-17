<?php

/*
 | Defaults for values the administrator can change at runtime (table `settings`).
 | The database value wins over the value below.
 */
return [
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
    'payment_driver' => env('PAYMENT_DRIVER', 'manual'),

    'defaults' => [
        'shop_name' => ['KOUTSING SHOP', true],
        'currency' => ['FCFA', true],
        'whatsapp_number' => ['237600000000', true],   // international format, digits only
        'contact_phone' => ['01 84 80 20 20', true],
        'contact_email' => ['contact@koutsing-shop.test', true],
        'vat_rate' => ['19.25', true],                  // % included in the prices (TTC)
        'shipping_fee' => ['3870', true],
        'free_shipping_from' => ['50000', true],
        'low_stock_threshold' => ['10', false],
    ],
];
