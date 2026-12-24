const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createPaymentOrder, verifyPayment, listPayments, releasePayment, refundPayment } = require('../controllers/paymentController');

router.get('/', protect, listPayments);
router.post('/contracts/:contractId/order', protect, createPaymentOrder);
router.post('/verify', protect, verifyPayment);
router.post('/contracts/:contractId/release', protect, releasePayment);
router.post('/contracts/:contractId/refund', protect, refundPayment);

module.exports = router;
