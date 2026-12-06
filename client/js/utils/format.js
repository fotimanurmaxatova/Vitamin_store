// Formatting helpers for Uzbek customers.

const NBSP = ' ';

// 125000 -> "125 000 so‘m" (no-break spaces keep the price on one line)
export const formatSom = (amount) => {
    const n = Math.round(Number(amount) || 0);
    const grouped = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    return `${n < 0 ? '−' : ''}${grouped}${NBSP}so‘m`;
};

// Discount percent shown on sale items, only when a real compare price exists
export const discountPercent = (price, compareAt) => {
    if (!compareAt || compareAt <= price) return 0;
    return Math.round((1 - price / compareAt) * 100);
};

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
// "3-dekabr, 2026"
export const formatDate = (value) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getDate()}-${MONTHS[d.getMonth()]}, ${d.getFullYear()}`;
};
