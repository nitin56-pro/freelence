const crypto = require('crypto');
const {
    generateSync,
    verifySync,
    generateURI,
    generateSecret: generateOtpSecret
} = require('otplib');

const deriveKey = () => {
    const configured = process.env.MFA_ENCRYPTION_KEY;
    if (!configured) throw new Error('MFA_ENCRYPTION_KEY is not configured');
    const key = crypto.createHash('sha256').update(configured).digest();
    return key;
};

const encryptSecret = (secret, userId) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', deriveKey(), iv);
    cipher.setAAD(Buffer.from(String(userId)));
    const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${iv.toString('base64')}.${tag.toString('base64')}.${encrypted.toString('base64')}`;
};

const decryptSecret = (encoded, userId) => {
    const [ivPart, tagPart, encryptedPart] = String(encoded).split('.');
    if (!ivPart || !tagPart || !encryptedPart) throw new Error('Invalid encrypted MFA secret');
    const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        deriveKey(),
        Buffer.from(ivPart, 'base64')
    );
    decipher.setAAD(Buffer.from(String(userId)));
    decipher.setAuthTag(Buffer.from(tagPart, 'base64'));
    return Buffer.concat([
        decipher.update(Buffer.from(encryptedPart, 'base64')),
        decipher.final()
    ]).toString('utf8');
};

const generateSecret = () => generateOtpSecret({ length: 32 });
const generateProvisioningUri = ({ secret, label }) =>
    generateURI({
        issuer: 'FreelanceHub',
        label,
        secret,
        algorithm: 'sha1',
        digits: 6,
        period: 30
    });
const verifyToken = (secret, token) =>
    verifySync({ secret, token: String(token), epoch: Math.floor(Date.now() / 1000) }).valid;
const generateToken = (secret) =>
    String(generateSync({ secret, epoch: Math.floor(Date.now() / 1000) }));

module.exports = {
    encryptSecret,
    decryptSecret,
    generateSecret,
    generateProvisioningUri,
    verifyToken,
    generateToken
};
