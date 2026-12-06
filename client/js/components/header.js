// Site header: menu (left), logo (centre), search / account / wishlist / bag (right),
// plus the mobile menu and the search panel.
import { t, getLanguage, setLanguage } from '../i18n/index.js';
import { icon, qs, qsa } from '../utils/dom.js';
import { cart, wishlist } from '../store.js';
import { session } from '../api.js';

// Vitamins, skincare and makeup live inside Shop, so the menu stays short.
const NAV = [
    { key: 'nav.home', href: '#/', route: '/' },
    { key: 'nav.shop', href: '#/shop', route: '/shop' },
    { key: 'nav.about', href: '#/about', route: '/about' },
    { key: 'nav.contact', href: '#/contact', route: '/contact' },
    { key: 'nav.faq', href: '#/faq', route: '/faq' }
];

export function renderHeader() {
    qs('#site-header').innerHTML = `
        <div class="container-xl header-bar">
            <div class="header-bar__start">
                <button class="icon-btn header-bar__menu" type="button" data-bs-toggle="offcanvas"
                        data-bs-target="#mobile-nav" aria-controls="mobile-nav" aria-label="${t('nav.openMenu')}">
                    ${icon('menu')}
                </button>
                <nav class="main-nav" aria-label="${t('nav.mainMenu')}">
                    <ul class="main-nav__list">
                        ${NAV.map((n) => `<li class="main-nav__item"><a class="main-nav__link" href="${n.href}" data-route="${n.route}">${t(n.key)}</a></li>`).join('')}
                    </ul>
                </nav>
            </div>

            <a class="brand" href="#/" aria-label="Dia.Beauty — ${t('nav.home')}">
                <img class="brand__mark" src="/assets/logos/lotus-mark.png" alt="" width="356" height="220">
                <img class="brand__word" src="/assets/logos/wordmark.png" alt="Dia.Beauty" width="1016" height="209">
            </a>

            <div class="header-bar__end">
                <button class="lang-btn" type="button" data-lang-switch aria-label="${t('lang.switchTo')}" title="${t('lang.switchTo')}">
                    <span ${getLanguage() === 'uz' ? 'aria-current="true"' : ''}>UZ</span><span ${getLanguage() === 'en' ? 'aria-current="true"' : ''}>EN</span>
                </button>
                <button class="icon-btn" type="button" data-bs-toggle="offcanvas" data-bs-target="#search-panel"
                        aria-controls="search-panel" aria-label="${t('nav.search')}">${icon('search')}</button>
                <a class="icon-btn" id="account-link" href="#/account" aria-label="${t('nav.account')}">${icon('user')}</a>
                <a class="icon-btn hide-sm" href="#/wishlist" aria-label="${t('nav.wishlist')}">
                    ${icon('heart')}<span class="badge-count" id="wish-count" hidden></span>
                </a>
                <button class="icon-btn" type="button" data-bs-toggle="offcanvas" data-bs-target="#cart-drawer"
                        aria-controls="cart-drawer" aria-label="${t('nav.cart')}">
                    ${icon('bag')}<span class="badge-count" id="cart-count" hidden></span>
                </button>
            </div>
        </div>`;

    qs('#mobile-nav-links').innerHTML = `
        <ul class="mobile-nav__list">
            ${NAV.map((n) => `<li><a class="mobile-nav__link" href="${n.href}">${t(n.key)}</a></li>`).join('')}
        </ul>
        <div class="mobile-nav__extra">
            <a class="btn-dia" href="#/wishlist">${icon('heart')}${t('nav.wishlist')}</a>
            <a class="btn-dia" href="#/account">${icon('user')}${t('nav.account')}</a>
            <button class="btn-dia" type="button" data-lang-switch>${getLanguage() === 'en' ? 'O‘zbekcha' : 'English'}</button>
        </div>`;

    // Switching language reloads the page so every text and product description is fetched again.
    document.querySelectorAll('[data-lang-switch]').forEach((btn) => btn.addEventListener('click', () => {
        setLanguage(getLanguage() === 'en' ? 'uz' : 'en');
        window.location.reload();
    }));

    updateCounts();
}

export function updateCounts() {
    const set = (sel, n) => {
        const el = qs(sel);
        if (!el) return;
        el.textContent = n > 99 ? '99+' : String(n);
        el.hidden = n === 0;
    };
    set('#cart-count', cart.count());
    set('#wish-count', wishlist.count());
    const account = qs('#account-link');
    if (account) account.href = !session.token ? '#/login' : session.isAdmin ? '#/admin' : '#/account';
}

// Marks the current section in the main navigation.
export function setActiveNav(path) {
    const section = path === '/product' ? '/shop' : path;   // a product page belongs to Shop
    qsa('.main-nav__link').forEach((a) => {
        if (a.dataset.route === section) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
    });
}

// Compact header after scrolling a little (passive listener, rAF-throttled).
export function watchScroll() {
    const header = qs('#site-header');
    let ticking = false;
    const update = () => { header.classList.toggle('is-scrolled', window.scrollY > 24); ticking = false; };
    window.addEventListener('scroll', () => {
        if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
}

export function initSearch() {
    const form = qs('#search-form');
    const panel = qs('#search-panel');
    panel.addEventListener('shown.bs.offcanvas', () => qs('#search-input').focus());
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const q = qs('#search-input').value.trim().slice(0, 100);
        window.bootstrap.Offcanvas.getOrCreateInstance(panel).hide();
        window.location.hash = q ? `#/shop?${new URLSearchParams({ search: q })}` : '#/shop';
    });
}
