// Admin panel: dashboard, products (CRUD), orders (status changes), messages, site settings.
// Tabs live in the URL (#/admin?tab=products&edit=12) so every screen can be linked to and reloaded.
import { t } from '../i18n/index.js';
import { api, session } from '../api.js';
import { esc, icon, qs, qsa, safeUrl } from '../utils/dom.js';
import { formatSom, formatDate } from '../utils/format.js';
import { toast } from '../components/toast.js';
import { statusPill } from './account.js';
import { regionName } from '../i18n/regions.js';

const TABS = [
    { id: 'dashboard', label: 'admin.dashboard', icon: 'chart' },
    { id: 'products', label: 'admin.products', icon: 'box' },
    { id: 'orders', label: 'admin.orders', icon: 'bag' },
    { id: 'messages', label: 'admin.messages', icon: 'mail' },
    { id: 'settings', label: 'admin.settings', icon: 'cog' }
];
const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
// Same rules as the server: an order only moves forward, and can be cancelled until it ships.
const NEXT = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['shipped', 'cancelled'],
    shipped: ['delivered'],
    delivered: [],
    cancelled: []
};
const CATEGORIES = [
    { slug: 'skincare', name: () => t('shop.sec.skincare') },
    { slug: 'vitamins', name: () => t('shop.sec.vitamins') },
    { slug: 'makeup', name: () => t('shop.sec.makeup') }
];
const PAGE_SIZE = 20;
// English texts of a product: [field, label key, textarea rows (0 = one line), max length]
const EN_FIELDS = [
    ['volume', 'admin.volume', 0, 60],
    ['shelf_life', 'admin.shelfLife', 0, 200],
    ['description', 'admin.description', 3, 5000],
    ['benefits', 'admin.benefits', 3, 3000],
    ['usage_instructions', 'admin.usage', 3, 3000],
    ['storage_conditions', 'admin.storage', 2, 3000]
];

const go = (params) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null));
    window.location.hash = `#/admin?${q}`;
};

export async function renderAdmin(main, query, isCurrent) {
    if (!session.token) { window.location.hash = '#/login?next=%2Fadmin'; return; }
    if (!session.isAdmin) {
        main.innerHTML = `<div class="container-xl"><div class="panel empty-state my-5">${icon('lock')}
            <p>${t('admin.denied')}</p><a class="btn-dia btn-dia--primary" href="#/">${t('nav.home')}</a></div></div>`;
        return;
    }
    const tab = TABS.some((x) => x.id === query.tab) ? query.tab : 'dashboard';
    document.title = `${t(TABS.find((x) => x.id === tab).label)} — Admin — Dia.Beauty`;

    main.innerHTML = `
        <div class="container-xl">
            <header class="page-head page-head--admin">
                <h1>${t(TABS.find((x) => x.id === tab).label)}</h1>
                <span class="admin-badge">${t('admin.title')}</span>
                ${tab === 'products' && !query.edit && !query.new ? `<a class="btn-dia btn-dia--primary ms-auto" href="#/admin?tab=products&new=1">+ ${t('admin.newProduct')}</a>` : ''}
            </header>
            <div class="account admin">
                <aside class="account__side">
                    <nav aria-label="${t('admin.title')}">
                        <ul class="account__nav">
                            ${TABS.map((x) => `<li><a href="#/admin?tab=${x.id}" ${x.id === tab ? 'aria-current="page"' : ''}>${icon(x.icon)}${t(x.label)}
                                ${x.id === 'messages' ? '<span class="nav-count" id="unread-count" hidden></span>' : ''}</a></li>`).join('')}
                            <li class="account__nav-sep"><a href="#/">${icon('arrow')}${t('admin.toSite')}</a></li>
                            <li><button type="button" id="logout">${icon('logout')}${t('account.logout')}</button></li>
                        </ul>
                    </nav>
                </aside>
                <div class="admin__main" id="admin-main"><p class="page-loading">${t('common.loading')}</p></div>
            </div>
        </div>`;

    qs('#logout', main).addEventListener('click', () => {
        session.clear();
        toast(t('auth.loggedOut'));
        window.location.hash = '#/';
    });
    refreshUnread(main);

    const area = qs('#admin-main', main);
    try {
        if (tab === 'dashboard') await dashboardTab(area, isCurrent);
        if (tab === 'products') {
            if (query.edit || query.new) await productForm(area, query, isCurrent);
            else await productsTab(area, query, isCurrent);
        }
        if (tab === 'orders') await ordersTab(area, query, isCurrent);
        if (tab === 'messages') await messagesTab(area, isCurrent, main);
        if (tab === 'settings') await settingsTab(area, isCurrent);
    } catch (error) {
        if (isCurrent()) area.innerHTML = `<p class="page-empty">${esc(error.message)}</p>`;
    }
}

