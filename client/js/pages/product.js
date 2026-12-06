// Product page: gallery, brand, name, stock, price, quantity, add to bag,
// wishlist, share, details in accordions and related products.
import { t } from '../i18n/index.js';
import { api, ApiError } from '../api.js';
import { esc, icon, qs, safeUrl } from '../utils/dom.js';
import { formatSom, discountPercent } from '../utils/format.js';
import { cart, wishlist } from '../store.js';
import { remember } from '../catalog.js';
import { renderGrid, bindProductActions } from '../components/productCard.js';
import { toast } from '../components/toast.js';

const LOW_STOCK = 5;

const stockBadge = (n) => {
    if (n <= 0) return `<span class="stock stock--out">${t('product.outOfStock')}</span>`;
    if (n <= LOW_STOCK) return `<span class="stock stock--low">${t('product.lowStock', { n })}</span>`;
    return `<span class="stock stock--in">${t('product.inStock')}</span>`;
};

const section = (title, text, open = false) => (text ? `
    <details ${open ? 'open' : ''}>
        <summary>${t(title)}${icon('chevron')}</summary>
        <div><p>${esc(text)}</p></div>
    </details>` : '');

export async function renderProduct(main, query, isCurrent) {
    const id = Number(query.id);
    main.innerHTML = `<p class="page-loading">${t('common.loading')}</p>`;
    let p;
    try {
        if (!Number.isInteger(id) || id < 1) throw new ApiError(404, '');
        p = (await api.product(id)).data;
    } catch (error) {
        if (!isCurrent()) return;
        main.innerHTML = `<section class="container-xl placeholder-page">
            <h1>${t('page.notFound.title')}</h1><p class="muted">${t('product.notFound')}</p>
            <a class="btn-dia btn-dia--primary" href="#/shop">${t('cartPage.back')}</a></section>`;
        return;
    }
    if (!isCurrent()) return;
    remember([p]);
    document.title = `${p.brand ? `${p.brand} ` : ''}${p.name} — Dia.Beauty`;

    const img = safeUrl(p.image_url);
    const off = discountPercent(p.price, p.compare_at_price);
    const out = p.stock_quantity <= 0;

    main.innerHTML = `
        <div class="container-xl">
            <ol class="breadcrumbs">
                <li><a href="#/">${t('nav.home')}</a></li>
                <li><a href="#/shop">${t('nav.shop')}</a></li>
                <li><a href="#/shop?category=${esc(p.category_slug)}">${esc(p.category_name)}</a></li>
                ${p.brand ? `<li><a href="#/shop?${new URLSearchParams({ category: p.category_slug, brand: p.brand })}">${esc(p.brand)}</a></li>` : ''}
            </ol>

            <article class="product-page">
                <div class="gallery">
                    <ul class="gallery__thumbs">
                        ${img ? `<li><button type="button" aria-current="true" aria-label="${esc(p.name)}"><span class="blend d-block w-100 h-100"><img src="${esc(img)}" alt=""></span></button></li>` : ''}
                    </ul>
                    <div class="gallery__main">
                        ${img ? `<span class="blend d-grid w-100 h-100 place-center"><img src="${esc(img)}" alt="${esc(`${p.brand || ''} ${p.name}`)}"></span>`
                              : `<span class="product-card__placeholder">${esc(p.brand || 'Dia.Beauty')}</span>`}
                    </div>
                </div>

                <div class="product-info">
                    <p class="product-info__brand">${esc(p.brand || '')}</p>
                    <h1>${esc(p.name)}${p.volume ? ` <span class="muted">${esc(p.volume)}</span>` : ''}</h1>
                    ${stockBadge(p.stock_quantity)}
                    <div class="product-info__price">
                        <span class="price">${formatSom(p.price)}</span>
                        ${off ? `<span class="price--old">${formatSom(p.compare_at_price)}</span><span class="badge-pill badge-pill--sale">−${off}%</span>` : ''}
                    </div>
                    ${p.description ? `<p class="product-info__desc">${esc(p.description)}</p>` : ''}

                    <div class="buy-row">
                        <div class="qty" role="group" aria-label="${t('cart.qty')}">
                            <button type="button" data-step="-1" aria-label="${t('cart.decrease')}" disabled>−</button>
                            <output id="buy-qty" aria-live="polite">1</output>
                            <button type="button" data-step="1" aria-label="${t('cart.increase')}" ${p.stock_quantity <= 1 ? 'disabled' : ''}>+</button>
                        </div>
                        <button class="btn-dia btn-dia--primary" type="button" id="buy-add" ${out ? 'disabled' : ''}>
                            ${out ? t('product.outOfStock') : t('product.addToCart')}
                        </button>
                    </div>

                    <div class="link-actions">
                        <button class="link-btn" type="button" id="buy-wish" aria-pressed="${wishlist.has(p.id)}">${icon('heart')}<span>${wishlist.has(p.id) ? t('product.wished') : t('product.wish')}</span></button>
                        <button class="link-btn" type="button" id="buy-share">${icon('share')}${t('product.share')}</button>
                    </div>

                    <ul class="product-meta">
                        ${p.origin_country ? `<li>${t('product.origin')} <strong>${t(`origin.${p.origin_country}`)}</strong></li>` : ''}
                        ${p.volume ? `<li>${t('product.volume')} <strong>${esc(p.volume)}</strong></li>` : ''}
                        <li>${t('product.category')} <strong>${esc(p.category_name)}</strong></li>
                    </ul>

                    <div class="accordion-dia">
                        ${section('product.about', p.benefits && p.benefits !== p.description ? p.benefits : p.description, true)}
                        ${section('product.usage', p.usage_instructions)}
                        ${section('product.storage', p.storage_conditions)}
                        ${section('product.shelf', p.shelf_life)}
                    </div>
                </div>
            </article>

            <section class="section" aria-labelledby="related-title" id="related" hidden>
                <div class="section__head"><h2 id="related-title">${t('product.related')}</h2></div>
                <div class="product-grid" id="related-grid"></div>
            </section>
        </div>`;

    // quantity stepper
    let qty = 1;
    const qtyOut = qs('#buy-qty', main);
    main.querySelectorAll('[data-step]').forEach((btn) => btn.addEventListener('click', () => {
        qty = Math.min(Math.max(1, qty + Number(btn.dataset.step)), Math.max(1, p.stock_quantity));
        qtyOut.textContent = qty;
        main.querySelector('[data-step="-1"]').disabled = qty <= 1;
        main.querySelector('[data-step="1"]').disabled = qty >= p.stock_quantity;
    }));

    qs('#buy-add', main).addEventListener('click', () => {
        const inBag = cart.items().find((i) => i.id === p.id)?.qty || 0;
        if (inBag + qty > p.stock_quantity) {
            toast(t('product.onlyLeft', { n: p.stock_quantity }), { type: 'error' });
            return;
        }
        cart.add(p.id, qty);
        toast(t('product.added', { name: p.name }));
        window.bootstrap.Offcanvas.getOrCreateInstance(qs('#cart-drawer')).show();
    });

    qs('#buy-wish', main).addEventListener('click', (e) => {
        const btn = e.currentTarget;
        const on = wishlist.toggle(p.id);
        btn.setAttribute('aria-pressed', String(on));
        btn.querySelector('span').textContent = on ? t('product.wished') : t('product.wish');
    });

    // Web Share API on phones, copy-link fallback on desktop
    qs('#buy-share', main).addEventListener('click', async () => {
        const url = window.location.href;
        try {
            if (navigator.share) await navigator.share({ title: p.name, url });
            else { await navigator.clipboard.writeText(url); toast(t('product.linkCopied')); }
        } catch { /* share sheet closed */ }
    });

    // related products from the same subcategory
    try {
        const { data } = await api.products({ category: p.category_slug, sort: 'popular', limit: 9 });
        if (!isCurrent()) return;
        const others = data.filter((x) => x.id !== p.id);
        const related = [...others.filter((x) => x.brand === p.brand), ...others.filter((x) => x.brand !== p.brand)].slice(0, 4);
        if (related.length) {
            const grid = qs('#related-grid', main);
            renderGrid(grid, related);
            bindProductActions(grid);
            qs('#related', main).hidden = false;
        }
    } catch { /* related row is optional */ }
}
