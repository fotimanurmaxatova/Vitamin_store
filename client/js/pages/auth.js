// Login and registration pages (split layout from the mockup).
// Client-side checks give quick feedback; the server validates everything again.
import { t } from '../i18n/index.js';
import { api, session } from '../api.js';
import { icon, qs, qsa } from '../utils/dom.js';
import { toast } from '../components/toast.js';

const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;
const PHONE_RE = /^\+998\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_RE = /^(?=.*[A-Za-z])(?=.*\d).{8,128}$/;

const media = (img) => `
    <div class="auth__media">
        <img src="/assets/images/${img}" alt="">
        <a class="auth__logo" href="#/" aria-label="Dia.Beauty">
            <img class="brand__mark" src="/assets/logos/lotus-mark.png" alt="" width="356" height="220">
            <img class="brand__word" src="/assets/logos/wordmark.png" alt="Dia.Beauty" width="1016" height="209">
            <span lang="en">For Your Best Version</span>
        </a>
    </div>`;

const field = ({ name, label, type = 'text', iconName, autocomplete, hint = '', inputmode = '' }) => `
    <div class="field">
        <label for="f-${name}">${label}</label>
        <div class="input-icon">
            ${icon(iconName)}
            <input class="input" id="f-${name}" name="${name}" type="${type}" autocomplete="${autocomplete}"
                   ${inputmode ? `inputmode="${inputmode}"` : ''} aria-describedby="e-${name}">
            ${type === 'password' ? `<button class="icon-btn toggle-pass" type="button" aria-label="${t('auth.showPassword')}" aria-pressed="false">${icon('eye')}</button>` : ''}
        </div>
        <span class="field__error" id="e-${name}">${hint ? `<span class="muted">${hint}</span>` : ''}</span>
    </div>`;

const showError = (form, name, message) => {
    const input = qs(`[name="${name}"]`, form);
    const slot = qs(`#e-${name}`, form);
    if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (slot && message) slot.textContent = message;
    return !message;
};

const clearErrors = (form) => {
    qsa('[aria-invalid]', form).forEach((el) => el.setAttribute('aria-invalid', 'false'));
    qsa('.field__error', form).forEach((el) => { if (!el.querySelector('.muted')) el.textContent = ''; });
    qs('.form-alert', form).hidden = true;
};

const alertBox = (form, message) => { const box = qs('.form-alert', form); box.textContent = message; box.hidden = false; };

const bindPasswordToggles = (root) => qsa('.toggle-pass', root).forEach((btn) => btn.addEventListener('click', () => {
    const input = btn.parentElement.querySelector('input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
}));

const goNext = (query) => {
    const next = String(query.next || '');
    window.location.hash = next.startsWith('/') ? `#${next}` : session.isAdmin ? '#/admin' : '#/account';
};

export async function renderLogin(main, query) {
    document.title = `${t('auth.loginTitle')} — Dia.Beauty`;
    if (session.token) { goNext(query); return; }
    main.innerHTML = `
        <section class="auth">
            ${media('auth-login.jpg')}
            <div class="auth__form">
                <form class="auth__card" id="login-form" novalidate>
                    <h1>${t('auth.loginTitle')}</h1>
                    <p>${t('auth.loginText')}</p>
                    <div class="form-alert" role="alert" hidden></div>
                    ${field({ name: 'username', label: t('auth.username'), iconName: 'user', autocomplete: 'username' })}
                    ${field({ name: 'password', label: t('auth.password'), type: 'password', iconName: 'lock', autocomplete: 'current-password' })}
                    <div class="auth__row">
                        <label class="check"><input type="checkbox" name="remember" checked>${t('auth.remember')}</label>
                        <a href="#/contact">${t('auth.forgot')}</a>
                    </div>
                    <button class="btn-dia btn-dia--primary btn-dia--block" type="submit">${t('auth.loginBtn')}${icon('arrow')}</button>
                    <p class="auth__alt">${t('auth.noAccount')} <a href="#/register${query.next ? `?next=${encodeURIComponent(query.next)}` : ''}">${t('auth.registerBtn')}</a></p>
                </form>
            </div>
        </section>`;

    const form = qs('#login-form', main);
    bindPasswordToggles(form);
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);
        const username = form.username.value.trim().toLowerCase();
        const password = form.password.value;
        let ok = showError(form, 'username', username ? '' : t('auth.err.required'));
        ok = showError(form, 'password', password ? '' : t('auth.err.required')) && ok;
        if (!ok) return;

        const btn = qs('button[type="submit"]', form);
        btn.disabled = true;
        try {
            const res = await api.login({ username, password });
            session.save(res.token, res.user, form.remember.checked);
            toast(t('auth.welcome', { name: res.user.full_name.split(' ')[0] }));
            goNext(query);
        } catch (error) {
            alertBox(form, error.status === 401 ? t('auth.err.login') : error.message);
        } finally {
            btn.disabled = false;
        }
    });
}

