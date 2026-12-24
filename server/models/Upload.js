const mongoose = require('mongoose');

const uploadSchema = new mongoose.Schema({
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: String, enum: ['cloudinary'], default: 'cloudinary' },
    publicId: { type: String, required: true, trim: true, maxlength: 255 },
    resourceType: { type: String, enum: ['image', 'raw'], required: true },
    format: { type: String, trim: true, maxlength: 30 },
    bytes: { type: Number, min: 0, max: 10000000 },
    purpose: { type: String, enum: ['avatar', 'portfolio', 'message', 'deliverable'], required: true },
    mimeType: { type: String, trim: true, maxlength: 100 },
    scanStatus: { type: String, enum: ['pending', 'clean', 'rejected', 'not_configured'], default: 'pending' },
    createdAt: { type: Date, default: Date.now }
});

uploadSchema.index({ owner: 1, purpose: 1, createdAt: -1 });
uploadSchema.index({ publicId: 1 }, { unique: true });

module.exports = mongoose.model('Upload', uploadSchema);
