const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const Upload = require('../models/Upload');
const handleControllerError = require('../utils/handleControllerError');

const allowedMimeTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf'
]);

const getCloudinaryConfig = () => {
    if (!process.env.CLOUDINARY_CLOUD_NAME ||
        !process.env.CLOUDINARY_API_KEY ||
        !process.env.CLOUDINARY_API_SECRET) {
        return null;
    }
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true
    });
    return true;
};

const createUploadSignature = async (req, res) => {
    try {
        const purpose = req.body.purpose;
        const mimeType = req.body.mimeType;
        if (!['avatar', 'portfolio', 'message', 'deliverable'].includes(purpose)) {
            return res.status(400).json({ message: 'Invalid upload purpose' });
        }
        if (!allowedMimeTypes.has(mimeType)) {
            return res.status(415).json({ message: 'File type is not allowed' });
        }
        if (!getCloudinaryConfig()) {
            return res.status(503).json({ message: 'Cloudinary is not configured for this environment' });
        }
        const timestamp = Math.floor(Date.now() / 1000);
        const nonce = crypto.randomBytes(12).toString('hex');
        const folder = `freelancehub/${purpose}/${req.user.id}`;
        const publicId = `${folder}/${nonce}`;
        const params = {
            timestamp,
            folder,
            public_id: publicId,
            overwrite: false
        };
        const signature = cloudinary.utils.api_sign_request(
            params,
            process.env.CLOUDINARY_API_SECRET
        );
        res.status(201).json({
            cloudName: process.env.CLOUDINARY_CLOUD_NAME,
            apiKey: process.env.CLOUDINARY_API_KEY,
            timestamp,
            signature,
            folder,
            publicId,
            expiresInSeconds: 300,
            maxBytes: 10 * 1024 * 1024,
            allowedMimeTypes: Array.from(allowedMimeTypes)
        });
    } catch (error) {
        handleControllerError(res, error, 'Upload signature');
    }
};

const confirmUpload = async (req, res) => {
    try {
        const { publicId, resourceType, format, bytes, purpose, mimeType } = req.body;
        if (typeof publicId !== 'string' || !publicId ||
            !['image', 'raw'].includes(resourceType) ||
            !['avatar', 'portfolio', 'message', 'deliverable'].includes(purpose) ||
            !allowedMimeTypes.has(mimeType)) {
            return res.status(400).json({ message: 'Invalid upload confirmation' });
        }
        if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > 10 * 1024 * 1024) {
            return res.status(400).json({ message: 'File exceeds the 10 MB upload limit' });
        }
        const expectedPrefix = `freelancehub/${purpose}/${req.user.id}/`;
        if (!publicId.startsWith(expectedPrefix)) {
            return res.status(403).json({ message: 'Upload does not belong to this account' });
        }
        const upload = await Upload.findOneAndUpdate(
            { publicId, owner: req.user.id },
            {
                $setOnInsert: { owner: req.user.id, provider: 'cloudinary' },
                $set: {
                    publicId,
                    resourceType,
                    format: typeof format === 'string' ? format.slice(0, 30) : '',
                    bytes,
                    purpose,
                    mimeType,
                    scanStatus: process.env.MALWARE_SCAN_URL ? 'pending' : 'not_configured'
                }
            },
            { upsert: true, new: true, runValidators: true }
        );
        res.status(201).json(upload);
    } catch (error) {
        handleControllerError(res, error, 'Upload confirmation');
    }
};

const listUploads = async (req, res) => {
    try {
        const uploads = await Upload.find({ owner: req.user.id })
            .sort({ createdAt: -1 })
            .limit(100);
        res.json(uploads);
    } catch (error) {
        handleControllerError(res, error, 'Upload listing');
    }
};

module.exports = { createUploadSignature, confirmUpload, listUploads };
