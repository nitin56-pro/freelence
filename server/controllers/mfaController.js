const User = require('../models/User');
const writeAuditLog = require('../utils/writeAuditLog');
const handleControllerError = require('../utils/handleControllerError');
const mfa = require('../utils/mfa');

const setupMfa = async (req, res) => {
    try {
        if (!process.env.MFA_ENCRYPTION_KEY) {
            return res.status(503).json({ message: 'MFA encryption key is not configured' });
        }
        const user = await User.findById(req.user.id).select('+mfaEnabled +mfaSecretEncrypted');
        if (!user) return res.status(404).json({ message: 'User not found' });
        if (user.mfaEnabled) {
            return res.status(400).json({ message: 'Two-factor authentication is already enabled' });
        }
        const secret = mfa.generateSecret();
        user.mfaSecretEncrypted = mfa.encryptSecret(secret, user._id);
        await user.save();
        await writeAuditLog(req, 'auth.mfa_setup_started', 'user', user._id);
        res.status(201).json({
            provisioningUri: mfa.generateProvisioningUri({
                secret,
                label: user.email
            })
        });
    } catch (error) {
        handleControllerError(res, error, 'MFA setup');
    }
};

const enableMfa = async (req, res) => {
    try {
        const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
        if (!/^\d{6}$/.test(token)) {
            return res.status(400).json({ message: 'A six-digit MFA token is required' });
        }
        const user = await User.findById(req.user.id).select('+mfaEnabled +mfaSecretEncrypted');
        if (!user?.mfaSecretEncrypted) {
            return res.status(400).json({ message: 'Start MFA setup before enabling it' });
        }
        const secret = mfa.decryptSecret(user.mfaSecretEncrypted, user._id);
        if (!mfa.verifyToken(secret, token)) {
            return res.status(400).json({ message: 'MFA token is invalid' });
        }
        user.mfaEnabled = true;
        await user.save();
        await writeAuditLog(req, 'auth.mfa_enabled', 'user', user._id);
        res.json({ message: 'Two-factor authentication enabled successfully' });
    } catch (error) {
        handleControllerError(res, error, 'MFA enable');
    }
};

const disableMfa = async (req, res) => {
    try {
        const token = typeof req.body.token === 'string' ? req.body.token.trim() : '';
        const user = await User.findById(req.user.id).select('+mfaEnabled +mfaSecretEncrypted');
        if (!user?.mfaEnabled || !user.mfaSecretEncrypted) {
            return res.status(400).json({ message: 'Two-factor authentication is not enabled' });
        }
        const secret = mfa.decryptSecret(user.mfaSecretEncrypted, user._id);
        if (!mfa.verifyToken(secret, token)) {
            return res.status(400).json({ message: 'MFA token is invalid' });
        }
        user.mfaEnabled = false;
        user.mfaSecretEncrypted = undefined;
        await user.save();
        await writeAuditLog(req, 'auth.mfa_disabled', 'user', user._id);
        res.json({ message: 'Two-factor authentication disabled successfully' });
    } catch (error) {
        handleControllerError(res, error, 'MFA disable');
    }
};

module.exports = { setupMfa, enableMfa, disableMfa };
