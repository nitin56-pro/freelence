const User = require('../models/User');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const generateToken = require('../utils/generateToken');
const writeAuditLog = require('../utils/writeAuditLog');
const AuthSession = require('../models/AuthSession');
const emailProvider = require('../utils/emailProvider');
const mfa = require('../utils/mfa');

const getPrimaryClientOrigin = () =>
    (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
        .split(',')
        .map((origin) => origin.trim().replace(/\/+$/, ''))
        .find(Boolean) || 'http://localhost:5173';

const AUTH_COOKIE_MAX_AGE = 24 * 60 * 60 * 1000;

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' ||
        process.env.COOKIE_SECURE === 'true',
    sameSite: (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase(),
    maxAge: AUTH_COOKIE_MAX_AGE,
    path: '/'
});

const createAuthSession = async (req, userId) => {
    const sessionId = crypto.randomBytes(32).toString('hex');
    const csrfToken = crypto.randomBytes(32).toString('hex');
    await AuthSession.create({
        user: userId,
        sessionIdHash: AuthSession.hashValue(sessionId),
        csrfTokenHash: AuthSession.hashValue(csrfToken),
        ipAddress: req.ip,
        userAgent: req.get('user-agent')?.slice(0, 300),
        expiresAt: new Date(Date.now() + AUTH_COOKIE_MAX_AGE)
    });
    return { sessionId, csrfToken };
};

const setAuthCookies = (res, userId, sessionId, csrfToken) => {
    res.cookie('accessToken', generateToken(userId, sessionId), cookieOptions());
    res.cookie('csrfToken', csrfToken, {
        ...cookieOptions(),
        httpOnly: false
    });
    return csrfToken;
};

const serializeUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || '',
    bio: user.bio || '',
    skills: user.skills || [],
    hourlyRate: user.hourlyRate || 0,
    company: user.company || '',
    location: user.location || '',
    rating: user.rating || 0,
    totalReviews: user.totalReviews || 0,
    emailVerified: user.emailVerified === true
});

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const normalizedName = typeof name === 'string' ? name.trim() : '';

        if (!normalizedName || !normalizedEmail || typeof password !== 'string') {
            return res.status(400).json({ message: 'Name, email, and password are required' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ message: 'Please provide a valid email address' });
        }
        if (password.length < 12 || password.length > 128) {
            return res.status(400).json({ message: 'Password must be between 12 and 128 characters' });
        }
        if (!['freelancer', 'client'].includes(role || 'freelancer')) {
            return res.status(400).json({ message: 'Please select a valid account type' });
        }
        if (normalizedName.length > 80) {
            return res.status(400).json({ message: 'Name must be 80 characters or fewer' });
        }

        const userExists = await User.findOne({ email: normalizedEmail });
        if (userExists) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);
        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password: hashedPassword,
            role: role || 'freelancer'
        });

        await writeAuditLog(req, 'auth.registered', 'user', user._id);
        const authSession = await createAuthSession(req, user._id);
        const csrfToken = setAuthCookies(res, user._id, authSession.sessionId, authSession.csrfToken);
        if (emailProvider.isConfigured()) {
            try {
                const verificationToken = crypto.randomBytes(32).toString('hex');
                user.emailVerificationTokenHash = hashOneTimeToken(verificationToken);
                user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
                await user.save();
                await emailProvider.sendMail({
                    to: user.email,
                    subject: 'Verify your FreelanceHub email',
                    text: `Verify your email using this secure link: ${getPrimaryClientOrigin()}/verify-email?token=${verificationToken}`
                });
                await writeAuditLog(req, 'auth.email_verification_sent', 'user', user._id);
            } catch (error) {
                console.error('Registration verification email could not be sent:', error.message);
            }
        }
        res.status(201).json({ user: serializeUser(user), csrfToken });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }
        console.error('Registration failed:', error.message);
        res.status(500).json({ message: 'Unable to create account right now' });
    }
};

// @desc    Authenticate a user (Login)
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    try {
        const { email, password, mfaToken } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

        if (!normalizedEmail || typeof password !== 'string' || password.length > 128) {
            return res.status(400).json({ message: 'Please provide email and password' });
        }

        const user = await User.findOne({ email: normalizedEmail })
            .select('+password +failedLoginAttempts +lockUntil +mfaEnabled +mfaSecretEncrypted');
        const currentlyLocked = user?.lockUntil && user.lockUntil > Date.now();
        const passwordMatches = user && !currentlyLocked && await bcrypt.compare(password, user.password);

        if (!passwordMatches) {
            if (user && !currentlyLocked) {
                user.failedLoginAttempts += 1;
                let action = 'auth.login_failed';
                if (user.failedLoginAttempts >= 5) {
                    user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
                    user.failedLoginAttempts = 0;
                    action = 'auth.account_locked';
                }
                await user.save();
                await writeAuditLog(req, action, 'user', user._id);
            }
            return res.status(401).json({ message: 'Invalid credentials or account temporarily locked' });
        }

        if (user.mfaEnabled) {
            if (!mfaToken) {
                return res.status(401).json({ message: 'MFA verification required', mfaRequired: true });
            }
            try {
                const secret = mfa.decryptSecret(user.mfaSecretEncrypted, user._id);
                if (!mfa.verifyToken(secret, mfaToken)) {
                    return res.status(401).json({ message: 'Invalid MFA token' });
                }
            } catch {
                return res.status(500).json({ message: 'Unable to verify MFA configuration' });
            }
        }

        user.failedLoginAttempts = 0;
        user.lockUntil = undefined;
        await user.save();
        await writeAuditLog(req, 'auth.login_succeeded', 'user', user._id);
        const authSession = await createAuthSession(req, user._id);
        const csrfToken = setAuthCookies(res, user._id, authSession.sessionId, authSession.csrfToken);
        res.json({ user: serializeUser(user), csrfToken });
    } catch (error) {
        console.error('Login failed:', error.message);
        res.status(500).json({ message: 'Unable to sign in right now' });
    }
};

