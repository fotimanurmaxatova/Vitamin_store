// Shopping bag drawer: lines with photo, quantity stepper, remove button and
// the total in so'm. Prices shown here are for information only; the server
// recalculates the total from the database when the order is placed.
import { t } from '../i18n/index.js';
import { esc, icon, qs, safeUrl } from '../utils/dom.js';
import { formatSom } from '../utils/format.js';
import { cart } from '../store.js';
import { getProducts } from '../catalog.js';
import { productUrl } from './productCard.js';
import { toast } from './toast.js';

let drawing = 0;

export async function renderCart() {
    const body = qs('#cart-body');
    const items = cart.items();
    const token = ++drawing;

    if (!items.length) {
        body.innerHTML = `
            <div class="empty-state">
                ${icon('bag')}
                <p><strong>${t('cart.empty')}</strong></p>
                <p class="small-text">${t('cart.emptyHint')}</p>
                <a class="btn-dia btn-dia--primary" href="#/shop">${t('cart.continue')}</a>
            </div>`;
        return;
    }

    const products = await getProducts(items.map((i) => i.id));
    if (token !== drawing) return;          // a newer render started meanwhile

    // Drop products that no longer exist or are inactive.
    const byId = new Map(products.filter(Boolean).map((p) => [p.id, p]));
    const gone = items.filter((i) => !byId.has(i.id));
    if (gone.length) {
        gone.forEach((i) => cart.remove(i.id));
        toast(t('cart.unavailable'), { type: 'error' });
        return;                                // cart.remove triggers a fresh render
    }

    let total = 0;
    const lines = items.map(({ id, qty }) => {
        const p = byId.get(id);
        total += p.price * qty;
        const img = safeUrl(p.image_url);
        const over = qty > p.stock_quantity;
        return `
            <li class="cart-line">
                <a class="cart-line__img" href="${productUrl(p)}" tabindex="-1" aria-hidden="true">
                    ${img ? `<span class="blend d-block w-100 h-100"><img src="${esc(img)}" alt="" loading="lazy"></span>` : ''}
                </a>
                <div>
                    <div class="cart-line__brand">${esc(p.brand || '')}</div>
                    <p class="cart-line__name">${esc(p.name)}${p.volume ? `, ${esc(p.volume)}` : ''}</p>
                    <div class="cart-line__price">${formatSom(p.price)}</div>
                    <div class="qty" role="group" aria-label="${t('cart.qty')}">
                        <button type="button" data-qty="${id}" data-delta="-1" aria-label="${t('cart.decrease')}" ${qty <= 1 ? 'disabled' : ''}>−</button>
                        <output aria-live="polite">${qty}</output>
                        <button type="button" data-qty="${id}" data-delta="1" aria-label="${t('cart.increase')}" ${qty >= p.stock_quantity ? 'disabled' : ''}>+</button>
                    </div>
                    ${over ? `<p class="cart-line__warn">${t('cart.stockLimit', { n: p.stock_quantity })}</p>` : ''}
                </div>
                <button class="icon-btn cart-line__remove" type="button" data-remove="${id}" aria-label="${t('cart.remove')}">${icon('trash')}</button>
            </li>`;
    }).join('');

    body.innerHTML = `
        <ul class="cart-lines">${lines}</ul>`;
    // Summary is a sibling of the scrolling body so it stays visible.
    let summary = qs('#cart-summary');
    if (!summary) {
        summary = document.createElement('div');
        summary.id = 'cart-summary';
        summary.className = 'cart-summary';
        body.after(summary);
    }
    summary.innerHTML = `
        <div class="cart-summary__total"><span>${t('cart.total')}</span><strong>${formatSom(total)}</strong></div>
        <a class="btn-dia btn-dia--primary btn-dia--block" href="#/checkout">${t('cart.checkout')}</a>
        <a class="btn-dia btn-dia--block" href="#/cart">${t('cart.viewCart')}</a>
        <p class="small-text text-center">${t('cart.deliveryNote')}</p>`;
}

export function initCart() {
    const drawer = qs('#cart-drawer');
    drawer.addEventListener('click', (event) => {
        const step = event.target.closest('[data-qty]');
        if (step) {
            const id = Number(step.dataset.qty);
            const current = cart.items().find((i) => i.id === id)?.qty || 0;
            cart.set(id, current + Number(step.dataset.delta));
            return;
        }
        const remove = event.target.closest('[data-remove]');
        if (remove) cart.remove(Number(remove.dataset.remove));
    });
    // An empty bag has no summary bar.
    window.addEventListener('dia:store-changed', () => {
        if (!cart.items().length) qs('#cart-summary')?.remove();
    });
}
