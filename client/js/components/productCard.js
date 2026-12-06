// Product card (as in the mockup): photo, wishlist heart, badges, brand,
// name, size, price in so'm and an "add to bag" button.
// Actions are handled once per container with event delegation.
import { t } from '../i18n/index.js';
import { esc, icon, safeUrl } from '../utils/dom.js';
import { formatSom, discountPercent } from '../utils/format.js';
import { cart, wishlist } from '../store.js';
import { remember, cached } from '../catalog.js';
import { toast } from './toast.js';

export const productUrl = (p) => `#/product?id=${p.id}`;

export function productCard(p) {
    const img = safeUrl(p.image_url);
    const off = discountPercent(p.price, p.compare_at_price);
    const out = p.stock_quantity <= 0;
    const wished = wishlist.has(p.id);
    const badges = [
        out ? `<span class="badge-pill badge-pill--out">${t('product.outOfStock')}</span>` : '',
        off ? `<span class="badge-pill badge-pill--sale">−${off}%</span>` : '',
        p.is_bestseller ? `<span class="badge-pill">${t('product.bestseller')}</span>` : '',
        p.is_new ? `<span class="badge-pill">${t('product.new')}</span>` : ''
    ].join('');

    return `
        <article class="product-card" data-product-id="${p.id}">
            <button class="wish-btn" type="button" data-wish="${p.id}" aria-pressed="${wished}"
                    aria-label="${wished ? t('product.removeWish') : t('product.addWish')}">${icon('heart')}</button>
            <a class="product-card__media" href="${productUrl(p)}" tabindex="-1" aria-hidden="true">
                ${img
                    ? `<span class="blend d-block w-100 h-100"><img src="${esc(img)}" alt="" loading="lazy" decoding="async" width="400" height="400"></span>`
                    : `<span class="product-card__placeholder">${esc(p.brand || 'Dia.Beauty')}</span>`}
                <span class="product-card__badges">${badges}</span>
            </a>
            <div class="product-card__body">
                <span class="product-card__brand">${esc(p.brand || '')}</span>
                <a class="product-card__name" href="${productUrl(p)}">${esc(p.name)}</a>
                ${p.volume ? `<span class="product-card__meta">${esc(p.volume)}</span>` : ''}
                <div class="product-card__price">
                    <span class="price">${formatSom(p.price)}</span>
                    ${off ? `<span class="price--old">${formatSom(p.compare_at_price)}</span>` : ''}
                </div>
                <button class="btn-dia btn-dia--primary btn-dia--sm btn-dia--block" type="button"
                        data-add="${p.id}" ${out ? 'disabled' : ''}>
                    ${out ? t('product.outOfStock') : t('product.addToCart')}
                </button>
            </div>
        </article>`;
}

export function renderGrid(container, products) {
    remember(products);
    container.innerHTML = products.map(productCard).join('');
}

// One listener per container handles every card inside it.
export function bindProductActions(container) {
    if (container.dataset.bound) return;
    container.dataset.bound = '1';
    container.addEventListener('click', (event) => {
        const add = event.target.closest('[data-add]');
        if (add) {
            const p = cached(Number(add.dataset.add));
            if (!p) return;
            const inBag = cart.items().find((i) => i.id === p.id)?.qty || 0;
            if (inBag >= p.stock_quantity) {
                toast(t('product.onlyLeft', { n: p.stock_quantity }), { type: 'error' });
                return;
            }
            cart.add(p.id, 1);
            toast(t('product.added', { name: p.name }));
            return;
        }
        const wish = event.target.closest('[data-wish]');
        if (wish) {
            const on = wishlist.toggle(Number(wish.dataset.wish));
            wish.setAttribute('aria-pressed', String(on));
            wish.setAttribute('aria-label', on ? t('product.removeWish') : t('product.addWish'));
            wish.classList.remove('is-pop');
            void wish.offsetWidth;            // restart the heart animation
            if (on) wish.classList.add('is-pop');
            toast(on ? t('product.wishAdded') : t('product.wishRemoved'));
        }
    });
}
