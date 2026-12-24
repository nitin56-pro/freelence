const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    contract: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },
    lastMessageAt: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now }
});

conversationSchema.index({ participants: 1, lastMessageAt: -1 });
conversationSchema.index({ project: 1, participants: 1 }, { unique: false });

module.exports = mongoose.model('Conversation', conversationSchema);
