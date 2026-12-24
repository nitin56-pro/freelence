const mongoose = require('mongoose');
const crypto = require('crypto');

const authSessionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sessionIdHash: { type: String, required: true, unique: true, select: false },
    csrfTokenHash: { type: String, required: true, select: false },
    ipAddress: { type: String, maxlength: 100 },
    userAgent: { type: String, maxlength: 300 },
    lastUsedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    revokedAt: { type: Date }
}, { timestamps: true });

authSessionSchema.index({ user: 1, revokedAt: 1, expiresAt: -1 });

authSessionSchema.statics.hashValue = (value) =>
    crypto.createHash('sha256').update(value).digest('hex');

module.exports = mongoose.model('AuthSession', authSessionSchema);