async function refreshUnread(root) {
    try {
        const { data } = await api.admin.messages();
        const n = data.filter((m) => !m.is_read).length;
        const el = qs('#unread-count', root);
        if (el) { el.textContent = String(n); el.hidden = n === 0; }
    } catch { /* the badge is optional */ }
}

/* ---------- Dashboard ---------- */
async function dashboardTab(area, isCurrent) {
    const [{ data: s }, { data: latest }] = await Promise.all([api.admin.stats(), api.admin.orders({ limit: 5 })]);
    if (!isCurrent()) return;
    const totalOrders = Object.values(s.orders_by_status).reduce((a, b) => a + b, 0) || 1;
    area.innerHTML = `
        <div class="stat-grid">
            ${[
                ['admin.revenue', formatSom(s.total_revenue)],
                ['admin.ordersCount', s.total_orders],
                ['admin.activeProducts', s.active_products],
                ['admin.customers', s.total_customers]
            ].map(([k, v]) => `<div class="stat"><span class="stat__label">${t(k)}</span><strong class="stat__value">${v}</strong></div>`).join('')}
        </div>
        <div class="admin-cols">
            <section class="panel">
                <h2>${t('admin.byStatus')}</h2>
                <ul class="status-bars">
                    ${STATUSES.map((st) => `<li>
                        <a href="#/admin?tab=orders&status=${st}">${statusPill(st)}</a>
                        <span class="status-bars__track"><span class="status-bars__fill status-bars__fill--${st}" data-w="${((s.orders_by_status[st] || 0) / totalOrders) * 100}"></span></span>
                        <strong>${s.orders_by_status[st] || 0}</strong></li>`).join('')}
                </ul>
            </section>
            <section class="panel">
                <h2>${t('admin.topProducts')}</h2>
                ${s.top_products.length ? `<ol class="rank-list rank-list--plain">${s.top_products.map((p) => `
                    <li><a href="#/admin?tab=products&edit=${p.id}">${esc(p.name)}</a>
                        <span class="muted">${t('admin.sold', { n: p.units_sold })}</span></li>`).join('')}</ol>`
                    : `<p class="muted small-text">${t('admin.noSales')}</p>`}
            </section>
        </div>
        <div class="admin-cols">
            <section class="panel">
                <h2>${t('admin.latestOrders')}</h2>
                ${latest.length ? latest.map((o) => `
                    <a class="order-row order-row--link" href="#/admin?tab=orders&open=${o.id}">
                        <strong>#${o.id}</strong>
                        <span><span class="d-block">${esc(o.customer_name)}</span><small class="muted">${formatDate(o.created_at)}</small></span>
                        <span class="order-row__end">${statusPill(o.status)}<strong>${formatSom(o.total_amount)}</strong></span>
                    </a>`).join('') : `<p class="muted small-text">${t('admin.noOrders')}</p>`}
            </section>
            <section class="panel">
                <h2>${t('admin.lowStock', { n: s.low_stock_threshold })}</h2>
                ${s.low_stock.length ? `<ul class="rank-list rank-list--plain">${s.low_stock.map((p) => `
                    <li><a href="#/admin?tab=products&edit=${p.id}">${esc(p.name)}</a>
                        <span class="stock-tag ${p.stock_quantity === 0 ? 'stock-tag--out' : ''}">${t('admin.left', { n: p.stock_quantity })}</span></li>`).join('')}</ul>`
                    : `<p class="muted small-text">${t('admin.stockOk')}</p>`}
            </section>
        </div>`;
    // widths are set through the CSSOM: inline style attributes are blocked by the CSP
    qsa('[data-w]', area).forEach((el) => { el.style.width = `${Math.max(Number(el.dataset.w), 0)}%`; });
}

