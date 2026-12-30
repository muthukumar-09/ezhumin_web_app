/**
 * EZHUMIN TECHNOLOGIES — API Base URL Configuration
 * - Localhost / Render: uses same origin ('')
 * - Firebase Hosting (ezhumintech.com / *.web.app / *.firebaseapp.com):
 *   transparently routes all relative /api/* fetch calls to the live Render backend.
 */
(function () {
    const RENDER_API_BASE = 'https://ezhumin-web-app.onrender.com';
    const host = (window.location && window.location.hostname) || '';
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '';
    const isRender = host.endsWith('.onrender.com');

    window.EZHUMIN_API_BASE = window.EZHUMIN_API_BASE !== undefined && window.EZHUMIN_API_BASE !== ''
        ? window.EZHUMIN_API_BASE
        : (isLocal || isRender ? '' : RENDER_API_BASE);

    window.ezApiUrl = function (path) {
        const base = String(window.EZHUMIN_API_BASE || '').replace(/\/+$/, '');
        const p = String(path || '');
        return p.startsWith('http') ? p : `${base}${p.startsWith('/') ? '' : '/'}${p}`;
    };

    if (window.EZHUMIN_API_BASE && typeof window.fetch === 'function') {
        const nativeFetch = window.fetch.bind(window);
        const apiBase = String(window.EZHUMIN_API_BASE).replace(/\/+$/, '');

        window.fetch = function (input, init) {
            if (typeof input === 'string' && input.startsWith('/api/')) {
                return nativeFetch(apiBase + input, init);
            }
            if (input instanceof Request) {
                try {
                    const u = new URL(input.url);
                    if (u.origin === window.location.origin && u.pathname.startsWith('/api/')) {
                        const target = apiBase + u.pathname + u.search;
                        return nativeFetch(new Request(target, input), init);
                    }
                } catch (_) { }
            }
            return nativeFetch(input, init);
        };
    }
})();
