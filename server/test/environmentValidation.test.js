const test = require('node:test');
const assert = require('node:assert/strict');
const validateEnvironment = require('../config/validateEnvironment');

test('accepts a valid development environment', () => {
    const result = validateEnvironment({
        NODE_ENV: 'development',
        JWT_SECRET: 'a'.repeat(32),
        MONGO_URI: 'mongodb://localhost:27017/freelance-app'
    });

    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, []);
});

test('requires JWT secret and MongoDB outside development', () => {
    const result = validateEnvironment({
        NODE_ENV: 'production',
        JWT_SECRET: '',
        MONGO_URI: '',
        CLIENT_ORIGIN: 'https://example.com'
    });

    assert.equal(result.valid, false);
    assert.match(result.errors.join('\n'), /JWT_SECRET/);
    assert.match(result.errors.join('\n'), /MONGO_URI/);
});

test('requires client origin and secure cookies in production', () => {
    const result = validateEnvironment({
        NODE_ENV: 'production',
        JWT_SECRET: 'a'.repeat(32),
        MONGO_URI: 'mongodb://example.mongodb.net/freelance',
        CLIENT_ORIGIN: '',
        COOKIE_SAME_SITE: 'none',
        COOKIE_SECURE: 'false'
    });

    assert.equal(result.valid, false);
    assert.match(result.errors.join('\n'), /CLIENT_ORIGIN/);
    assert.match(result.errors.join('\n'), /COOKIE_SECURE/);
});

test('rejects an invalid port', () => {
    const result = validateEnvironment({
        NODE_ENV: 'development',
        JWT_SECRET: 'a'.repeat(32),
        PORT: '70000'
    });

    assert.equal(result.valid, false);
    assert.match(result.errors.join('\n'), /PORT/);
});
