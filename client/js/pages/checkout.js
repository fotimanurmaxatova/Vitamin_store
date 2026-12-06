// Checkout: delivery details, payment card (choose / add / top up),
// order summary and "place order". The server recalculates the total from
// the database, checks stock and charges the card in one transaction.
import { t } from '../i18n/index.js';
import { api, session } from '../api.js';
import { esc, icon, qs, safeUrl } from '../utils/dom.js';
import { formatSom } from '../utils/format.js';
import { cart } from '../store.js';
import { getProducts } from '../catalog.js';
import { cardFormHtml, bindCardForm, cardLabel, cardBalance } from '../components/cardForm.js';
import { toast } from '../components/toast.js';

export const REGIONS = [
    'Toshkent shahri', 'Toshkent viloyati', 'Andijon viloyati', 'Buxoro viloyati', 'Farg‘ona viloyati',
    'Jizzax viloyati', 'Xorazm viloyati', 'Namangan viloyati', 'Navoiy viloyati', 'Qashqadaryo viloyati',
    'Qoraqalpog‘iston Respublikasi', 'Samarqand viloyati', 'Sirdaryo viloyati', 'Surxondaryo viloyati'
];

const PHONE_RE = /^\+998\d{9}$/;

export async function renderCheckout(main, _q, isCurrent) {
    document.title = `${t('checkout.title')} — Dia.Beauty`;
    if (!session.token) {
        window.location.hash = `#/login?next=${encodeURIComponent('/checkout')}`;
        return;
    }
    const items = cart.items();
    if (!items.length) { window.location.hash = '#/cart'; return; }

    main.innerHTML = `<p class="page-loading">${t('common.loading')}</p>`;
    const [products, cardsRes, meRes] = await Promise.all([
        getProducts(items.map((i) => i.id)),
        api.cards().catch(() => ({ data: [] })),
        api.me().catch(() => ({ user: session.user || {} }))
    ]);
    if (!isCurrent()) return;

    const byId = new Map(products.filter(Boolean).map((p) => [p.id, p]));
    const lines = items.filter((i) => byId.has(i.id)).map((i) => ({ ...i, p: byId.get(i.id) }));
    const total = lines.reduce((sum, l) => sum + l.p.price * l.qty, 0);
    const user = meRes.user || {};
    const hasSaved = Boolean(user.default_region && user.default_city && user.default_address);
    const savedText = [user.default_region, user.default_city, user.default_address].filter(Boolean).join(', ');
    let cards = cardsRes.data || [];
    let selected = cards.find((c) => c.balance >= total)?.id || cards[0]?.id || null;

    main.innerHTML = `
        <div class="container-xl">
            <ol class="breadcrumbs">
                <li><a href="#/">${t('nav.home')}</a></li>
                <li><a href="#/cart">${t('cartPage.title')}</a></li>
                <li aria-current="page">${t('checkout.title')}</li>
            </ol>
            <header class="page-head"><h1>${t('checkout.title')}</h1></header>

            <div class="checkout">
                <div class="checkout__main">
                    <!-- delivery form; the "place order" button in the summary submits it via form="checkout-form" -->
                    <form class="panel" id="checkout-form" aria-labelledby="co-delivery" novalidate>
                        <h2 id="co-delivery">${t('checkout.delivery')}</h2>
                        ${hasSaved ? `
                            <div class="saved-address" id="co-saved">
                                <span class="saved-address__icon">${icon('pin')}</span>
                                <div>
                                    <small class="muted">${t('checkout.savedAddress')}</small>
                                    <strong>${esc(savedText)}</strong>
                                    <span class="small-text">${esc(user.full_name || '')}, ${esc(user.phone || '')}</span>
                                </div>
                                <button class="btn-dia btn-dia--sm" type="button" id="co-change">${t('checkout.changeAddress')}</button>
                            </div>` : ''}
                        <div class="form-grid" id="co-fields" ${hasSaved ? 'hidden' : ''}>
                            ${hasSaved ? `<p class="small-text muted field--full mb-3">${t('checkout.otherAddressHint')}</p>` : ''}
                            <div class="field"><label for="co-name">${t('checkout.recipient')}</label>
                                <input class="input" id="co-name" value="${esc(user.full_name || '')}" readonly></div>
                            <div class="field"><label for="co-phone">${t('checkout.phone')}</label>
                                <input class="input" id="co-phone" name="contact_phone" type="tel" inputmode="tel" autocomplete="tel"
                                       value="${esc(user.phone || '+998')}" aria-describedby="co-phone-err">
                                <span class="field__error" id="co-phone-err"></span></div>
                            <div class="field"><label for="co-region">${t('checkout.region')}</label>
                                <select class="input" id="co-region" name="region" aria-describedby="co-region-err">
                                    <option value="">${t('checkout.regionPick')}</option>
                                    ${REGIONS.map((r) => `<option>${r}</option>`).join('')}
                                </select>
                                <span class="field__error" id="co-region-err"></span></div>
                            <div class="field"><label for="co-city">${t('checkout.city')}</label>
                                <input class="input" id="co-city" name="city" maxlength="80" autocomplete="address-level2" aria-describedby="co-city-err">
                                <span class="field__error" id="co-city-err"></span></div>
                            <div class="field field--full"><label for="co-address">${t('checkout.address')}</label>
                                <input class="input" id="co-address" name="shipping_address" maxlength="250" autocomplete="street-address" aria-describedby="co-address-err">
                                <span class="field__error" id="co-address-err"></span></div>
                            <div class="field field--full"><label for="co-notes">${t('checkout.notes')}</label>
                                <textarea class="input" id="co-notes" name="notes" maxlength="500" rows="2" placeholder="${t('checkout.notesHint')}"></textarea></div>
                            <label class="check field--full">
                                <input type="checkbox" name="save_default" ${hasSaved ? '' : 'checked'}>
                                ${hasSaved ? t('checkout.saveNewDefault') : t('checkout.saveAsDefault')}
                            </label>
                            ${hasSaved ? `<button class="filters__more field--full text-start" type="button" id="co-use-saved">${t('checkout.useSaved')}</button>` : ''}
                        </div>
                        ${hasSaved ? `<div class="field mt-3" id="co-notes-saved"><label for="co-notes2">${t('checkout.notes')}</label>
                            <textarea class="input" id="co-notes2" maxlength="500" rows="2" placeholder="${t('checkout.notesHint')}"></textarea></div>` : ''}
                    </form>

                    <section class="panel" aria-labelledby="co-pay">
                        <h2 id="co-pay">${t('checkout.payment')}</h2>
                        <div id="co-cards"></div>
                        <details class="add-card" id="co-add" ${cards.length ? '' : 'open'}>
                            <summary class="btn-dia btn-dia--sm">${icon('card')}${t('checkout.addCard')}</summary>
                            <div class="add-card__body" id="co-card-slot"></div>
                        </details>
                    </section>
                </div>

                <aside class="panel checkout__summary" aria-labelledby="co-sum">
                    <h2 id="co-sum">${t('checkout.summary')}</h2>
                    <ul class="mini-lines">
                        ${lines.map(({ p, qty }) => `
                            <li>
                                <span class="mini-lines__img">${safeUrl(p.image_url) ? `<span class="blend d-block w-100 h-100"><img src="${esc(safeUrl(p.image_url))}" alt=""></span>` : ''}<b>${qty}</b></span>
                                <span class="mini-lines__name"><small>${esc(p.brand || '')}</small>${esc(p.name)}</span>
                                <strong>${formatSom(p.price * qty)}</strong>
                            </li>`).join('')}
                    </ul>
                    <dl class="summary-list">
                        <div><dt>${t('cartPage.items', { n: lines.reduce((n, l) => n + l.qty, 0) })}</dt><dd>${formatSom(total)}</dd></div>
                        <div><dt>${t('cartPage.delivery')}</dt><dd>${t('cartPage.deliveryValue')}</dd></div>
                        <div class="summary-total"><dt>${t('cartPage.total')}</dt><dd>${formatSom(total)}</dd></div>
                    </dl>
                    <div class="form-alert" id="co-alert" role="alert" hidden></div>
                    <button class="btn-dia btn-dia--primary btn-dia--block" type="submit" form="checkout-form" id="co-submit">${t('checkout.place')}${icon('arrow')}</button>
                    <p class="small-text muted text-center mt-3 mb-0">${t('cart.deliveryNote')}</p>
                </aside>
            </div>
        </div>`;

    const form = qs('#checkout-form', main);
    const alertBox = qs('#co-alert', main);

    // Saved address: shown as a summary; "change" opens the fields (prefilled)
    let editing = !hasSaved;
    if (hasSaved) {
        form.region.value = user.default_region;
        form.city.value = user.default_city;
        form.shipping_address.value = user.default_address;
        const fields = qs('#co-fields', main);
        const toggle = (open) => {
            editing = open;
            fields.hidden = !open;
            qs('#co-saved', main).hidden = open;
            qs('#co-notes-saved', main).hidden = open;
            if (open) form.region.focus();
            else {
                form.region.value = user.default_region;
                form.city.value = user.default_city;
                form.shipping_address.value = user.default_address;
                form.contact_phone.value = user.phone || '+998';
                form.save_default.checked = false;
            }
        };
        qs('#co-change', main).addEventListener('click', () => toggle(true));
        qs('#co-use-saved', main).addEventListener('click', () => toggle(false));
    }
    const showAlert = (msg) => { alertBox.textContent = msg; alertBox.hidden = !msg; };

    /* ----- payment cards ----- */
    const drawCards = () => {
        const box = qs('#co-cards', main);
        if (!cards.length) { box.innerHTML = `<p class="muted">${t('checkout.noCards')}</p>`; return; }
        box.innerHTML = `
            <fieldset class="card-options"><legend class="visually-hidden">${t('checkout.chooseCard')}</legend>
                ${cards.map((c) => {
                    const low = c.balance < total;
                    return `
                    <label class="card-option${low ? ' is-low' : ''}">
                        <input type="radio" name="card_id" value="${c.id}" ${c.id === selected ? 'checked' : ''}>
                        <span class="card-option__body">
                            <strong>${esc(cardLabel(c))}</strong>
                            <small>${esc(c.holder_name)}</small>
                        </span>
                        <span class="card-option__balance">${cardBalance(c)}</span>
                    </label>
                    ${low && c.id === selected ? `
                        <div class="card-topup">
                            <p class="small-text mb-2">${t('checkout.lowBalance', { balance: formatSom(c.balance), total: formatSom(total) })}</p>
                            <div class="d-flex gap-2">
                                <input class="input" type="number" min="1000" step="1000" inputmode="numeric" id="co-topup"
                                       value="${Math.ceil((total - c.balance) / 1000) * 1000}" aria-label="${t('card.topUpAmount')}">
                                <button class="btn-dia btn-dia--sm" type="button" data-topup="${c.id}">${t('checkout.topUp')}</button>
                            </div>
                        </div>` : ''}`;
                }).join('')}
            </fieldset>`;
    };
    drawCards();

    qs('#co-card-slot', main).innerHTML = cardFormHtml('co');
    bindCardForm(main, 'co', (card) => {
        cards = [card, ...cards];
        selected = card.id;
        qs('#co-add', main).open = false;
        drawCards();
        toast(t('card.added'));
    });

    main.addEventListener('change', (e) => {
        if (e.target.name === 'card_id') { selected = Number(e.target.value); drawCards(); showAlert(''); }
    });
    main.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-topup]');
        if (!btn) return;
        const amount = Number(qs('#co-topup', main).value);
        if (!(amount >= 1000)) { toast(t('card.err.amount'), { type: 'error' }); return; }
        btn.disabled = true;
        try {
            const { data } = await api.topUpCard(Number(btn.dataset.topup), amount);
            cards = cards.map((c) => (c.id === data.id ? data : c));
            drawCards();
            toast(t('card.toppedUp'));
        } catch (error) { toast(error.message, { type: 'error' }); btn.disabled = false; }
    });

    /* ----- place order ----- */
    const setErr = (name, msg) => {
        const el = form.elements[name];
        el.setAttribute('aria-invalid', msg ? 'true' : 'false');
        const slot = qs(`#${el.getAttribute('aria-describedby')}`, form);
        if (slot) slot.textContent = msg || '';
        return !msg;
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        showAlert('');
        const phone = form.contact_phone.value.replace(/[\s()-]/g, '');
        let ok = setErr('contact_phone', PHONE_RE.test(phone) ? '' : t('auth.err.phone'));
        ok = setErr('region', form.region.value ? '' : t('checkout.err.region')) && ok;
        ok = setErr('city', form.city.value.trim() ? '' : t('auth.err.required')) && ok;
        ok = setErr('shipping_address', form.shipping_address.value.trim() ? '' : t('auth.err.required')) && ok;
        if (!ok) { qs('[aria-invalid="true"]', form)?.focus(); return; }
        if (!selected) { showAlert(t('checkout.err.card')); return; }

        const submit = qs('#co-submit', main);
        submit.disabled = true;
        submit.textContent = t('checkout.placing');
        try {
            const { data } = await api.createOrder({
                items: lines.map((l) => ({ product_id: l.id, quantity: l.qty })),
                card_id: selected,
                contact_phone: phone,
                region: form.region.value,
                city: form.city.value.trim(),
                shipping_address: form.shipping_address.value.trim(),
                notes: (editing ? form.notes.value : (qs('#co-notes2', main)?.value || '')).trim() || undefined
            });
            // "Is this your usual address?" -> save it on the account
            if (form.save_default.checked && editing) {
                try {
                    const res = await api.updateMe({
                        phone,
                        default_region: form.region.value,
                        default_city: form.city.value.trim(),
                        default_address: form.shipping_address.value.trim()
                    });
                    session.setUser({ ...session.user, ...res.user });
                } catch { /* the order is placed; saving the address is optional */ }
            }
            cart.clear();
            window.location.hash = `#/order-success?id=${data.id}`;
        } catch (error) {
            if (error.status === 402) showAlert(t('checkout.err.payment'));
            else if (error.status === 409) showAlert(`${t('checkout.err.stock')} ${(error.errors || []).map((x) => x.message).join('; ')}`);
            else showAlert(error.message);
            submit.disabled = false;
            submit.innerHTML = `${t('checkout.place')}${icon('arrow')}`;
        }
    });
}
