const AuditLog = require('../models/AuditLog');

const writeAuditLog = (req, action, resourceType, resourceId) => AuditLog.create({
    actor: req.user?._id || null,
    action,
    resourceType,
    resourceId: resourceId ? String(resourceId) : undefined,
    ipAddress: req.ip,
    userAgent: req.get('user-agent')?.slice(0, 300)
});

module.exports = writeAuditLog;
