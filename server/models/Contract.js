const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0 },
    dueDate: { type: Date },
    status: { type: String, enum: ['pending', 'submitted', 'approved', 'rejected'], default: 'pending' }
}, { _id: true });

const contractSchema = new mongoose.Schema({
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    proposal: { type: mongoose.Schema.Types.ObjectId, ref: 'Proposal', required: true, unique: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    freelancer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true, maxlength: 3 },
    status: { type: String, enum: ['draft', 'active', 'completed', 'cancelled', 'disputed'], default: 'active' },
    milestones: [milestoneSchema],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

contractSchema.pre('save', function setUpdatedAt() {
    this.updatedAt = new Date();
});

contractSchema.index({ client: 1, status: 1, createdAt: -1 });
contractSchema.index({ freelancer: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Contract', contractSchema);
