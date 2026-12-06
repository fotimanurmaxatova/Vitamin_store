// Hash router: "#/shop?category=skincare" -> path "/shop", query { category: 'skincare' }.
// Hash URLs work on any static host and never hit the API server's 404.
const routes = new Map();
let notFound = null;
let onChange = () => {};

export const route = (path, render) => routes.set(path, render);
export const setNotFound = (render) => { notFound = render; };
export const onRouteChange = (fn) => { onChange = fn; };

export const parseHash = () => {
    const raw = window.location.hash.replace(/^#/, '') || '/';
    const [path, query = ''] = raw.split('?');
    return { path: path || '/', query: Object.fromEntries(new URLSearchParams(query)) };
};

let current = 0;
async function resolve() {
    const { path, query } = parseHash();
    const render = routes.get(path) || notFound;
    const main = document.getElementById('main');
    const token = ++current;   // ignore a slow page if the user already navigated away
    onChange(path, query);
    try {
        await render(main, query, () => token === current);
    } catch (error) {
        console.error(error);
    }
    if (token === current) {
        window.scrollTo(0, 0);
        main.focus({ preventScroll: true });
    }
}

export const startRouter = () => {
    window.addEventListener('hashchange', resolve);
    resolve();
};
