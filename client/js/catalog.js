// Small in-memory cache of product details, so the bag and the cards do not
// fetch the same product twice during one visit.
import { api, ApiError } from './api.js';

const cache = new Map();

export const remember = (products) => products.forEach((p) => cache.set(p.id, p));

export async function getProducts(ids) {
    const missing = ids.filter((id) => !cache.has(id));
    const results = await Promise.allSettled(missing.map((id) => api.product(id)));
    results.forEach((r, i) => {
        if (r.status === 'fulfilled') cache.set(missing[i], r.value.data);
        else if (r.reason instanceof ApiError && r.reason.status === 404) cache.set(missing[i], null);
    });
    return ids.map((id) => cache.get(id)).filter((p) => p !== undefined);
}

export const cached = (id) => cache.get(id);

// Product photos from the Vitacost store are shot on pure white, so they
// blend cleanly into coloured backgrounds; prefer them for decorative spots.
const WHITE_BG_HOST = '/s/files/1/0804/8974/2651/';
export const preferWhiteBg = (list) => [
    ...list.filter((p) => p.image_url?.includes(WHITE_BG_HOST)),
    ...list.filter((p) => p.image_url && !p.image_url.includes(WHITE_BG_HOST))
];
