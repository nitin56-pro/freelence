const test = require('node:test');
const assert = require('node:assert/strict');
const csrfProtection = require('../middleware/csrfProtection');
const { requireRole } = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../validation/authSchemas');
const Razorpay = require('razorpay');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const mfa = require('../utils/mfa');

const runMiddleware = (middleware, request) => {
    let statusCode = 200;
    let responseBody;
    let continued = false;
    const response = {
        status(code) {
            statusCode = code;
            return this;
        },
        json(body) {
            responseBody = body;
            return this;
        }
    };

    middleware(request, response, () => {
        continued = true;
    });

    return { statusCode, responseBody, continued };
};

test('CSRF guard allows read-only requests without a token', () => {
    const result = runMiddleware(csrfProtection, {
        method: 'GET',
        cookies: { accessToken: 'session' },
        get: () => undefined
    });

    assert.equal(result.continued, true);
});

test('CSRF guard rejects unsafe cookie-authenticated requests without matching tokens', () => {
    const result = runMiddleware(csrfProtection, {
        method: 'POST',
        cookies: { accessToken: 'session', csrfToken: 'expected' },
        get: () => 'different'
    });

    assert.equal(result.statusCode, 403);
    assert.deepEqual(result.responseBody, { message: 'CSRF validation failed' });
});

test('CSRF guard accepts matching cookie and header tokens', () => {
    process.env.JWT_SECRET = 'test_jwt_secret_for_middleware_tests_at_least_32';
    const accessToken = jwt.sign({ id: 'test-user' }, process.env.JWT_SECRET);
    const result = runMiddleware(csrfProtection, {
        method: 'POST',
        cookies: { accessToken, csrfToken: 'same-token' },
        get: () => 'same-token'
    });

    assert.equal(result.continued, true);
});

test('role guard permits authorized roles and rejects others', () => {
    const allow = runMiddleware(requireRole('admin'), { user: { role: 'admin' } });
    const deny = runMiddleware(requireRole('admin'), { user: { role: 'client' } });

    assert.equal(allow.continued, true);
    assert.equal(deny.statusCode, 403);
});

test('registration schema accepts client and freelancer roles only', () => {
    const valid = registerSchema.safeParse({
        name: 'Test User',
        email: 'TEST@Example.COM ',
        password: 'a-secure-password',
        role: 'client'
    });
    const invalid = registerSchema.safeParse({
        name: 'Test User',
        email: 'test@example.com',
        password: 'a-secure-password',
        role: 'admin'
    });

    assert.equal(valid.success, true);
    assert.equal(valid.data.email, 'test@example.com');
    assert.equal(invalid.success, false);
});

test('login schema normalizes email and rejects oversized passwords', () => {
    const valid = loginSchema.safeParse({
        email: ' PERSON@Example.COM ',
        password: 'password'
    });
    const invalid = loginSchema.safeParse({
        email: 'person@example.com',
        password: 'a'.repeat(129)
    });

    assert.equal(valid.success, true);
    assert.equal(valid.data.email, 'person@example.com');
    assert.equal(invalid.success, false);
});

test('Razorpay webhook signature validation accepts matching signatures and rejects mismatches', () => {
    const body = Buffer.from(JSON.stringify({ event: 'payment.captured' }));
    const secret = 'test_webhook_secret';
    const signature = crypto.createHmac('sha256', secret).update(body).digest('hex');

    assert.equal(Razorpay.validateWebhookSignature(body, signature, secret), true);
    assert.equal(Razorpay.validateWebhookSignature(body, 'not-the-signature', secret), false);
});

test('MFA secret encryption and TOTP verification work with the same account identity', () => {
    process.env.MFA_ENCRYPTION_KEY = 'test_mfa_encryption_key';
    const secret = mfa.generateSecret();
    const encrypted = mfa.encryptSecret(secret, 'account-id');
    const decrypted = mfa.decryptSecret(encrypted, 'account-id');
    const token = mfa.generateToken(decrypted);

    assert.equal(decrypted, secret);
    assert.equal(mfa.verifyToken(decrypted, token), true);
});
