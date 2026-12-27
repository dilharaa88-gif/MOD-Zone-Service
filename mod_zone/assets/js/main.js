/**
 * MOD Zone - Shared Layout, Navigation & MySQL-Connected Page Controllers
 */

(function (window, document) {
    'use strict';

    const DB = window.ModZoneDB;
    const esc = DB.escapeHtml;

    document.addEventListener('DOMContentLoaded', async () => {
        await DB.bootstrap();
        renderNavbar();
        renderFooter();
        initNavbarBehavior();

        if (!DB.getState().apiReady) {
            console.error('api.php or the database is not available. See "Common problems" in the readme.');
            showToast('We can’t load the site right now. Please try again shortly.', 'error');
        }

        const page = document.body.dataset.page || '';
        switch (page) {
            case 'home':
                initHomePage();
                break;
            case 'services':
                initServicesPage();
                break;
            case 'tracker':
                initTrackerPage();
                break;
            case 'shop':
                initShopPage();
                break;
            case 'cart':
                initCartPage();
                break;
            case 'gallery':
                initGalleryPage();
                break;
            case 'auth':
                initAuthPage();
                break;
            case 'admin':
                window.ModZoneAdmin.init(); // assets/js/admin.js
                break;
            default:
                break;
        }
    });

    /* ========================================================================
       Shared UI: Navbar, Footer, Toast
       ======================================================================== */
    function renderNavbar() {
        const mount = document.getElementById('appNavbar');
        if (!mount) return;

        const currentPage = document.body.dataset.page || 'home';
        const user = DB.getCurrentUser();
        const cartCount = DB.getCartCount();

        let authHtml = `
            <a href="auth.html" class="btn btn-sm btn-primary">
                <i class="fa-solid fa-right-to-bracket"></i> Login
            </a>
        `;

        if (user) {
            const firstName = esc(user.name.split(' ')[0]);
            const isStaff = user.role === 'admin' || user.role === 'moderator';
            const adminBtn = isStaff
                ? `<a href="admin.html" class="btn btn-sm btn-outline ${currentPage === 'admin' ? 'active' : ''}">
                       <i class="fa-solid fa-shield-halved"></i> Admin
                   </a>`
                : '';
            authHtml = `
                ${adminBtn}
                <a href="auth.html" class="btn btn-sm btn-ghost ${currentPage === 'auth' ? 'active' : ''}">
                    <i class="fa-solid fa-user"></i> ${firstName}
                </a>
                <button type="button" id="navLogoutBtn" class="btn btn-sm btn-danger-outline" title="Logout">
                    <i class="fa-solid fa-right-from-bracket"></i>
                </button>
            `;
        }

        mount.innerHTML = `
            <header class="navbar-wrapper">
                <nav class="navbar container">
                    <a href="index.html" class="brand-logo">
                        <i class="fa-solid fa-gauge-high brand-icon"></i>
                        <span>MOD<span class="accent">ZONE</span></span>
                    </a>

                    <button class="nav-toggle" id="navToggle" aria-label="Toggle Navigation">
                        <i class="fa-solid fa-bars"></i>
                    </button>

                    <ul class="nav-links" id="navLinks">
                        <li><a href="index.html" class="${currentPage === 'home' ? 'active' : ''}">Home</a></li>
                        <li><a href="services.html" class="${currentPage === 'services' ? 'active' : ''}">Services</a></li>
                        <li><a href="shop.html" class="${currentPage === 'shop' ? 'active' : ''}">Parts Shop</a></li>
                        <li><a href="tracker.html" class="${currentPage === 'tracker' ? 'active' : ''}">Tracker</a></li>
                        <li><a href="gallery.html" class="${currentPage === 'gallery' ? 'active' : ''}">Gallery</a></li>
                    </ul>

                    <div class="nav-actions">
                        <a href="cart.html" class="cart-link" title="Shopping Cart">
                            <i class="fa-solid fa-cart-shopping"></i>
                            <span class="cart-badge" id="navCartCount">${cartCount}</span>
                        </a>
                        ${authHtml}
                    </div>
                </nav>
            </header>
        `;

        const logoutBtn = document.getElementById('navLogoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', async () => {
                await DB.apiPost('logout');
                showToast('Signed out successfully.', 'success');
                setTimeout(() => { window.location.href = 'index.html'; }, 350);
            });
        }
    }

    function renderFooter() {
        const mount = document.getElementById('appFooter');
        if (!mount) return;

        const waText = encodeURIComponent('Hi MOD Zone! I would like to inquire about a service or performance parts.');
        mount.innerHTML = `
            <footer class="site-footer">
                <div class="container footer-grid">
                    <div class="footer-col">
                        <a href="index.html" class="brand-logo">
                            <i class="fa-solid fa-gauge-high brand-icon"></i>
                            <span>MOD<span class="accent">ZONE</span></span>
                        </a>
                        <p class="footer-desc">
                            Precision automotive servicing, dyno-calibrated tuning, 9H graphene ceramic detailing, and curated performance parts in Sri Lanka.
                        </p>
                        <div class="social-links">
                            <a href="#" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
                            <a href="#" aria-label="YouTube"><i class="fa-brands fa-youtube"></i></a>
                            <a href="#" aria-label="Facebook"><i class="fa-brands fa-facebook-f"></i></a>
                            <a href="#" aria-label="TikTok"><i class="fa-brands fa-tiktok"></i></a>
                        </div>
                    </div>

                    <div class="footer-col">
                        <h4>Quick Links</h4>
                        <ul>
                            <li><a href="index.html">Home</a></li>
                            <li><a href="services.html">Book a Service</a></li>
                            <li><a href="shop.html">Parts Shop</a></li>
                            <li><a href="tracker.html">Live Vehicle Tracker</a></li>
                            <li><a href="gallery.html">Before &amp; After Gallery</a></li>
                        </ul>
                    </div>

                    <div class="footer-col">
                        <h4>Our 4 Pillars</h4>
                        <ul>
                            <li><a href="services.html?cat=Service">Car Servicing &amp; Maintenance</a></li>
                            <li><a href="services.html?cat=Modifying">Car Modifying &amp; Tuning</a></li>
                            <li><a href="services.html?cat=Detailing">Auto Detailing &amp; Ceramic</a></li>
                            <li><a href="shop.html">Aftermarket Parts &amp; Oils</a></li>
                        </ul>
                    </div>

                    <div class="footer-col">
                        <h4>Garage &amp; Hours</h4>
                        <ul class="contact-list">
                            <li><i class="fa-solid fa-location-dot"></i> 42 Apex Motorway, Colombo 05</li>
                            <li><i class="fa-solid fa-phone"></i> +94 77 123 4567</li>
                            <li><i class="fa-solid fa-envelope"></i> garage@modzone.lk</li>
                            <li><i class="fa-solid fa-clock"></i> Mon - Sat: 8:30 AM - 7:00 PM</li>
                        </ul>
                    </div>
                </div>

                <div class="footer-bottom">
                    <div class="container footer-bottom-inner">
                        <p>&copy; ${new Date().getFullYear()} MOD Zone. All rights reserved.</p>
                    </div>
                </div>
            </footer>

            <a href="https://wa.me/${DB.WHATSAPP_NUMBER}?text=${waText}"
               target="_blank"
               rel="noopener noreferrer"
               class="whatsapp-float"
               title="Chat with MOD Zone on WhatsApp">
                <i class="fa-brands fa-whatsapp"></i>
            </a>
        `;
    }

    function initNavbarBehavior() {
        const wrapper = document.querySelector('.navbar-wrapper');
        const toggle = document.getElementById('navToggle');
        const links = document.getElementById('navLinks');

        if (wrapper) {
            window.addEventListener('scroll', () => {
                wrapper.classList.toggle('scrolled', window.scrollY > 20);
            });
        }

        if (toggle && links) {
            toggle.addEventListener('click', () => {
                links.classList.toggle('open');
                const icon = toggle.querySelector('i');
                if (icon) {
                    icon.classList.toggle('fa-bars');
                    icon.classList.toggle('fa-xmark');
                }
            });
        }
    }

    function updateCartBadge() {
        const badge = document.getElementById('navCartCount');
        if (badge) badge.textContent = DB.getCartCount();
    }

    function showToast(message, type = 'info') {
        const existing = document.querySelector('.toast-notification');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = `toast-notification toast-${type}`;
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3400);
    }

    /** Login page link that returns to `next` (a page of this site) afterwards. */
    function loginUrl(next) {
        return `auth.html?next=${encodeURIComponent(next)}`;
    }

    /** The page to return to after login, or null. Only known pages are allowed. */
    function getNextPage() {
        const next = new URLSearchParams(window.location.search).get('next') || '';
        return /^(shop|cart|services)\.html(\?[\w=&%+-]*)?$/.test(next) ? next : null;
    }

    function loginPromptHtml(title, text, next) {
        return `
            <div style="text-align:center; padding:24px 12px;">
                <i class="fa-solid fa-lock" style="font-size:2.2rem; color:var(--accent); margin-bottom:14px;"></i>
                <h3>${esc(title)}</h3>
                <p class="muted-text" style="margin:8px 0 20px;">${esc(text)}</p>
                <a href="${esc(loginUrl(next))}" class="btn btn-primary">
                    <i class="fa-solid fa-right-to-bracket"></i> Login or Register
                </a>
            </div>
        `;
    }

    function statusBadgeClass(status) {
        const s = String(status || '').toLowerCase();
        if (s.includes('pending')) return 'badge-pending';
        if (s.includes('approved') || s.includes('packed')) return 'badge-approved';
        if (s.includes('progress') || s.includes('washing') || s.includes('dispatched')) return 'badge-progress';
        if (s.includes('ready') || s.includes('delivered') || s.includes('verified')) return 'badge-ready';
        if (s.includes('cancel')) return 'badge-cancelled';
        return 'badge-pending';
    }

    /* ========================================================================
       1. Home Page (index.html)
       ======================================================================== */
    function initHomePage() {
        const state = DB.getState();
        const buildsContainer = document.getElementById('featuredBuildsGrid');
        const partsContainer = document.getElementById('featuredPartsGrid');

        if (buildsContainer) {
            buildsContainer.innerHTML = state.gallery.slice(0, 3).map((b) => `
                <article class="media-card">
                    <div class="media-thumb">
                        <img src="${esc(b.after_image)}" alt="${esc(b.vehicle_name)}">
                        <span class="media-badge">${esc(b.vehicle_name)}</span>
                    </div>
                    <div class="media-body">
                        <h3>${esc(b.title)}</h3>
                        <p>${esc(b.description)}</p>
                        <div class="media-footer">
                            <a href="gallery.html" class="pillar-link">
                                Compare Before/After <i class="fa-solid fa-sliders"></i>
                            </a>
                        </div>
                    </div>
                </article>
            `).join('');
        }

        if (partsContainer) {
            const parts = state.products.filter((p) => Number(p.stock_qty) > 0).slice(0, 4);
            partsContainer.innerHTML = parts.map((p) => `
                <article class="media-card">
                    <div class="media-thumb">
                        <img src="${esc(p.image_url)}" alt="${esc(p.name)}">
                        <span class="media-badge">${esc(p.category)}</span>
                    </div>
                    <div class="media-body">
                        <h3>${esc(p.name)}</h3>
                        <p>${esc((p.description || '').slice(0, 88))}...</p>
                        <div class="media-footer">
                            <span class="price-tag">${DB.formatLKR(p.price)}</span>
                            <a href="shop.html?category=${encodeURIComponent(p.category)}" class="btn btn-sm btn-outline">View</a>
                        </div>
                    </div>
                </article>
            `).join('');
        }
    }

    /* ========================================================================
       2. Services, Virtual Mod Estimator & Booking (services.html)
       ======================================================================== */
    function initServicesPage() {
        const state = DB.getState();
        const urlParams = new URLSearchParams(window.location.search);
        let activeCat = urlParams.get('cat') || 'All';
        const categories = ['All', 'Service', 'Modifying', 'Detailing'];
        if (!categories.includes(activeCat)) activeCat = 'All';

        const filterWrap = document.getElementById('serviceCategoryTabs');
        const gridWrap = document.getElementById('servicesGrid');
        const estimatorList = document.getElementById('estimatorList');
        const serviceSelect = document.getElementById('serviceSelect');
        const dateInput = document.getElementById('bookingDate');
        const slotGrid = document.getElementById('slotGrid');
        const bookingForm = document.getElementById('bookingForm');

        function renderServiceTabs() {
            if (!filterWrap) return;
            filterWrap.innerHTML = categories.map((cat) => `
                <button type="button"
                        class="btn btn-sm ${activeCat === cat ? 'btn-primary' : 'btn-outline'}"
                        data-cat="${esc(cat)}">
                    ${esc(cat === 'All' ? 'All Services' : cat)}
                </button>
            `).join('');

            filterWrap.querySelectorAll('button').forEach((btn) => {
                btn.addEventListener('click', () => {
                    activeCat = btn.dataset.cat;
                    renderServiceTabs();
                    renderServiceCards();
                });
            });
        }

        function renderServiceCards() {
            if (!gridWrap) return;
            const list = activeCat === 'All'
                ? state.services
                : state.services.filter((s) => s.category === activeCat);

            gridWrap.innerHTML = list.map((s) => `
                <article class="card">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                        <span class="badge badge-approved">${esc(s.category)}</span>
                        <span class="muted-text" style="font-size:0.85rem;">
                            <i class="fa-regular fa-clock"></i> ${esc(s.duration_hours)} hrs
                        </span>
                    </div>
                    <h3 style="font-size:1.32rem; margin-bottom:10px;">${esc(s.title)}</h3>
                    <p class="muted-text" style="font-size:0.92rem; margin-bottom:18px; flex-grow:1;">${esc(s.description)}</p>
                    <div class="media-footer">
                        <span class="price-tag">${DB.formatLKR(s.base_price)}</span>
                        <button type="button" class="btn btn-sm btn-outline select-service-btn" data-id="${s.id}">
                            Book This <i class="fa-solid fa-arrow-down"></i>
                        </button>
                    </div>
                </article>
            `).join('');

            gridWrap.querySelectorAll('.select-service-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (!state.user) {
                        window.location.href = loginUrl(`services.html?service=${btn.dataset.id}`);
                        return;
                    }
                    if (serviceSelect) serviceSelect.value = btn.dataset.id;
                    document.getElementById('bookingFormCard')?.scrollIntoView({ behavior: 'smooth' });
                });
            });
        }

        function renderEstimatorAndSelect() {
            if (estimatorList) {
                estimatorList.innerHTML = state.services.map((s) => `
                    <label style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; background:var(--bg-elevated); border:1px solid var(--border-color); border-radius:var(--radius-sm); cursor:pointer;">
                        <span style="display:flex; align-items:center; gap:10px;">
                            <input type="checkbox"
                                   class="estimator-checkbox"
                                   data-title="${esc(s.title)}"
                                   data-price="${Number(s.base_price)}"
                                   data-hours="${Number(s.duration_hours)}"
                                   style="accent-color:var(--accent); width:17px; height:17px;">
                            <span>
                                <strong style="display:block; font-size:0.94rem;">${esc(s.title)}</strong>
                                <small class="muted-text">${esc(s.category)} &bull; ${esc(s.duration_hours)} hrs</small>
                            </span>
                        </span>
                        <span style="font-family:var(--font-display); font-weight:700; color:var(--accent); font-size:1.05rem;">
                            ${DB.formatLKR(s.base_price)}
                        </span>
                    </label>
                `).join('');

                const checkboxes = estimatorList.querySelectorAll('.estimator-checkbox');
                const priceEl = document.getElementById('estTotalPrice');
                const hoursEl = document.getElementById('estTotalHours');
                const countEl = document.getElementById('estSelectedCount');

                const recalc = () => {
                    let total = 0;
                    let hours = 0;
                    let count = 0;
                    checkboxes.forEach((cb) => {
                        if (cb.checked) {
                            total += parseFloat(cb.dataset.price || '0');
                            hours += parseFloat(cb.dataset.hours || '0');
                            count++;
                        }
                    });
                    if (priceEl) priceEl.textContent = DB.formatLKR(total);
                    if (hoursEl) hoursEl.textContent = `${hours.toFixed(1)} hrs`;
                    if (countEl) countEl.textContent = count;
                };

                checkboxes.forEach((cb) => cb.addEventListener('change', recalc));
                recalc();

                const applyBtn = document.getElementById('applyEstimatorBtn');
                if (applyBtn) {
                    applyBtn.addEventListener('click', () => {
                        const chosen = Array.from(checkboxes)
                            .filter((cb) => cb.checked)
                            .map((cb) => `${cb.dataset.title} (${DB.formatLKR(cb.dataset.price)})`);
                        const notesEl = document.getElementById('bookingNotes');
                        if (notesEl) {
                            notesEl.value = chosen.length ? 'Estimated Mods:\n- ' + chosen.join('\n- ') : '';
                        }
                        document.getElementById('bookingFormCard')?.scrollIntoView({ behavior: 'smooth' });
                    });
                }
            }

            if (serviceSelect) {
                serviceSelect.innerHTML = '<option value="">Select a Service</option>' + state.services.map((s) => `
                    <option value="${s.id}">[${esc(s.category)}] ${esc(s.title)} (${DB.formatLKR(s.base_price)})</option>
                `).join('');
            }
        }

        async function renderSlots(selectedDate) {
            if (!slotGrid) return;
            const statusMsg = document.getElementById('slotStatusMsg');
            if (statusMsg) statusMsg.textContent = 'Checking available times...';

            let booked = [];
            try {
                const res = await DB.apiGet('check_slots', { date: selectedDate });
                booked = Array.isArray(res.booked_slots) ? res.booked_slots : [];
            } catch (err) {
                booked = [];
            }

            slotGrid.innerHTML = state.timeSlots.map((slot, idx) => {
                const isBooked = booked.includes(slot);
                return `
                    <div class="slot-option">
                        <input type="radio"
                               name="time_slot"
                               id="slot_${idx}"
                               value="${esc(slot)}"
                               ${isBooked ? 'disabled' : ''}
                               required>
                        <label for="slot_${idx}" title="${isBooked ? 'Already Booked' : 'Available'}">${esc(slot)}</label>
                    </div>
                `;
            }).join('');

            if (statusMsg) {
                statusMsg.textContent = booked.length
                    ? `${booked.length} slot(s) already booked on ${selectedDate}.`
                    : `All time slots are available on ${selectedDate}.`;
            }
        }

        if (dateInput) {
            const today = DB.getTodayISO();
            dateInput.min = today;
            dateInput.value = today;
            renderSlots(today);
            dateInput.addEventListener('change', (e) => renderSlots(e.target.value));
        }

        if (bookingForm) {
            bookingForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const vehicleType = document.getElementById('vehicleType').value.trim();
                const vehicleModel = document.getElementById('vehicleModel').value.trim();
                const vehicleNumber = document.getElementById('vehicleNumber').value.trim().toUpperCase();
                const serviceId = Number(serviceSelect.value);
                const bookingDate = dateInput.value;
                const slotEl = bookingForm.querySelector('input[name="time_slot"]:checked');
                const timeSlot = slotEl ? slotEl.value : '';
                const notes = document.getElementById('bookingNotes').value.trim();

                if (!vehicleType || !vehicleModel || !vehicleNumber || !serviceId || !bookingDate || !timeSlot) {
                    showToast('Please complete all required fields and pick an available slot.', 'error');
                    return;
                }

                const res = await DB.apiPost('create_booking', {
                    vehicle_type: vehicleType,
                    vehicle_model: vehicleModel,
                    vehicle_number: vehicleNumber,
                    service_id: serviceId,
                    booking_date: bookingDate,
                    time_slot: timeSlot,
                    notes,
                });

                if (!res.ok) {
                    showToast(res.message || 'Booking failed.', 'error');
                    renderSlots(bookingDate);
                    return;
                }

                const bk = res.booking;
                renderSlots(bookingDate);
                bookingForm.reset();
                dateInput.value = bookingDate;

                const resultBox = document.getElementById('bookingResultBox');
                if (resultBox) {
                    const waMsg = encodeURIComponent(
                        `Hello MOD Zone! I just booked a service.\nJob Code: ${bk.job_code}\nService: ${bk.service_title}\nVehicle: ${bk.vehicle_type} - ${bk.vehicle_model} (${bk.vehicle_number})\nDate: ${bk.booking_date} at ${bk.time_slot}`
                    );
                    resultBox.innerHTML = `
                        <div style="padding:20px; background:rgba(46,204,113,0.1); border:1px solid var(--success); border-radius:var(--radius-md); margin-bottom:20px;">
                            <h3 style="color:var(--success); margin-bottom:6px;">
                                <i class="fa-solid fa-circle-check"></i> Booking received!
                            </h3>
                            <p class="muted-text" style="font-size:0.9rem;">Your unique Job Code:</p>
                            <div style="font-family:var(--font-display); font-size:2rem; font-weight:700; letter-spacing:0.08em; margin:6px 0 10px;">
                                ${esc(bk.job_code)}
                            </div>
                            <p class="muted-text" style="font-size:0.88rem; margin-bottom:14px;">
                                ${esc(bk.service_title)} &bull; ${esc(bk.booking_date)} at ${esc(bk.time_slot)}
                            </p>
                            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                                <a href="https://wa.me/${DB.WHATSAPP_NUMBER}?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
                                    <i class="fa-brands fa-whatsapp"></i> Confirm via WhatsApp
                                </a>
                                <a href="tracker.html?q=${encodeURIComponent(bk.job_code)}" class="btn btn-primary btn-sm">
                                    <i class="fa-solid fa-location-crosshairs"></i> Track Live Status
                                </a>
                            </div>
                        </div>
                    `;
                }

                showToast(`Booking received! Job Code: ${bk.job_code}`, 'success');
            });
        }

        renderServiceTabs();
        renderServiceCards();
        renderEstimatorAndSelect();

        const chosenService = state.services.find((s) => String(s.id) === urlParams.get('service'));
        if (!state.user) {
            if (bookingForm) bookingForm.style.display = 'none';
            document.getElementById('bookingResultBox').innerHTML = loginPromptHtml(
                'Log in to book a service',
                'You need an account to reserve a bay and track your vehicle.',
                chosenService ? `services.html?service=${chosenService.id}` : 'services.html?book=1'
            );
        } else if (chosenService || urlParams.has('book')) {
            // Back from the login page: continue the booking.
            if (chosenService) serviceSelect.value = chosenService.id;
            document.getElementById('bookingFormCard')?.scrollIntoView();
        }
    }

    /* ========================================================================
       3. Live Vehicle Status Tracker (tracker.html)
       ======================================================================== */
    function initTrackerPage() {
        const form = document.getElementById('trackerForm');
        const input = document.getElementById('trackerQueryInput');
        const resultWrap = document.getElementById('trackerResult');

        const stages = [
            { key: 'Pending', icon: 'fa-clock', label: 'Pending' },
            { key: 'Approved', icon: 'fa-thumbs-up', label: 'Approved' },
            { key: 'In Progress', icon: 'fa-wrench', label: 'In Progress' },
            { key: 'Washing/Detailing', icon: 'fa-soap', label: 'Washing / Detailing' },
            { key: 'Ready for Pickup', icon: 'fa-flag-checkered', label: 'Ready for Pickup' },
        ];

        async function lookup(q) {
            const query = q.trim();
            if (!query || !resultWrap) return;

            const res = await DB.apiGet('track', { q: query });
            if (!res.ok || !res.booking) {
                resultWrap.innerHTML = `
                    <div class="alert alert-error">
                        <span>${esc(res.message || 'No vehicle job found.')}</span>
                    </div>
                `;
                return;
            }

            const booking = res.booking;
            const logs = res.logs || [];
            const status = booking.status;

            // Not every car is washed: show that step only if this one was.
            const WASH = 'Washing/Detailing';
            const washed = status === WASH || logs.some((l) => l.new_status === WASH || l.old_status === WASH);
            const steps = stages.filter((st) => st.key !== WASH || washed);
            const currentIdx = steps.findIndex((st) => st.key === status);

            const stepperHtml = status === 'Cancelled'
                ? `<div class="alert alert-error" style="margin-top:20px;"><span>This booking was cancelled. Please contact MOD Zone to reschedule.</span></div>`
                : `
                    <div class="stepper">
                        ${steps.map((st, idx) => {
                            let cls = '';
                            if (currentIdx > idx) cls = 'completed';
                            else if (currentIdx === idx) cls = 'active';
                            return `
                                <div class="step-item ${cls}">
                                    <div class="step-circle"><i class="fa-solid ${st.icon}"></i></div>
                                    <div class="step-label">${esc(st.label)}</div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `;

            resultWrap.innerHTML = `
                <div class="card">
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; padding-bottom:18px; border-bottom:1px solid var(--border-color);">
                        <div>
                            <span class="section-tag">Job Code: ${esc(booking.job_code)}</span>
                            <h2 style="font-size:2rem;">${esc(booking.vehicle_type)} &mdash; ${esc(booking.vehicle_model)}</h2>
                            <p class="muted-text">
                                Plate: <strong style="color:#fff;">${esc(booking.vehicle_number)}</strong>
                                &bull; Service: <strong style="color:#fff;">${esc(booking.service_title)}</strong>
                            </p>
                        </div>
                        <div style="text-align:right;">
                            <span class="badge ${statusBadgeClass(status)}" style="font-size:0.88rem; padding:6px 14px;">${esc(status)}</span>
                            <p class="muted-text" style="font-size:0.85rem; margin-top:8px;">
                                Scheduled: ${esc(booking.booking_date)} at ${esc(booking.time_slot)}
                            </p>
                        </div>
                    </div>
                    ${stepperHtml}
                    ${booking.notes ? `
                        <div style="margin-top:12px; padding:14px 16px; background:var(--bg-elevated); border-radius:var(--radius-sm); font-size:0.9rem;">
                            <strong>Workshop Notes:</strong><br>
                            <span class="muted-text">${esc(booking.notes)}</span>
                        </div>
                    ` : ''}
                    ${logs.length ? `
                        <div style="margin-top:16px; font-size:0.85rem;">
                            <strong>Status History:</strong>
                            <ul style="margin-top:8px; display:flex; flex-direction:column; gap:6px;">
                                ${logs.map((l) => `
                                    <li class="muted-text">
                                        <span class="badge ${statusBadgeClass(l.new_status)}">${esc(l.new_status)}</span>
                                        ${esc(l.remark || '')} &bull; <small>${esc(l.changed_at)}</small>
                                    </li>
                                `).join('')}
                            </ul>
                        </div>
                    ` : ''}
                </div>
            `;
        }

        if (form && input) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                lookup(input.value);
            });
        }

        document.querySelectorAll('.demo-job-chip').forEach((chip) => {
            chip.addEventListener('click', () => {
                if (input) input.value = chip.dataset.code;
                lookup(chip.dataset.code);
            });
        });

        const params = new URLSearchParams(window.location.search);
        const initialQ = params.get('q');
        if (initialQ && input) {
            input.value = initialQ;
            lookup(initialQ);
        }
    }

    /* ========================================================================
       4. Parts & Accessories Shop (shop.html)
       ======================================================================== */
    function initShopPage() {
        const state = DB.getState();
        const catNames = state.categories && state.categories.length
            ? state.categories.map((c) => c.name)
            : [...new Set(state.products.map((p) => p.category_name || p.category))];
        const categories = ['All', ...catNames];
        const params = new URLSearchParams(window.location.search);
        let activeCat = params.get('category') || 'All';
        if (!categories.includes(activeCat)) activeCat = 'All';
        let searchQuery = '';

        const tabsWrap = document.getElementById('shopCategoryTabs');
        const searchInput = document.getElementById('shopSearchInput');
        const grid = document.getElementById('shopProductsGrid');

        function renderTabs() {
            if (!tabsWrap) return;
            tabsWrap.innerHTML = categories.map((cat) => `
                <button type="button"
                        class="btn btn-sm ${activeCat === cat ? 'btn-primary' : 'btn-outline'}"
                        data-cat="${esc(cat)}">
                    ${esc(cat)}
                </button>
            `).join('');

            tabsWrap.querySelectorAll('button').forEach((btn) => {
                btn.addEventListener('click', () => {
                    activeCat = btn.dataset.cat;
                    renderTabs();
                    renderProducts();
                });
            });
        }

        function renderProducts() {
            if (!grid) return;
            const products = DB.getState().products;
            const q = searchQuery.trim().toLowerCase();

            const filtered = products.filter((p) => {
                const pCat = p.category_name || p.category;
                const pSub = p.sub_category_name || '';
                const catMatch = activeCat === 'All' || pCat === activeCat;
                const searchMatch = !q ||
                    p.name.toLowerCase().includes(q) ||
                    (p.description || '').toLowerCase().includes(q) ||
                    pCat.toLowerCase().includes(q) ||
                    pSub.toLowerCase().includes(q);
                return catMatch && searchMatch;
            });

            if (!filtered.length) {
                grid.innerHTML = `
                    <div class="card" style="grid-column:1 / -1; text-align:center;">
                        <h3>No matching parts found</h3>
                        <p class="muted-text">Try another search keyword or category.</p>
                    </div>
                `;
                return;
            }

            grid.innerHTML = filtered.map((p) => {
                const stock = Number(p.stock_qty);
                let stockBadge = `<span class="media-stock-badge badge-ready">In Stock (${stock})</span>`;
                if (stock <= 0) {
                    stockBadge = `<span class="media-stock-badge badge-cancelled">Out of Stock</span>`;
                } else if (stock <= 3) {
                    stockBadge = `<span class="media-stock-badge badge-pending">Low Stock (${stock})</span>`;
                }

                const pCat = p.category_name || p.category;
                const pSub = p.sub_category_name ? ` / ${p.sub_category_name}` : '';
                return `
                    <article class="media-card">
                        <div class="media-thumb">
                            <img src="${esc(p.image_url)}" alt="${esc(p.name)}">
                            <span class="media-badge">${esc(pCat)}${esc(pSub)}</span>
                            ${stockBadge}
                        </div>
                        <div class="media-body">
                            <h3>${esc(p.name)}</h3>
                            <p>${esc(p.description)}</p>
                            <div class="media-footer">
                                <span class="price-tag">${DB.formatLKR(p.price)}</span>
                                <button type="button"
                                        class="btn btn-sm btn-primary add-to-cart-btn"
                                        data-id="${p.id}"
                                        ${stock <= 0 ? 'disabled' : ''}>
                                    <i class="fa-solid fa-cart-plus"></i> ${stock <= 0 ? 'Sold Out' : 'Add'}
                                </button>
                            </div>
                        </div>
                    </article>
                `;
            }).join('');

            grid.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (!DB.getCurrentUser()) {
                        window.location.href = loginUrl(activeCat === 'All'
                            ? 'shop.html'
                            : `shop.html?category=${encodeURIComponent(activeCat)}`);
                        return;
                    }
                    const res = DB.addToCart(Number(btn.dataset.id), 1);
                    if (res.ok) {
                        updateCartBadge();
                        showToast(res.message, 'success');
                    } else {
                        showToast(res.message, 'error');
                    }
                });
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                searchQuery = e.target.value;
                renderProducts();
            });
        }

        renderTabs();
        renderProducts();
    }

    /* ========================================================================
       5. Shopping Cart & Checkout (cart.html)
       ======================================================================== */
    function initCartPage() {
        const cartWrap = document.getElementById('cartContainer');
        const checkoutForm = document.getElementById('checkoutForm');
        const slipGroup = document.getElementById('bankSlipGroup');
        const slipInput = document.getElementById('slipFileInput');
        const slipPreview = document.getElementById('slipPreview');
        let uploadedSlipDataUrl = null;

        function renderCart() {
            if (!cartWrap) return;
            const products = DB.getState().products;
            const cart = DB.getCart();

            if (!DB.getCurrentUser()) {
                cartWrap.innerHTML = `<div class="card">${loginPromptHtml(
                    'Log in to use your cart',
                    'You need an account to add parts to your cart and place an order.',
                    'cart.html'
                )}</div>`;
                document.getElementById('checkoutSection').style.display = 'none';
                return;
            }

            if (!cart.length) {
                cartWrap.innerHTML = `
                    <div class="card" style="text-align:center; padding:48px 24px;">
                        <i class="fa-solid fa-cart-shopping" style="font-size:2.6rem; color:var(--text-muted); margin-bottom:14px;"></i>
                        <h3>Your cart is empty</h3>
                        <p class="muted-text" style="margin-bottom:20px;">Browse our performance parts, wheels, oils, and detailing kits.</p>
                        <a href="shop.html" class="btn btn-primary" style="margin:0 auto;">Browse Parts Shop</a>
                    </div>
                `;
                document.getElementById('checkoutSection').style.display = 'none';
                return;
            }

            document.getElementById('checkoutSection').style.display = 'block';
            let subtotal = 0;

            const rows = cart.map((item) => {
                const product = products.find((p) => Number(p.id) === Number(item.productId));
                if (!product) return '';
                const lineTotal = Number(product.price) * item.qty;
                subtotal += lineTotal;

                return `
                    <tr>
                        <td>
                            <div style="display:flex; align-items:center; gap:12px;">
                                <img src="${esc(product.image_url)}" alt="${esc(product.name)}" style="width:54px; height:54px; object-fit:cover; border-radius:6px;">
                                <div>
                                    <strong>${esc(product.name)}</strong>
                                    <div class="muted-text" style="font-size:0.8rem;">${esc(product.category)} &bull; Stock: ${product.stock_qty}</div>
                                </div>
                            </div>
                        </td>
                        <td>${DB.formatLKR(product.price)}</td>
                        <td>
                            <div style="display:inline-flex; align-items:center; gap:8px;">
                                <button type="button" class="btn btn-sm btn-outline qty-dec" data-id="${product.id}">-</button>
                                <strong>${item.qty}</strong>
                                <button type="button" class="btn btn-sm btn-outline qty-inc" data-id="${product.id}">+</button>
                            </div>
                        </td>
                        <td class="accent"><strong>${DB.formatLKR(lineTotal)}</strong></td>
                        <td>
                            <button type="button" class="btn btn-sm btn-danger-outline remove-item" data-id="${product.id}" title="Remove">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');

            cartWrap.innerHTML = `
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Unit Price</th>
                                <th>Quantity</th>
                                <th>Subtotal</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            `;

            const totalDisplay = document.getElementById('checkoutTotalDisplay');
            if (totalDisplay) totalDisplay.textContent = DB.formatLKR(subtotal);

            cartWrap.querySelectorAll('.qty-dec').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const id = Number(btn.dataset.id);
                    const current = DB.getCart().find((c) => c.productId === id);
                    if (current) {
                        DB.updateCartQty(id, current.qty - 1);
                        updateCartBadge();
                        renderCart();
                    }
                });
            });

            cartWrap.querySelectorAll('.qty-inc').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const id = Number(btn.dataset.id);
                    const current = DB.getCart().find((c) => c.productId === id);
                    if (current) {
                        const res = DB.updateCartQty(id, current.qty + 1);
                        if (!res.ok) showToast(res.message, 'error');
                        updateCartBadge();
                        renderCart();
                    }
                });
            });

            cartWrap.querySelectorAll('.remove-item').forEach((btn) => {
                btn.addEventListener('click', () => {
                    DB.removeFromCart(Number(btn.dataset.id));
                    updateCartBadge();
                    renderCart();
                    showToast('Item removed from cart.', 'info');
                });
            });
        }

        const user = DB.getCurrentUser();
        if (user) {
            const nameEl = document.getElementById('checkoutName');
            const phoneEl = document.getElementById('checkoutPhone');
            if (nameEl) nameEl.value = user.name;
            if (phoneEl) phoneEl.value = user.phone || '';
        }

        document.querySelectorAll('input[name="payment_method"]').forEach((radio) => {
            radio.addEventListener('change', () => {
                const isBank = radio.value === 'BANK_TRANSFER' && radio.checked;
                if (slipGroup) slipGroup.style.display = isBank ? 'block' : 'none';
                if (slipInput) slipInput.required = isBank;
            });
        });

        if (slipInput) {
            slipInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) {
                    uploadedSlipDataUrl = null;
                    if (slipPreview) slipPreview.innerHTML = '';
                    return;
                }
                if (!file.type.startsWith('image/')) {
                    showToast('Please upload a valid image file (JPG/PNG/WEBP).', 'error');
                    slipInput.value = '';
                    return;
                }
                const reader = new FileReader();
                reader.onload = (ev) => {
                    uploadedSlipDataUrl = ev.target.result;
                    if (slipPreview) {
                        slipPreview.innerHTML = `
                            <img src="${uploadedSlipDataUrl}" alt="Slip Preview" style="max-height:160px; border-radius:6px; border:1px solid var(--border-color); margin-top:10px;">
                        `;
                    }
                };
                reader.readAsDataURL(file);
            });
        }

        if (checkoutForm) {
            checkoutForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const cart = DB.getCart();
                if (!cart.length) {
                    showToast('Your cart is empty.', 'error');
                    return;
                }

                const customerName = document.getElementById('checkoutName').value.trim();
                const customerPhone = document.getElementById('checkoutPhone').value.trim();
                const shippingAddress = document.getElementById('checkoutAddress').value.trim();
                const paymentMethod = checkoutForm.querySelector('input[name="payment_method"]:checked')?.value || 'COD';

                const res = await DB.apiPost('create_order', {
                    customer_name: customerName,
                    customer_phone: customerPhone,
                    shipping_address: shippingAddress,
                    payment_method: paymentMethod,
                    slip_image: paymentMethod === 'BANK_TRANSFER' ? uploadedSlipDataUrl : null,
                    items: cart,
                });

                if (!res.ok) {
                    showToast(res.message || 'Could not place order.', 'error');
                    return;
                }

                DB.clearCart();
                await DB.bootstrap();
                updateCartBadge();
                renderCart();

                const successBox = document.getElementById('orderSuccessBox');
                if (successBox) {
                    successBox.innerHTML = `
                        <div class="alert alert-success">
                            <span>
                                <strong>Order ${esc(res.order_code)} received!</strong>
                                Total: ${DB.formatLKR(res.total)} (${esc(paymentMethod)}).
                            </span>
                        </div>
                    `;
                }
                showToast(`Order ${res.order_code} placed successfully!`, 'success');
            });
        }

        renderCart();
    }

    /* ========================================================================
       6. Before & After Gallery (gallery.html)
       ======================================================================== */
    function initGalleryPage() {
        const grid = document.getElementById('galleryGrid');
        if (!grid) return;

        const gallery = DB.getState().gallery;
        if (!gallery.length) {
            grid.innerHTML = `<div class="card" style="grid-column:1 / -1; text-align:center;"><h3>No gallery builds yet.</h3></div>`;
            return;
        }

        grid.innerHTML = gallery.map((item) => `
            <article class="card" style="padding:20px;">
                <div class="ba-slider">
                    <img src="${esc(item.after_image)}" alt="After - ${esc(item.vehicle_name)}">
                    <div class="ba-before-wrap" style="width:50%;">
                        <img src="${esc(item.before_image)}" alt="Before - ${esc(item.vehicle_name)}">
                    </div>
                    <div class="ba-handle" style="left:50%;"></div>
                    <input type="range" min="0" max="100" value="50" class="ba-range" aria-label="Before and After Comparison Slider">
                    <span class="ba-label ba-label-before">Before</span>
                    <span class="ba-label ba-label-after">After</span>
                </div>
                <div style="margin-top:16px;">
                    <span class="badge badge-approved" style="margin-bottom:8px;">${esc(item.vehicle_name)}</span>
                    <h3 style="font-size:1.4rem; margin-bottom:6px;">${esc(item.title)}</h3>
                    <p class="muted-text" style="font-size:0.9rem;">${esc(item.description || '')}</p>
                </div>
            </article>
        `).join('');

        grid.querySelectorAll('.ba-slider').forEach((slider) => {
            const range = slider.querySelector('.ba-range');
            const beforeWrap = slider.querySelector('.ba-before-wrap');
            const handle = slider.querySelector('.ba-handle');
            const beforeImg = beforeWrap.querySelector('img');

            const syncImgWidth = () => {
                beforeImg.style.width = `${slider.offsetWidth}px`;
            };
            syncImgWidth();
            window.addEventListener('resize', syncImgWidth);

            range.addEventListener('input', (e) => {
                const val = e.target.value;
                beforeWrap.style.width = `${val}%`;
                handle.style.left = `${val}%`;
            });
        });
    }

    /* ========================================================================
       7. Auth & Customer Digital Service Book (auth.html)
       ======================================================================== */
    function initAuthPage() {
        const guestView = document.getElementById('authGuestView');
        const profileView = document.getElementById('authProfileView');
        const loginTabBtn = document.getElementById('tabLoginBtn');
        const regTabBtn = document.getElementById('tabRegisterBtn');
        const loginForm = document.getElementById('loginForm');
        const regForm = document.getElementById('registerForm');
        const authAlertBox = document.getElementById('authAlertBox');

        function showAuthAlert(message, type = 'error') {
            if (!authAlertBox) return;
            authAlertBox.innerHTML = `<div class="alert alert-${type === 'success' ? 'success' : 'error'}"><span>${esc(message)}</span></div>`;
        }

        function clearAuthAlert() {
            if (authAlertBox) authAlertBox.innerHTML = '';
        }

        function renderAuthState() {
            const state = DB.getState();
            const user = state.user;
            if (!user) {
                guestView.style.display = 'block';
                profileView.style.display = 'none';
                return;
            }

            guestView.style.display = 'none';
            profileView.style.display = 'block';

            const isStaff = user.role === 'admin' || user.role === 'moderator';
            document.getElementById('profileHeaderCard').innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
                    <div>
                        <span class="section-tag">Digital Service Book (${esc(user.role)})</span>
                        <h2 style="font-size:2rem;">Welcome, ${esc(user.name)}</h2>
                        <p class="muted-text">${esc(user.email)} &bull; ${esc(user.phone || '')}</p>
                    </div>
                    <div style="display:flex; gap:10px; flex-wrap:wrap;">
                        ${isStaff ? `<a href="admin.html" class="btn btn-primary"><i class="fa-solid fa-shield-halved"></i> Open Admin Dashboard</a>` : ''}
                        <button type="button" id="profileLogoutBtn" class="btn btn-danger-outline">
                            <i class="fa-solid fa-right-from-bracket"></i> Logout
                        </button>
                    </div>
                </div>
            `;

            document.getElementById('profileLogoutBtn').addEventListener('click', async () => {
                await DB.apiPost('logout');
                await DB.bootstrap();
                renderNavbar();
                renderAuthState();
                showToast('Logged out.', 'info');
            });

            const bookingsBody = document.getElementById('profileBookingsBody');
            bookingsBody.innerHTML = state.bookings.length
                ? state.bookings.map((b) => `
                    <tr>
                        <td><strong>${esc(b.job_code)}</strong></td>
                        <td>${esc(b.vehicle_model)} (${esc(b.vehicle_number)})</td>
                        <td>${esc(b.service_title || 'Service')}</td>
                        <td>${esc(b.booking_date)} &bull; ${esc(b.time_slot)}</td>
                        <td><span class="badge ${statusBadgeClass(b.status)}">${esc(b.status)}</span></td>
                        <td><a href="tracker.html?q=${encodeURIComponent(b.job_code)}" class="btn btn-sm btn-outline">Track</a></td>
                    </tr>
                `).join('')
                : `<tr><td colspan="6" class="muted-text" style="text-align:center;">No service bookings yet.</td></tr>`;

            const ordersBody = document.getElementById('profileOrdersBody');
            ordersBody.innerHTML = state.orders.length
                ? state.orders.map((o) => `
                    <tr>
                        <td><strong>${esc(o.order_code)}</strong></td>
                        <td>${esc(o.created_at)}</td>
                        <td>${(o.items || []).map((i) => `${esc(i.product_name)} (x${i.quantity})`).join(', ')}</td>
                        <td>${esc(o.payment_method)}</td>
                        <td class="accent"><strong>${DB.formatLKR(o.total_amount)}</strong></td>
                        <td><span class="badge ${statusBadgeClass(o.order_status)}">${esc(o.order_status)}</span></td>
                    </tr>
                `).join('')
                : `<tr><td colspan="6" class="muted-text" style="text-align:center;">No part orders yet.</td></tr>`;
        }

        if (loginTabBtn && regTabBtn) {
            loginTabBtn.addEventListener('click', () => {
                clearAuthAlert();
                loginTabBtn.classList.replace('btn-outline', 'btn-primary');
                regTabBtn.classList.replace('btn-primary', 'btn-outline');
                loginForm.style.display = 'block';
                regForm.style.display = 'none';
            });

            regTabBtn.addEventListener('click', () => {
                clearAuthAlert();
                regTabBtn.classList.replace('btn-outline', 'btn-primary');
                loginTabBtn.classList.replace('btn-primary', 'btn-outline');
                regForm.style.display = 'block';
                loginForm.style.display = 'none';
            });
        }

        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                clearAuthAlert();
                const submitBtn = loginForm.querySelector('button[type="submit"]');
                const origText = submitBtn ? submitBtn.innerHTML : 'Sign In';
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing In...';
                }

                const res = await DB.apiPost('login', {
                    email: document.getElementById('loginEmail').value.trim(),
                    password: document.getElementById('loginPassword').value,
                });

                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = origText;
                }

                if (!res.ok) {
                    showAuthAlert(res.message || 'Login failed.', 'error');
                    showToast(res.message || 'Login failed.', 'error');
                    return;
                }

                showToast(`Welcome back, ${res.user.name}!`, 'success');
                const nextPage = getNextPage();
                if (nextPage) {
                    window.location.href = nextPage;
                } else if (res.user.role === 'admin' || res.user.role === 'moderator') {
                    setTimeout(() => { window.location.href = 'admin.html'; }, 450);
                } else {
                    await DB.bootstrap();
                    renderNavbar();
                    renderAuthState();
                }
            });
        }

        if (regForm) {
            regForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                clearAuthAlert();
                const submitBtn = regForm.querySelector('button[type="submit"]');
                const origText = submitBtn ? submitBtn.innerHTML : 'Create Account';
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating Account...';
                }

                const res = await DB.apiPost('register', {
                    name: document.getElementById('regName').value.trim(),
                    phone: document.getElementById('regPhone').value.trim(),
                    email: document.getElementById('regEmail').value.trim(),
                    password: document.getElementById('regPassword').value,
                });

                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = origText;
                }

                if (!res.ok) {
                    showAuthAlert(res.message || 'Registration failed.', 'error');
                    showToast(res.message || 'Registration failed.', 'error');
                    return;
                }

                const nextPage = getNextPage();
                if (nextPage) {
                    window.location.href = nextPage;
                    return;
                }

                await DB.bootstrap();
                renderNavbar();
                renderAuthState();
                showToast('Account created. Welcome to MOD Zone!', 'success');
            });
        }

        renderAuthState();
        if (authAlertBox && getNextPage() && !DB.getCurrentUser()) {
            authAlertBox.innerHTML = '<div class="alert alert-info"><span>Please log in or create an account to continue.</span></div>';
        }
    }

    window.ModZoneUI = {
        showToast,
        updateCartBadge,
    };
})(window, document);
