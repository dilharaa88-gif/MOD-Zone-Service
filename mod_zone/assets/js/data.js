/**
 * MOD Zone - MySQL API Client & Cart Store
 * Connects the HTML/CSS/JS frontend to api.php (PHP 8+ & MySQL mod_zone).
 */

(function (window) {
    'use strict';

    const WHATSAPP_NUMBER = '94771234567';
    const API_URL = 'api.php';

    let state = {
        services: [],
        categories: [],
        subCategories: [],
        products: [],
        gallery: [],
        timeSlots: ['09:00 AM', '11:00 AM', '01:00 PM', '03:00 PM', '05:00 PM', '06:30 PM'],
        user: null,
        bookings: [],
        orders: [],
        users: [],
        permissions: [],
        apiReady: false,
    };

    function getTodayISO() {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatLKR(amount) {
        const num = Number(amount) || 0;
        return 'LKR ' + num.toLocaleString('en-LK', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        });
    }

    async function parseJsonSafe(res) {
        const text = await res.text();
        try {
            return JSON.parse(text);
        } catch (err) {
            return {
                ok: false,
                message: 'Something went wrong. Please try again shortly.',
            };
        }
    }

    async function apiGet(action, params = {}) {
        try {
            const qs = new URLSearchParams({ action, ...params });
            const res = await fetch(`${API_URL}?${qs.toString()}`, {
                credentials: 'same-origin',
            });
            return await parseJsonSafe(res);
        } catch (err) {
            return {
                ok: false,
                message: 'We can’t connect right now. Check your internet and try again.',
            };
        }
    }

    async function apiPost(action, payload = {}) {
        try {
            const res = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify(payload),
            });
            return await parseJsonSafe(res);
        } catch (err) {
            return {
                ok: false,
                message: 'We can’t connect right now. Check your internet and try again.',
            };
        }
    }

    /**
     * Load initial data from MySQL via api.php?action=bootstrap
     */
    async function bootstrap() {
        try {
            const data = await apiGet('bootstrap');
            if (data && data.ok) {
                state = {
                    services: data.services || [],
                    categories: data.categories || [],
                    subCategories: data.sub_categories || [],
                    products: data.products || [],
                    gallery: data.gallery || [],
                    timeSlots: data.timeSlots || state.timeSlots,
                    user: data.user || null,
                    bookings: data.bookings || [],
                    orders: data.orders || [],
                    users: data.users || [],
                    permissions: data.permissions || [],
                    apiReady: true,
                };
            }
            return state;
        } catch (err) {
            state.apiReady = false;
            return state;
        }
    }

    function getState() {
        return state;
    }

    /** True if the signed-in user's role has this permission (config/permissions.php). */
    function can(permission) {
        return state.permissions.includes(permission);
    }

    function getCurrentUser() {
        return state.user;
    }

    /**
     * Shopping Cart Helpers (localStorage)
     */
    // Each account has its own cart. Guests have none.
    function cartKey() {
        return `mod_zone_cart_${state.user.id}`;
    }

    function getCart() {
        if (!state.user) return [];
        try {
            const raw = localStorage.getItem(cartKey());
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            return [];
        }
    }

    function saveCart(cart) {
        if (state.user) localStorage.setItem(cartKey(), JSON.stringify(cart));
    }

    function getCartCount() {
        return getCart().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    }

    function addToCart(productId, qty = 1) {
        if (!state.user) return { ok: false, message: 'Please log in to add items to your cart.' };

        const product = state.products.find((p) => Number(p.id) === Number(productId));
        if (!product) return { ok: false, message: 'Product not found.' };
        if (Number(product.stock_qty) <= 0) return { ok: false, message: 'This item is out of stock.' };

        const cart = getCart();
        const existing = cart.find((c) => Number(c.productId) === Number(productId));
        const currentQty = existing ? Number(existing.qty) : 0;
        const nextQty = currentQty + Number(qty);

        if (nextQty > Number(product.stock_qty)) {
            return { ok: false, message: `Only ${product.stock_qty} unit(s) available in stock.` };
        }

        if (existing) {
            existing.qty = nextQty;
        } else {
            cart.push({ productId: Number(productId), qty: Number(qty) });
        }

        saveCart(cart);
        return {
            ok: true,
            message: `Added "${product.name}" to cart.`,
            cartCount: getCartCount(),
        };
    }

    function updateCartQty(productId, newQty) {
        const product = state.products.find((p) => Number(p.id) === Number(productId));
        let cart = getCart();

        if (newQty <= 0) {
            cart = cart.filter((c) => Number(c.productId) !== Number(productId));
            saveCart(cart);
            return { ok: true, cartCount: getCartCount() };
        }

        if (product && newQty > Number(product.stock_qty)) {
            return { ok: false, message: `Max available stock is ${product.stock_qty}.` };
        }

        const item = cart.find((c) => Number(c.productId) === Number(productId));
        if (item) item.qty = Number(newQty);
        saveCart(cart);
        return { ok: true, cartCount: getCartCount() };
    }

    function removeFromCart(productId) {
        const cart = getCart().filter((c) => Number(c.productId) !== Number(productId));
        saveCart(cart);
        return getCartCount();
    }

    function clearCart() {
        if (state.user) localStorage.removeItem(cartKey());
    }

    window.ModZoneDB = {
        WHATSAPP_NUMBER,
        getTodayISO,
        escapeHtml,
        formatLKR,
        apiGet,
        apiPost,
        bootstrap,
        getState,
        getCurrentUser,
        can,
        getCart,
        saveCart,
        getCartCount,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
    };
})(window);
