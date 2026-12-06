// Content language of a request, negotiated from the Accept-Language header
// (Express does the q-value parsing). ?lang=en|uz overrides it.
// Only whitelisted values are returned, so the result is safe to use in SQL.
const LANGS = ['uz', 'en'];

const langOf = (req) => {
    if (LANGS.includes(req.query.lang)) return req.query.lang;
    return req.acceptsLanguages(...LANGS) || 'uz';
};

module.exports = { LANGS, langOf };
