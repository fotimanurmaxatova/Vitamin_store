// Card form used on the checkout page and in the account (payment methods).
// Checks run in the browser for quick feedback (format, Luhn, expiry) and the
// server checks everything again. Only the last 4 digits are stored there.
import { t } from '../i18n/index.js';
import { api } from '../api.js';
import { icon, qs } from '../utils/dom.js';
import { formatSom } from '../utils/format.js';

export const detectType = (d) => {
    if (/^(8600|5614)/.test(d)) return 'Uzcard';
    if (/^9860/.test(d)) return 'Humo';
    if (/^4/.test(d)) return 'Visa';
    if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
    return '';
};

export const luhn = (digits) => {
    let sum = 0;
    for (let i = 0; i < digits.length; i += 1) {
        let n = Number(digits[digits.length - 1 - i]);
        if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
        sum += n;
    }
    return sum % 10 === 0;
};

const expiryOk = (v) => {
    const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(v);
    if (!m) return false;
    const end = new Date(2000 + Number(m[2]), Number(m[1]), 0, 23, 59, 59);
    return end >= new Date();
};

// Short summary of a stored card
export const cardLabel = (c) => `${c.card_type} •••• ${c.last4}`;
export const cardBalance = (c) => formatSom(c.balance);

export function cardFormHtml(prefix = 'cf') {
    return `
        <form class="card-form" id="${prefix}-form" novalidate>
            <div class="form-alert" role="alert" hidden></div>
            <div class="field">
                <label for="${prefix}-number">${t('card.number')}</label>
                <div class="input-icon">${icon('card')}
                    <input class="input" id="${prefix}-number" name="card_number" inputmode="numeric" autocomplete="cc-number"
                           placeholder="8600 0000 0000 0000" maxlength="19" aria-describedby="${prefix}-number-err">
                    <span class="card-form__type" aria-live="polite"></span>
                </div>
                <span class="field__error" id="${prefix}-number-err"></span>
            </div>
            <div class="field">
                <label for="${prefix}-holder">${t('card.holder')}</label>
                <input class="input" id="${prefix}-holder" name="holder_name" autocomplete="cc-name" maxlength="100"
                       placeholder="ALI VALIYEV" aria-describedby="${prefix}-holder-err">
                <span class="field__error" id="${prefix}-holder-err"></span>
            </div>
            <div class="form-grid form-grid--3">
                <div class="field">
                    <label for="${prefix}-expiry">${t('card.expiry')}</label>
                    <input class="input" id="${prefix}-expiry" name="expiry" inputmode="numeric" autocomplete="cc-exp"
                           placeholder="OO/YY" maxlength="5" aria-describedby="${prefix}-expiry-err">
                    <span class="field__error" id="${prefix}-expiry-err"></span>
                </div>
                <div class="field" data-cvv hidden>
                    <label for="${prefix}-cvv">${t('card.cvv')}</label>
                    <input class="input" id="${prefix}-cvv" name="cvv" type="password" inputmode="numeric" autocomplete="cc-csc"
                           maxlength="3" aria-describedby="${prefix}-cvv-err">
                    <span class="field__error" id="${prefix}-cvv-err"></span>
                </div>
                <div class="field">
                    <label for="${prefix}-balance">${t('card.balance')}</label>
                    <input class="input" id="${prefix}-balance" name="balance" type="number" min="0" step="1000" inputmode="numeric"
                           placeholder="500000" aria-describedby="${prefix}-balance-err">
                    <span class="field__error" id="${prefix}-balance-err"></span>
                </div>
            </div>
            <p class="small-text muted d-flex align-items-center gap-2">${icon('shield')}${t('card.secure')}</p>
            <button class="btn-dia btn-dia--primary" type="submit">${t('card.add')}</button>
        </form>`;
}

// Wires the form; onAdded(card) runs after the server saved the card.
export function bindCardForm(root, prefix, onAdded) {
    const form = qs(`#${prefix}-form`, root);
    const num = form.card_number;
    const exp = form.expiry;
    const typeBadge = qs('.card-form__type', form);
    const cvvField = qs('[data-cvv]', form);

    // "8600123412341234" -> "8600 1234 1234 1234"
    num.addEventListener('input', () => {
        const digits = num.value.replace(/\D/g, '').slice(0, 16);
        num.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
        const type = detectType(digits);
        typeBadge.textContent = type;
        cvvField.hidden = !(type === 'Visa' || type === 'Mastercard');
    });
    // "1229" -> "12/29"
    exp.addEventListener('input', () => {
        const d = exp.value.replace(/\D/g, '').slice(0, 4);
        exp.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
    });

    const setErr = (name, msg) => {
        const input = form[name];
        const slot = qs(`#${prefix}-${name === 'card_number' ? 'number' : name === 'holder_name' ? 'holder' : name}-err`, form);
        input.setAttribute('aria-invalid', msg ? 'true' : 'false');
        slot.textContent = msg || '';
        return !msg;
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const alert = qs('.form-alert', form);
        alert.hidden = true;
        const digits = num.value.replace(/\D/g, '');
        const type = detectType(digits);
        const needsCvv = type === 'Visa' || type === 'Mastercard';
        const body = {
            card_number: digits,
            holder_name: form.holder_name.value.trim().toUpperCase(),
            expiry: exp.value.trim(),
            balance: Number(form.balance.value)
        };
        if (needsCvv) body.cvv = form.cvv.value.trim();

        let ok = setErr('card_number', digits.length === 16 && type && luhn(digits) ? '' : t('card.err.number'));
        ok = setErr('holder_name', /^[A-Z' .-]{2,100}$/.test(body.holder_name) ? '' : t('card.err.holder')) && ok;
        ok = setErr('expiry', expiryOk(body.expiry) ? '' : t('card.err.expiry')) && ok;
        if (needsCvv) ok = setErr('cvv', /^\d{3}$/.test(body.cvv) ? '' : t('card.err.cvv')) && ok;
        ok = setErr('balance', form.balance.value !== '' && body.balance >= 0 && body.balance <= 1e9 ? '' : t('card.err.balance')) && ok;
        if (!ok) { qs('[aria-invalid="true"]', form)?.focus(); return; }

        const btn = qs('button[type="submit"]', form);
        btn.disabled = true;
        try {
            const { data } = await api.addCard(body);
            form.reset();
            typeBadge.textContent = '';
            cvvField.hidden = true;
            onAdded(data);
        } catch (error) {
            alert.textContent = error.message;
            alert.hidden = false;
        } finally {
            btn.disabled = false;
        }
    });
}
