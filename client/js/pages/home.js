// Home page, following the approved mockup:
// photo hero -> category circles -> "A Little More You" -> bestsellers ->
// Korean brands + Telegram banners -> sale -> new arrivals.
import { ambientVideo, settleAmbientVideos, drips } from '../components/media.js';
import { t } from '../i18n/index.js';
import { api } from '../api.js';
import { esc, icon, qs, qsa } from '../utils/dom.js';
import { shared } from '../shared.js';
import { renderGrid, bindProductActions } from '../components/productCard.js';

// Shop photos live in client/assets/images (see README for the list).
const SLIDES = [
    {   // 1 — Korean skincare
        eyebrow: ['hero.eyebrow', 'hero.eyebrow2'], title: 'hero.title', text: 'hero.text',
        primary: { label: 'hero.s1.cta', href: '#/shop?category=skincare' }, secondary: { label: 'hero.catalog', href: '#/shop' },
        main: 'hero-anua', side: 'hero-centella', tone: '#FBE4E2'
    },
    {   // 2 — sun care
        eyebrow: ['hero.s3.eyebrow', 'hero.s3.eyebrow2'], title: 'hero.s3.title', text: 'hero.s3.text',
        primary: { label: 'hero.s3.cta', href: '#/shop?category=skincare&search=sun' }, secondary: { label: 'hero.catalog', href: '#/shop' },
        main: 'hero-boj', side: 'hero-axisy', tone: '#E8EFF8'
    },
    {   // 3 — wellness / vitamins
        eyebrow: ['hero.s2.eyebrow', 'hero.s2.eyebrow2'], title: 'hero.s2.title', text: 'hero.s2.text',
        primary: { label: 'hero.s2.cta', href: '#/shop?category=vitamins' }, secondary: { label: 'hero.catalog', href: '#/shop' },
        main: 'hero-capsule', side: 'hero-vitamins', tone: '#FBE7DC'
    }
];

// Shop All is the "Shop" menu item, so the circles are the five collections.
const CIRCLES = [
    { label: 'circles.vitamins', href: '#/shop?category=vitamins', img: 'cat-vitamins' },
    { label: 'circles.skincare', href: '#/shop?category=skincare', img: 'cat-skincare' },
    { label: 'circles.makeup', href: '#/shop?category=makeup', img: 'cat-makeup' },
    { label: 'circles.bestsellers', href: '#/shop?bestseller=true', img: 'cat-bestsellers' },
    { label: 'circles.new', href: '#/shop?is_new=true', img: 'cat-new' }
];

const KOREAN = ['Anua', 'SKIN1004', 'Round Lab', 'AXIS-Y', 'Medicube', 'Beauty of Joseon'];

const shopBrand = (name) => `#/shop?${new URLSearchParams({ brand: name })}`;

const productSection = (id, title, text, link, tint = false) => `
    <section class="section${tint ? ' section--tint' : ''}" aria-labelledby="${id}-title">
        <div class="container-xl">
            <div class="section__head">
                <div><h2 id="${id}-title">${t(title)}</h2><p>${t(text)}</p></div>
                <a class="btn-dia btn-dia--sm" href="${link}">${t('nav.viewAll')}${icon('arrow')}</a>
            </div>
            <div class="product-grid" id="${id}-grid"><p class="page-loading">${t('common.loading')}</p></div>
        </div>
    </section>`;

