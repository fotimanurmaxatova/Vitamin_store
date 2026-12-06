// localStorage can be unavailable (private mode, blocked storage), so every
// access is wrapped; the site keeps working, it just forgets between visits.
export const storage = {
    get(key, fallback = null) {
        try {
            const raw = window.localStorage.getItem(key);
            return raw === null ? fallback : JSON.parse(raw);
        } catch { return fallback; }
    },
    set(key, value) {
        try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
    },
    remove(key) {
        try { window.localStorage.removeItem(key); } catch { /* storage unavailable */ }
    }
};
