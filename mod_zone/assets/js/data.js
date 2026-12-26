/**
 * MOD Zone - Client-Side Data Store & Seeded Mock Database (localStorage)
 * Keys: mod_zone_db_v1, mod_zone_cart, mod_zone_user
 * Zero-backend architecture: runs directly from static files.
 */

(function (window) {
    'use strict';

    const STORAGE_KEYS = {
        DB: 'mod_zone_db_v1',
        CART: 'mod_zone_cart',
        USER: 'mod_zone_user',
    };

    const WHATSAPP_NUMBER = '94771234567';

    /**
     * Get today's date in YYYY-MM-DD local format
     */
    function getTodayISO() {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * Get date offset by N days in YYYY-MM-DD
     */
    function getOffsetDateISO(days) {
        const d = new Date();
        d.setDate(d.getDate() + days);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * Escape dynamic strings before injecting into HTML to prevent XSS
     */
    function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     * Format numeric amount as Sri Lankan Rupees (LKR)
     */
    function formatLKR(amount) {
        const num = Number(amount) || 0;
        return 'LKR ' + num.toLocaleString('en-LK', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        });
    }

    /**
     * Build a fresh copy of the seeded mock database
     */
    function createSeedDB() {
        const today = getTodayISO();
        const tomorrow = getOffsetDateISO(1);

        return {
            users: [
                {
                    id: 1,
                    name: 'MOD Zone Admin',
                    email: 'admin@modzone.lk',
                    phone: '+94 77 123 4567',
                    password: 'admin123',
                    role: 'admin',
                    createdAt: '2026-01-10',
                },
                {
                    id: 2,
                    name: 'Kasun Perera',
                    email: 'kasun@example.com',
                    phone: '+94 71 987 6543',
                    password: 'user123',
                    role: 'customer',
                    createdAt: '2026-02-15',
                },
            ],
            timeSlots: [
                '09:00 AM',
                '11:00 AM',
                '01:00 PM',
                '03:00 PM',
                '05:00 PM',
                '06:30 PM',
            ],
            services: [
                {
                    id: 1,
                    title: 'Full Synthetic Oil & Filter Service',
                    category: 'Service',
                    description: 'Complete engine oil flush, premium 5W-30/5W-40 full synthetic oil, OEM oil filter, and 35-point safety inspection.',
                    basePrice: 18500,
                    durationHours: 1.5,
                },
                {
                    id: 2,
                    title: 'Performance Brake Overhaul',
                    category: 'Service',
                    description: 'Slotted brake rotor replacement, ceramic low-dust pads, caliper servicing, and DOT 4 brake fluid bleed.',
                    basePrice: 48000,
                    durationHours: 3.0,
                },
                {
                    id: 3,
                    title: 'Complete 60,000km Major Tune-Up',
                    category: 'Service',
                    description: 'Spark plugs, air & cabin filters, transmission fluid check, coolant flush, and OBD-II full diagnostics.',
                    basePrice: 68000,
                    durationHours: 4.5,
                },
                {
                    id: 4,
                    title: 'Stage 1 ECU Remap & Dyno Tune',
                    category: 'Modifying',
                    description: 'Custom dyno-calibrated ECU software optimization for +15-30% horsepower and sharper throttle response.',
                    basePrice: 95000,
                    durationHours: 3.5,
                },
                {
                    id: 5,
                    title: 'Cat-Back Stainless Exhaust Install',
                    category: 'Modifying',
                    description: 'Precision TIG-welded stainless steel cat-back exhaust installation with valved tips for aggressive tone.',
                    basePrice: 145000,
                    durationHours: 4.0,
                },
                {
                    id: 6,
                    title: 'Coilover Suspension & Alignment',
                    category: 'Modifying',
                    description: 'Height and damping-adjustable coilover kit installation with corner balancing and 4-wheel laser alignment.',
                    basePrice: 115000,
                    durationHours: 5.0,
                },
                {
                    id: 7,
                    title: '2-Stage Paint Correction',
                    category: 'Detailing',
                    description: 'Machine compound and jeweling polish to remove 85%+ swirl marks, light scratches, and oxidation.',
                    basePrice: 55000,
                    durationHours: 6.0,
                },
                {
                    id: 8,
                    title: '9H Graphene Ceramic Coating',
                    category: 'Detailing',
                    description: '5-year hydrophobic ceramic shield across paintwork, wheel faces, and exterior trim for mirror gloss.',
                    basePrice: 125000,
                    durationHours: 8.0,
                },
                {
                    id: 9,
                    title: 'Deep Interior Steam & Leather Care',
                    category: 'Detailing',
                    description: 'Alcantara & leather deep conditioning, ozone odor elimination, and steam sanitization of all cabin surfaces.',
                    basePrice: 28000,
                    durationHours: 3.0,
                },
            ],
            products: [
                {
                    id: 1,
                    name: 'GT Carbon Fiber Rear Wing Spoiler',
                    category: 'Spoilers',
                    price: 118000,
                    stockQty: 6,
                    description: 'Lightweight 2x2 twill dry carbon fiber rear wing with CNC-machined aluminum uprights for universal coupe/sedan fitment.',
                    image: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 2,
                    name: 'Ducktail Gloss Black Trunk Lip',
                    category: 'Spoilers',
                    price: 34500,
                    stockQty: 14,
                    description: 'OEM+ aggressive ducktail trunk spoiler finished in UV-resistant gloss piano black ABS.',
                    image: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 3,
                    name: 'APEX-R 18x9.5 Forged Alloy Wheels (Set of 4)',
                    category: 'Wheels',
                    price: 385000,
                    stockQty: 3,
                    description: 'Flow-formed lightweight motorsport wheels in Satin Bronze, 5x114.3 bolt pattern, +35 offset.',
                    image: 'https://images.unsplash.com/photo-1600712242805-5f78671b24da?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 4,
                    name: 'TrackSpec 19-inch Matte Gunmetal Rim (Single)',
                    category: 'Wheels',
                    price: 89000,
                    stockQty: 10,
                    description: 'High-strength concave 10-spoke alloy wheel engineered for big brake clearance.',
                    image: 'https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 5,
                    name: 'Matrix Bi-LED Projector Headlight Kit',
                    category: 'Lighting',
                    price: 64000,
                    stockQty: 9,
                    description: '6000K pure white 55W Bi-LED projector retrofit kit with sequential DRL halo rings.',
                    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 6,
                    name: 'Smoked Sequential LED Tail Lights',
                    category: 'Lighting',
                    price: 92000,
                    stockQty: 2,
                    description: 'Plug-and-play smoked housing LED tail lights featuring dynamic startup animation.',
                    image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 7,
                    name: 'Motul 300V 5W-40 Ester Core Racing Oil (5L)',
                    category: 'Oils',
                    price: 26500,
                    stockQty: 22,
                    description: '100% synthetic motorsport ester-based engine oil for high-RPM and turbocharged engines.',
                    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 8,
                    name: 'Liqui Moly Ceratec Friction Modifier (300ml)',
                    category: 'Oils',
                    price: 9800,
                    stockQty: 28,
                    description: 'High-tech ceramic wear-protection additive reducing friction and engine wear for up to 50,000km.',
                    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 9,
                    name: 'MOD Zone Pro Ceramic Wash & Seal Kit',
                    category: 'Detailing Kits',
                    price: 24500,
                    stockQty: 15,
                    description: 'Complete 5-piece kit: pH-neutral snow foam, SiO2 spray sealant, microfiber mitt, and drying towel.',
                    image: 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=800&q=80',
                },
                {
                    id: 10,
                    name: 'Interior Alcantara & Leather Care Bundle',
                    category: 'Detailing Kits',
                    price: 16500,
                    stockQty: 3,
                    description: 'Gentle foaming cleanser, matte UV leather conditioner, horsehair brush, and applicator pads.',
                    image: 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=800&q=80',
                },
            ],
            bookings: [
                {
                    id: 1,
                    jobCode: 'MZ-1041',
                    userId: 2,
                    customerName: 'Kasun Perera',
                    vehicleType: 'Sedan',
                    vehicleModel: '2021 Subaru WRX STI',
                    vehicleNumber: 'CAB-8842',
                    serviceId: 4,
                    bookingDate: today,
                    timeSlot: '09:00 AM',
                    status: 'In Progress',
                    notes: 'Customer requested 95-octane safe street map.',
                    createdAt: today,
                },
                {
                    id: 2,
                    jobCode: 'MZ-1042',
                    userId: 2,
                    customerName: 'Kasun Perera',
                    vehicleType: 'Coupe / Sports',
                    vehicleModel: '2019 BMW M340i',
                    vehicleNumber: 'WP-KGA-2045',
                    serviceId: 8,
                    bookingDate: today,
                    timeSlot: '11:00 AM',
                    status: 'Washing/Detailing',
                    notes: 'Prep wash completed, applying second graphene ceramic layer.',
                    createdAt: today,
                },
                {
                    id: 3,
                    jobCode: 'MZ-1043',
                    userId: null,
                    customerName: 'Guest Driver',
                    vehicleType: 'Hatchback',
                    vehicleModel: '2022 Honda Civic Type R',
                    vehicleNumber: 'WP-CBB-9910',
                    serviceId: 1,
                    bookingDate: tomorrow,
                    timeSlot: '01:00 PM',
                    status: 'Pending',
                    notes: 'Check brake pad thickness during oil service.',
                    createdAt: today,
                },
            ],
            orders: [
                {
                    id: 1001,
                    userId: 2,
                    customerName: 'Kasun Perera',
                    customerPhone: '+94 71 987 6543',
                    shippingAddress: 'No. 45 Galle Road, Colombo 03',
                    items: [
                        { productId: 7, name: 'Motul 300V 5W-40 Ester Core Racing Oil (5L)', qty: 2, unitPrice: 26500 },
                        { productId: 8, name: 'Liqui Moly Ceratec Friction Modifier (300ml)', qty: 1, unitPrice: 9800 },
                    ],
                    totalAmount: 62800,
                    paymentMethod: 'COD',
                    slipImage: null,
                    orderStatus: 'Delivered',
                    createdAt: getOffsetDateISO(-4),
                },
                {
                    id: 1002,
                    userId: 2,
                    customerName: 'Kasun Perera',
                    customerPhone: '+94 71 987 6543',
                    shippingAddress: 'No. 45 Galle Road, Colombo 03',
                    items: [
                        { productId: 2, name: 'Ducktail Gloss Black Trunk Lip', qty: 1, unitPrice: 34500 },
                    ],
                    totalAmount: 34500,
                    paymentMethod: 'Bank Transfer',
                    slipImage: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=70',
                    orderStatus: 'Pending',
                    createdAt: today,
                },
            ],
            gallery: [
                {
                    id: 1,
                    title: 'Swirl Removal & 9H Ceramic Shield',
                    vehicleName: '2020 Porsche 911 Carrera S',
                    beforeImage: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=900&q=70&sat=-70',
                    afterImage: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=85',
                    description: 'Full 2-stage paint correction followed by 9H graphene ceramic coating for deep wet-look gloss.',
                },
                {
                    id: 2,
                    title: 'Track Aero & Forged Wheel Setup',
                    vehicleName: '2021 Nissan GT-R R35',
                    beforeImage: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=70&sat=-70',
                    afterImage: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=900&q=85',
                    description: 'Installed dry carbon GT wing, lowered on coilovers, and fitted 18-inch forged satin bronze wheels.',
                },
                {
                    id: 3,
                    title: 'Matte Chrome Delete & Smoked Lighting',
                    vehicleName: '2022 Audi RS5 Sportback',
                    beforeImage: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=70&sat=-70',
                    afterImage: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=900&q=85',
                    description: 'Full gloss black trim conversion, smoked sequential tail lights, and caliper refinishing in Crimson Red.',
                },
            ],
        };
    }

    /**
     * Load database from localStorage or initialize with seed data
     */
    function getDB() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.DB);
            if (!raw) {
                const seed = createSeedDB();
                localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(seed));
                return seed;
            }
            const parsed = JSON.parse(raw);
            if (!parsed || !Array.isArray(parsed.services) || !Array.isArray(parsed.products)) {
                throw new Error('Corrupt DB');
            }
            return parsed;
        } catch (err) {
            const seed = createSeedDB();
            localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(seed));
            return seed;
        }
    }

    /**
     * Persist database object to localStorage
     */
    function saveDB(db) {
        localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db));
    }

    /**
     * Reset demo database, cart, and logged-in user
     */
    function resetDB() {
        const seed = createSeedDB();
        localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(seed));
        localStorage.removeItem(STORAGE_KEYS.CART);
        return seed;
    }

    /**
     * User Session Helpers
     */
    function getCurrentUser() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.USER);
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            return null;
        }
    }

    function setCurrentUser(user) {
        if (!user) {
            localStorage.removeItem(STORAGE_KEYS.USER);
            return;
        }
        // Store safe session object without password
        const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            role: user.role || 'customer',
        };
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(safeUser));
    }

    function logoutUser() {
        localStorage.removeItem(STORAGE_KEYS.USER);
    }

    /**
     * Shopping Cart Helpers (Array of { productId, qty })
     */
    function getCart() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.CART);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            return [];
        }
    }

    function saveCart(cart) {
        localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    }

    function getCartCount() {
        return getCart().reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    }

    function addToCart(productId, qty = 1) {
        const db = getDB();
        const product = db.products.find((p) => Number(p.id) === Number(productId));
        if (!product) {
            return { ok: false, message: 'Product not found.' };
        }
        if (product.stockQty <= 0) {
            return { ok: false, message: 'This item is currently out of stock.' };
        }

        const cart = getCart();
        const existing = cart.find((c) => Number(c.productId) === Number(productId));
        const currentQty = existing ? Number(existing.qty) : 0;
        const nextQty = currentQty + Number(qty);

        if (nextQty > product.stockQty) {
            return {
                ok: false,
                message: `Only ${product.stockQty} unit(s) available in stock.`,
            };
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
        const db = getDB();
        const product = db.products.find((p) => Number(p.id) === Number(productId));
        let cart = getCart();

        if (newQty <= 0) {
            cart = cart.filter((c) => Number(c.productId) !== Number(productId));
            saveCart(cart);
            return { ok: true, cartCount: getCartCount() };
        }

        if (product && newQty > product.stockQty) {
            return {
                ok: false,
                message: `Max available stock is ${product.stockQty}.`,
            };
        }

        const item = cart.find((c) => Number(c.productId) === Number(productId));
        if (item) {
            item.qty = Number(newQty);
        }
        saveCart(cart);
        return { ok: true, cartCount: getCartCount() };
    }

    function removeFromCart(productId) {
        const cart = getCart().filter((c) => Number(c.productId) !== Number(productId));
        saveCart(cart);
        return getCartCount();
    }

    function clearCart() {
        localStorage.removeItem(STORAGE_KEYS.CART);
    }

    /**
     * Generate unique MZ-XXXX Job Code
     */
    function generateJobCode(db) {
        let code = '';
        let exists = true;
        while (exists) {
            const num = Math.floor(1044 + Math.random() * 8950);
            code = `MZ-${num}`;
            exists = db.bookings.some((b) => b.jobCode.toUpperCase() === code);
        }
        return code;
    }

    window.ModZoneDB = {
        STORAGE_KEYS,
        WHATSAPP_NUMBER,
        getTodayISO,
        escapeHtml,
        formatLKR,
        getDB,
        saveDB,
        resetDB,
        getCurrentUser,
        setCurrentUser,
        logoutUser,
        getCart,
        saveCart,
        getCartCount,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        generateJobCode,
    };
})(window);
