const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    skills: [{ type: String, trim: true, maxlength: 40 }],
    startingPrice: { type: Number, required: true, min: 0, max: 100000000 },
    deliveryDays: { type: Number, required: true, min: 1, max: 365 },
    status: { type: String, enum: ['draft', 'active', 'paused', 'archived'], default: 'draft' },
    portfolioImages: [{ type: String, maxlength: 2048 }],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

serviceSchema.pre('save', function setUpdatedAt() {
    this.updatedAt = new Date();
});

serviceSchema.index({ status: 1, category: 1, startingPrice: 1, createdAt: -1 });
serviceSchema.index({ freelancer: 1, status: 1 });

module.exports = mongoose.model('Service', serviceSchema);
