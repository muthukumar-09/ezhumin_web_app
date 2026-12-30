/**
 * EZHUMIN TECHNOLOGIES — About Page Interactions
 * - Mobile/tablet hamburger menu drawer toggle
 * - Header scroll shadow polish
 * - Full-screen continuous looping About Hero Carousel (/api/about-hero)
 */
(function () {
    const IMAGE_INTERVAL_MS = 4000;
    const VIDEO_FALLBACK_MS = 20000;

    let slides = [];
    let dots = [];
    let current = 0;
    let timer = null;

    function clearTimer() {
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }
    }

    function pauseAllVideos() {
        slides.forEach((el) => {
            if (el.tagName === 'VIDEO') {
                try { el.pause(); } catch (_) { }
            }
        });
    }

    function playVideo(video, isSingle) {
        video.muted = true;
        video.defaultMuted = true;
        video.setAttribute('muted', '');
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('autoplay', '');
        video.loop = Boolean(isSingle);

        if (!isSingle) {
            try { video.currentTime = 0; } catch (_) { }
        }
        const p = video.play();
        if (p && typeof p.catch === 'function') {
            p.catch(() => {
                video.addEventListener('canplay', () => video.play().catch(() => { }), { once: true });
            });
        }
    }

    function scheduleNext(activeSlide) {
        clearTimer();
        if (slides.length <= 1 || document.hidden) return;
        if (activeSlide && activeSlide.tagName === 'VIDEO') {
            const fallback = Number.isFinite(activeSlide.duration) && activeSlide.duration > 0
                ? Math.min(Math.max(activeSlide.duration * 1000 + 800, 4000), 60000)
                : VIDEO_FALLBACK_MS;
            timer = setTimeout(() => goToSlide(current + 1), fallback);
        } else {
            timer = setTimeout(() => goToSlide(current + 1), IMAGE_INTERVAL_MS);
        }
    }

    function goToSlide(index) {
        if (slides.length === 0) return;
        clearTimer();
        current = (index + slides.length) % slides.length;
        const activeSlide = slides[current];
        const isSingle = slides.length === 1;

        slides.forEach((slide, i) => {
            const isActive = i === current;
            slide.classList.toggle('active', isActive);
            if (!isActive && slide.tagName === 'VIDEO') {
                try { slide.pause(); } catch (_) { }
            }
        });

        dots.forEach((dot, i) => {
            const active = i === current;
            dot.classList.toggle('active', active);
            dot.setAttribute('aria-selected', String(active));
        });

        if (activeSlide.tagName === 'VIDEO') {
            playVideo(activeSlide, isSingle);
        }
        scheduleNext(activeSlide);
    }

    function bindCarousel() {
        const dotsWrap = document.getElementById('about-hero-dots');
        slides = Array.from(document.querySelectorAll('#about-hero-slideshow .about-hero-slide'));
        if (dotsWrap) {
            dotsWrap.innerHTML = '';
            if (slides.length > 1) {
                slides.forEach((_, idx) => {
                    const dot = document.createElement('button');
                    dot.type = 'button';
                    dot.className = idx === 0 ? 'about-hero-dot active' : 'about-hero-dot';
                    dot.setAttribute('role', 'tab');
                    dot.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
                    dot.setAttribute('aria-label', `Slide ${idx + 1}`);
                    dot.addEventListener('click', () => goToSlide(idx));
                    dotsWrap.appendChild(dot);
                });
                dotsWrap.style.display = 'flex';
            } else {
                dotsWrap.style.display = 'none';
            }
        }
        dots = Array.from(document.querySelectorAll('#about-hero-dots .about-hero-dot'));

        slides.forEach((slide, i) => {
            if (slide.tagName === 'VIDEO') {
                slide.onended = () => {
                    if (slides.length > 1 && current === i) goToSlide(current + 1);
                };
                slide.onerror = () => {
                    if (slides.length > 1 && current === i) goToSlide(current + 1);
                };
            }
        });

        goToSlide(0);
    }

    function loadAboutHeroFromApi() {
        fetch('/api/about-hero')
            .then(r => r.ok ? r.json() : null)
            .then(cfg => {
                if (!cfg || cfg.useDefaultSlideshow) return;
                const items = Array.isArray(cfg.mediaItems) ? cfg.mediaItems.filter(Boolean) : [];
                if (items.length === 0) return;

                const slideshow = document.getElementById('about-hero-slideshow');
                if (!slideshow) return;
                clearTimer();
                pauseAllVideos();
                slideshow.innerHTML = '';

                const isSingle = items.length === 1;
                items.forEach((item, idx) => {
                    if (item.type === 'video') {
                        const v = document.createElement('video');
                        v.src = item.url;
                        v.muted = true;
                        v.defaultMuted = true;
                        v.setAttribute('muted', '');
                        v.autoplay = true;
                        v.setAttribute('autoplay', '');
                        v.playsInline = true;
                        v.setAttribute('playsinline', '');
                        v.preload = 'auto';
                        v.loop = isSingle;
                        v.className = idx === 0 ? 'about-hero-slide active' : 'about-hero-slide';
                        slideshow.appendChild(v);
                    } else {
                        const img = document.createElement('img');
                        img.src = item.url;
                        img.alt = '';
                        img.decoding = 'async';
                        img.className = idx === 0 ? 'about-hero-slide active' : 'about-hero-slide';
                        slideshow.appendChild(img);
                    }
                });

                bindCarousel();
            })
            .catch(() => { });
    }

    function initAboutPage() {
        const header = document.getElementById('site-header');
        const toggle = document.getElementById('mobile-nav-toggle');
        const nav = document.getElementById('primary-navigation');

        function setMenuOpen(open) {
            if (!toggle || !nav) return;
            toggle.classList.toggle('is-active', open);
            nav.classList.toggle('is-open', open);
            toggle.setAttribute('aria-expanded', String(open));
        }

        if (toggle && nav) {
            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                setMenuOpen(!nav.classList.contains('is-open'));
            });
            nav.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', () => setMenuOpen(false));
            });
            document.addEventListener('click', (e) => {
                if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
                    setMenuOpen(false);
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') setMenuOpen(false);
            });
        }

        if (header) {
            const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }

        bindCarousel();
        loadAboutHeroFromApi();

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                clearTimer();
                pauseAllVideos();
            } else if (slides[current]) {
                if (slides[current].tagName === 'VIDEO') {
                    playVideo(slides[current], slides.length === 1);
                }
                scheduleNext(slides[current]);
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAboutPage);
    } else {
        initAboutPage();
    }
})();
