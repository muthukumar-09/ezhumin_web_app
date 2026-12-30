/**
 * Optional API base URL configuration for split deployments
 * (e.g. Frontend on Vercel/Firebase Hosting, Backend on Render/Railway).
 * Leave empty ('') when frontend and backend share the same origin.
 */
window.EZHUMIN_API_BASE = window.EZHUMIN_API_BASE || '';
window.ezApiUrl = function (path) {
    const base = String(window.EZHUMIN_API_BASE || '').replace(/\/+$/, '');
    const p = String(path || '');
    return p.startsWith('http') ? p : `${base}${p.startsWith('/') ? '' : '/'}${p}`;
};