/* ---------- Products ---------- */
async function productsTab(area, query, isCurrent) {
    const page = Math.max(1, Number(query.page) || 1);
    const params = {
        page, limit: PAGE_SIZE, sort: query.sort || 'newest',
        search: query.q || undefined, category: query.cat || undefined
    };
    const { data, pagination } = await api.admin.products(params);
    if (!isCurrent()) return;

    area.innerHTML = `
        <div class="panel">
            <form class="admin-toolbar" id="prod-filter" role="search">
                <input class="input" name="q" type="search" value="${esc(query.q || '')}" placeholder="${t('admin.searchProducts')}" aria-label="${t('admin.searchProducts')}">
                <select class="input" name="cat" aria-label="${t('admin.category')}">
                    <option value="">${t('admin.allCategories')}</option>
                    ${CATEGORIES.map((c) => `<option value="${c.slug}" ${c.slug === query.cat ? 'selected' : ''}>${c.name()}</option>`).join('')}
                </select>
                <select class="input" name="sort" aria-label="${t('shop.sort')}">
                    ${[['newest', 'admin.sortNewest'], ['name', 'admin.sortName'], ['price_asc', 'admin.sortCheap'], ['price_desc', 'admin.sortExpensive']]
                        .map(([v, k]) => `<option value="${v}" ${v === params.sort ? 'selected' : ''}>${t(k)}</option>`).join('')}
                </select>
                <button class="btn-dia" type="submit">${icon('search')}${t('nav.search')}</button>
            </form>
            <p class="small-text muted mb-2">${t('admin.found', { n: pagination.total })}</p>
            ${data.length ? `
            <div class="table-wrap">
                <table class="admin-table">
                    <thead><tr>
                        <th scope="col"><span class="visually-hidden">${t('admin.image')}</span></th>
                        <th scope="col">${t('admin.product')}</th>
                        <th scope="col">${t('admin.category')}</th>
                        <th scope="col" class="text-end">${t('admin.price')}</th>
                        <th scope="col" class="text-end">${t('admin.stock')}</th>
                        <th scope="col">${t('admin.labels')}</th>
                        <th scope="col"><span class="visually-hidden">${t('admin.actions')}</span></th>
                    </tr></thead>
                    <tbody>${data.map(productRow).join('')}</tbody>
                </table>
            </div>` : `<p class="page-empty">${t('admin.noProducts')}</p>`}
            ${pager(pagination, (p) => `#/admin?${new URLSearchParams({ tab: 'products', ...(query.q ? { q: query.q } : {}), ...(query.cat ? { cat: query.cat } : {}), ...(query.sort ? { sort: query.sort } : {}), page: p })}`)}
        </div>`;

    const filter = qs('#prod-filter', area);
    filter.addEventListener('submit', (e) => {
        e.preventDefault();
        go({ tab: 'products', q: filter.q.value.trim(), cat: filter.cat.value, sort: filter.sort.value });
    });
    filter.cat.addEventListener('change', () => filter.requestSubmit());
    filter.sort.addEventListener('change', () => filter.requestSubmit());

    area.addEventListener('click', async (e) => {
        const del = e.target.closest('[data-delete]');
        if (!del) return;
        const name = del.dataset.name;
        if (!window.confirm(t('admin.confirmDelete', { name }))) return;
        del.disabled = true;
        try {
            const res = await api.admin.deleteProduct(del.dataset.delete);
            toast(res.archived ? t('admin.archived') : t('admin.deleted'));
            renderAgain();
        } catch (error) { toast(error.message, { type: 'error' }); del.disabled = false; }
    });
}

const productRow = (p) => `
    <tr class="${p.is_active ? '' : 'is-archived'}">
        <td><span class="thumb blend"><img src="${esc(safeUrl(p.image_url) || '/assets/images/og-image.jpg')}" alt="" loading="lazy"></span></td>
        <td><a class="admin-table__name" href="#/admin?tab=products&edit=${p.id}">${esc(p.name)}</a>
            <small class="muted d-block">${esc(p.brand || '')}${p.volume ? `, ${esc(p.volume)}` : ''}</small></td>
        <td>${esc(p.category_name)}</td>
        <td class="text-end text-nowrap">${formatSom(p.price)}
            ${p.compare_at_price ? `<small class="d-block muted text-decoration-line-through">${formatSom(p.compare_at_price)}</small>` : ''}</td>
        <td class="text-end"><span class="stock-tag ${p.stock_quantity === 0 ? 'stock-tag--out' : p.stock_quantity <= 5 ? 'stock-tag--low' : ''}">${p.stock_quantity}</span></td>
        <td><div class="tag-row">
            ${p.is_active ? '' : `<span class="tag tag--muted">${t('admin.archivedTag')}</span>`}
            ${p.is_bestseller ? `<span class="tag">${t('admin.bestseller')}</span>` : ''}
            ${p.is_new ? `<span class="tag">${t('admin.new')}</span>` : ''}
            ${p.compare_at_price ? `<span class="tag tag--sale">${t('admin.sale')}</span>` : ''}
        </div></td>
        <td class="text-end text-nowrap">
            <a class="icon-btn icon-btn--sm" href="#/admin?tab=products&edit=${p.id}" aria-label="${t('admin.edit')}: ${esc(p.name)}">${icon('pen')}</a>
            ${p.is_active ? `<button class="icon-btn icon-btn--sm" type="button" data-delete="${p.id}" data-name="${esc(p.name)}" aria-label="${t('admin.delete')}: ${esc(p.name)}">${icon('trash')}</button>` : ''}
        </td>
    </tr>`;

const pager = (pg, href) => {
    if (!pg || pg.totalPages <= 1) return '';
    const pages = [];
    for (let i = 1; i <= pg.totalPages; i += 1) {
        if (i === 1 || i === pg.totalPages || Math.abs(i - pg.page) <= 1) pages.push(i);
        else if (pages[pages.length - 1] !== '…') pages.push('…');
    }
    return `<nav class="pager" aria-label="${t('admin.pages')}">${pages.map((i) => (i === '…'
        ? '<span class="pager__gap">…</span>'
        : `<a class="pager__link" href="${href(i)}" ${i === pg.page ? 'aria-current="page"' : ''}>${i}</a>`)).join('')}</nav>`;
};

const renderAgain = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

async function productForm(area, query, isCurrent) {
    const isNew = !query.edit;
    const [{ data: tree }, productRes] = await Promise.all([
        api.categories({ tree: true }),
        isNew ? Promise.resolve({ data: {} }) : api.admin.product(query.edit)
    ]);
    if (!isCurrent()) return;
    const p = productRes.data;
    const enText = p.translations?.en || {};
    const cats = tree.flatMap((c) => [c, ...(c.children || [])]);
    document.title = `${isNew ? t('admin.newProduct') : p.name} — Admin — Dia.Beauty`;

    const text = (name, label, opts = {}) => `
        <div class="field ${opts.full ? 'field--full' : ''}"><label for="pf-${name}">${label}${opts.required ? ' *' : ''}</label>
            <input class="input" id="pf-${name}" name="${name}" type="${opts.type || 'text'}" value="${esc(p[name] ?? '')}"
                ${opts.required ? 'required' : ''} ${opts.max ? `maxlength="${opts.max}"` : ''} ${opts.attrs || ''}>
            ${opts.hint ? `<small class="muted">${opts.hint}</small>` : ''}</div>`;
    const area_ = (name, label, rows = 3, max = 3000) => `
        <div class="field field--full"><label for="pf-${name}">${label}</label>
            <textarea class="input" id="pf-${name}" name="${name}" rows="${rows}" maxlength="${max}">${esc(p[name] ?? '')}</textarea></div>`;

    area.innerHTML = `
        <a class="back-link" href="#/admin?tab=products">${icon('arrow')}${t('admin.backToProducts')}</a>
        <form class="product-editor" id="product-form" novalidate>
            <div class="product-editor__main">
                <section class="panel">
                    <h2>${isNew ? t('admin.newProduct') : t('admin.editProduct')}</h2>
                    <p class="small-text muted">${t('admin.uzHint')}</p>
                    <div class="form-grid">
                        ${text('name', t('admin.name'), { required: true, max: 200, full: true })}
                        ${text('brand', t('admin.brand'), { max: 100 })}
                        <div class="field"><label for="pf-category_id">${t('admin.category')} *</label>
                            <select class="input" id="pf-category_id" name="category_id" required>
                                <option value="">${t('admin.pick')}</option>
                                ${cats.map((c) => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                            </select></div>
                        <div class="field"><label for="pf-origin_country">${t('admin.origin')}</label>
                            <select class="input" id="pf-origin_country" name="origin_country">
                                <option value="">—</option>
                                <option value="Korea" ${p.origin_country === 'Korea' ? 'selected' : ''}>${t('admin.korea')}</option>
                                <option value="USA" ${p.origin_country === 'USA' ? 'selected' : ''}>${t('admin.usa')}</option>
                            </select></div>
                        ${text('volume', t('admin.volume'), { max: 60, hint: t('admin.volumeHint') })}
                        ${area_('description', t('admin.description'), 4, 5000)}
                    </div>
                </section>
                <section class="panel">
                    <h2>${t('admin.details')}</h2>
                    <div class="form-grid">
                        ${area_('benefits', t('admin.benefits'))}
                        ${area_('usage_instructions', t('admin.usage'))}
                        ${area_('storage_conditions', t('admin.storage'), 2)}
                        ${text('shelf_life', t('admin.shelfLife'), { max: 200, full: true })}
                    </div>
                </section>
                <section class="panel">
                    <h2>${t('admin.english')}</h2>
                    <p class="small-text muted">${t('admin.englishHint')}</p>
                    <div class="form-grid">
                        ${EN_FIELDS.map(([f, label, rows, max]) => (rows
                            ? `<div class="field field--full"><label for="pf-en-${f}">${t(label)}</label>
                                <textarea class="input" id="pf-en-${f}" name="en_${f}" rows="${rows}" maxlength="${max}">${esc(enText[f] ?? '')}</textarea></div>`
                            : `<div class="field"><label for="pf-en-${f}">${t(label)}</label>
                                <input class="input" id="pf-en-${f}" name="en_${f}" maxlength="${max}" value="${esc(enText[f] ?? '')}"></div>`)).join('')}
                    </div>
                </section>
            </div>
            <div class="product-editor__side">
                <section class="panel">
                    <h2>${t('admin.image')}</h2>
                    <div class="image-preview blend"><img id="pf-preview" alt="" src="${esc(safeUrl(p.image_url) || '')}" ${p.image_url ? '' : 'hidden'}></div>
                    ${text('image_url', t('admin.imageUrl'), { type: 'url', max: 500, full: true, hint: t('admin.imageHint'), attrs: 'inputmode="url"' })}
                </section>
                <section class="panel">
                    <h2>${t('admin.priceStock')}</h2>
                    ${text('price', t('admin.priceSom'), { type: 'number', required: true, attrs: 'min="0" step="1000"' })}
                    ${text('compare_at_price', t('admin.oldPrice'), { type: 'number', attrs: 'min="0" step="1000"', hint: t('admin.oldPriceHint') })}
                    ${text('stock_quantity', t('admin.stock'), { type: 'number', attrs: 'min="0" step="1"' })}
                </section>
                <section class="panel">
                    <h2>${t('admin.visibility')}</h2>
                    <label class="check"><input type="checkbox" name="is_active" ${p.is_active === false ? '' : 'checked'}> ${t('admin.isActive')}</label>
                    <label class="check"><input type="checkbox" name="is_bestseller" ${p.is_bestseller ? 'checked' : ''}> ${t('admin.bestseller')}</label>
                    <label class="check"><input type="checkbox" name="is_new" ${p.is_new ? 'checked' : ''}> ${t('admin.new')}</label>
                </section>
                <div class="form-alert" id="pf-alert" role="alert" hidden></div>
                <button class="btn-dia btn-dia--primary w-100" type="submit">${isNew ? t('admin.create') : t('admin.saveChanges')}</button>
                ${!isNew && p.is_active ? `<a class="btn-dia w-100 mt-2" href="#/product?id=${p.id}" target="_blank" rel="noopener">${icon('eye')}${t('admin.viewOnSite')}</a>` : ''}
            </div>
        </form>`;

    const form = qs('#product-form', area);
    const preview = qs('#pf-preview', area);
    form.image_url.addEventListener('input', () => {
        const url = safeUrl(form.image_url.value.trim());
        preview.hidden = !url;
        if (url) preview.src = url;
    });
    preview.addEventListener('error', () => { preview.hidden = true; });
    form.addEventListener('input', () => { qs('#pf-alert', area).hidden = true; });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const alertBox = qs('#pf-alert', area);
        alertBox.hidden = true;
        const num = (v) => (v === '' ? null : Number(v));
        const price = num(form.price.value);
        const compare = num(form.compare_at_price.value);
        const problems = [];
        if (!form.name.value.trim()) problems.push(t('admin.err.name'));
        if (!form.category_id.value) problems.push(t('admin.err.category'));
        if (price === null || price < 0) problems.push(t('admin.err.price'));
        if (compare !== null && price !== null && compare <= price) problems.push(t('admin.err.compare'));
        const img = form.image_url.value.trim();
        if (img && !safeUrl(img)) problems.push(t('admin.err.image'));
        if (problems.length) {
            alertBox.innerHTML = problems.map(esc).join('<br>');
            alertBox.hidden = false;
            return;
        }
        const body = {
            name: form.name.value.trim(),
            brand: form.brand.value.trim() || null,
            category_id: Number(form.category_id.value),
            origin_country: form.origin_country.value || null,
            volume: form.volume.value.trim() || null,
            description: form.description.value.trim() || null,
            benefits: form.benefits.value.trim() || null,
            usage_instructions: form.usage_instructions.value.trim() || null,
            storage_conditions: form.storage_conditions.value.trim() || null,
            shelf_life: form.shelf_life.value.trim() || null,
            image_url: img || null,
            price,
            compare_at_price: compare,
            stock_quantity: Number(form.stock_quantity.value || 0),
            is_active: form.is_active.checked,
            is_bestseller: form.is_bestseller.checked,
            is_new: form.is_new.checked,
            translations: { en: Object.fromEntries(EN_FIELDS.map(([f]) => [f, form[`en_${f}`].value.trim()])) }
        };
        const btn = form.querySelector('button[type=submit]');
        btn.disabled = true;
        try {
            if (isNew) await api.admin.createProduct(body);
            else await api.admin.updateProduct(p.id, body);
            toast(isNew ? t('admin.created') : t('admin.saved'));
            window.location.hash = '#/admin?tab=products';
        } catch (error) {
            alertBox.textContent = error.errors?.length ? error.errors.map((d) => d.message).join('. ') : error.message;
            alertBox.hidden = false;
            btn.disabled = false;
        }
    });
}

/* ---------- Orders ---------- */
async function ordersTab(area, query, isCurrent) {
    const page = Math.max(1, Number(query.page) || 1);
    const status = STATUSES.includes(query.status) ? query.status : '';
    const { data, pagination } = await api.admin.orders({ page, limit: 10, status: status || undefined });
    if (!isCurrent()) return;

    area.innerHTML = `
        <div class="panel">
            <div class="chip-row" role="group" aria-label="${t('admin.filterStatus')}">
                <a class="chip" href="#/admin?tab=orders" ${status ? '' : 'aria-current="true"'}>${t('admin.all')}</a>
                ${STATUSES.map((s) => `<a class="chip" href="#/admin?tab=orders&status=${s}" ${s === status ? 'aria-current="true"' : ''}>${t(`status.${s}`)}</a>`).join('')}
            </div>
            <p class="small-text muted mb-2">${t('admin.found', { n: pagination.total })}</p>
            ${data.length ? `<div class="orders">${data.map((o) => orderBlock(o, String(o.id) === query.open)).join('')}</div>`
                : `<p class="page-empty">${t('admin.noOrders')}</p>`}
            ${pager(pagination, (p) => `#/admin?${new URLSearchParams({ tab: 'orders', ...(status ? { status } : {}), page: p })}`)}
        </div>`;

    area.addEventListener('submit', async (e) => {
        const form = e.target.closest('[data-status-form]');
        if (!form) return;
        e.preventDefault();
        const next = form.status.value;
        if (!next) return;
        if (next === 'cancelled' && !window.confirm(t('admin.confirmCancel'))) return;
        const btn = form.querySelector('button');
        btn.disabled = true;
        try {
            await api.admin.setOrderStatus(form.dataset.statusForm, next);
            toast(t('admin.statusChanged', { status: t(`status.${next}`) }));
            const url = new URLSearchParams({ tab: 'orders', ...(status ? { status } : {}), ...(page > 1 ? { page } : {}), open: form.dataset.statusForm });
            if (window.location.hash === `#/admin?${url}`) renderAgain();
            else window.location.hash = `#/admin?${url}`;
        } catch (error) { toast(error.message, { type: 'error' }); btn.disabled = false; }
    });
}

