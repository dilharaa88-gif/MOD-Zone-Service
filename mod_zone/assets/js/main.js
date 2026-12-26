/**
 * MOD Zone - Shared Layout, Navigation & Page Controllers
 * Strictly Vanilla ES6+ JavaScript powered by ModZoneDB (localStorage).
 */

(function (window, document) {
    'use strict';

    const DB = window.ModZoneDB;
    const esc = DB.escapeHtml;

    document.addEventListener('DOMContentLoaded', () => {
        renderNavbar();
        renderFooter();
        initNavbarBehavior();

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
                initAdminPage();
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
            const adminBtn = user.role === 'admin'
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
            logoutBtn.addEventListener('click', () => {
                DB.logoutUser();
                showToast('Signed out successfully.', 'success');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 400);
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
                        <p class="muted-text">Built for Performance &amp; Precision.</p>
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
        }, 3200);
    }

    function statusBadgeClass(status) {
        const s = String(status || '').toLowerCase();
        if (s.includes('pending')) return 'badge-pending';
        if (s.includes('approved')) return 'badge-approved';
        if (s.includes('progress') || s.includes('washing') || s.includes('processing') || s.includes('shipped')) return 'badge-progress';
        if (s.includes('ready') || s.includes('completed') || s.includes('delivered') || s.includes('verified')) return 'badge-ready';
        if (s.includes('cancel')) return 'badge-cancelled';
        return 'badge-pending';
    }

    /* ========================================================================
       1. Home Page (index.html)
       ======================================================================== */
    function initHomePage() {
        const db = DB.getDB();
        const buildsContainer = document.getElementById('featuredBuildsGrid');
        const partsContainer = document.getElementById('featuredPartsGrid');

        if (buildsContainer) {
            const builds = db.gallery.slice(0, 3);
            buildsContainer.innerHTML = builds.map((b) => `
                <article class="media-card">
                    <div class="media-thumb">
                        <img src="${esc(b.afterImage)}" alt="${esc(b.vehicleName)}">
                        <span class="media-badge">${esc(b.vehicleName)}</span>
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
            const parts = db.products.filter((p) => p.stockQty > 0).slice(0, 4);
            partsContainer.innerHTML = parts.map((p) => `
                <article class="media-card">
                    <div class="media-thumb">
                        <img src="${esc(p.image)}" alt="${esc(p.name)}">
                        <span class="media-badge">${esc(p.category)}</span>
                    </div>
                    <div class="media-body">
                        <h3>${esc(p.name)}</h3>
                        <p>${esc(p.description.slice(0, 88))}...</p>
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
        const db = DB.getDB();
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
                ? db.services
                : db.services.filter((s) => s.category === activeCat);

            gridWrap.innerHTML = list.map((s) => `
                <article class="card">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                        <span class="badge badge-approved">${esc(s.category)}</span>
                        <span class="muted-text" style="font-size:0.85rem;">
                            <i class="fa-regular fa-clock"></i> ${esc(s.durationHours)} hrs
                        </span>
                    </div>
                    <h3 style="font-size:1.32rem; margin-bottom:10px;">${esc(s.title)}</h3>
                    <p class="muted-text" style="font-size:0.92rem; margin-bottom:18px; flex-grow:1;">${esc(s.description)}</p>
                    <div class="media-footer">
                        <span class="price-tag">${DB.formatLKR(s.basePrice)}</span>
                        <button type="button" class="btn btn-sm btn-outline select-service-btn" data-id="${s.id}">
                            Book This <i class="fa-solid fa-arrow-down"></i>
                        </button>
                    </div>
                </article>
            `).join('');

            gridWrap.querySelectorAll('.select-service-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    if (serviceSelect) serviceSelect.value = btn.dataset.id;
                    document.getElementById('bookingFormCard')?.scrollIntoView({ behavior: 'smooth' });
                });
            });
        }

        function renderEstimatorAndSelect() {
            if (estimatorList) {
                estimatorList.innerHTML = db.services.map((s) => `
                    <label style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 14px; background:var(--bg-elevated); border:1px solid var(--border-color); border-radius:var(--radius-sm); cursor:pointer;">
                        <span style="display:flex; align-items:center; gap:10px;">
                            <input type="checkbox"
                                   class="estimator-checkbox"
                                   data-title="${esc(s.title)}"
                                   data-price="${Number(s.basePrice)}"
                                   data-hours="${Number(s.durationHours)}"
                                   style="accent-color:var(--accent); width:17px; height:17px;">
                            <span>
                                <strong style="display:block; font-size:0.94rem;">${esc(s.title)}</strong>
                                <small class="muted-text">${esc(s.category)} &bull; ${esc(s.durationHours)} hrs</small>
                            </span>
                        </span>
                        <span style="font-family:var(--font-display); font-weight:700; color:var(--accent); font-size:1.05rem;">
                            ${DB.formatLKR(s.basePrice)}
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
                serviceSelect.innerHTML = '<option value="">Select a Service</option>' + db.services.map((s) => `
                    <option value="${s.id}">[${esc(s.category)}] ${esc(s.title)} (${DB.formatLKR(s.basePrice)})</option>
                `).join('');
            }
        }

        function renderSlots(selectedDate) {
            if (!slotGrid) return;
            const latestDb = DB.getDB();
            const booked = latestDb.bookings
                .filter((b) => b.bookingDate === selectedDate && b.status !== 'Cancelled')
                .map((b) => b.timeSlot);

            slotGrid.innerHTML = latestDb.timeSlots.map((slot, idx) => {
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

            const statusMsg = document.getElementById('slotStatusMsg');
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
            bookingForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const latestDb = DB.getDB();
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

                const conflict = latestDb.bookings.some(
                    (b) => b.bookingDate === bookingDate && b.timeSlot === timeSlot && b.status !== 'Cancelled'
                );
                if (conflict) {
                    showToast('That time slot was just booked. Please select another.', 'error');
                    renderSlots(bookingDate);
                    return;
                }

                const srv = latestDb.services.find((s) => s.id === serviceId);
                const user = DB.getCurrentUser();
                const jobCode = DB.generateJobCode(latestDb);
                const nextId = latestDb.bookings.reduce((max, b) => Math.max(max, b.id), 0) + 1;

                latestDb.bookings.push({
                    id: nextId,
                    jobCode,
                    userId: user ? user.id : null,
                    customerName: user ? user.name : 'Guest Driver',
                    vehicleType,
                    vehicleModel,
                    vehicleNumber,
                    serviceId,
                    bookingDate,
                    timeSlot,
                    status: 'Pending',
                    notes,
                    createdAt: DB.getTodayISO(),
                });

                DB.saveDB(latestDb);
                renderSlots(bookingDate);
                bookingForm.reset();
                dateInput.value = bookingDate;

                const resultBox = document.getElementById('bookingResultBox');
                if (resultBox) {
                    const waMsg = encodeURIComponent(
                        `Hello MOD Zone! I just booked a service.\nJob Code: ${jobCode}\nService: ${srv ? srv.title : ''}\nVehicle: ${vehicleType} - ${vehicleModel} (${vehicleNumber})\nDate: ${bookingDate} at ${timeSlot}`
                    );
                    resultBox.innerHTML = `
                        <div style="padding:20px; background:rgba(46,204,113,0.1); border:1px solid var(--success); border-radius:var(--radius-md); margin-bottom:20px;">
                            <h3 style="color:var(--success); margin-bottom:6px;">
                                <i class="fa-solid fa-circle-check"></i> Booking Confirmed!
                            </h3>
                            <p class="muted-text" style="font-size:0.9rem;">Your unique Job Code:</p>
                            <div style="font-family:var(--font-display); font-size:2rem; font-weight:700; letter-spacing:0.08em; margin:6px 0 10px;">
                                ${esc(jobCode)}
                            </div>
                            <p class="muted-text" style="font-size:0.88rem; margin-bottom:14px;">
                                ${esc(srv ? srv.title : '')} &bull; ${esc(bookingDate)} at ${esc(timeSlot)}
                            </p>
                            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                                <a href="https://wa.me/${DB.WHATSAPP_NUMBER}?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
                                    <i class="fa-brands fa-whatsapp"></i> Confirm via WhatsApp
                                </a>
                                <a href="tracker.html?q=${encodeURIComponent(jobCode)}" class="btn btn-primary btn-sm">
                                    <i class="fa-solid fa-location-crosshairs"></i> Track Live Status
                                </a>
                            </div>
                        </div>
                    `;
                }

                showToast(`Booking confirmed! Job Code: ${jobCode}`, 'success');
            });
        }

        renderServiceTabs();
        renderServiceCards();
        renderEstimatorAndSelect();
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

        const stageMap = {
            'Pending': 0,
            'Approved': 1,
            'In Progress': 2,
            'Washing/Detailing': 3,
            'Ready for Pickup': 4,
            'Completed': 5,
        };

        function lookup(q) {
            const query = q.trim().toUpperCase();
            if (!query || !resultWrap) return;

            const db = DB.getDB();
            const matches = db.bookings.filter(
                (b) => b.jobCode.toUpperCase() === query || b.vehicleNumber.toUpperCase() === query
            );
            const booking = matches.length ? matches[matches.length - 1] : null;

            if (!booking) {
                resultWrap.innerHTML = `
                    <div class="alert alert-error">
                        <span>No vehicle job found matching <strong>${esc(q)}</strong>. Check your Job Code or License Plate.</span>
                    </div>
                `;
                return;
            }

            const srv = db.services.find((s) => s.id === booking.serviceId);
            const status = booking.status;
            const currentIdx = stageMap[status] ?? -1;

            const stepperHtml = status === 'Cancelled'
                ? `<div class="alert alert-error" style="margin-top:20px;"><span>This booking was cancelled. Please contact MOD Zone to reschedule.</span></div>`
                : `
                    <div class="stepper">
                        ${stages.map((st, idx) => {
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
                            <span class="section-tag">Job Code: ${esc(booking.jobCode)}</span>
                            <h2 style="font-size:2rem;">${esc(booking.vehicleType)} &mdash; ${esc(booking.vehicleModel)}</h2>
                            <p class="muted-text">
                                Plate: <strong style="color:#fff;">${esc(booking.vehicleNumber)}</strong>
                                &bull; Service: <strong style="color:#fff;">${esc(srv ? srv.title : 'Custom Service')}</strong>
                            </p>
                        </div>
                        <div style="text-align:right;">
                            <span class="badge ${statusBadgeClass(status)}" style="font-size:0.88rem; padding:6px 14px;">${esc(status)}</span>
                            <p class="muted-text" style="font-size:0.85rem; margin-top:8px;">
                                Scheduled: ${esc(booking.bookingDate)} at ${esc(booking.timeSlot)}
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
        const categories = ['All', 'Spoilers', 'Wheels', 'Lighting', 'Oils', 'Detailing Kits'];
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
            const db = DB.getDB();
            const q = searchQuery.trim().toLowerCase();

            const filtered = db.products.filter((p) => {
                const catMatch = activeCat === 'All' || p.category === activeCat;
                const searchMatch = !q ||
                    p.name.toLowerCase().includes(q) ||
                    p.description.toLowerCase().includes(q) ||
                    p.category.toLowerCase().includes(q);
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
                let stockBadge = `<span class="media-stock-badge badge-ready">In Stock (${p.stockQty})</span>`;
                if (p.stockQty <= 0) {
                    stockBadge = `<span class="media-stock-badge badge-cancelled">Out of Stock</span>`;
                } else if (p.stockQty <= 3) {
                    stockBadge = `<span class="media-stock-badge badge-pending">Low Stock (${p.stockQty})</span>`;
                }

                return `
                    <article class="media-card">
                        <div class="media-thumb">
                            <img src="${esc(p.image)}" alt="${esc(p.name)}">
                            <span class="media-badge">${esc(p.category)}</span>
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
                                        ${p.stockQty <= 0 ? 'disabled' : ''}>
                                    <i class="fa-solid fa-cart-plus"></i> ${p.stockQty <= 0 ? 'Sold Out' : 'Add'}
                                </button>
                            </div>
                        </div>
                    </article>
                `;
            }).join('');

            grid.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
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
            const db = DB.getDB();
            const cart = DB.getCart();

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
                const product = db.products.find((p) => Number(p.id) === Number(item.productId));
                if (!product) return '';
                const lineTotal = product.price * item.qty;
                subtotal += lineTotal;

                return `
                    <tr>
                        <td>
                            <div style="display:flex; align-items:center; gap:12px;">
                                <img src="${esc(product.image)}" alt="${esc(product.name)}" style="width:54px; height:54px; object-fit:cover; border-radius:6px;">
                                <div>
                                    <strong>${esc(product.name)}</strong>
                                    <div class="muted-text" style="font-size:0.8rem;">${esc(product.category)} &bull; Stock: ${product.stockQty}</div>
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

        // Pre-fill customer details if logged in
        const user = DB.getCurrentUser();
        if (user) {
            const nameEl = document.getElementById('checkoutName');
            const phoneEl = document.getElementById('checkoutPhone');
            if (nameEl) nameEl.value = user.name;
            if (phoneEl) phoneEl.value = user.phone || '';
        }

        // Payment Method Toggle & FileReader Slip Preview
        document.querySelectorAll('input[name="payment_method"]').forEach((radio) => {
            radio.addEventListener('change', () => {
                const isBank = radio.value === 'Bank Transfer' && radio.checked;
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
            checkoutForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const db = DB.getDB();
                const cart = DB.getCart();
                if (!cart.length) {
                    showToast('Your cart is empty.', 'error');
                    return;
                }

                const customerName = document.getElementById('checkoutName').value.trim();
                const customerPhone = document.getElementById('checkoutPhone').value.trim();
                const shippingAddress = document.getElementById('checkoutAddress').value.trim();
                const paymentMethod = checkoutForm.querySelector('input[name="payment_method"]:checked')?.value || 'COD';

                if (!customerName || !customerPhone || !shippingAddress) {
                    showToast('Please fill in your name, phone, and delivery address.', 'error');
                    return;
                }

                if (paymentMethod === 'Bank Transfer' && !uploadedSlipDataUrl) {
                    showToast('Please upload your bank transfer slip.', 'error');
                    return;
                }

                // Validate stock & build order items
                let totalAmount = 0;
                const orderItems = [];
                for (const item of cart) {
                    const product = db.products.find((p) => Number(p.id) === Number(item.productId));
                    if (!product || product.stockQty < item.qty) {
                        showToast(`Insufficient stock for ${product ? product.name : 'an item'}.`, 'error');
                        return;
                    }
                    totalAmount += product.price * item.qty;
                    orderItems.push({
                        productId: product.id,
                        name: product.name,
                        qty: item.qty,
                        unitPrice: product.price,
                    });
                }

                // Deduct stock
                orderItems.forEach((oi) => {
                    const prod = db.products.find((p) => p.id === oi.productId);
                    if (prod) prod.stockQty -= oi.qty;
                });

                const nextOrderId = db.orders.reduce((max, o) => Math.max(max, o.id), 1000) + 1;
                const currentUser = DB.getCurrentUser();

                db.orders.push({
                    id: nextOrderId,
                    userId: currentUser ? currentUser.id : null,
                    customerName,
                    customerPhone,
                    shippingAddress,
                    items: orderItems,
                    totalAmount,
                    paymentMethod,
                    slipImage: paymentMethod === 'Bank Transfer' ? uploadedSlipDataUrl : null,
                    orderStatus: 'Pending',
                    createdAt: DB.getTodayISO(),
                });

                DB.saveDB(db);
                DB.clearCart();
                updateCartBadge();
                renderCart();

                const successBox = document.getElementById('orderSuccessBox');
                if (successBox) {
                    successBox.innerHTML = `
                        <div class="alert alert-success">
                            <span>
                                <strong>Order #${nextOrderId} Placed!</strong>
                                Total: ${DB.formatLKR(totalAmount)} (${esc(paymentMethod)}).
                                ${currentUser ? 'View it anytime in your Digital Service Book.' : ''}
                            </span>
                        </div>
                    `;
                }
                showToast(`Order #${nextOrderId} placed successfully!`, 'success');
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

        const db = DB.getDB();
        if (!db.gallery.length) {
            grid.innerHTML = `<div class="card" style="grid-column:1 / -1; text-align:center;"><h3>No gallery builds yet.</h3></div>`;
            return;
        }

        grid.innerHTML = db.gallery.map((item) => `
            <article class="card" style="padding:20px;">
                <div class="ba-slider">
                    <img src="${esc(item.afterImage)}" alt="After - ${esc(item.vehicleName)}">
                    <div class="ba-before-wrap" style="width:50%;">
                        <img src="${esc(item.beforeImage)}" alt="Before - ${esc(item.vehicleName)}">
                    </div>
                    <div class="ba-handle" style="left:50%;"></div>
                    <input type="range" min="0" max="100" value="50" class="ba-range" aria-label="Before and After Comparison Slider">
                    <span class="ba-label ba-label-before">Before</span>
                    <span class="ba-label ba-label-after">After</span>
                </div>
                <div style="margin-top:16px;">
                    <span class="badge badge-approved" style="margin-bottom:8px;">${esc(item.vehicleName)}</span>
                    <h3 style="font-size:1.4rem; margin-bottom:6px;">${esc(item.title)}</h3>
                    <p class="muted-text" style="font-size:0.9rem;">${esc(item.description)}</p>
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

        function renderAuthState() {
            const user = DB.getCurrentUser();
            if (!user) {
                guestView.style.display = 'block';
                profileView.style.display = 'none';
                return;
            }

            guestView.style.display = 'none';
            profileView.style.display = 'block';

            const db = DB.getDB();
            const userBookings = db.bookings.filter((b) => b.userId === user.id);
            const userOrders = db.orders.filter((o) => o.userId === user.id);

            document.getElementById('profileHeaderCard').innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
                    <div>
                        <span class="section-tag">Digital Service Book</span>
                        <h2 style="font-size:2rem;">Welcome, ${esc(user.name)}</h2>
                        <p class="muted-text">${esc(user.email)} &bull; ${esc(user.phone || 'No phone')}</p>
                    </div>
                    <div style="display:flex; gap:10px; flex-wrap:wrap;">
                        ${user.role === 'admin' ? `<a href="admin.html" class="btn btn-primary"><i class="fa-solid fa-shield-halved"></i> Open Admin Dashboard</a>` : ''}
                        <button type="button" id="profileLogoutBtn" class="btn btn-danger-outline">
                            <i class="fa-solid fa-right-from-bracket"></i> Logout
                        </button>
                    </div>
                </div>
            `;

            document.getElementById('profileLogoutBtn').addEventListener('click', () => {
                DB.logoutUser();
                renderNavbar();
                renderAuthState();
                showToast('Logged out.', 'info');
            });

            const bookingsBody = document.getElementById('profileBookingsBody');
            bookingsBody.innerHTML = userBookings.length
                ? userBookings.map((b) => {
                    const srv = db.services.find((s) => s.id === b.serviceId);
                    return `
                        <tr>
                            <td><strong>${esc(b.jobCode)}</strong></td>
                            <td>${esc(b.vehicleModel)} (${esc(b.vehicleNumber)})</td>
                            <td>${esc(srv ? srv.title : 'Service')}</td>
                            <td>${esc(b.bookingDate)} &bull; ${esc(b.timeSlot)}</td>
                            <td><span class="badge ${statusBadgeClass(b.status)}">${esc(b.status)}</span></td>
                            <td><a href="tracker.html?q=${encodeURIComponent(b.jobCode)}" class="btn btn-sm btn-outline">Track</a></td>
                        </tr>
                    `;
                }).join('')
                : `<tr><td colspan="6" class="muted-text" style="text-align:center;">No service bookings yet.</td></tr>`;

            const ordersBody = document.getElementById('profileOrdersBody');
            ordersBody.innerHTML = userOrders.length
                ? userOrders.map((o) => `
                    <tr>
                        <td><strong>#${o.id}</strong></td>
                        <td>${esc(o.createdAt)}</td>
                        <td>${o.items.map((i) => `${esc(i.name)} (x${i.qty})`).join(', ')}</td>
                        <td>${esc(o.paymentMethod)}</td>
                        <td class="accent"><strong>${DB.formatLKR(o.totalAmount)}</strong></td>
                        <td><span class="badge ${statusBadgeClass(o.orderStatus)}">${esc(o.orderStatus)}</span></td>
                    </tr>
                `).join('')
                : `<tr><td colspan="6" class="muted-text" style="text-align:center;">No part orders yet.</td></tr>`;
        }

        if (loginTabBtn && regTabBtn) {
            loginTabBtn.addEventListener('click', () => {
                loginTabBtn.classList.replace('btn-outline', 'btn-primary');
                regTabBtn.classList.replace('btn-primary', 'btn-outline');
                loginForm.style.display = 'block';
                regForm.style.display = 'none';
            });

            regTabBtn.addEventListener('click', () => {
                regTabBtn.classList.replace('btn-outline', 'btn-primary');
                loginTabBtn.classList.replace('btn-primary', 'btn-outline');
                regForm.style.display = 'block';
                loginForm.style.display = 'none';
            });
        }

        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = document.getElementById('loginEmail').value.trim().toLowerCase();
                const password = document.getElementById('loginPassword').value;
                const db = DB.getDB();

                const user = db.users.find((u) => u.email.toLowerCase() === email && u.password === password);
                if (!user) {
                    showToast('Invalid email or password.', 'error');
                    return;
                }

                DB.setCurrentUser(user);
                showToast(`Welcome back, ${user.name}!`, 'success');
                if (user.role === 'admin') {
                    setTimeout(() => { window.location.href = 'admin.html'; }, 500);
                } else {
                    renderNavbar();
                    renderAuthState();
                }
            });
        }

        if (regForm) {
            regForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = document.getElementById('regName').value.trim();
                const email = document.getElementById('regEmail').value.trim().toLowerCase();
                const phone = document.getElementById('regPhone').value.trim();
                const password = document.getElementById('regPassword').value;

                if (!name || !email || !phone || password.length < 6) {
                    showToast('Please fill all fields (password min 6 chars).', 'error');
                    return;
                }

                const db = DB.getDB();
                if (db.users.some((u) => u.email.toLowerCase() === email)) {
                    showToast('An account with this email already exists.', 'error');
                    return;
                }

                const nextId = db.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
                const newUser = {
                    id: nextId,
                    name,
                    email,
                    phone,
                    password,
                    role: 'customer',
                    createdAt: DB.getTodayISO(),
                };
                db.users.push(newUser);
                DB.saveDB(db);
                DB.setCurrentUser(newUser);
                renderNavbar();
                renderAuthState();
                showToast('Account created! Welcome to MOD Zone.', 'success');
            });
        }

        renderAuthState();
    }

    /* ========================================================================
       8. Admin Panel (admin.html)
       ======================================================================== */
    function initAdminPage() {
        const user = DB.getCurrentUser();
        const guardEl = document.getElementById('adminGuard');
        const mainEl = document.getElementById('adminMain');

        if (!user || user.role !== 'admin') {
            if (guardEl) guardEl.style.display = 'block';
            if (mainEl) mainEl.style.display = 'none';
            return;
        }

        if (guardEl) guardEl.style.display = 'none';
        if (mainEl) mainEl.style.display = 'block';

        let activeTab = 'bookings';

        function renderAll() {
            const db = DB.getDB();

            // KPIs
            const revenue = db.orders
                .filter((o) => o.orderStatus !== 'Cancelled')
                .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
            const pendingOrders = db.orders.filter((o) => o.orderStatus === 'Pending').length;
            const lowStock = db.products.filter((p) => Number(p.stockQty) <= 3).length;

            document.getElementById('kpiBookings').textContent = db.bookings.length;
            document.getElementById('kpiRevenue').textContent = DB.formatLKR(revenue);
            document.getElementById('kpiPendingOrders').textContent = pendingOrders;
            document.getElementById('kpiLowStock').textContent = lowStock;

            renderBookingsTable(db);
            renderProductsTable(db);
            renderServicesTable(db);
            renderOrdersTable(db);
            renderGalleryTable(db);
        }

        function renderBookingsTable(db) {
            const tbody = document.getElementById('adminBookingsBody');
            if (!tbody) return;
            const statuses = ['Pending', 'Approved', 'In Progress', 'Washing/Detailing', 'Ready for Pickup', 'Completed', 'Cancelled'];

            tbody.innerHTML = db.bookings.slice().reverse().map((b) => {
                const srv = db.services.find((s) => s.id === b.serviceId);
                return `
                    <tr>
                        <td><strong>${esc(b.jobCode)}</strong></td>
                        <td>${esc(b.customerName || 'Guest')}</td>
                        <td>${esc(b.vehicleModel)}<br><small class="muted-text">${esc(b.vehicleNumber)}</small></td>
                        <td>${esc(srv ? srv.title : 'N/A')}</td>
                        <td>${esc(b.bookingDate)}<br><small class="muted-text">${esc(b.timeSlot)}</small></td>
                        <td>
                            <select class="form-control admin-booking-status" data-id="${b.id}" style="padding:6px 10px; min-width:165px;">
                                ${statuses.map((st) => `<option value="${esc(st)}" ${b.status === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
                            </select>
                        </td>
                        <td>
                            <button type="button" class="btn btn-sm btn-danger-outline delete-booking-btn" data-id="${b.id}">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');

            tbody.querySelectorAll('.admin-booking-status').forEach((sel) => {
                sel.addEventListener('change', () => {
                    const latest = DB.getDB();
                    const item = latest.bookings.find((b) => b.id === Number(sel.dataset.id));
                    if (item) {
                        item.status = sel.value;
                        DB.saveDB(latest);
                        showToast(`Job ${item.jobCode} updated to ${sel.value}`, 'success');
                    }
                });
            });

            tbody.querySelectorAll('.delete-booking-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const latest = DB.getDB();
                    latest.bookings = latest.bookings.filter((b) => b.id !== Number(btn.dataset.id));
                    DB.saveDB(latest);
                    renderAll();
                    showToast('Booking deleted.', 'info');
                });
            });
        }

        function renderProductsTable(db) {
            const tbody = document.getElementById('adminProductsBody');
            if (!tbody) return;
            tbody.innerHTML = db.products.map((p) => `
                <tr>
                    <td><img src="${esc(p.image)}" alt="${esc(p.name)}" style="width:46px; height:46px; object-fit:cover; border-radius:6px;"></td>
                    <td><strong>${esc(p.name)}</strong></td>
                    <td>${esc(p.category)}</td>
                    <td class="accent"><strong>${DB.formatLKR(p.price)}</strong></td>
                    <td>
                        <span class="badge ${p.stockQty <= 3 ? 'badge-cancelled' : 'badge-ready'}">${p.stockQty}</span>
                    </td>
                    <td>
                        <button type="button" class="btn btn-sm btn-outline edit-product-btn" data-id="${p.id}">Edit</button>
                        <button type="button" class="btn btn-sm btn-danger-outline delete-product-btn" data-id="${p.id}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');

            tbody.querySelectorAll('.edit-product-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const p = DB.getDB().products.find((x) => x.id === Number(btn.dataset.id));
                    if (!p) return;
                    document.getElementById('prodEditId').value = p.id;
                    document.getElementById('prodName').value = p.name;
                    document.getElementById('prodCategory').value = p.category;
                    document.getElementById('prodPrice').value = p.price;
                    document.getElementById('prodStock').value = p.stockQty;
                    document.getElementById('prodImage').value = p.image;
                    document.getElementById('prodDesc').value = p.description;
                    document.getElementById('prodFormTitle').textContent = 'Edit Product';
                });
            });

            tbody.querySelectorAll('.delete-product-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const latest = DB.getDB();
                    latest.products = latest.products.filter((x) => x.id !== Number(btn.dataset.id));
                    DB.saveDB(latest);
                    renderAll();
                    showToast('Product removed.', 'info');
                });
            });
        }

        function renderServicesTable(db) {
            const tbody = document.getElementById('adminServicesBody');
            if (!tbody) return;
            tbody.innerHTML = db.services.map((s) => `
                <tr>
                    <td><strong>${esc(s.title)}</strong></td>
                    <td><span class="badge badge-approved">${esc(s.category)}</span></td>
                    <td class="accent"><strong>${DB.formatLKR(s.basePrice)}</strong></td>
                    <td>${esc(s.durationHours)} hrs</td>
                    <td>
                        <button type="button" class="btn btn-sm btn-outline edit-service-btn" data-id="${s.id}">Edit</button>
                        <button type="button" class="btn btn-sm btn-danger-outline delete-service-btn" data-id="${s.id}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');

            tbody.querySelectorAll('.edit-service-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const s = DB.getDB().services.find((x) => x.id === Number(btn.dataset.id));
                    if (!s) return;
                    document.getElementById('srvEditId').value = s.id;
                    document.getElementById('srvTitle').value = s.title;
                    document.getElementById('srvCategory').value = s.category;
                    document.getElementById('srvPrice').value = s.basePrice;
                    document.getElementById('srvHours').value = s.durationHours;
                    document.getElementById('srvDesc').value = s.description;
                    document.getElementById('srvFormTitle').textContent = 'Edit Service';
                });
            });

            tbody.querySelectorAll('.delete-service-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const latest = DB.getDB();
                    latest.services = latest.services.filter((x) => x.id !== Number(btn.dataset.id));
                    DB.saveDB(latest);
                    renderAll();
                    showToast('Service deleted.', 'info');
                });
            });
        }

        function renderOrdersTable(db) {
            const tbody = document.getElementById('adminOrdersBody');
            if (!tbody) return;
            const orderStatuses = ['Pending', 'Payment Verified', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

            tbody.innerHTML = db.orders.slice().reverse().map((o) => `
                <tr>
                    <td><strong>#${o.id}</strong><br><small class="muted-text">${esc(o.createdAt)}</small></td>
                    <td>${esc(o.customerName)}<br><small class="muted-text">${esc(o.customerPhone)}</small></td>
                    <td>${o.items.map((i) => `${esc(i.name)} x${i.qty}`).join('<br>')}</td>
                    <td class="accent"><strong>${DB.formatLKR(o.totalAmount)}</strong></td>
                    <td>
                        ${esc(o.paymentMethod)}
                        ${o.slipImage ? `<br><button type="button" class="btn btn-sm btn-outline view-slip-btn" data-slip="${esc(o.slipImage)}" style="margin-top:4px;">View Slip</button>` : ''}
                    </td>
                    <td>
                        <select class="form-control admin-order-status" data-id="${o.id}" style="padding:6px 10px; min-width:155px;">
                            ${orderStatuses.map((st) => `<option value="${esc(st)}" ${o.orderStatus === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
                        </select>
                    </td>
                </tr>
            `).join('');

            tbody.querySelectorAll('.admin-order-status').forEach((sel) => {
                sel.addEventListener('change', () => {
                    const latest = DB.getDB();
                    const ord = latest.orders.find((o) => o.id === Number(sel.dataset.id));
                    if (ord) {
                        ord.orderStatus = sel.value;
                        DB.saveDB(latest);
                        renderAll();
                        showToast(`Order #${ord.id} marked ${sel.value}`, 'success');
                    }
                });
            });

            tbody.querySelectorAll('.view-slip-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const modal = document.getElementById('slipModal');
                    const img = document.getElementById('slipModalImg');
                    if (img) img.src = btn.dataset.slip;
                    if (modal) modal.classList.add('open');
                });
            });
        }

        function renderGalleryTable(db) {
            const tbody = document.getElementById('adminGalleryBody');
            if (!tbody) return;
            tbody.innerHTML = db.gallery.map((g) => `
                <tr>
                    <td><img src="${esc(g.beforeImage)}" alt="Before" style="width:64px; height:42px; object-fit:cover; border-radius:4px;"></td>
                    <td><img src="${esc(g.afterImage)}" alt="After" style="width:64px; height:42px; object-fit:cover; border-radius:4px;"></td>
                    <td><strong>${esc(g.title)}</strong></td>
                    <td>${esc(g.vehicleName)}</td>
                    <td>
                        <button type="button" class="btn btn-sm btn-danger-outline delete-gallery-btn" data-id="${g.id}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');

            tbody.querySelectorAll('.delete-gallery-btn').forEach((btn) => {
                btn.addEventListener('click', () => {
                    const latest = DB.getDB();
                    latest.gallery = latest.gallery.filter((x) => x.id !== Number(btn.dataset.id));
                    DB.saveDB(latest);
                    renderAll();
                    showToast('Gallery item deleted.', 'info');
                });
            });
        }

        // Tab Switching
        document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeTab = btn.dataset.tab;
                document.querySelectorAll('.admin-tab-btn').forEach((b) => {
                    b.classList.toggle('btn-primary', b.dataset.tab === activeTab);
                    b.classList.toggle('btn-outline', b.dataset.tab !== activeTab);
                });
                document.querySelectorAll('.admin-tab-panel').forEach((panel) => {
                    panel.style.display = panel.dataset.panel === activeTab ? 'block' : 'none';
                });
            });
        });

        // Product Form Save
        const prodForm = document.getElementById('adminProductForm');
        if (prodForm) {
            prodForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const latest = DB.getDB();
                const editId = Number(document.getElementById('prodEditId').value || 0);
                const payload = {
                    name: document.getElementById('prodName').value.trim(),
                    category: document.getElementById('prodCategory').value,
                    price: Number(document.getElementById('prodPrice').value),
                    stockQty: Number(document.getElementById('prodStock').value),
                    image: document.getElementById('prodImage').value.trim() || 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80',
                    description: document.getElementById('prodDesc').value.trim(),
                };

                if (editId > 0) {
                    const existing = latest.products.find((p) => p.id === editId);
                    if (existing) Object.assign(existing, payload);
                    showToast('Product updated.', 'success');
                } else {
                    const nextId = latest.products.reduce((max, p) => Math.max(max, p.id), 0) + 1;
                    latest.products.push({ id: nextId, ...payload });
                    showToast('Product added.', 'success');
                }

                DB.saveDB(latest);
                prodForm.reset();
                document.getElementById('prodEditId').value = '';
                document.getElementById('prodFormTitle').textContent = 'Add New Product';
                renderAll();
            });
        }

        // Service Form Save
        const srvForm = document.getElementById('adminServiceForm');
        if (srvForm) {
            srvForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const latest = DB.getDB();
                const editId = Number(document.getElementById('srvEditId').value || 0);
                const payload = {
                    title: document.getElementById('srvTitle').value.trim(),
                    category: document.getElementById('srvCategory').value,
                    basePrice: Number(document.getElementById('srvPrice').value),
                    durationHours: Number(document.getElementById('srvHours').value),
                    description: document.getElementById('srvDesc').value.trim(),
                };

                if (editId > 0) {
                    const existing = latest.services.find((s) => s.id === editId);
                    if (existing) Object.assign(existing, payload);
                    showToast('Service updated.', 'success');
                } else {
                    const nextId = latest.services.reduce((max, s) => Math.max(max, s.id), 0) + 1;
                    latest.services.push({ id: nextId, ...payload });
                    showToast('Service added.', 'success');
                }

                DB.saveDB(latest);
                srvForm.reset();
                document.getElementById('srvEditId').value = '';
                document.getElementById('srvFormTitle').textContent = 'Add New Service';
                renderAll();
            });
        }

        // Gallery Form Save
        const galForm = document.getElementById('adminGalleryForm');
        if (galForm) {
            galForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const latest = DB.getDB();
                const nextId = latest.gallery.reduce((max, g) => Math.max(max, g.id), 0) + 1;
                latest.gallery.push({
                    id: nextId,
                    title: document.getElementById('galTitle').value.trim(),
                    vehicleName: document.getElementById('galVehicle').value.trim(),
                    beforeImage: document.getElementById('galBefore').value.trim(),
                    afterImage: document.getElementById('galAfter').value.trim(),
                    description: document.getElementById('galDesc').value.trim(),
                });
                DB.saveDB(latest);
                galForm.reset();
                renderAll();
                showToast('Gallery item added.', 'success');
            });
        }

        // FileReader helper for product image upload
        const prodFile = document.getElementById('prodImageFile');
        if (prodFile) {
            prodFile.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                    document.getElementById('prodImage').value = ev.target.result;
                };
                reader.readAsDataURL(file);
            });
        }

        // Reset Demo Data
        const resetBtn = document.getElementById('resetDemoDataBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                DB.resetDB();
                updateCartBadge();
                renderAll();
                showToast('Demo database reset to factory defaults.', 'info');
            });
        }

        // Slip Modal Close
        const slipModal = document.getElementById('slipModal');
        const closeSlipBtn = document.getElementById('closeSlipModalBtn');
        if (closeSlipBtn && slipModal) {
            closeSlipBtn.addEventListener('click', () => slipModal.classList.remove('open'));
            slipModal.addEventListener('click', (e) => {
                if (e.target === slipModal) slipModal.classList.remove('open');
            });
        }

        renderAll();
    }

    window.ModZoneUI = {
        showToast,
        updateCartBadge,
    };
})(window, document);
