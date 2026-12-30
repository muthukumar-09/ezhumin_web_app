/**
 * EZHUMIN TECHNOLOGIES — Graceful Media Fallback & Mobile Loading Helper
 * - Ensures any image that fails to load on slow/offline networks falls back
 *   to a verified local Ezhumin engineering asset instead of showing a broken icon.
 * - Ensures videos include playsInline & muted safety for mobile Safari/Chrome.
 */
(function () {
    const FALLBACK_IMG = 'assets/images/hero/hero_embedded_pcb.jpg';

    function attachImgFallback(img) {
        if (!img || img.dataset.ezFallbackBound) return;
        img.dataset.ezFallbackBound = '1';
        img.addEventListener('error', () => {
            if (img.dataset.ezFallbackApplied) return;
            img.dataset.ezFallbackApplied = '1';
            if (img.classList.contains('logo-img') || img.classList.contains('footer-infinity-icon') || img.classList.contains('hero-infinity-symbol')) {
                img.src = 'assets/logo.png?v=3';
            } else {
                img.src = FALLBACK_IMG;
            }
        });
    }

    function enhanceVideos(root) {
        (root || document).querySelectorAll('video').forEach((v) => {
            if (v.muted || v.hasAttribute('muted')) {
                v.playsInline = true;
                v.setAttribute('playsinline', '');
            }
        });
    }

    function initMediaHelpers() {
        document.querySelectorAll('img').forEach(attachImgFallback);
        enhanceVideos(document);

        // Watch dynamically added cards (domains, projects, hero slides)
        if ('MutationObserver' in window) {
            const mo = new MutationObserver((mutations) => {
                for (const m of mutations) {
                    m.addedNodes.forEach((node) => {
                        if (node.nodeType !== 1) return;
                        if (node.tagName === 'IMG') attachImgFallback(node);
                        if (node.querySelectorAll) {
                            node.querySelectorAll('img').forEach(attachImgFallback);
                            enhanceVideos(node);
                        }
                    });
                }
            });
            mo.observe(document.body, { childList: true, subtree: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMediaHelpers);
    } else {
        initMediaHelpers();
    }
})();
