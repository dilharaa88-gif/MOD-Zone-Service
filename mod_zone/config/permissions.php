<?php
/**
 * MOD Zone - What each role can do in the admin area.
 *
 * To give or remove access, add or delete a line under the role and refresh.
 * The API enforces this list, and the admin pages hide whatever is not in it.
 *
 * Pages:   dashboard, bookings, orders, products, services, gallery, users
 * Actions: bookings.delete, demo.reset
 * Cards:   revenue (total on the dashboard; needs orders too)
 */

return [
    'admin' => [
        'dashboard',
        'bookings',
        'bookings.delete',
        'orders',
        'revenue',
        'products',
        'categories',
        'subcategories',
        'services',
        'gallery',
        'users',
        'demo.reset',
    ],

    'moderator' => [
        'dashboard',
        'bookings',
        'orders',
        'products',
        'categories',
        'subcategories',
        'gallery',
    ],
];
