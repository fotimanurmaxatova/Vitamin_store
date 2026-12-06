// Central API client. Every request to the backend goes through request(),
// so headers, the JWT, error handling and expired sessions live in one place.
// Only endpoints that exist in server/src/routes are listed here.
import { storage } from './utils/storage.js';
import { t, getLanguage } from './i18n/index.js';

const BASE = '';                 // same origin: Express serves both the API and this site
const TOKEN_KEY = 'dia.token';   // the JWT only; passwords are never stored in the browser
const USER_KEY = 'dia.user';

export class ApiError extends Error {
    constructor(status, message, errors = []) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;    // [{ field, message }] from express-validator
    }
}

// "Remember me" keeps the token in localStorage (survives closing the browser);
// otherwise it lives in sessionStorage and is gone when the tab closes.
const tab = {
    get: (k) => { try { return JSON.parse(window.sessionStorage.getItem(k)); } catch { return null; } },
    set: (k, v) => { try { window.sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* unavailable */ } },
    remove: (k) => { try { window.sessionStorage.removeItem(k); } catch { /* unavailable */ } }
};

export const session = {
    get token() { return storage.get(TOKEN_KEY) || tab.get(TOKEN_KEY); },
    get user() { return storage.get(USER_KEY) || tab.get(USER_KEY); },
    save(token, user, remember = true) {
        this.clear(false);
        const store = remember ? storage : tab;
        store.set(TOKEN_KEY, token); store.set(USER_KEY, user);
        emit('dia:auth-changed');
    },
    setUser(user) {
        (storage.get(TOKEN_KEY) ? storage : tab).set(USER_KEY, user);
        emit('dia:auth-changed');
    },
    clear(notify = true) {
        [storage, tab].forEach((s) => { s.remove(TOKEN_KEY); s.remove(USER_KEY); });
        if (notify) emit('dia:auth-changed');
    },
    get isAdmin() { return this.user?.role === 'admin'; }
};

const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

const toQuery = (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '' && v !== false) q.set(k, Array.isArray(v) ? v.join(',') : v);
    });
    const s = q.toString();
    return s ? `?${s}` : '';
};

async function request(path, { method = 'GET', body, auth = false, signal } = {}) {
    // Accept-Language tells the server which language to return product texts in.
    const headers = { Accept: 'application/json', 'Accept-Language': getLanguage() };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) {
        const token = session.token;
        if (!token) throw new ApiError(401, t('errors.session'));
        headers.Authorization = `Bearer ${token}`;
    }

    let res;
    try {
        res = await fetch(BASE + path, {
            method, headers, signal,
            body: body === undefined ? undefined : JSON.stringify(body)
        });
    } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw new ApiError(0, t('errors.network'));
    }

    let data = null;
    try { data = await res.json(); } catch { /* empty or non-JSON body */ }

    if (!res.ok) {
        // An expired or invalid token: forget it and let the UI ask for login again.
        if (res.status === 401 && auth) {
            session.clear();
            emit('dia:auth-expired');
            throw new ApiError(401, t('errors.session'));
        }
        if (res.status === 429) throw new ApiError(429, t('errors.tooMany'));
        const message = data?.message || (res.status >= 500 ? t('errors.server') : `HTTP ${res.status}`);
        throw new ApiError(res.status, message, data?.errors || []);
    }
    return data;
}

export const api = {
    // Public catalogue
    settings: () => request('/api/settings'),
    categories: ({ tree = true } = {}) => request(`/api/categories${toQuery({ tree })}`),
    products: (params = {}, opts) => request(`/api/products${toQuery(params)}`, opts),
    product: (id) => request(`/api/products/${encodeURIComponent(id)}`),
    brands: (category) => request(`/api/products/brands${toQuery({ category })}`),

    // Authentication
    register: (body) => request('/api/auth/register', { method: 'POST', body }),
    login: (body) => request('/api/auth/login', { method: 'POST', body }),
    me: () => request('/api/auth/me', { auth: true }),
    updateMe: (body) => request('/api/auth/me', { method: 'PATCH', body, auth: true }),

    // Customer
    cards: () => request('/api/cards', { auth: true }),
    addCard: (body) => request('/api/cards', { method: 'POST', body, auth: true }),
    topUpCard: (id, amount) => request(`/api/cards/${id}/top-up`, { method: 'PATCH', body: { amount }, auth: true }),
    removeCard: (id) => request(`/api/cards/${id}`, { method: 'DELETE', auth: true }),
    createOrder: (body) => request('/api/orders', { method: 'POST', body, auth: true }),
    myOrders: (params = {}) => request(`/api/orders${toQuery(params)}`, { auth: true }),
    order: (id) => request(`/api/orders/${id}`, { auth: true }),
    cancelOrder: (id) => request(`/api/orders/${id}/cancel`, { method: 'PATCH', auth: true }),
    wishlist: () => request('/api/wishlist', { auth: true }),
    addToWishlist: (id) => request(`/api/wishlist/${id}`, { method: 'PUT', auth: true }),
    removeFromWishlist: (id) => request(`/api/wishlist/${id}`, { method: 'DELETE', auth: true }),
    sendMessage: (body) => request('/api/contact', { method: 'POST', body }),

    // Admin
    admin: {
        stats: () => request('/api/admin/stats', { auth: true }),
        products: (params = {}) => request(`/api/admin/products${toQuery(params)}`, { auth: true }),
        product: (id) => request(`/api/admin/products/${id}`, { auth: true }),
        createProduct: (body) => request('/api/products', { method: 'POST', body, auth: true }),
        updateProduct: (id, body) => request(`/api/products/${id}`, { method: 'PUT', body, auth: true }),
        deleteProduct: (id) => request(`/api/products/${id}`, { method: 'DELETE', auth: true }),
        createCategory: (body) => request('/api/categories', { method: 'POST', body, auth: true }),
        updateCategory: (id, body) => request(`/api/categories/${id}`, { method: 'PUT', body, auth: true }),
        deleteCategory: (id) => request(`/api/categories/${id}`, { method: 'DELETE', auth: true }),
        orders: (params = {}) => request(`/api/admin/orders${toQuery(params)}`, { auth: true }),
        setOrderStatus: (id, status) => request(`/api/orders/${id}/status`, { method: 'PATCH', body: { status }, auth: true }),
        saveSettings: (body) => request('/api/admin/settings', { method: 'PUT', body, auth: true }),
        messages: () => request('/api/admin/messages', { auth: true }),
        markMessageRead: (id) => request(`/api/admin/messages/${id}/read`, { method: 'PATCH', auth: true }),
        deleteMessage: (id) => request(`/api/admin/messages/${id}`, { method: 'DELETE', auth: true })
    }
};
