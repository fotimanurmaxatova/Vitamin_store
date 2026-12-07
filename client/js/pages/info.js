// About, contact, FAQ, wishlist and order-success pages.
import { t } from '../i18n/index.js';
import { api } from '../api.js';
import { esc, icon, qs } from '../utils/dom.js';
import { shared } from '../shared.js';
import { wishlist } from '../store.js';
import { getProducts } from '../catalog.js';
import { renderGrid, bindProductActions } from '../components/productCard.js';
import { toast } from '../components/toast.js';

export async function renderAbout(main) {
    document.title = `${t('about.title')} — Dia.Beauty`;
    main.innerHTML = `
        <div class="container-xl">
            <section class="about-hero">
                <div>
                    <h1>${t('about.title')}</h1>
                    <p class="about-hero__lead">${t('about.lead')}</p>
                    <p>${t('about.p1')}</p>
                    <p>${t('about.p2')}</p>
                    <ul class="features">
                        <li class="feature"><span class="feature__icon">${icon('sparkle')}</span>${t('about.f1')}</li>
                        <li class="feature"><span class="feature__icon">${icon('shield')}</span>${t('about.f2')}</li>
                        <li class="feature"><span class="feature__icon">${icon('truck')}</span>${t('about.f3')}</li>
                    </ul>
                </div>
                <div class="about-hero__img media-glow"><video src="/assets/video/about-glow.mp4" poster="/assets/images/about-glow-poster.jpg" width="600" height="676" muted loop playsinline autoplay preload="metadata" aria-hidden="true" tabindex="-1" data-ambient></video></div>
            </section>
            <section class="section values">
                <div class="panel"><h3>${t('about.v1t')}</h3><p>${t('about.v1')}</p></div>
                <div class="panel"><h3>${t('about.v2t')}</h3><p>${t('about.v2')}</p></div>
                <div class="panel"><h3>${t('about.v3t')}</h3><p>${t('about.v3')}</p></div>
            </section>
        </div>`;
    settleAmbientVideos(main);
}

export async function renderContact(main) {
    document.title = `${t('contact.title')} — Dia.Beauty`;
    const s = shared.settings;
    const tg = (name) => `https://t.me/${encodeURIComponent(name)}`;
    const items = [
        s.phone && `<li><a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}${esc(s.phone)}</a></li>`,
        s.telegram_username && `<li><a href="${tg(s.telegram_username)}" target="_blank" rel="noopener">${icon('telegram')}<span><small class="d-block muted">${t('contact.tgAccount')}</small>@${esc(s.telegram_username)}</span></a></li>`,
        s.telegram_channel && `<li><a href="${tg(s.telegram_channel)}" target="_blank" rel="noopener">${icon('telegram')}<span><small class="d-block muted">${t('contact.channel')}</small>@${esc(s.telegram_channel)}</span></a></li>`,
        s.instagram && `<li><a href="https://www.instagram.com/${encodeURIComponent(s.instagram)}/" target="_blank" rel="noopener">${icon('instagram')}<span><small class="d-block muted">${t('contact.instagram')}</small>@${esc(s.instagram)}</span></a></li>`,
        s.email && `<li><a href="mailto:${esc(s.email)}">${icon('mail')}${esc(s.email)}</a></li>`,
        s.working_hours && `<li><span>${icon('clock')}${esc(s.working_hours)}</span></li>`
    ].filter(Boolean);
    const address = s.address || t('contact.defaultAddress');

    main.innerHTML = `
        <div class="container-xl">
            <header class="page-head"><h1>${t('contact.title')}</h1><p>${t('contact.subtitle')}</p></header>
            <div class="contact">
                <div class="panel">
                    ${items.length ? `<ul class="contact-list">${items.join('')}</ul>` : `<p class="muted">${t('footer.contactSoon')}</p>`}
                    <div class="contact-map">
                        <div>${icon('pin')}<p class="mb-2"><strong>${esc(address)}</strong></p>
                            <a class="btn-dia btn-dia--sm" href="https://maps.google.com/?q=${encodeURIComponent(address)}" target="_blank" rel="noopener">${t('contact.mapOpen')}</a>
                        </div>
                    </div>
                </div>
                <form class="panel" id="contact-form" novalidate>
                    <h2>${t('contact.formTitle')}</h2>
                    <div class="form-alert" role="alert" hidden></div>
                    <div class="field"><label for="c-name">${t('contact.name')}</label>
                        <input class="input" id="c-name" name="name" maxlength="100" autocomplete="name" required></div>
                    <div class="field"><label for="c-contact">${t('contact.contact')}</label>
                        <input class="input" id="c-contact" name="contact" maxlength="150" autocomplete="tel" required></div>
                    <div class="field"><label for="c-message">${t('contact.message')}</label>
                        <textarea class="input" id="c-message" name="message" maxlength="2000" rows="5" required></textarea></div>
                    <button class="btn-dia btn-dia--primary btn-dia--block" type="submit">${t('contact.send')}${icon('arrow')}</button>
                </form>
            </div>
        </div>`;

    const form = qs('#contact-form', main);
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const alert = qs('.form-alert', form);
        alert.hidden = true;
        const body = { name: form.name.value.trim(), contact: form.contact.value.trim(), message: form.message.value.trim() };
        const missing = Object.entries(body).filter(([k, v]) => !v || (k === 'message' && v.length < 5));
        ['name', 'contact', 'message'].forEach((k) => form[k].setAttribute('aria-invalid', String(missing.some(([m]) => m === k))));
        if (missing.length) { alert.textContent = t('auth.err.required'); alert.hidden = false; return; }
        const btn = qs('button[type="submit"]', form);
        btn.disabled = true;
        try {
            await api.sendMessage(body);
            form.reset();
            toast(t('contact.sent'));
        } catch (error) {
            alert.textContent = error.message; alert.hidden = false;
        } finally { btn.disabled = false; }
    });
}

