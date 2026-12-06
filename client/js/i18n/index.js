// Tiny translation helper. t('nav.shop') -> "Do‘kon".
// Variables: t('cart.count', { n: 3 }) replaces {n}.
import uz from './uz.js';

const dictionaries = { uz };
let current = 'uz';

export const setLanguage = (lang) => { if (dictionaries[lang]) current = lang; };
export const getLanguage = () => current;

export const t = (key, vars = {}) => {
    const text = dictionaries[current][key] ?? dictionaries.uz[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (_, name) => (name in vars ? vars[name] : `{${name}}`));
};

// Fills elements marked with data-i18n="key" (static HTML text).
export const translateDom = (root = document) => {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    root.querySelectorAll('[data-i18n-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
};
