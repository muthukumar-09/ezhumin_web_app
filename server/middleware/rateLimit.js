function getClientIp(req) {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
    return req.socket?.remoteAddress || 'unknown';
}

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, message = 'Too many requests. Please try again later.' } = {}) {
    const hits = new Map();

    // Periodic cleanup so memory never grows unbounded
    const cleanupTimer = setInterval(() => {
        const cutoff = Date.now() - windowMs;
        for (const [key, list] of hits.entries()) {
            const fresh = list.filter(ts => ts > cutoff);
            if (fresh.length === 0) hits.delete(key);
            else hits.set(key, fresh);
        }
    }, Math.min(windowMs, 5 * 60 * 1000));
    if (typeof cleanupTimer.unref === 'function') cleanupTimer.unref();

    return (req, res, next) => {
        const key = `${req.baseUrl || ''}${req.path || ''}:${getClientIp(req)}`;
        const now = Date.now();
        const cutoff = now - windowMs;
        const recent = (hits.get(key) || []).filter(ts => ts > cutoff);
        if (recent.length >= max) {
            return res.status(429).json({ error: message });
        }
        recent.push(now);
        hits.set(key, recent);
        return next();
    };
}

module.exports = { createRateLimiter };
