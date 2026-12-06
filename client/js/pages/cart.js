// Full-page bag (#/cart): the same lines as the drawer plus an order summary.
import { t } from '../i18n/index.js';
import { esc, icon, qs, safeUrl } from '../utils/dom.js';
import { formatSom } from '../utils/format.js';
import { cart } from '../store.js';
import { getProducts } from '../catalog.js';
import { productUrl } from '../components/productCard.js';

export async function renderCartPage(main, _q, isCurrent) {
    document.title = `${t('cartPage.title')} — Dia.Beauty`;

    const draw = async () => {
        const items = cart.items();
        if (!items.length) {
            main.innerHTML = `
                <div class="container-xl">
                    <header class="page-head"><h1>${t('cartPage.title')}</h1></header>
                    <div class="panel empty-state">${icon('bag')}
                        <p><strong>${t('cart.empty')}</strong></p><p class="small-text">${t('cart.emptyHint')}</p>
                        <a class="btn-dia btn-dia--primary" href="#/shop">${t('cart.continue')}</a>
                    </div>
                </div>`;
            return;
        }
        const products = await getProducts(items.map((i) => i.id));
        if (!isCurrent()) return;
        const byId = new Map(products.filter(Boolean).map((p) => [p.id, p]));
        const lines = items.filter((i) => byId.has(i.id));
        let total = 0; let count = 0;

        main.innerHTML = `
            <div class="container-xl">
                <header class="page-head"><h1>${t('cartPage.title')}</h1></header>
                <div class="cart-page">
                    <div>
                        <div class="panel">
                            <ul class="cart-lines">
                                ${lines.map(({ id, qty }) => {
                                    const p = byId.get(id);
                                    total += p.price * qty; count += qty;
                                    const img = safeUrl(p.image_url);
                                    return `
                                    <li class="cart-line">
                                        <a class="cart-line__img" href="${productUrl(p)}" tabindex="-1" aria-hidden="true">
                                            ${img ? `<span class="blend d-block w-100 h-100"><img src="${esc(img)}" alt=""></span>` : ''}
                                        </a>
                                        <div>
                                            <div class="cart-line__brand">${esc(p.brand || '')}</div>
                                            <a class="cart-line__name link-quiet" href="${productUrl(p)}">${esc(p.name)}</a>
                                            ${p.volume ? `<div class="product-card__meta">${esc(p.volume)}</div>` : ''}
                                            <div class="cart-line__price">${formatSom(p.price)}</div>
                                            <div class="qty" role="group" aria-label="${t('cart.qty')}">
                                                <button type="button" data-qty="${id}" data-delta="-1" aria-label="${t('cart.decrease')}" ${qty <= 1 ? 'disabled' : ''}>−</button>
                                                <output>${qty}</output>
                                                <button type="button" data-qty="${id}" data-delta="1" aria-label="${t('cart.increase')}" ${qty >= p.stock_quantity ? 'disabled' : ''}>+</button>
                                            </div>
                                        </div>
                                        <strong class="cart-line__total">${formatSom(p.price * qty)}</strong>
                                        <button class="icon-btn cart-line__remove" type="button" data-remove="${id}" aria-label="${t('cart.remove')}">${icon('trash')}</button>
                                    </li>`;
                                }).join('')}
                            </ul>
                        </div>
                        <a class="btn-dia btn-dia--sm mt-3" href="#/shop">${t('cartPage.back')}</a>
                    </div>
                    <aside class="panel">
                        <h2>${t('cartPage.summary')}</h2>
                        <dl class="summary-list">
                            <div><dt>${t('cartPage.items', { n: count })}</dt><dd>${formatSom(total)}</dd></div>
                            <div><dt>${t('cartPage.delivery')}</dt><dd>${t('cartPage.deliveryValue')}</dd></div>
                            <div class="summary-total"><dt>${t('cartPage.total')}</dt><dd>${formatSom(total)}</dd></div>
                        </dl>
                        <a class="btn-dia btn-dia--primary btn-dia--block" href="#/checkout">${t('cart.checkout')}${icon('arrow')}</a>
                        <p class="small-text muted text-center mt-3 mb-0">${t('cart.deliveryNote')}</p>
                    </aside>
                </div>
            </div>`;
    };

    main.addEventListener('click', (e) => {
        const step = e.target.closest('[data-qty]');
        if (step) {
            const id = Number(step.dataset.qty);
            const current = cart.items().find((i) => i.id === id)?.qty || 0;
            cart.set(id, current + Number(step.dataset.delta));
        }
        const remove = e.target.closest('[data-remove]');
        if (remove) cart.remove(Number(remove.dataset.remove));
    });
    // redraw while this page is open and the bag changes (also from the drawer)
    const onChange = () => { if (isCurrent()) draw(); else window.removeEventListener('dia:store-changed', onChange); };
    window.addEventListener('dia:store-changed', onChange);
    await draw();
}
