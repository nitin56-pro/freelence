const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema({
    contract: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', required: true },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['open', 'under-review', 'resolved', 'closed'], default: 'open' },
    resolution: { type: String, maxlength: 5000 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

disputeSchema.pre('save', function setUpdatedAt() {
    this.updatedAt = new Date();
});

disputeSchema.index({ status: 1, createdAt: -1 });
disputeSchema.index({ contract: 1, status: 1 });

module.exports = mongoose.model('Dispute', disputeSchema);
