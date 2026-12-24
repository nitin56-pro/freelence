const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    contract: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', required: true },
    payer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    payee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: String, enum: ['razorpay'], default: 'razorpay' },
    providerOrderId: { type: String, trim: true, maxlength: 255 },
    providerPaymentId: { type: String, trim: true, maxlength: 255 },
    providerTransferId: { type: String, trim: true, maxlength: 255 },
    providerRefundIds: [{ type: String, maxlength: 255 }],
    amountPaise: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', uppercase: true, maxlength: 3 },
    status: { type: String, enum: ['created', 'authorized', 'captured', 'held', 'released', 'failed', 'refunded', 'disputed'], default: 'created' },
    refundedAmountPaise: { type: Number, default: 0, min: 0 },
    webhookEventIds: [{ type: String, maxlength: 255 }],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

paymentSchema.pre('save', function setUpdatedAt() {
    this.updatedAt = new Date();
});

paymentSchema.index({ contract: 1, createdAt: -1 });
paymentSchema.index({ providerOrderId: 1 }, { unique: true, sparse: true });
paymentSchema.index({ providerPaymentId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Payment', paymentSchema);
