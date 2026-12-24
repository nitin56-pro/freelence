const validateBody = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        const message = result.error.issues[0]?.message || 'Please provide valid input';
        return res.status(400).json({ message });
    }
    req.body = result.data;
    return next();
};

module.exports = { validateBody };
