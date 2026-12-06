// Entry point: loads shared data once, draws the header/footer and starts the router.
import { api } from './api.js';
import { t, translateDom, getLanguage } from './i18n/index.js';
import { esc, icon, qs } from './utils/dom.js';
import { renderHeader, renderFooter } from './components/index.js';
import { updateCounts, setActiveNav, watchScroll, initSearch } from './components/header.js';
import { renderCart, initCart } from './components/cart.js';
import { toast } from './components/toast.js';
import { route, setNotFound, onRouteChange, startRouter } from './router.js';
import { renderHome } from './pages/home.js';
import { renderShop } from './pages/shop.js';
import { renderProduct } from './pages/product.js';
import { renderCartPage } from './pages/cart.js';
import { renderCheckout } from './pages/checkout.js';
import { renderLogin, renderRegister } from './pages/auth.js';
import { renderAccount } from './pages/account.js';
import { renderAdmin } from './pages/admin.js';
import { renderAbout, renderContact, renderFaq, renderWishlist, renderSuccess } from './pages/info.js';
import { renderNotFound } from './pages/simple.js';
import { renderLegal } from './pages/legal.js';
import { setShared } from './shared.js';

// Close any open drawer when the page changes.
const closeOverlays = () => {
    document.querySelectorAll('.offcanvas.show').forEach((el) => window.bootstrap.Offcanvas.getInstance(el)?.hide());
};

// The admin writes the bar as one setting; "|" separates the items.
const showAnnouncement = (text) => {
    const items = String(text || '').split('|').map((x) => x.trim()).filter(Boolean).slice(0, 4);
    if (!items.length) return;
    qs('#announcement-list').innerHTML = items
        .map((item) => `<li>${icon('star')}${esc(item)}</li>`).join('');
    qs('#announcement').hidden = false;
};

async function loadShared() {
    // The three requests run in parallel; the site still renders if one fails.
    const [settings, tree, vitaminBrands, skincareBrands, makeupBrands] = await Promise.allSettled([
        api.settings(), api.categories({ tree: true }),
        api.brands('vitamins'), api.brands('skincare'), api.brands('makeup')
    ]);
    const value = (r) => (r.status === 'fulfilled' ? r.value.data : null);
    const cosmeticBrands = [...(value(skincareBrands) || []), ...(value(makeupBrands) || [])]
        .filter((b, i, all) => all.findIndex((x) => x.name === b.name) === i)
        .sort((a, b) => a.name.localeCompare(b.name));
    // English visitors see the admin's English texts (address_en, ...) where they exist.
    const rawSettings = value(settings) || {};
    const localSettings = { ...rawSettings };
    if (getLanguage() === 'en') {
        ['address', 'working_hours', 'announcement', 'delivery_info', 'return_policy'].forEach((k) => {
            if (rawSettings[`${k}_en`]) localSettings[k] = rawSettings[`${k}_en`];
        });
    }
    return {
        settings: localSettings,
        tree: value(tree) || [],
        brands: {
            vitamins: value(vitaminBrands) || [],
            skincare: value(skincareBrands) || [],
            makeup: value(makeupBrands) || [],
            cosmetics: cosmeticBrands
        }
    };
}

async function boot() {
    translateDom();
    renderHeader();                     // draw immediately, refine once data arrives
    renderCart();
    initCart();
    watchScroll();
    initSearch();

    const shared = await loadShared();
    renderHeader(shared);
    renderFooter(shared);
    showAnnouncement(shared.settings.announcement);
    setShared(shared);

    route('/', renderHome);
    route('/shop', renderShop);
    // old addresses keep working: they open the matching Shop section
    const redirect = (to) => async () => { window.location.replace(to); };
    route('/vitamins', redirect('#/shop?category=vitamins'));
    route('/cosmetics', redirect('#/shop?category=skincare'));
    route('/bestsellers', redirect('#/shop?bestseller=true'));
    route('/product', renderProduct);
    route('/cart', renderCartPage);
    route('/login', renderLogin);
    route('/register', renderRegister);
    route('/account', renderAccount);
    route('/admin', renderAdmin);
    route('/wishlist', renderWishlist);
    route('/about', renderAbout);
    route('/contact', renderContact);
    route('/faq', renderFaq);
    route('/order-success', renderSuccess);
    route('/checkout', renderCheckout);
    ['delivery', 'returns', 'privacy', 'terms'].forEach((p) => route(`/${p}`, renderLegal(p)));
    setNotFound(renderNotFound);

    onRouteChange((path) => { closeOverlays(); setActiveNav(path); });
    window.addEventListener('dia:store-changed', () => { updateCounts(); renderCart(); });
    window.addEventListener('dia:auth-changed', updateCounts);
    window.addEventListener('dia:auth-expired', () => toast(t('errors.session'), { type: 'error' }));

    startRouter();
}

boot();
