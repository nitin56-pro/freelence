const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getMyContracts, getContract, completeContract } = require('../controllers/contractController');

router.get('/my-contracts', protect, getMyContracts);
router.get('/:id', protect, getContract);
router.put('/:id/complete', protect, completeContract);

module.exports = router;
