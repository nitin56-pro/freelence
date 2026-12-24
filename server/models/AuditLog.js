const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    action: {
        type: String,
        required: true,
        maxlength: 80
    },
    resourceType: {
        type: String,
        required: true,
        maxlength: 40
    },
    resourceId: {
        type: String,
        maxlength: 80
    },
    ipAddress: {
        type: String,
        maxlength: 64
    },
    userAgent: {
        type: String,
        maxlength: 300
    }
}, { timestamps: { createdAt: true, updatedAt: false } });

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