const orderBlock = (o, open) => `
    <details class="order" ${open ? 'open' : ''}>
        <summary class="order-row order-row--admin">
            <strong>#${o.id}</strong>
            <span><span class="d-block">${esc(o.customer_name)}</span><small class="muted">${formatDate(o.created_at)}, ${t('common.items', { n: o.items.reduce((n, i) => n + i.quantity, 0) })}</small></span>
            ${statusPill(o.status)}
            <strong>${formatSom(o.total_amount)}</strong>
        </summary>
        <div class="order__body order__body--admin">
            <div>
                <ul class="order__items">
                    ${o.items.map((i) => `<li><span>${esc(i.product_name)} × ${i.quantity}</span><span>${formatSom(i.unit_price * i.quantity)}</span></li>`).join('')}
                </ul>
                <dl class="order-meta">
                    <dt>${t('admin.customer')}</dt><dd>${esc(o.customer_name)} (@${esc(o.customer_username || '')}), ${esc(o.customer_email || '')}</dd>
                    <dt>${t('admin.phone')}</dt><dd><a href="tel:${esc(o.contact_phone)}">${esc(o.contact_phone)}</a></dd>
                    <dt>${t('admin.address')}</dt><dd>${esc([regionName(o.region), o.city, o.shipping_address].filter(Boolean).join(', '))}</dd>
                    ${o.notes ? `<dt>${t('admin.note')}</dt><dd>${esc(o.notes)}</dd>` : ''}
                </dl>
            </div>
            ${NEXT[o.status].length ? `
            <form class="status-form" data-status-form="${o.id}">
                <label for="st-${o.id}">${t('admin.changeStatus')}</label>
                <select class="input" id="st-${o.id}" name="status">
                    ${NEXT[o.status].map((s) => `<option value="${s}">${t(`admin.to.${s}`)}</option>`).join('')}
                </select>
                <button class="btn-dia btn-dia--primary" type="submit">${t('admin.apply')}</button>
                ${o.status === 'pending' || o.status === 'confirmed' ? `<small class="muted">${t('admin.cancelHint')}</small>` : ''}
            </form>` : `<p class="small-text muted">${t('admin.final')}</p>`}
        </div>
    </details>`;

