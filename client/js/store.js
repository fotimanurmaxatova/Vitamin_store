// Client-side state shared by components: the shopping bag and the wishlist.
// Both persist in localStorage, so a guest's bag survives a page refresh.
// Prices are NOT trusted from here: the server reads them from the database
// when the order is placed.
import { storage } from './utils/storage.js';

const CART_KEY = 'dia.cart';          // [{ id, qty }]
const WISH_KEY = 'dia.wishlist';      // [productId, ...]
const MAX_QTY = 100;

const emit = () => window.dispatchEvent(new CustomEvent('dia:store-changed'));

export const cart = {
    items: () => storage.get(CART_KEY, []),
    count: () => cart.items().reduce((n, i) => n + i.qty, 0),
    set(id, qty) {
        const items = cart.items().filter((i) => i.id !== id);
        const q = Math.max(0, Math.min(MAX_QTY, Math.floor(qty)));
        if (q > 0) items.push({ id, qty: q });
        storage.set(CART_KEY, items);
        emit();
    },
    add(id, qty = 1) {
        const current = cart.items().find((i) => i.id === id)?.qty || 0;
        cart.set(id, current + qty);
    },
    remove(id) { cart.set(id, 0); },
    clear() { storage.set(CART_KEY, []); emit(); }
};

export const wishlist = {
    ids: () => storage.get(WISH_KEY, []),
    has: (id) => wishlist.ids().includes(id),
    count: () => wishlist.ids().length,
    toggle(id) {
        const ids = wishlist.ids();
        const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
        storage.set(WISH_KEY, next);
        emit();
        return next.includes(id);
    },
    replace(ids) { storage.set(WISH_KEY, [...new Set(ids)]); emit(); }
};
