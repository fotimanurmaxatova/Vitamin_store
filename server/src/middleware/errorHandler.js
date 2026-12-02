// Centralized error handling.
// Every error response has the same shape: { status: 'error', message, errors? }

const notFound = (req, res) => {
    res.status(404).json({
        status: 'error',
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

// Translate low-level errors (PostgreSQL, body parser) into HTTP responses.
const toHttpError = (err) => {
    // Malformed JSON body
    if (err.type === 'entity.parse.failed') {
        return { status: 400, message: 'Request body contains invalid JSON' };
    }
    // Body larger than the configured limit
    if (err.type === 'entity.too.large') {
        return { status: 413, message: 'Request body is too large' };
    }
    // PostgreSQL error codes
    switch (err.code) {
        case '23505': // unique_violation
            return { status: 409, message: 'A record with this value already exists' };
        case '23503': // foreign_key_violation
            return { status: 409, message: 'Operation conflicts with related records' };
        case '23514': // check_violation
        case '23502': // not_null_violation
        case '22P02': // invalid_text_representation
        case '22003': // numeric_value_out_of_range
            return { status: 400, message: 'Invalid data was provided' };
        default:
            return null;
    }
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
    const mapped = toHttpError(err);
    const status = err.status || mapped?.status || 500;
    const isProduction = process.env.NODE_ENV === 'production';

    if (status >= 500) {
        // Log the full error on the server; never leak details to the client.
        console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
    }

    const body = {
        status: 'error',
        message: status >= 500
            ? 'Internal server error'
            : (err.expose === false ? 'Request failed' : (mapped?.message || err.message))
    };

    if (err.details) body.errors = err.details;
    if (!isProduction && status >= 500) body.debug = err.message;

    res.status(status).json(body);
};

module.exports = { notFound, errorHandler };