/* ---------- Messages ---------- */
async function messagesTab(area, isCurrent, root) {
    const { data } = await api.admin.messages();
    if (!isCurrent()) return;
    if (!data.length) {
        area.innerHTML = `<div class="panel empty-state">${icon('mail')}<p>${t('admin.noMessages')}</p></div>`;
        return;
    }
    area.innerHTML = `<div class="panel"><ul class="message-list">${data.map((m) => `
        <li class="message ${m.is_read ? '' : 'message--unread'}" data-id="${m.id}">
            <div class="message__head">
                <strong>${esc(m.name)}</strong>
                <span class="muted small-text">${esc(m.contact)}, ${formatDate(m.created_at)}</span>
                ${m.is_read ? '' : `<span class="tag">${t('admin.newMsg')}</span>`}
            </div>
            <p class="message__text">${esc(m.message)}</p>
            <div class="message__actions">
                ${m.is_read ? '' : `<button class="btn-dia btn-dia--sm" type="button" data-read="${m.id}">${icon('check')}${t('admin.markRead')}</button>`}
                <button class="btn-dia btn-dia--sm" type="button" data-remove="${m.id}">${icon('trash')}${t('admin.delete')}</button>
            </div>
        </li>`).join('')}</ul></div>`;

    area.addEventListener('click', async (e) => {
        const read = e.target.closest('[data-read]');
        const remove = e.target.closest('[data-remove]');
        try {
            if (read) {
                await api.admin.markMessageRead(read.dataset.read);
                const li = read.closest('.message');
                li.classList.remove('message--unread');
                li.querySelector('.tag')?.remove();
                read.remove();
            }
            if (remove && window.confirm(t('admin.confirmMsgDelete'))) {
                await api.admin.deleteMessage(remove.dataset.remove);
                remove.closest('.message').remove();
                toast(t('admin.msgDeleted'));
                if (!qs('.message', area)) renderAgain();
            }
            refreshUnread(root);
        } catch (error) { toast(error.message, { type: 'error' }); }
    });
}

