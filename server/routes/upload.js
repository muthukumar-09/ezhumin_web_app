const express = require('express');
const fs = require('fs');
const cloudinary = require('cloudinary').v2;
const { requireAdmin } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { isConfigured, configure } = require('../utils/cloudinaryHelper');

const router = express.Router();

// POST /api/upload (admin — uploads image/video to Cloudinary CDN, falls back to local /uploads if unconfigured)
router.post('/', requireAdmin, (req, res) => {
    upload.single('file')(req, res, async (err) => {
        if (err) {
            return res.status(400).json({ error: err.message || 'Upload failed.' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'No file provided.' });
        }

        const isVideo = req.file.mimetype.startsWith('video/');
        const mediaType = isVideo ? 'video' : 'image';

        if (!isConfigured()) {
            return res.status(201).json({
                url: `/uploads/${req.file.filename}`,
                filename: req.file.filename,
                mediaType,
                size: req.file.size,
                storage: 'local'
            });
        }

        try {
            configure();
            const result = await cloudinary.uploader.upload(req.file.path, {
                folder: 'ezhumin_tech_web',
                resource_type: isVideo ? 'video' : 'image'
            });

            // Remove temporary local file after successful Cloudinary upload
            fs.unlink(req.file.path, () => {});

            return res.status(201).json({
                url: result.secure_url,
                publicId: result.public_id,
                filename: req.file.originalname,
                mediaType,
                size: req.file.size,
                storage: 'cloudinary'
            });
        } catch (uploadErr) {
            console.error('[Upload] Cloudinary error:', uploadErr.message);
            // Clean up temp file on failure
            fs.unlink(req.file.path, () => {});
            return res.status(502).json({ error: 'Cloudinary upload failed: ' + uploadErr.message });
        }
    });
});

module.exports = router;
