const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { listConversations, getOrCreateConversation, listMessages, sendMessage } = require('../controllers/messageController');

router.get('/conversations', protect, listConversations);
router.post('/conversations', protect, getOrCreateConversation);
router.get('/conversations/:id/messages', protect, listMessages);
router.post('/conversations/:id/messages', protect, sendMessage);

module.exports = router;
