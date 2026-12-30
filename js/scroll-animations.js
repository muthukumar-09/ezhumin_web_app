/**
 * EZHUMIN TECHNOLOGIES — Scroll Animation Engine
 * - Adds slim Electric Royal Blue scroll progress bar at top edge
 * - Applies unique scroll animation per page & section
 * - Replays smoothly every time you scroll back up or down
 * - Exposes window.ezhuminRefreshScrollAnimations() for dynamic content
 */

(function () {
    let observer = null;

    function ensureProgressBar() {
        if (document.getElementById('scroll-progress-bar')) return;
        const bar = document.createElement('div');
        bar.id = 'scroll-progress-bar';
        bar.setAttribute('aria-hidden', 'true');
        document.body.appendChild(bar);

        let ticking = false;
        const updateBar = () => {
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
            bar.style.width = pct.toFixed(2) + '%';
            ticking = false;
        };

        window.addEventListener('scroll', () => {
            if (!ticking) {
                window.requestAnimationFrame(updateBar);
                ticking = true;
            }
        }, { passive: true });
        window.addEventListener('resize', updateBar, { passive: true });
        updateBar();
    }

    function applyTag(selector, effect, staggerMs = 70) {
        const nodes = document.querySelectorAll(selector);
        nodes.forEach((el, idx) => {
            if (el.dataset.sa) return; // keep existing tag
            el.dataset.sa = effect;
            if (staggerMs > 0 && nodes.length > 1) {
                el.style.setProperty('--sa-delay', `${Math.min(idx * staggerMs, 420)}ms`);
            }
        });
    }

    function applySplitTag(selector, staggerMs = 80) {
        const nodes = document.querySelectorAll(selector);
        nodes.forEach((el, idx) => {
            if (el.dataset.sa) return;
            el.dataset.sa = idx % 2 === 0 ? 'slide-left' : 'slide-right';
            el.style.setProperty('--sa-delay', `${Math.min(idx * staggerMs, 360)}ms`);
        });
    }

    function tagPageElements() {
        // 1. HOME (#hero): Keep above-the-fold hero immediately visible for fast FCP/LCP (no opacity:0 / blur hide)

        // 2. ABOUT (#what-we-do): Horizontal Split Slide (Left / Right)
        applySplitTag('#what-we-do .section-header-center, #what-we-do .capability-card, #what-we-do .about-pillar-card, #what-we-do .what-we-do-grid > *', 90);

        // 3. DOMAINS (domains.html): 3D Perspective Flip-Rise + Detail View
        applyTag('#domains-list-view .domains-header', 'zoom-lift', 0);
        applyTag('#domains-grid .dm-card', 'flip-3d', 80);
        applyTag('#domain-detail-view .detail-hero', 'aperture', 0);
        applySplitTag('#domain-detail-view .detail-split > *', 90);
        applyTag('#domain-detail-view .cap-card', 'flip-3d', 85);

        // Homepage Technology Domains cards also get 3D flip
        applyTag('#domains .domain-tech-card', 'flip-3d', 85);

        // 4. OUR PROJECTS (#our-projects): Cinematic Aperture Zoom
        applyTag('#our-projects .projects-header', 'fade-rise', 0);
        applyTag('#our-projects .cinematic-stage', 'aperture', 0);

        // 5. SOLUTIONS (#project-solutions): Sequential Pipeline Cascade
        applyTag('#project-solutions .section-header-center', 'fade-rise', 0);
        applyTag('#project-solutions .timeline-step', 'cascade', 95);
        applyTag('#project-solutions .pipeline-support-text, #project-solutions .pipeline-cta-wrapper', 'fade-rise', 80);

        // Education, Colleges & Industries polish on index.html
        applyTag('#education-training .dept-card', 'flip-3d', 65);
        applySplitTag('#for-colleges .split-card > *, #for-industries .split-card > *', 100);

        // 6. CAREER (career.html): Diagonal Drift & Blur Rise
        applyTag('#career-hero .career-eyebrow, #career-hero .career-hero-title, #career-hero .career-hero-subtitle, #career-hero .career-hero-actions', 'zoom-lift', 85);
        applyTag('#career-hero .career-stat-card', 'cascade', 85);
        applyTag('#company-structure .career-section-head, #opportunities .career-section-head', 'fade-rise', 0);
        applyTag('#divisions-grid .division-card', 'diag-drift', 65);
        applyTag('#opportunities-grid .opp-card', 'elevate', 80);

        // 7. CONTACT (#contact): Upward Curtain Elevation
        applyTag('#contact .final-cta-box', 'elevate', 0);
        applyTag('#contact .contact-form-wrap', 'fade-rise', 80);
        applyTag('#contact .contact-detail-item', 'cascade', 90);

        // 8. ABOUT PAGE (about.html): Varied Per-Section Replaying Animations
        applyTag('#about-hero .about-hero-overlay-card', 'zoom-lift', 0);
        applySplitTag('#our-story .about-story-grid > *', 100);
        applyTag('#our-story .about-highlight-item', 'cascade', 70);
        applyTag('.about-stats .about-stat-card', 'flip-3d', 80);
        applyTag('#mission-vision .about-center-head', 'fade-rise', 0);
        applySplitTag('#mission-vision .about-mv-card', 110);
        applyTag('#capabilities .about-center-head', 'fade-rise', 0);
        applyTag('#capabilities .about-pillar-card', 'diag-drift', 80);
        applyTag('#leadership .about-center-head', 'fade-rise', 0);
        applySplitTag('#leadership .about-leader-card', 120);
        applyTag('.about-cta .about-cta-box', 'aperture', 0);

        // 9. OUR PROJECTS PAGE (projects.html): List & Detail View Animations
        applyTag('#projects-list-view .projects-hero-head', 'zoom-lift', 0);
        applyTag('#projects-grid .proj-card', 'flip-3d', 80);
        applyTag('#project-detail-view .proj-detail-stage', 'aperture', 0);
        applySplitTag('#project-detail-view .proj-detail-grid > *', 90);

        // 10. FAQ SECTION (#faq)
        applyTag('#faq .faq-header', 'fade-rise', 0);
        applyTag('#faq .faq-item', 'cascade', 65);
    }

    function setupObserver() {
        if (observer) observer.disconnect();

        const targets = document.querySelectorAll('[data-sa]');
        if (targets.length === 0) return;

        // If reduced motion or no IntersectionObserver, reveal immediately
        const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduceMotion || !('IntersectionObserver' in window)) {
            targets.forEach(el => el.classList.add('sa-visible'));
            return;
        }

        observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('sa-visible');
                } else {
                    // Replay dynamically every time user scrolls past & returns
                    entry.target.classList.remove('sa-visible');
                }
            });
        }, {
            root: null,
            threshold: 0.1,
            rootMargin: '0px 0px -35px 0px'
        });

        targets.forEach(el => observer.observe(el));
    }

    function refresh() {
        tagPageElements();
        setupObserver();
    }

    window.ezhuminRefreshScrollAnimations = refresh;

    document.addEventListener('DOMContentLoaded', () => {
        ensureProgressBar();
        refresh();
    });
})();
