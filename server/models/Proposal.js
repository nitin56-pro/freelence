const mongoose = require('mongoose');

// Proposal schema defines the structure of a bid submitted by a freelancer
// Jab freelancer kisi job par apply karta hai
const proposalSchema = new mongoose.Schema({
    job: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
        required: true
    },
    freelancer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    coverLetter: {
        type: String,
        required: true,
        maxlength: 5000
    },
    proposedBudget: {
        type: Number,
        required: true,
        min: 0
    },
    deliveryDays: {
        type: Number,
        required: true,
        min: 1,
        max: 3650
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: 'pending' // Default status is pending
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

proposalSchema.index({ job: 1, freelancer: 1 }, { unique: true });
proposalSchema.index({ freelancer: 1, createdAt: -1 });
proposalSchema.index({ job: 1, status: 1 });

module.exports = mongoose.model('Proposal', proposalSchema);
