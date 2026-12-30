const cloudinary = require('cloudinary').v2;

function isConfigured() {
    return Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );
}

function configure() {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
        api_key: process.env.CLOUDINARY_API_KEY.trim(),
        api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
        secure: true
    });
}

function extractPublicId(url) {
    if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) return null;
    try {
        const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+(?:\?.*)?$/);
        return match && match[1] ? decodeURIComponent(match[1]) : null;
    } catch {
        return null;
    }
}

async function deleteByUrl(url, resourceType = 'image') {
    if (!isConfigured()) return false;
    const publicId = extractPublicId(url);
    if (!publicId) return false;
    try {
        configure();
        const type = resourceType === 'video' ? 'video' : 'image';
        await cloudinary.uploader.destroy(publicId, { resource_type: type, invalidate: true });
        return true;
    } catch (err) {
        console.warn('[Cloudinary] Delete cleanup skipped:', err.message);
        return false;
    }
}

module.exports = { isConfigured, configure, extractPublicId, deleteByUrl };