const getCurrentUser = async (req, res) => {
    res.json({ user: serializeUser(req.user), csrfToken: req.cookies.csrfToken || null });
};

const logoutUser = async (req, res) => {
    const accessToken = req.cookies?.accessToken;
    if (accessToken) {
        try {
            const jwt = require('jsonwebtoken');
            const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
            if (decoded.sid) {
                await AuthSession.updateOne(
                    { user: req.user._id, sessionIdHash: AuthSession.hashValue(decoded.sid) },
                    { $set: { revokedAt: new Date() } }
                );
            }
        } catch {
            // Cookie is already invalid; continue clearing it.
        }
    }
    const options = cookieOptions();
    delete options.maxAge;
    res.clearCookie('accessToken', options);
    res.clearCookie('csrfToken', { ...options, httpOnly: false });
    try {
        await writeAuditLog(req, 'auth.logout', 'user', req.user._id);
    } catch (error) {
        console.error('Logout audit log failed:', error.message);
    }
    res.status(200).json({ message: 'Logged out successfully' });
};

const hashOneTimeToken = (token) =>
    crypto.createHash('sha256').update(token).digest('hex');

const requestPasswordReset = async (req, res) => {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    try {
        const user = email
            ? await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpires')
            : null;
        if (user && emailProvider.isConfigured()) {
            const token = crypto.randomBytes(32).toString('hex');
            user.passwordResetTokenHash = hashOneTimeToken(token);
            user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
            await user.save();
            await emailProvider.sendMail({
                to: user.email,
                subject: 'Reset your FreelanceHub password',
                text: `Use this secure one-time reset link: ${getPrimaryClientOrigin()}/reset-password?token=${token}`
            });
            await writeAuditLog(req, 'auth.password_reset_requested', 'user', user._id);
        }
    } catch (error) {
        console.error('Password recovery request could not be completed:', error.message);
    }
    return res.status(200).json({
        message: 'If an account matches this email, password recovery instructions will be sent'
    });
};

const resetPassword = async (req, res) => {
    const { token, password } = req.body;
    if (typeof token !== 'string' || !token || typeof password !== 'string' ||
        password.length < 12 || password.length > 128) {
        return res.status(400).json({ message: 'A valid reset token and 12-128 character password are required' });
    }
    const tokenHash = hashOneTimeToken(token);
    const user = await User.findOne({
        passwordResetTokenHash: tokenHash,
        passwordResetExpires: { $gt: new Date() }
    }).select('+password +passwordResetTokenHash +passwordResetExpires');
    if (!user) return res.status(400).json({ message: 'Reset token is invalid or expired' });

    user.password = await bcrypt.hash(password, 12);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
    await AuthSession.updateMany({ user: user._id, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
    await writeAuditLog(req, 'auth.password_reset_completed', 'user', user._id);
    res.json({ message: 'Password updated successfully. Please sign in again.' });
};

const verifyEmail = async (req, res) => {
    const token = typeof req.params.token === 'string' ? req.params.token : '';
    if (!token) return res.status(400).json({ message: 'Verification token is required' });
    const user = await User.findOne({
        emailVerificationTokenHash: hashOneTimeToken(token),
        emailVerificationExpires: { $gt: new Date() }
    }).select('+emailVerificationTokenHash +emailVerificationExpires');
    if (!user) return res.status(400).json({ message: 'Verification token is invalid or expired' });
    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();
    await writeAuditLog(req, 'auth.email_verified', 'user', user._id);
    res.json({ message: 'Email address verified successfully' });
};

const resendEmailVerification = async (req, res) => {
    if (!emailProvider.isConfigured()) {
        return res.status(503).json({ message: 'Email verification service is not configured' });
    }
    if (req.user.emailVerified) {
        return res.status(200).json({ message: 'Email address is already verified' });
    }
    const token = crypto.randomBytes(32).toString('hex');
    req.user.emailVerificationTokenHash = hashOneTimeToken(token);
    req.user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await req.user.save();
    await emailProvider.sendMail({
        to: req.user.email,
        subject: 'Verify your FreelanceHub email',
        text: `Verify your email using this secure link: ${getPrimaryClientOrigin()}/verify-email?token=${token}`
    });
    await writeAuditLog(req, 'auth.email_verification_sent', 'user', req.user._id);
    res.status(200).json({ message: 'Verification email sent' });
};

const listSessions = async (req, res) => {
    const sessions = await AuthSession.find({
        user: req.user.id,
        revokedAt: { $exists: false },
        expiresAt: { $gt: new Date() }
    }).select('createdAt lastUsedAt ipAddress userAgent expiresAt').sort({ lastUsedAt: -1 }).limit(20);
    res.json(sessions);
};

const revokeSession = async (req, res) => {
    const session = await AuthSession.findOne({
        _id: req.params.id,
        user: req.user.id,
        revokedAt: { $exists: false }
    });
    if (!session) return res.status(404).json({ message: 'Session not found' });
    session.revokedAt = new Date();
    await session.save();
    await writeAuditLog(req, 'auth.session_revoked', 'user', req.user._id);
    res.json({ message: 'Session revoked successfully' });
};

module.exports = {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    requestPasswordReset,
    resetPassword,
    verifyEmail,
    resendEmailVerification,
    listSessions,
    revokeSession
};
