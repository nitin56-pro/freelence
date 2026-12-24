const Notification = require('../models/Notification');
const handleControllerError = require('../utils/handleControllerError');

const listNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .limit(100);
        res.json(notifications);
    } catch (error) {
        handleControllerError(res, error, 'Notification listing');
    }
};

const markNotificationRead = async (req, res) => {
    try {
        const notification = await Notification.findOne({ _id: req.params.id, user: req.user.id });
        if (!notification) return res.status(404).json({ message: 'Notification not found' });
        notification.readAt = notification.readAt || new Date();
        await notification.save();
        res.json(notification);
    } catch (error) {
        handleControllerError(res, error, 'Notification update');
    }
};

module.exports = { listNotifications, markNotificationRead };
