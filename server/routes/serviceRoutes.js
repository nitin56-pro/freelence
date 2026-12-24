const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { listServices, getService, createService, updateService, deleteService } = require('../controllers/serviceController');

router.get('/', listServices);
router.get('/:id', getService);
router.post('/', protect, createService);
router.put('/:id', protect, updateService);
router.delete('/:id', protect, deleteService);

module.exports = router;