/* ---------- Settings ---------- */
const SETTINGS = [
    { group: 'admin.contacts', fields: [
        ['telegram_username', 'admin.s.telegram', '@theeemiy'],
        ['telegram_channel', 'admin.s.channel', '@goods_fromKorea'],
        ['instagram', 'admin.s.instagram', '@korean_american_products'],
        ['phone', 'admin.s.phone', '+998 90 123 45 67'],
        ['email', 'admin.s.email', 'info@dia.beauty'],
        ['address', 'admin.s.address', ''],
        ['working_hours', 'admin.s.hours', '']
    ] },
    { group: 'admin.texts', fields: [
        ['announcement', 'admin.s.announcement', '', 'admin.s.announcementHint'],
        ['delivery_info', 'admin.s.delivery', '', null, true],
        ['return_policy', 'admin.s.returns', '', null, true]
    ] },
    { group: 'admin.textsEn', fields: [
        ['address_en', 'admin.s.address', 'Tashkent, Uzbekistan'],
        ['working_hours_en', 'admin.s.hours', ''],
        ['announcement_en', 'admin.s.announcement', '', 'admin.s.announcementHint'],
        ['delivery_info_en', 'admin.s.delivery', '', null, true],
        ['return_policy_en', 'admin.s.returns', '', null, true]
    ] }
];

