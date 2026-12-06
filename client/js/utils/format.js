// Formatting helpers: prices in so‘m / UZS and dates in the visitor's language.
import { getLanguage } from '../i18n/index.js';

const NBSP = ' ';

// 125000 -> "125 000 so‘m" (no-break spaces keep the price on one line)
export const formatSom = (amount) => {
    const n = Math.round(Number(amount) || 0);
    const grouped = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    return `${n < 0 ? '−' : ''}${grouped}${NBSP}${getLanguage() === 'en' ? 'UZS' : 'so‘m'}`;
};

// Discount percent shown on sale items, only when a real compare price exists
export const discountPercent = (price, compareAt) => {
    if (!compareAt || compareAt <= price) return 0;
    return Math.round((1 - price / compareAt) * 100);
};

const MONTHS = {
    uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
};
// "3-dekabr, 2026" / "3 December 2026"
export const formatDate = (value) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return getLanguage() === 'en'
        ? `${d.getDate()} ${MONTHS.en[d.getMonth()]} ${d.getFullYear()}`
        : `${d.getDate()}-${MONTHS.uz[d.getMonth()]}, ${d.getFullYear()}`;
};
