// Placeholder and 404 pages (kept small; real content arrives in later phases).
import { t } from '../i18n/index.js';

export const renderSoon = (title) => async (main) => {
    document.title = `${title} — Dia.Beauty`;
    main.innerHTML = `
        <section class="container-xl placeholder-page">
            <h1>${title}</h1>
            <p class="muted">${t('page.soon.text')}</p>
            <a class="btn-dia" href="#/">${t('page.backHome')}</a>
        </section>`;
};

export const renderNotFound = async (main) => {
    document.title = `${t('page.notFound.title')} — Dia.Beauty`;
    main.innerHTML = `
        <section class="container-xl placeholder-page">
            <h1>${t('page.notFound.title')}</h1>
            <p class="muted">${t('page.notFound.text')}</p>
            <a class="btn-dia btn-dia--primary" href="#/">${t('page.backHome')}</a>
        </section>`;
};
