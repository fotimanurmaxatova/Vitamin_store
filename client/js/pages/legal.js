// Information pages: delivery, returns, privacy, terms.
// One layout for all four; the side menu links between them.
import { api } from '../api.js';
import { esc, icon } from '../utils/dom.js';
import { formatDate } from '../utils/format.js';
import { shared } from '../shared.js';
import { LEGAL, LEGAL_UPDATED } from '../i18n/legal.uz.js';

const ORDER = ['delivery', 'returns', 'privacy', 'terms'];

export const renderLegal = (key) => async (main, _query, isCurrent) => {
    const page = LEGAL[key];
    document.title = `${page.title} — Dia.Beauty`;

    // The admin's own text (Settings) is shown first on delivery and returns.
    let adminText = page.adminKey ? shared.settings?.[page.adminKey] : '';
    if (page.adminKey) {
        try { adminText = (await api.settings()).data[page.adminKey] || ''; } catch { /* keep the cached value */ }
        if (!isCurrent()) return;
    }

    main.innerHTML = `
        <div class="container-xl">
            <header class="page-head">
                <h1>${esc(page.title)}</h1>
                <p>${esc(page.lead)}</p>
            </header>
            <div class="legal">
                <nav class="legal__nav" aria-label="Ma’lumot sahifalari">
                    <ul>
                        ${ORDER.map((k) => `<li><a href="#/${k}" ${k === key ? 'aria-current="page"' : ''}>${esc(LEGAL[k].title)}</a></li>`).join('')}
                    </ul>
                </nav>
                <article class="legal__body">
                    ${adminText ? `
                        <section class="legal__note">
                            <h2>${esc(page.adminTitle)}</h2>
                            <p>${esc(adminText)}</p>
                        </section>` : ''}
                    ${page.sections.map((s) => `
                        <section class="legal__section">
                            <h2>${esc(s.h)}</h2>
                            ${s.list ? `<dl class="legal__list">${s.list.map(([term, text]) => `<div><dt>${esc(term)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl>` : ''}
                            ${(s.p || []).map((p) => `<p>${esc(p)}</p>`).join('')}
                        </section>`).join('')}
                    <footer class="legal__foot">
                        <small class="muted">Oxirgi yangilanish: ${formatDate(LEGAL_UPDATED)}</small>
                        <a class="btn-dia btn-dia--sm" href="#/contact">Savol berish${icon('arrow')}</a>
                    </footer>
                </article>
            </div>
        </div>`;
};
