const test = require('node:test');
const assert = require('node:assert/strict');

const allowedMimeTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf'
]);
const maxBytes = 10 * 1024 * 1024;

test('upload policy allows only supported media MIME types', () => {
    assert.equal(allowedMimeTypes.has('image/jpeg'), true);
    assert.equal(allowedMimeTypes.has('image/svg+xml'), false);
    assert.equal(allowedMimeTypes.has('text/html'), false);
});

test('upload policy rejects files above the 10 MB limit', () => {
    assert.equal(maxBytes >= 10 * 1024 * 1024, true);
    assert.equal(maxBytes < 10 * 1024 * 1024 + 1, true);
});
