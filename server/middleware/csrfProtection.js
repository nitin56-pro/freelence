const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const AuthSession = require('../models/AuthSession');

const csrfProtection = async (req, res, next) => {
    const isReadOnly = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (isReadOnly || !req.cookies?.accessToken) {
        return next();
    }

    const cookieToken = req.cookies.csrfToken;
    const headerToken = req.get('x-csrf-token');
    if (!cookieToken || !headerToken) {
        return res.status(403).json({ message: 'CSRF validation failed' });
    }

    try {
        const accessToken = req.cookies.accessToken;
        const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
        if (decoded.sid) {
            const session = await AuthSession.findOne({
                sessionIdHash: AuthSession.hashValue(decoded.sid),
                revokedAt: { $exists: false },
                expiresAt: { $gt: new Date() }
            }).select('+csrfTokenHash');
            if (!session) {
                return res.status(403).json({ message: 'CSRF validation failed' });
            }
            const cookieBuffer = Buffer.from(AuthSession.hashValue(cookieToken), 'hex');
            const sessionBuffer = Buffer.from(session.csrfTokenHash, 'hex');
            if (cookieBuffer.length !== sessionBuffer.length ||
                !crypto.timingSafeEqual(cookieBuffer, sessionBuffer)) {
                return res.status(403).json({ message: 'CSRF validation failed' });
            }
            const headerBuffer = Buffer.from(headerToken);
            const literalCookieBuffer = Buffer.from(cookieToken);
            if (headerBuffer.length !== literalCookieBuffer.length ||
                !crypto.timingSafeEqual(headerBuffer, literalCookieBuffer)) {
                return res.status(403).json({ message: 'CSRF validation failed' });
            }
        } else {
            const cookieBuffer = Buffer.from(cookieToken);
            const headerBuffer = Buffer.from(headerToken);
            if (cookieBuffer.length !== headerBuffer.length ||
                !crypto.timingSafeEqual(cookieBuffer, headerBuffer)) {
                return res.status(403).json({ message: 'CSRF validation failed' });
            }
        }
    } catch {
        return res.status(403).json({ message: 'CSRF validation failed' });
    }

    next();
};

module.exports = csrfProtection;
