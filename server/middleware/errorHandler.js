const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || err.status || 500;
    if (statusCode >= 500) {
        console.error('API request failed:', err.message);
    }
    res.status(statusCode).json({
        message: statusCode >= 500 ? 'An unexpected server error occurred' : err.message
    });
};

module.exports = errorHandler;
