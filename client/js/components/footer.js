// Site footer. Contact links come from the admin-editable site settings.
import { t } from '../i18n/index.js';
import { esc, icon, qs } from '../utils/dom.js';

const tgLink = (name) => `https://t.me/${encodeURIComponent(name)}`;

export function renderFooter({ tree = [], settings = {} } = {}) {
    const year = new Date().getFullYear();
    const categories = tree.filter((c) => !c.parent_id).map((c) => `<li><a href="#/shop?category=${esc(c.slug)}">${esc(c.name)}</a></li>`).join('');

    const contacts = [];
    if (settings.telegram_username) {
        contacts.push(`<li><a href="${tgLink(settings.telegram_username)}" target="_blank" rel="noopener">
            ${icon('telegram')}@${esc(settings.telegram_username)}</a></li>`);
    }
    if (settings.instagram) {
        contacts.push(`<li><a href="https://www.instagram.com/${encodeURIComponent(settings.instagram)}/" target="_blank" rel="noopener">
            ${icon('instagram')}Instagram</a></li>`);
    }
    if (settings.telegram_channel) {
        contacts.push(`<li><a href="${tgLink(settings.telegram_channel)}" target="_blank" rel="noopener">
            ${icon('telegram')}${t('footer.channel')}</a></li>`);
    }

    qs('#site-footer').innerHTML = `
        <div class="container-xl">
            <div class="footer-top">
                <div class="footer-brand">
                    <a class="footer-brand__logo" href="#/" aria-label="Dia.Beauty">
                        <img class="brand__mark" src="/assets/logos/lotus-mark.png" alt="" width="356" height="220">
                        <img class="brand__word" src="/assets/logos/wordmark.png" alt="Dia.Beauty" width="1016" height="209">
                    </a>
                    <p class="footer-brand__tagline" lang="en">${t('footer.tagline')}</p>
                    <p>${t('footer.about')}</p>
                </div>

                <nav class="footer-col" aria-label="${t('footer.shop')}">
                    <p class="footer-col__title">${t('footer.shop')}</p>
                    <ul>
                        <li><a href="#/shop">${t('nav.shop')}</a></li>
                        <li><a href="#/shop?bestseller=true">${t('nav.bestsellers')}</a></li>
                        <li><a href="#/about">${t('nav.about')}</a></li>
                    </ul>
                </nav>

                <nav class="footer-col" aria-label="${t('nav.categories')}">
                    <p class="footer-col__title">${t('nav.categories')}</p>
                    <ul>${categories}</ul>
                </nav>

                <nav class="footer-col" aria-label="${t('footer.help')}">
                    <p class="footer-col__title">${t('footer.help')}</p>
                    <ul>
                        <li><a href="#/delivery">${t('footer.delivery')}</a></li>
                        <li><a href="#/returns">${t('footer.returns')}</a></li>
                        <li><a href="#/faq">${t('footer.faq')}</a></li>
                        <li><a href="#/contact">${t('footer.contact')}</a></li>
                    </ul>
                </nav>

                <div class="footer-col footer-contact">
                    <p class="footer-col__title">${t('footer.contact')}</p>
                    ${contacts.length ? `<ul>${contacts.join('')}</ul>` : `<p class="small-text">${t('footer.contactSoon')}</p>`}
                </div>
            </div>

            <div class="footer-bottom">
                <p>© ${year} Dia.Beauty. ${t('footer.rights')}</p>
                <ul>
                    <li><a href="#/privacy">${t('footer.privacy')}</a></li>
                    <li><a href="#/terms">${t('footer.terms')}</a></li>
                </ul>
            </div>
        </div>`;
}
