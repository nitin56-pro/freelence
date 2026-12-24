const handleControllerError = (res, error, context) => {
    console.error(`${context} failed:`, error.message);
    return res.status(500).json({ message: 'An unexpected server error occurred' });
};

module.exports = handleControllerError;
