const VALID_NODE_ENVIRONMENTS = ['development', 'test', 'production'];
const VALID_COOKIE_SAME_SITE = ['lax', 'strict', 'none'];

const validateEnvironment = (environment = process.env) => {
    const errors = [];
    const nodeEnvironment = environment.NODE_ENV || 'development';

    if (!VALID_NODE_ENVIRONMENTS.includes(nodeEnvironment)) {
        errors.push('NODE_ENV must be development, test, or production');
    }

    if (!environment.JWT_SECRET || environment.JWT_SECRET.length < 32) {
        errors.push('JWT_SECRET must be set to a random value of at least 32 characters');
    }

    const mongoUri = environment.MONGO_URI ||
        (nodeEnvironment === 'development' ? 'mongodb://localhost:27017/freelance-app' : '');
    if (!mongoUri) {
        errors.push('MONGO_URI is required outside development');
    }

    if (nodeEnvironment === 'production') {
        if (!environment.CLIENT_ORIGIN || !environment.CLIENT_ORIGIN.trim()) {
            errors.push('CLIENT_ORIGIN is required in production');
        }
    }

    if (environment.PORT) {
        const port = Number(environment.PORT);
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
            errors.push('PORT must be an integer from 1 to 65535');
        }
    }

    const sameSite = (environment.COOKIE_SAME_SITE || 'lax').toLowerCase();
    if (!VALID_COOKIE_SAME_SITE.includes(sameSite)) {
        errors.push('COOKIE_SAME_SITE must be lax, strict, or none');
    }
    if (nodeEnvironment === 'production' && sameSite === 'none') {
        if (!environment.COOKIE_SECURE || environment.COOKIE_SECURE === 'false') {
            errors.push('COOKIE_SECURE=true is required when COOKIE_SAME_SITE=none');
        }
    }

    return {
        valid: errors.length === 0,
        errors,
        nodeEnvironment,
        mongoUri,
        sameSite
    };
};

module.exports = validateEnvironment;