export async function renderFaq(main) {
    document.title = `${t('faq.title')} — Dia.Beauty`;
    const qa = [1, 2, 3, 4, 5, 6];
    main.innerHTML = `
        <div class="container-xl">
            <header class="page-head"><h1>${t('faq.title')}</h1><p>${t('faq.subtitle')}</p></header>
            <div class="faq">
                <div>
                    <div class="accordion-dia accordion-dia--cards">
                        ${qa.map((n, i) => `
                            <details ${i === 0 ? 'open' : ''}>
                                <summary>${t(`faq.q${n}`)}${icon('chevron')}</summary>
                                <div><p>${t(`faq.a${n}`)}</p></div>
                            </details>`).join('')}
                    </div>
                    <div class="panel mt-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <strong>${t('faq.more')}</strong>
                        <a class="btn-dia btn-dia--primary btn-dia--sm" href="#/contact">${t('faq.contact')}${icon('arrow')}</a>
                    </div>
                </div>
                <div class="faq__art media-glow"><video src="/assets/video/faq-jars.mp4" poster="/assets/images/faq-jars-poster.jpg" width="600" height="676" muted loop playsinline autoplay preload="metadata" aria-hidden="true" tabindex="-1" data-ambient></video></div>
            </div>
        </div>`;

    settleAmbientVideos(main);
}

export async function renderWishlist(main, _q, isCurrent) {
    document.title = `${t('wishlist.title')} — Dia.Beauty`;
    main.innerHTML = `<div class="container-xl"><header class="page-head"><h1>${t('wishlist.title')}</h1></header>
        <div id="wish-area"><p class="page-loading">${t('common.loading')}</p></div></div>`;
    const area = qs('#wish-area', main);
    const ids = wishlist.ids();
    if (!ids.length) {
        area.innerHTML = `<div class="panel empty-state">${icon('heart')}<p><strong>${t('wishlist.empty')}</strong></p>
            <p class="small-text">${t('wishlist.hint')}</p><a class="btn-dia btn-dia--primary" href="#/shop">${t('cart.continue')}</a></div>`;
        return;
    }
    const products = (await getProducts(ids)).filter(Boolean);
    if (!isCurrent()) return;
    area.innerHTML = '<div class="product-grid"></div>';
    renderGrid(qs('.product-grid', area), products);
    bindProductActions(qs('.product-grid', area));
}

export async function renderSuccess(main, query) {
    document.title = `${t('success.title')} — Dia.Beauty`;
    const id = Number(query.id) || '';
    main.innerHTML = `
        <div class="container-xl">
            <section class="success">
                <div>
                    <span class="success__icon mx-auto">${icon('check')}</span>
                    <h1>${t('success.title')}</h1>
                    <p>${t('success.text', { id: esc(id) })}</p>
                    <div class="d-flex flex-wrap justify-content-center gap-3 mt-4">
                        <a class="btn-dia btn-dia--primary" href="#/account?tab=orders">${t('success.orders')}${icon('arrow')}</a>
                        <a class="btn-dia" href="#/">${t('success.home')}</a>
                    </div>
                </div>
            </section>
        </div>`;
}

// Decorative looping videos (About, FAQ): muted and hidden from screen readers.
// Visitors who prefer reduced motion see the still poster instead.
export function settleAmbientVideos(root) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.querySelectorAll('video[data-ambient]').forEach((v) => {
        if (still) { v.removeAttribute('autoplay'); v.pause(); return; }
        v.play().catch(() => { /* autoplay blocked: the poster stays */ });
    });
}
