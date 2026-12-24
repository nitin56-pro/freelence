const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { listNotifications, markNotificationRead } = require('../controllers/notificationController');

router.get('/', protect, listNotifications);
router.put('/:id/read', protect, markNotificationRead);

module.exports = router;
