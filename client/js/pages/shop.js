// Shop (#/shop). Two views:
//  1. Overview (no filters): three section cards (Skincare, Vitaminlar, Makeup),
//     then one block per section with its brands and a row of products.
//  2. Listing (#/shop?category=skincare&brand=Anua, or a search / filter):
//     section tabs, brand chips, sidebar filters, product grid and pages.
// Filters live in the URL, so a filtered list can be bookmarked or shared.
// Changing a filter uses history.replaceState and reloads only the results.
import { ambientVideo, settleAmbientVideos, drips } from '../components/media.js';
import { t } from '../i18n/index.js';
import { api } from '../api.js';
import { esc, icon, qs, qsa } from '../utils/dom.js';
import { shared } from '../shared.js';
import { renderGrid, bindProductActions } from '../components/productCard.js';

const PAGE_SIZE = 12;
const SORTS = ['popular', 'newest', 'price_asc', 'price_desc', 'name'];

// The three sections of the shop, in display order
const SECTIONS = [
    { slug: 'skincare', title: 'shop.sec.skincare', text: 'shop.sec.skincareText', img: 'cat-skincare' },
    { slug: 'vitamins', title: 'shop.sec.vitamins', text: 'shop.sec.vitaminsText', img: 'cat-vitamins' },
    { slug: 'makeup', title: 'shop.sec.makeup', text: 'shop.sec.makeupText', img: 'cat-makeup' }
];
const sectionOf = (slug) => SECTIONS.find((s) => s.slug === slug);
const countOf = (slug) => shared.tree.find((c) => c.slug === slug)?.product_count ?? '';
const brandsOf = (slug) => shared.brands[slug] || [];
const allBrands = () => [...brandsOf('skincare'), ...brandsOf('vitamins'), ...brandsOf('makeup')]
    .filter((b, i, a) => a.findIndex((x) => x.name === b.name) === i);

const link = (params) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v));
    return `#/shop${q.toString() ? `?${q}` : ''}`;
};

const searchBar = (value = '') => `
    <form class="shop-search" id="shop-search" role="search">
        <div class="search-form">
            ${icon('search', 'icon search-form__icon')}
            <label class="visually-hidden" for="shop-q">${t('shop.searchPlaceholder')}</label>
            <input class="search-form__input" id="shop-q" type="search" maxlength="100" value="${esc(value)}" placeholder="${t('shop.searchPlaceholder')}">
            <button class="btn-dia btn-dia--primary btn-dia--sm" type="submit">${t('search.submit')}</button>
        </div>
    </form>`;

const tabs = (active) => `
    <ul class="chips shop-tabs" aria-label="${t('nav.categories')}">
        <li><a class="chip" href="#/shop" aria-current="${!active}">${t('shop.all')}</a></li>
        ${SECTIONS.map((s) => `<li><a class="chip" href="${link({ category: s.slug })}" aria-current="${active === s.slug}">${t(s.title)}</a></li>`).join('')}
    </ul>`;

const listParams = (query) => ['category', 'brand', 'search', 'min_price', 'max_price', 'in_stock', 'on_sale', 'is_new', 'bestseller', 'sort', 'page']
    .some((k) => query[k]);

export async function renderShop(main, query, isCurrent) {
    if (listParams(query)) return renderListing(main, query, isCurrent);
    return renderOverview(main, isCurrent);
}

/* --------------------------------------------------------- overview */
// A tall picture or film that opens two sections' grids (bento style)
const FEATURES = {
    skincare: { media: 'image', src: 'drip-anua-bottle', w: 720, h: 900, href: { category: 'skincare', brand: 'Anua' } },
    makeup: { media: 'video', src: 'makeup-lipbalm', w: 600, h: 676, href: { category: 'makeup' } }
};
const featureTile = (slug, f) => `
    <a class="feature-tile" href="${link(f.href)}">
        ${f.media === 'video' ? ambientVideo(f.src, { w: f.w, h: f.h }) : `<img src="/assets/images/${f.src}.jpg" alt="" width="${f.w}" height="${f.h}" loading="lazy">`}
        <span class="feature-tile__copy">
            <strong>${t(`feature.${slug}.title`)}</strong>
            <span>${t(`feature.${slug}.text`)}</span>
            <span class="feature-tile__cta">${t('feature.cta')}${icon('arrow')}</span>
        </span>
    </a>`;

