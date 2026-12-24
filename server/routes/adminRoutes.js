const express = require('express');
const router = express.Router();
const { getAllUsers, getAllJobsAdmin, deleteUser, deleteJobAdmin, getStats, getSecurityLogs, updatePayoutAccount } = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');

// Admin ke routes (Login and Admin role is required)

// GET /api/admin/users
router.get('/users', protect, requireRole('admin'), getAllUsers);

// GET /api/admin/jobs
router.get('/jobs', protect, requireRole('admin'), getAllJobsAdmin);

// DELETE /api/admin/users/:id
router.delete('/users/:id', protect, requireRole('admin'), deleteUser);

// DELETE /api/admin/jobs/:id
router.delete('/jobs/:id', protect, requireRole('admin'), deleteJobAdmin);

// GET /api/admin/stats
router.get('/stats', protect, requireRole('admin'), getStats);
router.get('/security-logs', protect, requireRole('admin'), getSecurityLogs);
router.put('/users/:id/payout-account', protect, requireRole('admin'), updatePayoutAccount);

module.exports = router;
