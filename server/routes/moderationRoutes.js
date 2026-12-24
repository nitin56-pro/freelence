const express = require('express');
const router = express.Router();
const { protect, requireRole } = require('../middleware/auth');
const { createReport, openDispute, listModeration, resolveModeration } = require('../controllers/moderationController');

router.post('/reports', protect, createReport);
router.post('/disputes', protect, openDispute);
router.get('/', protect, requireRole('admin'), listModeration);
router.put('/resolve', protect, requireRole('admin'), resolveModeration);

module.exports = router;
