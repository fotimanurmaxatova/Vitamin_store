// Customer account: profile, orders, wishlist, payment cards, logout.
// Tabs are part of the URL (#/account?tab=orders) so each can be linked to.
import { t } from '../i18n/index.js';
import { api, session } from '../api.js';
import { esc, icon, qs } from '../utils/dom.js';
import { formatSom, formatDate } from '../utils/format.js';
import { wishlist } from '../store.js';
import { getProducts } from '../catalog.js';
import { renderGrid, bindProductActions } from '../components/productCard.js';
import { toast } from '../components/toast.js';

const TABS = [
    { id: 'profile', label: 'account.profile', icon: 'user' },
    { id: 'orders', label: 'account.orders', icon: 'box' },
    { id: 'wishlist', label: 'account.wishlist', icon: 'heart' },
    { id: 'cards', label: 'account.cards', icon: 'card' }
];

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
export const statusPill = (s) => `<span class="status-pill status-pill--${s}">${t(`status.${s}`)}</span>`;

export async function renderAccount(main, query, isCurrent) {
    if (!session.token) {
        window.location.hash = `#/login?next=${encodeURIComponent(`/account${query.tab ? `?tab=${query.tab}` : ''}`)}`;
        return;
    }
    const tab = TABS.some((x) => x.id === query.tab) ? query.tab : 'profile';
    const user = session.user || {};
    document.title = `${t(TABS.find((x) => x.id === tab).label)} — Dia.Beauty`;

    main.innerHTML = `
        <div class="container-xl">
            <header class="page-head"><h1>${t(TABS.find((x) => x.id === tab).label)}</h1></header>
            <div class="account">
                <aside class="account__side">
                    <div class="account__user">
                        <span class="avatar" aria-hidden="true">${esc(initials(user.full_name))}</span>
                        <strong>${esc(user.full_name || '')}</strong>
                        <small>@${esc(user.username || '')}</small>
                    </div>
                    <nav aria-label="${t('nav.account')}">
                        <ul class="account__nav">
                            ${TABS.map((x) => `<li><a href="#/account?tab=${x.id}" ${x.id === tab ? 'aria-current="page"' : ''}>${icon(x.icon)}${t(x.label)}</a></li>`).join('')}
                            <li><button type="button" id="logout">${icon('logout')}${t('account.logout')}</button></li>
                        </ul>
                    </nav>
                </aside>
                <div class="account__main${tab === 'profile' ? '' : ' account__main--wide'}" id="account-main">
                    <p class="page-loading">${t('common.loading')}</p>
                </div>
            </div>
        </div>`;

    qs('#logout', main).addEventListener('click', () => {
        session.clear();
        toast(t('auth.loggedOut'));
        window.location.hash = '#/';
    });

    const area = qs('#account-main', main);
    try {
        if (tab === 'profile') await profileTab(area, isCurrent);
        if (tab === 'orders') await ordersTab(area, isCurrent);
        if (tab === 'wishlist') await wishlistTab(area, isCurrent);
        if (tab === 'cards') await cardsTab(area, isCurrent);
    } catch (error) {
        if (isCurrent()) area.innerHTML = `<p class="page-empty">${esc(error.message)}</p>`;
    }
}

async function profileTab(area, isCurrent) {
    const { user } = await api.me();
    if (!isCurrent()) return;
    session.setUser({ ...session.user, ...user });
    area.innerHTML = `
        <form class="panel" id="profile-form" novalidate>
            <h2>${t('account.personal')}</h2>
            <div class="field"><label for="p-name">${t('auth.fullName')}</label>
                <input class="input" id="p-name" name="full_name" value="${esc(user.full_name)}" autocomplete="name" maxlength="100"></div>
            <div class="field"><label for="p-username">${t('auth.username')}</label>
                <input class="input" id="p-username" value="${esc(user.username || '')}" readonly></div>
            <div class="field"><label for="p-email">${t('auth.email')}</label>
                <input class="input" id="p-email" value="${esc(user.email)}" readonly></div>
            <div class="field"><label for="p-phone">${t('auth.phone')}</label>
                <input class="input" id="p-phone" name="phone" type="tel" value="${esc(user.phone || '')}" autocomplete="tel" aria-describedby="p-phone-err">
                <span class="field__error" id="p-phone-err"></span></div>
            <button class="btn-dia btn-dia--primary" type="submit">${t('account.save')}</button>
        </form>
        <div class="account__art"><img src="/assets/images/panel-cream.jpg" alt="" loading="lazy"></div>`;

    const form = qs('#profile-form', area);
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const phone = form.phone.value.replace(/[\s()-]/g, '');
        const err = qs('#p-phone-err', form);
        if (phone && !/^\+998\d{9}$/.test(phone)) {
            form.phone.setAttribute('aria-invalid', 'true'); err.textContent = t('auth.err.phone'); return;
        }
        form.phone.setAttribute('aria-invalid', 'false'); err.textContent = '';
        try {
            const res = await api.updateMe({ full_name: form.full_name.value.trim(), ...(phone ? { phone } : {}) });
            session.setUser({ ...session.user, ...res.user });
            toast(t('account.saved'));
        } catch (error) { toast(error.message, { type: 'error' }); }
    });
}

async function ordersTab(area, isCurrent) {
    const { data } = await api.myOrders({ limit: 50 });
    if (!isCurrent()) return;
    if (!data.length) {
        area.innerHTML = `<div class="panel empty-state">${icon('box')}<p>${t('account.noOrders')}</p>
            <a class="btn-dia btn-dia--primary" href="#/shop">${t('cart.continue')}</a></div>`;
        return;
    }
    area.innerHTML = `<div class="panel">${data.map((o) => `
        <div class="order-row">
            <strong>#${o.id}</strong>
            <span class="muted">${formatDate(o.created_at)}, ${o.items?.length || 0} ta mahsulot</span>
            ${statusPill(o.status)}
            <strong>${formatSom(o.total_amount)}</strong>
        </div>`).join('')}</div>`;
}

async function wishlistTab(area, isCurrent) {
    const ids = wishlist.ids();
    if (!ids.length) {
        area.innerHTML = `<div class="panel empty-state">${icon('heart')}<p><strong>${t('wishlist.empty')}</strong></p>
            <p class="small-text">${t('wishlist.hint')}</p><a class="btn-dia btn-dia--primary" href="#/shop">${t('cart.continue')}</a></div>`;
        return;
    }
    const products = (await getProducts(ids)).filter(Boolean);
    if (!isCurrent()) return;
    area.innerHTML = '<div class="product-grid"></div>';
    const grid = qs('.product-grid', area);
    renderGrid(grid, products);
    bindProductActions(grid);
}

async function cardsTab(area, isCurrent) {
    const { data } = await api.cards();
    if (!isCurrent()) return;
    area.innerHTML = `<div class="panel">${data.length ? data.map((c) => `
        <div class="pay-card">
            <div><small>${esc(c.card_type)}</small><br><strong>•••• ${esc(c.last4)}</strong><br>
                <small>${esc(c.holder_name)} · ${String(c.expiry_month).padStart(2, '0')}/${String(c.expiry_year).slice(-2)}</small></div>
            <div class="text-end"><small>${t('account.balance')}</small><br><strong>${formatSom(c.balance)}</strong></div>
        </div>`).join('') : `<div class="empty-state">${icon('card')}<p>${t('account.noCards')}</p></div>`}</div>`;
}
