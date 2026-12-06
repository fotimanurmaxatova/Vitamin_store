// Small notifications (added to cart, errors). Announced to screen readers
// through the aria-live region in index.html.
import { esc, qs } from '../utils/dom.js';

export function toast(message, { type = 'info', timeout = 3500 } = {}) {
    const region = qs('#toast-region');
    const el = document.createElement('div');
    el.className = `toast-dia${type === 'error' ? ' toast-dia--error' : ''}`;
    el.innerHTML = esc(message);
    region.append(el);
    window.setTimeout(() => el.remove(), timeout);
}