async function renderOverview(main, isCurrent) {
    document.title = `${t('shop.title')} — Dia.Beauty`;
    main.innerHTML = `
        <div class="container-xl">
            <div class="shop-hero">
                <div class="shop-hero__copy">
                    <header class="page-head"><h1>${t('shop.title')}</h1><p>${t('shop.subtitle')}</p></header>
                    ${searchBar()}
                </div>
                <div class="shop-hero__media media-glow">${ambientVideo('shop-glow', { w: 540, h: 720 })}</div>
                ${drips(5)}
            </div>

            <ul class="section-cards">
                ${SECTIONS.map((s) => `
                    <li><a class="section-card" href="${link({ category: s.slug })}">
                        <span class="section-card__img"><img src="/assets/images/${s.img}.jpg" alt="" width="256" height="256"></span>
                        <span class="section-card__body">
                            <strong>${t(s.title)}</strong>
                            <span>${t(s.text)}</span>
                            <small>${t('shop.count', { n: countOf(s.slug) })}</small>
                        </span>
                        ${icon('arrow')}
                    </a></li>`).join('')}
            </ul>

            ${SECTIONS.map((s) => `
                <section class="shop-section" aria-labelledby="sec-${s.slug}">
                    <div class="section__head">
                        <div><h2 id="sec-${s.slug}">${t(s.title)}</h2><p>${t(s.text)}</p></div>
                        <a class="btn-dia btn-dia--sm" href="${link({ category: s.slug })}">${t('nav.viewAll')}${icon('arrow')}</a>
                    </div>
                    <ul class="brand-chips" aria-label="${t('nav.brands')}">
                        ${brandsOf(s.slug).map((b) => `<li><a class="brand-chip" href="${link({ category: s.slug, brand: b.name })}">${esc(b.name)}<small>${b.product_count}</small></a></li>`).join('')}
                    </ul>
                    <div class="product-grid${FEATURES[s.slug] ? ' product-grid--feature' : ''}" data-section="${s.slug}"><p class="page-loading">${t('common.loading')}</p></div>
                </section>`).join('')}
        </div>`;

    bindSearch(main, (q) => { window.location.hash = link({ search: q }); });
    settleAmbientVideos(main);

    await Promise.all(SECTIONS.map(async (s) => {
        const grid = qs(`[data-section="${s.slug}"]`, main);
        try {
            const feature = FEATURES[s.slug];
            const { data } = await api.products({ category: s.slug, sort: 'popular', limit: feature ? 6 : 8 });
            if (!isCurrent()) return;
            renderGrid(grid, data);
            if (feature) grid.insertAdjacentHTML('afterbegin', featureTile(s.slug, feature));
            bindProductActions(grid);
            settleAmbientVideos(grid);
        } catch (error) {
            grid.innerHTML = `<p class="page-empty">${esc(error.message)}</p>`;
        }
    }));
}

function bindSearch(main, onSearch) {
    qs('#shop-search', main).addEventListener('submit', (e) => {
        e.preventDefault();
        onSearch(qs('#shop-q', main).value.trim().slice(0, 100));
    });
}

