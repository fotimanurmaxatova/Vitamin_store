// Small helper to create errors that carry an HTTP status code.
class HttpError extends Error {
    constructor(status, message, details) {
        super(message);
        this.status = status;
        if (details) this.details = details;
    }
}

module.exports = HttpError;