export async function renderRegister(main, query) {
    document.title = `${t('auth.registerTitle')} — Dia.Beauty`;
    if (session.token) { goNext(query); return; }
    main.innerHTML = `
        <section class="auth">
            ${media('auth-register.jpg')}
            <div class="auth__form">
                <form class="auth__card" id="register-form" novalidate>
                    <h1>${t('auth.registerTitle')}</h1>
                    <p>${t('auth.registerText')}</p>
                    <div class="form-alert" role="alert" hidden></div>
                    ${field({ name: 'full_name', label: t('auth.fullName'), iconName: 'user', autocomplete: 'name' })}
                    ${field({ name: 'username', label: t('auth.username'), iconName: 'sparkle', autocomplete: 'username', hint: t('auth.usernameHint') })}
                    <div class="form-grid">
                        ${field({ name: 'phone', label: t('auth.phone'), type: 'tel', iconName: 'phone', autocomplete: 'tel', inputmode: 'tel' })}
                        ${field({ name: 'email', label: t('auth.email'), type: 'email', iconName: 'mail', autocomplete: 'email' })}
                    </div>
                    ${field({ name: 'password', label: t('auth.password'), type: 'password', iconName: 'lock', autocomplete: 'new-password', hint: t('auth.passwordHint') })}
                    ${field({ name: 'password2', label: t('auth.password2'), type: 'password', iconName: 'lock', autocomplete: 'new-password' })}
                    <div class="field">
                        <label class="check"><input type="checkbox" name="terms" aria-describedby="e-terms"><span>${t('auth.terms')}</span></label>
                        <span class="field__error" id="e-terms"></span>
                    </div>
                    <button class="btn-dia btn-dia--primary btn-dia--block" type="submit">${t('auth.registerBtn')}${icon('arrow')}</button>
                    <p class="auth__alt">${t('auth.haveAccount')} <a href="#/login${query.next ? `?next=${encodeURIComponent(query.next)}` : ''}">${t('auth.loginBtn')}</a></p>
                </form>
            </div>
        </section>`;

    const form = qs('#register-form', main);
    bindPasswordToggles(form);
    form.phone.value = '+998 ';

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors(form);
        const v = {
            full_name: form.full_name.value.trim(),
            username: form.username.value.trim().toLowerCase(),
            phone: form.phone.value.replace(/[\s()-]/g, ''),
            email: form.email.value.trim(),
            password: form.password.value
        };
        let ok = true;
        ok = showError(form, 'full_name', v.full_name ? '' : t('auth.err.required')) && ok;
        ok = showError(form, 'username', USERNAME_RE.test(v.username) ? '' : t('auth.err.username')) && ok;
        ok = showError(form, 'phone', PHONE_RE.test(v.phone) ? '' : t('auth.err.phone')) && ok;
        ok = showError(form, 'email', EMAIL_RE.test(v.email) ? '' : t('auth.err.email')) && ok;
        ok = showError(form, 'password', PASSWORD_RE.test(v.password) ? '' : t('auth.err.password')) && ok;
        ok = showError(form, 'password2', form.password2.value === v.password ? '' : t('auth.err.password2')) && ok;
        ok = showError(form, 'terms', form.terms.checked ? '' : t('auth.err.terms')) && ok;
        if (!ok) { qs('[aria-invalid="true"]', form)?.focus(); return; }

        const btn = qs('button[type="submit"]', form);
        btn.disabled = true;
        try {
            await api.register(v);
            const res = await api.login({ username: v.username, password: v.password });
            session.save(res.token, res.user, true);
            toast(t('auth.welcome', { name: v.full_name.split(' ')[0] }));
            goNext(query);
        } catch (error) {
            // map server field errors back onto the form
            const fields = error.errors || [];
            if (error.status === 409) {
                const f = fields[0]?.field || 'email';
                showError(form, f, f === 'username' ? t('auth.err.usernameTaken') : t('auth.err.emailTaken'));
            } else if (fields.length) {
                fields.forEach((f) => showError(form, f.field, f.message));
            } else {
                alertBox(form, error.message);
            }
        } finally {
            btn.disabled = false;
        }
    });
}
