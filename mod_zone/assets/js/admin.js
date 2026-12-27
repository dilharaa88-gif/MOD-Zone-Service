/**
 * MOD Zone - Admin area (admin.html)
 * What each role sees comes from config/permissions.php; the API enforces it too.
 */
(function (window, document) {
    'use strict';

    const DB = window.ModZoneDB;
    const esc = DB.escapeHtml;
    const $ = (id) => document.getElementById(id);

    const LOW_STOCK_LIMIT = 3;
    const DEFAULT_PART_PHOTO = 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80';
    const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

    // Workshop stages in order. `next` lists the buttons that move a job
    // forward: [label, new status]. Washing is optional, so work can go straight to ready.
    const STAGES = [
        { key: 'Pending', css: 'pending', next: [['Approve', 'Approved']] },
        { key: 'Approved', css: 'approved', next: [['Start work', 'In Progress']] },
        { key: 'In Progress', css: 'progress', next: [['Mark ready', 'Ready for Pickup'], ['Send to wash', 'Washing/Detailing']] },
        { key: 'Washing/Detailing', css: 'washing', next: [['Mark ready', 'Ready for Pickup']] },
        { key: 'Ready for Pickup', css: 'ready', next: [] },
    ];
    const BOOKING_STATUSES = [...STAGES.map((s) => s.key), 'Cancelled'];
    const ORDER_STATUSES = {
        'Pending': 'pending',
        'Slip Verified': 'approved',
        'Packed': 'progress',
        'Dispatched': 'washing',
        'Delivered': 'ready',
        'Cancelled': 'cancelled',
    };
    const ROLES = { admin: 'Admin', moderator: 'Moderator', user: 'Customer' };
    const PAGES = {
        dashboard: ['Dashboard', 'fa-house'],
        bookings: ['Bookings', 'fa-car-side'],
        orders: ['Orders', 'fa-box'],
        products: ['Parts', 'fa-gears'],
        categories: ['Categories', 'fa-tags'],
        subcategories: ['Sub Categories', 'fa-sitemap'],
        services: ['Services', 'fa-wrench'],
        gallery: ['Gallery', 'fa-images'],
        users: ['Users', 'fa-users'],
    };

    let user;
    let pages;
    const view = {
        day: DB.getTodayISO(),
        bookings: 'board',
        stage: null,
        orderStatus: 'All',
        category: 'All',
        subCategory: 'All',
        subCatPageFilter: 'All',
        search: { bookings: '', orders: '', products: '', categories: '', subcategories: '', users: '' },
    };

    /* ---- Helpers ------------------------------------------------------------ */
    function toast(message, type) {
        window.ModZoneUI.showToast(message, type);
        // An open dialog covers the page, so errors have to be shown inside it.
        const dialog = [...document.querySelectorAll('dialog[open]')].pop();
        if (dialog && type === 'error') dialog.append(document.querySelector('.toast-notification'));
    }

    const stageCss = (status) => `stage-${STAGES.find((s) => s.key === status)?.css || 'cancelled'}`;
    const plate = (number) => `<span class="plate">${esc(number)}</span>`;
    const isLow = (p) => Number(p.stock_qty) <= LOW_STOCK_LIMIT;
    const byId = (list, id) => list.find((x) => Number(x.id) === Number(id));

    function matches(page, ...values) {
        const query = view.search[page].trim().toLowerCase();
        return !query || values.join(' ').toLowerCase().includes(query);
    }

    function parseDate(iso) {
        const [y, m, d] = String(iso || '').slice(0, 10).split('-').map(Number);
        return new Date(y, m - 1, d);
    }

    function formatDate(iso, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
        return iso ? parseDate(iso).toLocaleDateString('en-GB', options) : '';
    }

    function addDays(iso, days) {
        const d = parseDate(iso);
        d.setDate(d.getDate() + days);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function options(values, selected) {
        return values.map(([value, label]) =>
            `<option value="${esc(value)}" ${value === selected ? 'selected' : ''}>${esc(label)}</option>`).join('');
    }

    function filterButton(action, value, label, count, pressed, css = '') {
        return `<button type="button" class="filter" data-action="${action}" data-value="${esc(value)}" aria-pressed="${pressed}">
            <span class="${css}">${esc(label)}</span><span>${count}</span>
        </button>`;
    }

    function rows(id, items, template, columns, emptyText) {
        $(id).innerHTML = items.length
            ? items.map(template).join('')
            : `<tr><td class="empty" colspan="${columns}">${esc(emptyText)}</td></tr>`;
    }

    function confirmAction(title, text, button) {
        const modal = $('confirmModal');
        $('confirmTitle').textContent = title;
        $('confirmText').textContent = text;
        $('confirmYes').textContent = button;
        modal.returnValue = 'no';
        modal.showModal();
        return new Promise((resolve) => {
            modal.addEventListener('close', () => resolve(modal.returnValue === 'yes'), { once: true });
        });
    }

    /** Send a change, reload the data, then report what happened. */
    async function save(action, payload, success) {
        const res = await DB.apiPost(action, payload);
        await DB.bootstrap();
        if (!DB.getState().permissions.length) {
            window.location.reload(); // Signed out, or no longer staff.
            return false;
        }
        render();
        toast(res.ok ? success : errorText(res), res.ok ? 'success' : 'error');
        return Boolean(res.ok);
    }

    function errorText(res) {
        const message = res.message || '';
        if (/foreign key/i.test(message)) {
            return 'This is used in past orders, so it can’t be deleted. Set its stock to 0 instead.';
        }
        return message || 'That didn’t save. Check your connection and try again.';
    }

    /* ---- Navigation --------------------------------------------------------- */
    function renderNav() {
        const state = DB.getState();
        const counts = {
            bookings: state.bookings.filter((b) => b.status === 'Pending').length,
            orders: state.orders.filter((o) => o.order_status === 'Pending').length,
        };
        const current = currentPage();
        const count = (page) => (counts[page]
            ? `<span class="count">${counts[page]}<span class="sr-only"> pending</span></span>` : '');
        const link = (page, css) => `
            <a href="#${page}" class="${css}" title="${PAGES[page][0]}" ${page === current ? 'aria-current="page"' : ''}>
                <i class="fa-solid ${PAGES[page][1]}" aria-hidden="true"></i><span>${PAGES[page][0]}</span>${count(page)}
            </a>`;

        const inBar = pages.slice(0, 4);
        const inMore = pages.slice(4);
        $('sideNav').innerHTML = pages.map((p) => link(p, 'side-link')).join('');
        $('moreNav').innerHTML = inMore.map((p) => link(p, 'side-link')).join('');
        $('tabBar').innerHTML = inBar.map((p) => link(p, '')).join('') + `
            <button type="button" data-action="more" ${inMore.includes(current) ? 'aria-current="page"' : ''}>
                <i class="fa-solid fa-bars" aria-hidden="true"></i><span>More</span>
            </button>`;
    }

    function currentPage() {
        const hash = window.location.hash.slice(1);
        return pages.includes(hash) ? hash : pages[0];
    }

    function showPage() {
        const page = currentPage();
        document.querySelectorAll('[data-panel]').forEach((el) => { el.hidden = el.dataset.panel !== page; });
        document.querySelectorAll('dialog[open]').forEach((d) => d.close());
        document.title = `${PAGES[page][0]} | MOD Zone Admin`;
        renderNav();
        window.scrollTo(0, 0);
    }

    /* ---- Dashboard ---------------------------------------------------------- */
    function renderDashboard(state) {
        const pendingJobs = state.bookings.filter((b) => b.status === 'Pending').length;
        const pendingOrders = state.orders.filter((o) => o.order_status === 'Pending').length;
        const ready = state.bookings.filter((b) => b.status === 'Ready for Pickup').length;
        const low = state.products.filter(isLow).sort((a, b) => a.stock_qty - b.stock_qty);

        const plural = (n, one, many) => (n === 1 ? one : many);
        const todo = [
            ['bookings', pendingJobs, plural(pendingJobs, 'booking to approve', 'bookings to approve'), 'data-action="show-stage" data-value="Pending"'],
            ['orders', pendingOrders, plural(pendingOrders, 'order to process', 'orders to process'), 'data-action="show-orders" data-value="Pending"'],
            ['bookings', ready, plural(ready, 'car ready for pickup', 'cars ready for pickup'), 'data-action="show-stage" data-value="Ready for Pickup"'],
            ['products', low.length, plural(low.length, 'part running low', 'parts running low'), 'data-action="show-low-stock"'],
        ].filter(([page, n]) => n > 0 && DB.can(page));
        $('attention').innerHTML = todo.length
            ? todo.map(([, n, label, attrs]) => `
                <button type="button" ${attrs}><b>${n}</b><strong>${label}</strong><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>`).join('')
            : '<p class="attention-clear"><i class="fa-solid fa-circle-check" aria-hidden="true"></i><strong>All caught up. Nothing is waiting for you.</strong></p>';

        renderSchedule(state);

        const counts = STAGES.map((s) => ({ ...s, n: state.bookings.filter((b) => b.status === s.key).length }));
        const total = counts.reduce((sum, s) => sum + s.n, 0);
        $('pipeline').innerHTML = (total
            ? `<div class="pipe" aria-hidden="true">${counts.filter((s) => s.n).map((s) =>
                `<span class="stage-${s.css}" style="flex:${s.n}"></span>`).join('')}</div>` : '')
            + `<div class="pipe-key">${counts.map((s) => `
                <button type="button" data-action="show-stage" data-value="${esc(s.key)}">
                    <span class="stage-name stage-${s.css}">${esc(s.key)}</span><strong>${s.n}</strong>
                </button>`).join('')}</div>`;

        const sales = state.orders.filter((o) => o.order_status !== 'Cancelled');
        const sum = (list) => DB.formatLKR(list.reduce((t, o) => t + Number(o.total_amount || 0), 0));
        const month = DB.getTodayISO().slice(0, 7);
        $('sales').innerHTML = `
            <div><dt>This month</dt><dd>${sum(sales.filter((o) => String(o.created_at).startsWith(month)))}</dd></div>
            <div><dt>All time</dt><dd>${sum(sales)}</dd></div>`;

        $('lowStock').innerHTML = low.length
            ? low.slice(0, 4).map((p) => `
                <li><img src="${esc(p.image_url)}" alt=""><span>${esc(p.name)}</span><b>${Number(p.stock_qty)} left</b></li>`).join('')
            : '<li class="quiet">All parts are well stocked.</li>';
    }

    function renderSchedule(state) {
        const today = DB.getTodayISO();
        const active = state.bookings.filter((b) => b.status !== 'Cancelled');
        const onDay = (iso) => active.filter((b) => b.booking_date === iso);

        $('dayStrip').innerHTML = Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((iso) => {
            const n = onDay(iso).length;
            return `<button type="button" class="day" data-action="day" data-value="${iso}" aria-pressed="${iso === view.day}"
                aria-label="${esc(formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long' }))}, ${n} booked">
                ${iso === today ? 'Today' : esc(formatDate(iso, { weekday: 'short' }))}<b>${parseDate(iso).getDate()}</b>${n || '&ndash;'}
            </button>`;
        }).join('');

        const jobs = onDay(view.day);
        const slots = [...new Set([...state.timeSlots, ...jobs.map((b) => b.time_slot)])];
        const free = slots.filter((slot) => !jobs.some((b) => b.time_slot === slot)).length;
        $('scheduleSummary').textContent = `${jobs.length} booked, ${free} free`;
        $('schedule').innerHTML = slots.map((slot) => {
            const inSlot = jobs.filter((b) => b.time_slot === slot);
            return `<li class="slot"><time>${esc(slot)}</time>${inSlot.length ? `<div class="slot-jobs">${inSlot.map((b) => `
                <button type="button" class="slot-job ${stageCss(b.status)}" data-action="open-booking" data-id="${b.id}">
                    <span><strong>${esc(b.vehicle_model)}</strong><small>${esc(b.service_title || 'Service removed')}</small></span>
                    ${plate(b.vehicle_number)}
                </button>`).join('')}</div>` : '<span class="slot-free">Free</span>'}</li>`;
        }).join('');
    }

    /* ---- Bookings ----------------------------------------------------------- */
    function renderBookings(state) {
        const slotOrder = (b) => state.timeSlots.indexOf(b.time_slot);
        const found = state.bookings.filter((b) =>
            matches('bookings', b.job_code, b.vehicle_number, b.vehicle_model, b.customer_name, b.service_title));
        const inStage = (key) => found.filter((b) => b.status === key)
            .sort((a, b) => a.booking_date.localeCompare(b.booking_date) || slotOrder(a) - slotOrder(b));

        const isBoard = view.bookings === 'board';
        $('boardView').hidden = !isBoard;
        $('bookingListView').hidden = isBoard;
        document.querySelectorAll('[data-action="booking-view"]').forEach((btn) => {
            btn.setAttribute('aria-pressed', String(btn.dataset.view === view.bookings));
        });

        // Phones show one stage at a time: start with the first that has jobs.
        const stage = view.stage || (STAGES.find((s) => inStage(s.key).length) || STAGES[0]).key;
        $('stageTabs').innerHTML = STAGES.map((s) =>
            filterButton('stage', s.key, s.key, inStage(s.key).length, s.key === stage, `stage-name stage-${s.css}`)).join('');

        const canDrag = window.matchMedia('(pointer: fine)').matches;
        $('board').innerHTML = STAGES.map((s) => {
            const jobs = inStage(s.key);
            return `
            <section class="lane stage-${s.css} ${s.key === stage ? 'current' : ''}" data-stage="${esc(s.key)}" aria-label="${esc(s.key)}">
                <div class="lane-head"><h2>${esc(s.key)}</h2><span class="quiet">${jobs.length}</span></div>
                ${jobs.map((b) => `
                <article class="job" data-id="${b.id}" ${canDrag ? 'draggable="true"' : ''}>
                    <button type="button" class="job-open" data-action="open-booking" data-id="${b.id}">
                        ${plate(b.vehicle_number)}
                        <strong>${esc(b.vehicle_model)}</strong>
                        <small>${esc(b.service_title || 'Service removed')}</small>
                        <small>${esc(formatDate(b.booking_date))}, ${esc(b.time_slot)}</small>
                    </button>
                    ${s.next.length ? `<div class="job-next">${s.next.map(([label, status]) => `
                        <button type="button" data-action="move-booking" data-id="${b.id}" data-value="${esc(status)}">${label}</button>`).join('')}</div>` : ''}
                </article>`).join('') || `<p class="lane-empty">${view.search.bookings ? 'No matches' : 'No cars here'}</p>`}
            </section>`;
        }).join('');

        rows('bookingRows', found, (b) => `
            <tr>
                <td>${plate(b.vehicle_number)} <strong>${esc(b.vehicle_model)}</strong><small>${esc(b.job_code)}</small></td>
                <td data-label="Customer">${esc(b.customer_name || 'Guest')}</td>
                <td data-label="Service">${esc(b.service_title || 'Service removed')}</td>
                <td data-label="Date"><span>${esc(formatDate(b.booking_date))}<small>${esc(b.time_slot)}</small></span></td>
                <td data-label="Stage">${bookingSelect(b)}</td>
                <td class="row-actions"><button type="button" class="button" data-action="open-booking" data-id="${b.id}">Details</button></td>
            </tr>`, 6, view.search.bookings ? 'No bookings match your search.' : 'No bookings yet.');
    }

    function bookingSelect(b) {
        return `<span class="status-select ${stageCss(b.status)}"><select data-change="booking-status" data-id="${b.id}" aria-label="Stage for ${esc(b.job_code)}">
            ${options(BOOKING_STATUSES.map((s) => [s, s]), b.status)}</select></span>`;
    }

    async function moveBooking(id, status) {
        const booking = byId(DB.getState().bookings, id);
        if (!booking || booking.status === status) return;
        await save('admin_booking_status', { id: Number(id), status }, `${booking.vehicle_number} moved to ${status}.`);
    }

    function openBooking(id) {
        const b = byId(DB.getState().bookings, id);
        if (!b) return;
        const phone = b.guest_phone;
        $('bookingDrawerTitle').textContent = b.job_code;
        $('bookingDetail').innerHTML = `
            ${plate(b.vehicle_number)}
            <dl class="details">
                <dt>Vehicle</dt><dd>${esc(b.vehicle_model)} (${esc(b.vehicle_type)})</dd>
                <dt>Customer</dt><dd>${esc(b.customer_name || 'Guest')}</dd>
                ${phone ? `<dt>Phone</dt><dd><a href="tel:${esc(phone.replace(/[^\d+]/g, ''))}">${esc(phone)}</a></dd>` : ''}
                <dt>Service</dt><dd>${esc(b.service_title || 'Service removed')}</dd>
                <dt>Booked for</dt><dd>${esc(formatDate(b.booking_date, { weekday: 'long', day: 'numeric', month: 'long' }))}, ${esc(b.time_slot)}</dd>
                <dt>Notes</dt><dd>${esc(b.notes || 'None')}</dd>
                <dt>Stage</dt><dd>${bookingSelect(b)}</dd>
            </dl>
            <div class="detail-actions">
                <a class="button" href="tracker.html?q=${encodeURIComponent(b.job_code)}" target="_blank" rel="noopener">See customer view</a>
                ${DB.can('bookings.delete') ? `<button type="button" class="button button-danger" data-action="delete-booking" data-id="${b.id}">Delete booking</button>` : ''}
            </div>`;
        if (!$('bookingDrawer').open) $('bookingDrawer').showModal();
    }

    function initDragging() {
        const board = $('board');
        let draggedId = null;
        const clear = () => board.querySelectorAll('.drop-target').forEach((l) => l.classList.remove('drop-target'));

        board.addEventListener('dragstart', (e) => {
            const job = e.target.closest('.job');
            if (!job) return;
            draggedId = job.dataset.id;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', draggedId);
            job.classList.add('dragging');
        });
        board.addEventListener('dragover', (e) => {
            const lane = e.target.closest('.lane');
            if (!draggedId || !lane) return;
            e.preventDefault();
            if (!lane.classList.contains('drop-target')) {
                clear();
                lane.classList.add('drop-target');
            }
        });
        board.addEventListener('drop', (e) => {
            const lane = e.target.closest('.lane');
            if (!draggedId || !lane) return;
            e.preventDefault();
            moveBooking(draggedId, lane.dataset.stage);
        });
        board.addEventListener('dragend', () => {
            draggedId = null;
            clear();
            board.querySelector('.dragging')?.classList.remove('dragging');
        });
    }

    /* ---- Orders ------------------------------------------------------------- */
    function renderOrders(state) {
        const found = state.orders.filter((o) =>
            matches('orders', o.order_code, o.customer_name, o.customer_phone, ...(o.items || []).map((i) => i.product_name)));
        const inStatus = (status) => found.filter((o) => status === 'All' || o.order_status === status);

        $('orderFilters').innerHTML = ['All', ...Object.keys(ORDER_STATUSES)].map((s) =>
            filterButton('order-filter', s, s, inStatus(s).length, s === view.orderStatus)).join('');

        rows('orderRows', inStatus(view.orderStatus), (o) => `
            <tr>
                <td><strong>${esc(o.order_code)}</strong><small>${esc(formatDate(o.created_at))}</small></td>
                <td data-label="Customer"><span>${esc(o.customer_name)}<small>${esc(o.customer_phone)}</small></span></td>
                <td data-label="Parts"><span>${(o.items || []).map((i) => `${esc(i.product_name)} &times; ${Number(i.quantity)}`).join('<br>')}</span></td>
                <td data-label="Payment"><span>${o.payment_method === 'BANK_TRANSFER' ? 'Bank transfer' : 'Cash on delivery'}
                    ${o.slip_image ? `<br><button type="button" class="link-button" data-action="view-slip" data-id="${o.id}">Check slip</button>` : ''}</span></td>
                <td class="num" data-label="Total"><strong>${DB.formatLKR(o.total_amount)}</strong></td>
                <td data-label="Status"><span class="status-select stage-${ORDER_STATUSES[o.order_status]}"><select data-change="order-status" data-id="${o.id}" aria-label="Status for ${esc(o.order_code)}">
                    ${options(Object.keys(ORDER_STATUSES).map((s) => [s, s]), o.order_status)}</select></span></td>
            </tr>`, 6, state.orders.length ? 'No orders match.' : 'No orders yet.');
    }

    function setOrderStatus(id, status) {
        const order = byId(DB.getState().orders, id);
        return save('admin_order_status', { id: Number(id), order_status: status }, `${order.order_code} is now ${status}.`);
    }

    function openSlip(id) {
        const o = byId(DB.getState().orders, id);
        $('slipTitle').textContent = `${o.order_code}, ${DB.formatLKR(o.total_amount)}`;
        $('slipImage').src = o.slip_image;
        $('slipFoot').innerHTML = `<button type="button" class="button" data-close>Close</button>
            ${o.order_status === 'Pending' ? `<button type="button" class="button button-primary" data-action="verify-slip" data-id="${o.id}">Mark slip verified</button>` : ''}`;
        $('slipModal').showModal();
    }

    /* ---- Parts, services, gallery, users ------------------------------------- */
    function rowButtons(kind, id, name) {
        return `<td class="row-actions">
            <button type="button" class="button" data-action="edit-${kind}" data-id="${id}">Edit</button>
            <button type="button" class="icon-button" data-action="delete-${kind}" data-id="${id}" aria-label="Delete ${esc(name)}"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
        </td>`;
    }

    function renderProducts(state) {
        const catNameOf = (p) => p.category_name || p.category || 'Other';
        const subNameOf = (p) => p.sub_category_name || '';
        const found = state.products.filter((p) => matches('products', p.name, catNameOf(p), subNameOf(p)));
        const inCatFilter = (f) => found.filter((p) => f === 'All' || (f === 'Low stock' ? isLow(p) : catNameOf(p) === f));

        const categoryNames = state.categories.length
            ? state.categories.map((c) => c.name)
            : [...new Set(state.products.map((p) => catNameOf(p)))];

        if (!['All', 'Low stock', ...categoryNames].includes(view.category)) {
            view.category = 'All';
            view.subCategory = 'All';
        }

        $('productFilters').innerHTML = ['All', 'Low stock', ...categoryNames].map((c) =>
            filterButton('category', c, c, inCatFilter(c).length, c === view.category)).join('');

        const selectedCat = state.categories.find((c) => c.name === view.category);
        const catSubs = selectedCat
            ? state.subCategories.filter((sc) => Number(sc.category_id) === Number(selectedCat.id))
            : [];
        const subFiltersEl = $('productSubFilters');

        let finalProducts = inCatFilter(view.category);
        if (selectedCat && catSubs.length) {
            const subNames = catSubs.map((sc) => sc.name);
            if (!['All', ...subNames].includes(view.subCategory)) view.subCategory = 'All';
            const inSubFilter = (sName) => finalProducts.filter((p) => sName === 'All' || subNameOf(p) === sName);

            subFiltersEl.hidden = false;
            subFiltersEl.innerHTML = ['All', ...subNames].map((sName) =>
                filterButton('sub-category', sName, sName === 'All' ? 'All Sub-categories' : sName, inSubFilter(sName).length, sName === view.subCategory)).join('');

            finalProducts = inSubFilter(view.subCategory);
        } else {
            view.subCategory = 'All';
            subFiltersEl.hidden = true;
            subFiltersEl.innerHTML = '';
        }

        rows('productRows', finalProducts, (p) => `
            <tr>
                <td><div class="part"><img src="${esc(p.image_url)}" alt="" loading="lazy"><strong>${esc(p.name)}</strong></div></td>
                <td data-label="Category">${esc(catNameOf(p))}</td>
                <td data-label="Sub-category">${esc(subNameOf(p) || '—')}</td>
                <td class="num" data-label="Price">${DB.formatLKR(p.price)}</td>
                <td data-label="Stock"><span class="${isLow(p) ? 'stock-low' : ''}">${Number(p.stock_qty) === 0 ? 'Sold out' : `${Number(p.stock_qty)}${isLow(p) ? ' left' : ''}`}</span></td>
                ${rowButtons('product', p.id, p.name)}
            </tr>`, 6, state.products.length ? 'No parts match.' : 'No parts yet. Add your first one.');
    }

    function renderCategories(state) {
        const found = state.categories.filter((c) => matches('categories', c.name, c.description || ''));
        rows('categoryRows', found, (c) => {
            const subCount = state.subCategories.filter((sc) => Number(sc.category_id) === Number(c.id)).length;
            const partCount = state.products.filter((p) => Number(p.category_id) === Number(c.id)).length;
            return `
            <tr>
                <td><strong>${esc(c.name)}</strong></td>
                <td data-label="Description">${esc(c.description || '—')}</td>
                <td data-label="Sub-categories">${subCount}</td>
                <td data-label="Parts">${partCount}</td>
                ${rowButtons('category', c.id, c.name)}
            </tr>`;
        }, 5, state.categories.length ? 'No categories match.' : 'No categories yet. Add your first one.');
    }

    function renderSubCategories(state) {
        const found = state.subCategories.filter((sc) => matches('subcategories', sc.name, sc.category_name, sc.description || ''));
        const catNames = state.categories.map((c) => c.name);
        if (!['All', ...catNames].includes(view.subCatPageFilter)) view.subCatPageFilter = 'All';

        const inFilter = (catName) => found.filter((sc) => catName === 'All' || sc.category_name === catName);
        $('subCategoryFilters').innerHTML = ['All', ...catNames].map((c) =>
            filterButton('sub-page-filter', c, c, inFilter(c).length, c === view.subCatPageFilter)).join('');

        rows('subCategoryRows', inFilter(view.subCatPageFilter), (sc) => {
            const partCount = state.products.filter((p) => Number(p.sub_category_id) === Number(sc.id)).length;
            return `
            <tr>
                <td><strong>${esc(sc.name)}</strong></td>
                <td data-label="Parent Category">${esc(sc.category_name)}</td>
                <td data-label="Description">${esc(sc.description || '—')}</td>
                <td data-label="Parts">${partCount}</td>
                ${rowButtons('subcategory', sc.id, sc.name)}
            </tr>`;
        }, 5, state.subCategories.length ? 'No sub-categories match.' : 'No sub-categories yet. Add your first one.');
    }

    function renderServices(state) {
        rows('serviceRows', state.services, (s) => `
            <tr>
                <td><strong>${esc(s.title)}</strong></td>
                <td data-label="Category">${esc(s.category)}</td>
                <td data-label="Time">${Number(s.duration_hours)} ${Number(s.duration_hours) === 1 ? 'hour' : 'hours'}</td>
                <td class="num" data-label="Base price">${DB.formatLKR(s.base_price)}</td>
                ${rowButtons('service', s.id, s.title)}
            </tr>`, 5, 'No services yet. Add your first one.');
    }

    function renderGallery(state) {
        $('galleryItems').innerHTML = state.gallery.map((g) => `
            <article class="build">
                <div class="build-photos">
                    <figure><img src="${esc(g.before_image)}" alt="" loading="lazy"><figcaption>Before</figcaption></figure>
                    <figure><img src="${esc(g.after_image)}" alt="" loading="lazy"><figcaption>After</figcaption></figure>
                </div>
                <div class="build-info">
                    <div><strong>${esc(g.title)}</strong><span class="quiet">${esc(g.vehicle_name)}</span></div>
                    <button type="button" class="icon-button" data-action="delete-gallery" data-id="${g.id}" aria-label="Delete ${esc(g.title)}"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
                </div>
            </article>`).join('') || '<p class="quiet">No builds yet. Add your first one.</p>';
    }

    function renderUsers(state) {
        const found = state.users.filter((u) => matches('users', u.full_name, u.email, u.phone));
        rows('userRows', found, (u) => {
            const isSelf = Number(u.id) === Number(user.id);
            return `
            <tr>
                <td><strong>${esc(u.full_name)}</strong>${isSelf ? ' <span class="quiet">(you)</span>' : ''}</td>
                <td data-label="Email" class="email">${esc(u.email)}</td>
                <td data-label="Phone">${esc(u.phone)}</td>
                <td data-label="Joined">${esc(formatDate(u.created_at, { day: 'numeric', month: 'short', year: 'numeric' }))}</td>
                <td data-label="Role"><select data-change="user-role" data-id="${u.id}" aria-label="Role for ${esc(u.full_name)}"
                    ${isSelf ? 'disabled title="You can’t change your own role"' : ''}>${options(Object.entries(ROLES), u.role_name)}</select></td>
            </tr>`;
        }, 5, 'No users match your search.');
    }

    /* ---- Forms -------------------------------------------------------------- */
    function openForm(name, title, record) {
        const form = $(`${name}Form`);
        form.reset();
        if (form.elements.id) form.elements.id.value = record?.id || '';
        if (record) {
            Object.entries(record).forEach(([key, value]) => {
                if (key !== 'id' && form.elements[key]) form.elements[key].value = value ?? '';
            });
        }
        $(`${name}DrawerTitle`).textContent = title;
        $(`${name}Drawer`).showModal();
    }

    let uploadedPhoto = null;

    function showPhoto(src) {
        $('productPhoto').hidden = !src;
        if (src) $('productPhoto').src = src;
    }

    function populateSubCategorySelect(categoryId, selectedSubId = '') {
        const subSelect = $('productSubCategorySelect');
        if (!subSelect) return;
        const subs = DB.getState().subCategories.filter((sc) => Number(sc.category_id) === Number(categoryId));
        subSelect.innerHTML = `<option value="">None / General</option>` +
            subs.map((sc) => `<option value="${sc.id}" ${Number(sc.id) === Number(selectedSubId) ? 'selected' : ''}>${esc(sc.name)}</option>`).join('');
    }

    function openProduct(id) {
        const state = DB.getState();
        if (!state.categories.length) {
            toast('Please create at least one category first.', 'error');
            return;
        }
        const product = id ? byId(state.products, id) : null;
        uploadedPhoto = null;
        openForm('product', product ? 'Edit part' : 'Add part', product);

        const catSelect = $('productCategorySelect');
        catSelect.innerHTML = state.categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');

        let initialCatId = product?.category_id;
        if (!initialCatId) {
            const activeCat = state.categories.find((c) => c.name === view.category);
            initialCatId = activeCat ? activeCat.id : state.categories[0].id;
        }
        catSelect.value = String(initialCatId);
        populateSubCategorySelect(initialCatId, product?.sub_category_id || '');
        showPhoto(product?.image_url);
    }

    function openCategory(id) {
        const cat = id ? byId(DB.getState().categories, id) : null;
        openForm('category', cat ? 'Edit category' : 'Add category', cat);
    }

    function openSubCategory(id) {
        const state = DB.getState();
        if (!state.categories.length) {
            toast('Please create a parent category first.', 'error');
            return;
        }
        const sub = id ? byId(state.subCategories, id) : null;
        openForm('subCategory', sub ? 'Edit sub-category' : 'Add sub-category', sub);

        const parentSelect = $('subCategoryParentSelect');
        parentSelect.innerHTML = state.categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
        if (sub?.category_id) {
            parentSelect.value = String(sub.category_id);
        } else {
            const activeCat = state.categories.find((c) => c.name === view.subCatPageFilter);
            parentSelect.value = String(activeCat ? activeCat.id : state.categories[0].id);
        }
    }

    function readPhoto(e) {
        const file = e.target.files[0];
        uploadedPhoto = null;
        if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > MAX_PHOTO_BYTES) {
            e.target.value = '';
            toast('Choose a JPG, PNG or WebP photo under 5 MB.', 'error');
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            uploadedPhoto = reader.result;
            showPhoto(uploadedPhoto);
        };
        reader.readAsDataURL(file);
    }

    function initForm(name, action, success, adjust = (data) => data) {
        const form = $(`${name}Form`);
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const button = form.querySelector('[type="submit"]');
            const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim()]));
            button.disabled = true;
            const saved = await save(action, adjust(data), success);
            button.disabled = false;
            if (saved) $(`${name}Drawer`).close();
        });
    }

    /* ---- Events ------------------------------------------------------------- */
    function goTo(page) {
        if (currentPage() === page) render();
        window.location.hash = page;
    }

    async function remove(action, id, title, text, success) {
        if (await confirmAction(title, text, 'Delete')) return save(action, { id: Number(id) }, success);
        return false;
    }

    const actions = {
        'more': () => $('moreDrawer').showModal(),
        'logout': async () => {
            await DB.apiPost('logout');
            window.location.href = 'index.html';
        },
        'day': ({ value }) => { view.day = value; renderSchedule(DB.getState()); },
        'show-stage': ({ value }) => { view.bookings = 'board'; view.stage = value; render(); goTo('bookings'); },
        'show-orders': ({ value }) => { view.orderStatus = value; render(); goTo('orders'); },
        'show-low-stock': () => { view.category = 'Low stock'; render(); goTo('products'); },
        'booking-view': ({ view: mode }) => { view.bookings = mode; render(); },
        'stage': ({ value }) => { view.stage = value; render(); },
        'order-filter': ({ value }) => { view.orderStatus = value; render(); },
        'category': ({ value }) => { view.category = value; view.subCategory = 'All'; render(); },
        'sub-category': ({ value }) => { view.subCategory = value; render(); },
        'sub-page-filter': ({ value }) => { view.subCatPageFilter = value; render(); },
        'open-booking': ({ id }) => openBooking(id),
        'move-booking': ({ id, value }) => moveBooking(id, value),
        'delete-booking': async ({ id }) => {
            const b = byId(DB.getState().bookings, id);
            if (await remove('admin_delete_booking', id, `Delete ${b.job_code}?`,
                `This removes the booking for ${b.vehicle_number} and its history. To keep a record, set the stage to Cancelled instead.`, `${b.job_code} deleted.`)) {
                $('bookingDrawer').close();
            }
        },
        'view-slip': ({ id }) => openSlip(id),
        'verify-slip': async ({ id }) => { if (await setOrderStatus(id, 'Slip Verified')) $('slipModal').close(); },
        'edit-product': ({ id }) => openProduct(id),
        'delete-product': ({ id }) => remove('admin_delete_product', id, 'Delete this part?',
            `${byId(DB.getState().products, id).name} will be removed from the shop.`, 'Part deleted.'),
        'edit-category': ({ id }) => openCategory(id),
        'delete-category': ({ id }) => {
            const c = byId(DB.getState().categories, id);
            return remove('admin_delete_category', id, `Delete "${c.name}"?`,
                'This also deletes its sub-categories. Existing parts will remain uncategorized.', 'Category deleted.');
        },
        'edit-subcategory': ({ id }) => openSubCategory(id),
        'delete-subcategory': ({ id }) => {
            const sc = byId(DB.getState().subCategories, id);
            return remove('admin_delete_subcategory', id, `Delete "${sc.name}"?`,
                'Existing parts under this sub-category will remain in their parent category.', 'Sub-category deleted.');
        },
        'edit-service': ({ id }) => openForm('service', id ? 'Edit service' : 'Add service', id && byId(DB.getState().services, id)),
        'delete-service': ({ id }) => remove('admin_delete_service', id, 'Delete this service?',
            `Customers can no longer book ${byId(DB.getState().services, id).title}. Existing bookings stay, without a service name.`, 'Service deleted.'),
        'add-gallery': () => openForm('gallery', 'Add build'),
        'delete-gallery': ({ id }) => remove('admin_delete_gallery', id, 'Delete this build?',
            `${byId(DB.getState().gallery, id).title} will be removed from the website.`, 'Build deleted.'),
        'reset-demo': async () => {
            if (!await confirmAction('Reset demo data?',
                'This deletes all bookings, orders and customers, then restores the demo data. You can’t undo it.', 'Delete everything')) return;
            DB.clearCart();
            await save('admin_reset_demo', {}, 'Demo data restored.');
        },
    };

    const changes = {
        'booking-status': async ({ id }, value) => {
            await moveBooking(id, value);
            if ($('bookingDrawer').open) openBooking(id);
        },
        'order-status': ({ id }, value) => setOrderStatus(id, value),
        'user-role': async ({ id }, value) => {
            const person = byId(DB.getState().users, id);
            if (await confirmAction(`Make ${person.full_name} ${value === 'admin' ? 'an admin' : `a ${ROLES[value].toLowerCase()}`}?`,
                'The change takes effect straight away.', 'Change role')) {
                await save('admin_set_user_role', { id: Number(id), role: value }, `${person.full_name} is now ${ROLES[value]}.`);
            } else {
                renderUsers(DB.getState());
            }
        },
    };

    function initEvents() {
        document.addEventListener('click', async (e) => {
            if (e.target.closest('[data-close]') || e.target.matches('dialog')) {
                e.target.closest('dialog').close(); // A click on the backdrop targets the dialog itself.
                return;
            }
            const el = e.target.closest('[data-action]');
            if (!el || el.getAttribute('aria-busy') === 'true') return;
            el.setAttribute('aria-busy', 'true'); // Ignore double clicks while saving.
            try {
                await actions[el.dataset.action](el.dataset);
            } finally {
                el.removeAttribute('aria-busy');
            }
        });
        document.addEventListener('change', (e) => {
            const name = e.target.dataset.change;
            if (name) changes[name](e.target.dataset, e.target.value);
        });
        document.addEventListener('input', (e) => {
            const page = e.target.dataset.search;
            if (!page) return;
            view.search[page] = e.target.value;
            render();
        });
        window.addEventListener('hashchange', showPage);
        $('productFile').addEventListener('change', readPhoto);
        $('productCategorySelect').addEventListener('change', (e) => {
            populateSubCategorySelect(e.target.value, '');
        });

        initForm('product', 'admin_save_product', 'Part saved.', (data) => ({
            ...data,
            id: Number(data.id),
            category_id: Number(data.category_id),
            sub_category_id: data.sub_category_id ? Number(data.sub_category_id) : 0,
            image_url: uploadedPhoto || data.image_url || DEFAULT_PART_PHOTO,
        }));
        initForm('category', 'admin_save_category', 'Category saved.', (data) => ({ ...data, id: Number(data.id) }));
        initForm('subCategory', 'admin_save_subcategory', 'Sub-category saved.', (data) => ({
            ...data,
            id: Number(data.id),
            category_id: Number(data.category_id),
        }));
        initForm('service', 'admin_save_service', 'Service saved.', (data) => ({ ...data, id: Number(data.id) }));
        initForm('gallery', 'admin_save_gallery', 'Build added.');
        initDragging();
    }

    /** Redraw everything, keeping keyboard focus on the same control. */
    function render() {
        const focused = document.activeElement?.dataset || {};
        const state = DB.getState();
        renderNav();
        renderDashboard(state);
        renderBookings(state);
        renderOrders(state);
        renderProducts(state);
        renderCategories(state);
        renderSubCategories(state);
        renderServices(state);
        renderGallery(state);
        renderUsers(state);

        const name = focused.action ? 'action' : focused.change ? 'change' : null;
        if (name && !document.activeElement?.dataset[name]) {
            const same = [...document.querySelectorAll(`[data-${name}="${focused[name]}"]`)]
                .filter((el) => el.dataset.id === focused.id && el.offsetParent);
            // A moved job has different buttons, so fall back to its first one.
            (same.find((el) => el.dataset.value === focused.value) || (focused.id && same[0]))
                ?.focus({ preventScroll: true });
        }
    }

    function init() {
        user = DB.getCurrentUser();
        pages = Object.keys(PAGES).filter((page) => DB.can(page));
        $('adminLoading').hidden = true;
        if (!user || !pages.length) {
            $('adminGuard').hidden = false;
            return;
        }
        document.querySelectorAll('[data-permission]').forEach((el) => { el.hidden = !DB.can(el.dataset.permission); });
        $('adminUserName').textContent = user.name;
        $('adminUserRole').textContent = ROLES[user.role];
        $('greeting').textContent = `Hello, ${user.name}`;
        $('todayLabel').textContent = formatDate(DB.getTodayISO(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

        initEvents();
        render();
        showPage();
        $('adminMain').hidden = false;
    }

    window.ModZoneAdmin = { init };
})(window, document);