export async function renderHome(main, _query, isCurrent) {
    document.title = t('meta.title');
    const channel = shared.settings.telegram_channel;

    main.innerHTML = `
        <section class="hero hero--photo" aria-roledescription="carousel" aria-label="${t('hero.carousel')}">
            <div class="hero__track">
                ${SLIDES.map((s, i) => `
                    <div class="hero__slide${i === 0 ? ' is-active' : ''}" role="group" aria-roledescription="slide"
                         aria-label="${t('hero.goTo', { n: i + 1 })}" ${i ? 'aria-hidden="true"' : ''} data-tone="${s.tone}">
                        <div class="hero__media">
                            <figure class="hero__frame hero__frame--main">
                                <img src="/assets/images/${s.main}.jpg" alt="" width="640" height="800" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>
                            </figure>
                            <figure class="hero__frame hero__frame--side">
                                <img src="/assets/images/${s.side}.jpg" alt="" width="540" height="720" loading="lazy">
                            </figure>
                            <span class="hero__drop" aria-hidden="true"></span>
                        </div>
                        <div class="container-xl hero__inner">
                            <div class="hero__copy">
                                <p class="hero__eyebrow">${s.eyebrow.map((k) => `<span class="hero__eyebrow-line">${t(k)}</span>`).join('')}</p>
                                ${i === 0 ? `<h1 class="hero__title">${t(s.title)}</h1>` : `<h2 class="hero__title">${t(s.title)}</h2>`}
                                <p class="hero__text">${t(s.text)}</p>
                                <div class="hero__actions">
                                    <a class="btn-dia btn-dia--primary" href="${s.primary.href}" ${i ? 'tabindex="-1"' : ''}>${t(s.primary.label)}${icon('arrow')}</a>
                                    <a class="btn-dia" href="${s.secondary.href}" ${i ? 'tabindex="-1"' : ''}>${t(s.secondary.label)}</a>
                                </div>
                            </div>
                        </div>
                    </div>`).join('')}
            </div>
            <div class="hero__controls container-xl">
                <div class="hero__dots" role="group">
                    ${SLIDES.map((_, i) => `<button class="hero__dot" type="button" data-go="${i}" aria-label="${t('hero.goTo', { n: i + 1 })}" aria-current="${i === 0}"></button>`).join('')}
                </div>
                <div class="hero__arrows">
                    <button class="hero__arrow hero__arrow--prev" type="button" data-step="-1" aria-label="${t('hero.prev')}">${icon('chevron')}</button>
                    <button class="hero__arrow hero__arrow--next" type="button" data-step="1" aria-label="${t('hero.next')}">${icon('chevron')}</button>
                </div>
            </div>
        </section>

        <nav class="circles container-xl" aria-label="${t('circles.title')}">
            <ul class="circles__list">
                ${CIRCLES.map((c) => `
                    <li><a class="circle-link" href="${c.href}">
                        <span class="circle-link__img circle-link__img--photo">
                            <img src="/assets/images/${c.img}.jpg" alt="" width="256" height="256" loading="lazy">
                        </span>
                        <span>${t(c.label)}</span>
                    </a></li>`).join('')}
            </ul>
        </nav>

        <section class="container-xl" aria-labelledby="promo-title">
            <div class="promo promo--photo">
                <div class="promo__copy">
                    <h2 id="promo-title">${t('promo.title')}</h2>
                    <p>${t('promo.text')}</p>
                    <div class="promo__actions">
                        <a class="btn-dia btn-dia--primary" href="#/about">${t('promo.cta')}${icon('arrow')}</a>
                        <a class="btn-dia" href="#/shop">${t('nav.viewAll')}</a>
                    </div>
                </div>
                <div class="promo__media"><img src="/assets/images/promo-medicube.jpg" alt="" loading="lazy" width="1200" height="800"></div>
            </div>
        </section>

        ${productSection('best', 'home.bestsellers', 'home.bestsellersText', '#/shop?bestseller=true')}

        <section class="container-xl drip-wrap" aria-labelledby="drip-title">
            <div class="drip-band">
                <span class="bubble bubble--1" aria-hidden="true"></span>
                <span class="bubble bubble--2" aria-hidden="true"></span>
                <span class="bubble bubble--3" aria-hidden="true"></span>
                <div class="drip-band__copy">
                    <ul class="drip-band__tags">
                        <li>PDRN</li><li>${t('drip.tag2')}</li><li>${t('drip.tag3')}</li>
                    </ul>
                    <h2 id="drip-title">${t('drip.title')}</h2>
                    <p>${t('drip.text')}</p>
                    <a class="btn-dia btn-dia--primary" href="#/shop?category=skincare&search=serum">${t('drip.cta')}${icon('arrow')}</a>
                </div>
                <div class="drip-band__media">
                    <div class="liquid-frame">${ambientVideo('home-pdrn', { w: 600, h: 750 })}</div>
                    <figure class="drip-band__card"><img src="/assets/images/drip-peach-flow.jpg" alt="" width="640" height="813" loading="lazy"></figure>
                </div>
                ${drips(9)}
            </div>
        </section>

        <section class="container-xl banner-row">
            <div class="banner banner--silk">
                <h2>${t('home.koreanTitle')}</h2>
                <p>${t('home.koreanText')}</p>
                <ul class="banner__brands">
                    ${KOREAN.map((b) => `<li><a href="${shopBrand(b)}">${esc(b)}</a></li>`).join('')}
                </ul>
                <a class="btn-dia btn-dia--sm align-self-start" href="#/shop?category=skincare">${t('home.allBrands')}${icon('arrow')}</a>
            </div>
            <div class="banner banner--flowers">
                <h2>${t('home.stayTitle')}</h2>
                <p>${t('home.stayText')}</p>
                ${channel
                    ? `<a class="btn-dia btn-dia--primary align-self-start" href="https://t.me/${encodeURIComponent(channel)}" target="_blank" rel="noopener">${icon('telegram')}${t('home.stayCta')}</a>`
                    : `<a class="btn-dia btn-dia--primary align-self-start" href="#/contact">${t('footer.contact')}${icon('arrow')}</a>`}
            </div>
        </section>

        ${productSection('sale', 'home.sale', 'home.saleText', '#/shop?on_sale=true')}
        ${productSection('new', 'home.new', 'home.newText', '#/shop?is_new=true', true)}`;

    // each slide has its own background tone so the photo fades into it
    qsa('.hero__slide', main).forEach((slide) => slide.style.setProperty('--hero-tone', slide.dataset.tone));
    startCarousel(main);
    settleAmbientVideos(main);
    await fillRows(main, isCurrent);
}