/* ---------------------------------------------------------- listing */
async function renderListing(main, query, isCurrent) {
    const list = (v) => (v ? String(v).split(',').filter(Boolean) : []);
    const state = {
        category: sectionOf(query.category) ? query.category : '',
        search: query.search || '',
        brand: list(query.brand),
        min_price: query.min_price || '',
        max_price: query.max_price || '',
        in_stock: query.in_stock === 'true',
        on_sale: query.on_sale === 'true',
        is_new: query.is_new === 'true',
        bestseller: query.bestseller === 'true',
        sort: SORTS.includes(query.sort) ? query.sort : 'popular',
        page: Math.max(1, Number(query.page) || 1)
    };

    const section = sectionOf(state.category);
    const heading = () => {
        if (state.search) return t('shop.searchTitle', { q: state.search });
        if (section) return t(section.title);
        if (state.bestseller) return t('shop.bestsellersTitle');
        if (state.is_new) return t('home.new');
        if (state.on_sale) return t('home.sale');
        return t('shop.title');
    };
    const sub = section ? t(section.text) : t('shop.subtitle');
    document.title = `${heading()} — Dia.Beauty`;
    const brands = section ? brandsOf(section.slug) : allBrands();

    main.innerHTML = `
        <div class="container-xl">
            <ol class="breadcrumbs">
                <li><a href="#/">${t('nav.home')}</a></li>
                <li><a href="#/shop">${t('nav.shop')}</a></li>
                ${section ? `<li aria-current="page">${t(section.title)}</li>` : ''}
            </ol>
            <header class="page-head"><h1 id="shop-title">${esc(heading())}</h1><p>${sub}</p></header>
            ${searchBar(state.search)}

            <div class="shop-toolbar">
                ${tabs(state.category)}
                <div class="d-flex align-items-center gap-2">
                    <button class="chip filters-toggle" type="button" aria-expanded="false" aria-controls="filters">${icon('filter')}${t('shop.filters')}</button>
                    <label class="sort-select">${t('shop.sort')}
                        <select id="shop-sort">
                            ${SORTS.map((s) => `<option value="${s}" ${s === state.sort ? 'selected' : ''}>${t(`shop.sort.${s}`)}</option>`).join('')}
                        </select>
                    </label>
                </div>
            </div>

            ${brands.length ? `
                <ul class="brand-chips mb-4" aria-label="${t('nav.brands')}">
                    <li><button class="brand-chip" type="button" data-brand="" aria-pressed="${!state.brand.length}">${t('shop.allBrands')}</button></li>
                    ${brands.map((b) => `<li><button class="brand-chip" type="button" data-brand="${esc(b.name)}" aria-pressed="${state.brand.length === 1 && state.brand[0] === b.name}">${esc(b.name)}<small>${b.product_count}</small></button></li>`).join('')}
                </ul>` : ''}

            <div class="shop-layout">
                <form class="filters" id="filters" aria-label="${t('shop.filters')}">
                    <fieldset class="filters__group"><legend class="filters__title">${t('shop.price')}</legend>
                        <div class="price-range">
                            <input class="input" name="min_price" type="number" min="0" step="1000" inputmode="numeric" value="${esc(state.min_price)}" placeholder="${t('shop.priceFrom')}" aria-label="${t('shop.price')} ${t('shop.priceFrom')}">
                            <span>—</span>
                            <input class="input" name="max_price" type="number" min="0" step="1000" inputmode="numeric" value="${esc(state.max_price)}" placeholder="${t('shop.priceTo')}" aria-label="${t('shop.price')} ${t('shop.priceTo')}">
                        </div>
                    </fieldset>
                    <fieldset class="filters__group"><legend class="filters__title">${t('shop.availability')}</legend>
                        <label class="check"><input type="checkbox" name="in_stock" ${state.in_stock ? 'checked' : ''}>${t('shop.inStock')}</label>
                        <label class="check"><input type="checkbox" name="on_sale" ${state.on_sale ? 'checked' : ''}>${t('shop.onSale')}</label>
                        <label class="check"><input type="checkbox" name="bestseller" ${state.bestseller ? 'checked' : ''}>${t('product.bestseller')}</label>
                        <label class="check"><input type="checkbox" name="is_new" ${state.is_new ? 'checked' : ''}>${t('product.new')}</label>
                    </fieldset>
                    <div class="filters__actions">
                        <button class="btn-dia btn-dia--primary btn-dia--sm" type="submit">${t('shop.apply')}</button>
                        <button class="btn-dia btn-dia--sm" type="button" data-clear>${t('shop.clear')}</button>
                    </div>
                </form>

                <div class="shop-results">
                    <div class="product-grid" id="shop-grid" aria-live="polite"><p class="page-loading">${t('common.loading')}</p></div>
                    <div class="shop-results__meta">
                        <nav aria-label="${t('shop.pages')}"><ul class="pagination" id="shop-pages"></ul></nav>
                        <span id="shop-count"></span>
                    </div>
                </div>
            </div>
        </div>`;

    const grid = qs('#shop-grid', main);
    const filters = qs('#filters', main);
    bindProductActions(grid);

    const syncUrl = () => {
        const q = new URLSearchParams();
        if (state.category) q.set('category', state.category);
        if (state.search) q.set('search', state.search);
        if (state.brand.length) q.set('brand', state.brand.join(','));
        ['min_price', 'max_price'].forEach((k) => { if (state[k]) q.set(k, state[k]); });
        ['in_stock', 'on_sale', 'is_new', 'bestseller'].forEach((k) => { if (state[k]) q.set(k, 'true'); });
        if (state.sort !== 'popular') q.set('sort', state.sort);
        if (state.page > 1) q.set('page', state.page);
        const s = q.toString();
        window.history.replaceState(null, '', `#/shop${s ? `?${s}` : ''}`);
        qs('#shop-title', main).textContent = heading();
        qsa('[data-brand]', main).forEach((b) => {
            const name = b.dataset.brand;
            b.setAttribute('aria-pressed', String(name ? state.brand.length === 1 && state.brand[0] === name : !state.brand.length));
        });
    };

    const load = async () => {
        const params = {
            category: state.category || undefined,
            search: state.search || undefined,
            brand: state.brand.length ? state.brand.join(',') : undefined,
            min_price: state.min_price || undefined,
            max_price: state.max_price || undefined,
            in_stock: state.in_stock || undefined,
            on_sale: state.on_sale || undefined,
            is_new: state.is_new || undefined,
            bestseller: state.bestseller || undefined,
            sort: state.sort,
            page: state.page,
            limit: PAGE_SIZE
        };
        grid.setAttribute('aria-busy', 'true');
        try {
            const { data, pagination } = await api.products(params);
            if (!isCurrent()) return;
            if (!data.length) {
                grid.innerHTML = `<div class="empty-state">${icon('search')}<p><strong>${t('shop.empty')}</strong></p>
                    <p class="small-text">${t('shop.emptyHint')}</p>
                    <button class="btn-dia btn-dia--sm" type="button" data-clear>${t('shop.clear')}</button></div>`;
            } else {
                renderGrid(grid, data);
            }
            qs('#shop-count', main).textContent = t('shop.count', { n: pagination.total });
            renderPages(pagination);
        } catch (error) {
            grid.innerHTML = `<p class="page-empty">${esc(error.message)}</p>`;
        } finally {
            grid.removeAttribute('aria-busy');
        }
    };

    const renderPages = ({ page, totalPages }) => {
        const pages = qs('#shop-pages', main);
        if (totalPages <= 1) { pages.innerHTML = ''; return; }
        const nums = [];
        for (let i = 1; i <= totalPages; i += 1) {
            if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) nums.push(i);
            else if (nums[nums.length - 1] !== '…') nums.push('…');
        }
        pages.innerHTML = `
            <li><button type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="${t('shop.prev')}">‹</button></li>
            ${nums.map((n) => (n === '…' ? '<li><span>…</span></li>'
                : `<li><button type="button" data-page="${n}" ${n === page ? 'aria-current="page"' : ''}>${n}</button></li>`)).join('')}
            <li><button type="button" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="${t('shop.next')}">›</button></li>`;
    };

    const readFilters = () => {
        const fd = new FormData(filters);   // brand is chosen with the chips above, not here
        state.min_price = String(fd.get('min_price') || '').trim();
        state.max_price = String(fd.get('max_price') || '').trim();
        ['in_stock', 'on_sale', 'bestseller', 'is_new'].forEach((k) => { state[k] = fd.has(k); });
        state.page = 1;
    };
    const refresh = () => { syncUrl(); load(); };

    filters.addEventListener('change', (e) => { if (e.target.type === 'checkbox') { readFilters(); refresh(); } });
    filters.addEventListener('submit', (e) => { e.preventDefault(); readFilters(); refresh(); });

    main.addEventListener('click', (e) => {
        const brandBtn = e.target.closest('[data-brand]');
        if (brandBtn) {
            state.brand = brandBtn.dataset.brand ? [brandBtn.dataset.brand] : [];
            state.page = 1;
            refresh();
        }
        if (e.target.closest('[data-clear]')) {
            qsa('input[type="checkbox"]', filters).forEach((c) => { c.checked = false; });
            qsa('input[type="number"]', filters).forEach((c) => { c.value = ''; });
            Object.assign(state, { brand: [], min_price: '', max_price: '', in_stock: false, on_sale: false, is_new: false, bestseller: false, search: '', page: 1 });
            qs('#shop-q', main).value = '';
            refresh();
        }
        const pageBtn = e.target.closest('[data-page]');
        if (pageBtn && !pageBtn.disabled) {
            state.page = Number(pageBtn.dataset.page);
            refresh();
            qs('.shop-layout', main).scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        const toggle = e.target.closest('.filters-toggle');
        if (toggle) toggle.setAttribute('aria-expanded', String(filters.classList.toggle('is-open')));
    });

    qs('#shop-sort', main).addEventListener('change', (e) => { state.sort = e.target.value; state.page = 1; refresh(); });
    bindSearch(main, (q) => { state.search = q; state.page = 1; refresh(); });

    await load();
}