async function settingsTab(area, isCurrent) {
    const { data } = await api.settings();
    if (!isCurrent()) return;
    area.innerHTML = `
        <form id="settings-form" novalidate>
            ${SETTINGS.map((g) => `
                <section class="panel mb-4">
                    <h2>${t(g.group)}</h2>
                    <div class="form-grid">
                        ${g.fields.map(([key, label, ph, hint, long]) => `
                            <div class="field ${long || key.startsWith('announcement') ? 'field--full' : ''}">
                                <label for="s-${key}">${t(label)}</label>
                                ${long ? `<textarea class="input" id="s-${key}" name="${key}" rows="3" maxlength="2000">${esc(data[key] || '')}</textarea>`
                                    : `<input class="input" id="s-${key}" name="${key}" value="${esc(data[key] || '')}" placeholder="${esc(ph)}" maxlength="${key.startsWith('announcement') ? 300 : 120}">`}
                                ${hint ? `<small class="muted">${t(hint)}</small>` : ''}
                            </div>`).join('')}
                    </div>
                </section>`).join('')}
            <div class="form-alert" id="s-alert" role="alert" hidden></div>
            <button class="btn-dia btn-dia--primary" type="submit">${t('admin.saveSettings')}</button>
        </form>`;

    const form = qs('#settings-form', area);
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = {};
        SETTINGS.flatMap((g) => g.fields).forEach(([key]) => { body[key] = form[key].value.trim(); });
        const alertBox = qs('#s-alert', area);
        alertBox.hidden = true;
        const CHECKS = {
            telegram_username: /^@?[A-Za-z0-9_]{5,32}$/,
            telegram_channel: /^@?[A-Za-z0-9_]{5,32}$/,
            instagram: /^@?[A-Za-z0-9_.]{1,30}$/,
            phone: /^\+?[\d\s()-]{7,20}$/,
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        };
        const bad = Object.entries(CHECKS).filter(([k, re]) => body[k] && !re.test(body[k]));
        if (bad.length) {
            alertBox.innerHTML = bad.map(([k]) => esc(t(`admin.s.err.${k}`))).join('<br>');
            alertBox.hidden = false;
            form[bad[0][0]].focus();
            return;
        }
        try {
            await api.admin.saveSettings(body);
            toast(t('admin.settingsSaved'));
        } catch (error) {
            alertBox.textContent = error.errors?.map((d) => d.message).join('. ') || error.message;
            alertBox.hidden = false;
        }
    });
}
