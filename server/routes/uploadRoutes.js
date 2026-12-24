const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { createUploadSignature, confirmUpload, listUploads } = require('../controllers/uploadController');

router.post('/signature', protect, createUploadSignature);
router.post('/confirm', protect, confirmUpload);
router.get('/', protect, listUploads);

module.exports = router;
