const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reportedJob: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    reportedService: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' },
    reason: { type: String, required: true, enum: ['spam', 'harassment', 'fraud', 'copyright', 'unsafe-content', 'other'] },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open' },
    resolution: { type: String, maxlength: 2000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

reportSchema.pre('save', function setUpdatedAt() {
    this.updatedAt = new Date();
});

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);
