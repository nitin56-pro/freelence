const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { setupMfa, enableMfa, disableMfa } = require('../controllers/mfaController');

router.post('/setup', protect, setupMfa);
router.post('/enable', protect, enableMfa);
router.post('/disable', protect, disableMfa);

module.exports = router;