/* ------------------------------------------------------------ carousel */
function startCarousel(main) {
    const slides = qsa('.hero__slide', main);
    const dots = qsa('.hero__dot', main);
    let index = 0;
    let timer = null;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const show = (next) => {
        index = (next + slides.length) % slides.length;
        slides.forEach((s, i) => {
            const on = i === index;
            s.classList.toggle('is-active', on);
            s.setAttribute('aria-hidden', String(!on));
            qsa('a', s).forEach((a) => (on ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')));
        });
        dots.forEach((d, i) => d.setAttribute('aria-current', String(i === index)));
    };
    const stop = () => window.clearInterval(timer);
    const play = () => { if (!reduce && slides.length > 1) { stop(); timer = window.setInterval(() => show(index + 1), 7000); } };

    const hero = qs('.hero', main);
    hero.addEventListener('click', (e) => {
        const go = e.target.closest('[data-go]');
        const step = e.target.closest('[data-step]');
        if (go) show(Number(go.dataset.go));
        if (step) show(index + Number(step.dataset.step));
        if (go || step) play();
    });
    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', play);
    hero.addEventListener('focusin', stop);
    hero.addEventListener('focusout', play);
    window.addEventListener('hashchange', stop, { once: true });
    play();
}

/* ------------------------------------------------------- product rows */
async function fillRows(main, isCurrent) {
    const rows = [
        ['best', { bestseller: true, limit: 8, sort: 'popular' }],
        ['sale', { on_sale: true, limit: 4 }],
        ['new', { is_new: true, limit: 4, sort: 'newest' }]
    ];
    await Promise.all(rows.map(async ([id, params]) => {
        const grid = qs(`#${id}-grid`, main);
        try {
            const { data } = await api.products(params);
            if (!isCurrent()) return;
            if (!data.length) { grid.closest('.section').remove(); return; }
            renderGrid(grid, data);
            bindProductActions(grid);
        } catch (error) {
            grid.innerHTML = `<p class="page-empty">${esc(error.message)}</p>`;
        }
    }));
}
