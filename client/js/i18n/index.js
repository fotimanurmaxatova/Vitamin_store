// Tiny translation helper. t('nav.shop') -> "Shop".
// Variables: t('cart.count', { n: 3 }) replaces {n}.
// The language is chosen once per visit: a saved choice, otherwise the browser language
// (Uzbek or Russian browsers get Uzbek, everyone else English). Changing it reloads the page.
import uz from './uz.js';
import en from './en.js';

const dictionaries = { uz, en };
export const LANGUAGES = ['uz', 'en'];
const STORAGE_KEY = 'dia.lang';

const detect = () => {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (dictionaries[saved]) return saved;
    } catch { /* storage blocked */ }
    const browser = (navigator.languages?.[0] || navigator.language || 'uz').toLowerCase();
    return /^(uz|ru)/.test(browser) ? 'uz' : 'en';
};

let current = detect();
document.documentElement.lang = current;

export const getLanguage = () => current;

export const setLanguage = (lang) => {
    if (!dictionaries[lang]) return;
    current = lang;
    document.documentElement.lang = lang;
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch { /* storage blocked */ }
};

export const t = (key, vars = {}) => {
    const text = dictionaries[current][key] ?? dictionaries.uz[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? vars[name] : `{${name}}`));
};

// Fills elements marked with data-i18n="key" (static HTML text).
export const translateDom = (root = document) => {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    root.querySelectorAll('[data-i18n-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
    document.title = t('meta.title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
};
