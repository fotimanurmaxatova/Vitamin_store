// DOM helpers. Every value coming from the API is passed through esc()
// before it is put into innerHTML, which prevents stored XSS.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ENTITIES[ch]);

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

// Only http(s) links and the site's own /assets/ photos are rendered;
// anything else (javascript:, data:, ...) falls back to the placeholder.
export const safeUrl = (url) => {
    const u = String(url || '');
    return /^https?:\/\//i.test(u) || /^\/assets\/images\/[\w./-]+$/.test(u) ? u : '';
};

export const icon = (name, cls = 'icon') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
