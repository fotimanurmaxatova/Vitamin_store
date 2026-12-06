// 404 page.
import { t } from '../i18n/index.js';

export const renderNotFound = async (main) => {
    document.title = `${t('page.notFound.title')} — Dia.Beauty`;
    main.innerHTML = `
        <section class="container-xl placeholder-page">
            <h1>${t('page.notFound.title')}</h1>
            <p class="muted">${t('page.notFound.text')}</p>
            <a class="btn-dia btn-dia--primary" href="#/">${t('page.backHome')}</a>
        </section>`;
};
