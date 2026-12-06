// Data loaded once on start (settings, category tree, brands) and read by pages.
export const shared = { settings: {}, tree: [], brands: { vitamins: [], cosmetics: [] } };
export const setShared = (data) => Object.assign(shared, data);

// "vitamins" -> its subcategories that currently have products
export const childrenOf = (slug) => (shared.tree.find((c) => c.slug === slug)?.children || [])
    .filter((c) => c.product_count > 0);
