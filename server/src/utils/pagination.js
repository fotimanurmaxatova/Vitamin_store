// Reads ?page and ?limit, returns safe values plus the SQL offset.
const getPagination = (queryParams, defaultLimit = 12, maxLimit = 50) => {
    const page = Math.max(parseInt(queryParams.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(queryParams.limit, 10) || defaultLimit, 1), maxLimit);
    return { page, limit, offset: (page - 1) * limit };
};

const buildMeta = (page, limit, total) => ({
    page,
    limit,
    total,
    totalPages: Math.max(Math.ceil(total / limit), 1)
});

module.exports = { getPagination, buildMeta };
