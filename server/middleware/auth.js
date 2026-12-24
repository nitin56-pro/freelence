const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuthSession = require('../models/AuthSession');

const protect = async (req, res, next) => {
    const bearerToken = req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : null;
    const token = req.cookies?.accessToken || bearerToken;

    if (!token) {
        return res.status(401).json({ message: 'Authentication required' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id).select('+status');
        if (!req.user) {
            return res.status(401).json({ message: 'User account not found or deactivated' });
        }
        if (req.user.status !== 'active') {
            return res.status(403).json({ message: 'This account is not currently active' });
        }
        if (decoded.sid) {
            const session = await AuthSession.findOne({
                user: req.user._id,
                sessionIdHash: AuthSession.hashValue(decoded.sid),
                revokedAt: { $exists: false },
                expiresAt: { $gt: new Date() }
            }).select('+sessionIdHash');
            if (!session) {
                return res.status(401).json({ message: 'Authentication session is invalid or revoked' });
            }
            session.lastUsedAt = new Date();
            await session.save();
        }
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Authentication token is invalid or expired' });
        }
        next(error);
    }
};

const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ message: 'You do not have permission to access this resource' });
    }
    next();
};

module.exports = { protect, requireRole };
