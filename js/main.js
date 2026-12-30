/**
 * EZHUMIN TECHNOLOGIES - Core Application Logic
 * 
 * In Embedded C terms:
 * This file is our main controller loop and interrupt service handler.
 * Instead of physical pins firing ISRs, the browser's hardware events 
 * (scrolling, clicking) fire event listeners that execute this JS code.
 */

// Wait for the DOM (Document Object Model) tree to be fully parsed in RAM
document.addEventListener('DOMContentLoaded', () => {
    
    // =========================================================================
    // 1. DUAL SCROLL CONTROLLERS - UNIFIED & THROTTLED (rAF / Passive Listener)
    // =========================================================================
    const header = document.getElementById('site-header');
    const heroBg = document.querySelector('.hero-bg-container');
    
    let scrollY = 0;
    let ticking = false;

    // Single unified scroll logic handler
    const updateScrollEffects = () => {
        // 1A. Sticky Header Toggle
        if (header) {
            if (scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        }

        // 1B. Hero Parallax shifting (Limit execution to visible hero viewport)
        if (heroBg && scrollY < window.innerHeight) {
            heroBg.style.transform = `translateY(${scrollY * 0.3}px)`;
        }

        ticking = false;
    };

    // ISR Trigger: Fires on scroll. requestAnimationFrame synchronizes changes with monitor VSync refresh cycles
    window.addEventListener('scroll', () => {
        scrollY = window.scrollY;
        
        if (!ticking) {
            window.requestAnimationFrame(updateScrollEffects);
            ticking = true;
        }
    }, { passive: true }); // passive: true bypasses CPU main-thread blocking, scrolling renders instantly
    
    // =========================================================================
    // 2. HERO MOUSE PARALLAX (Subtle depth motion effect)
    // =========================================================================
    const heroSection = document.getElementById('hero');
    const heroMedia = document.querySelector('.hero-media-placeholder');
    if (heroSection && heroMedia) {
        // Only run on hover-enabled (desktop) devices to avoid touch drag conflict
        const isHoverSupported = window.matchMedia('(hover: hover)').matches;
        if (isHoverSupported) {
            heroSection.addEventListener('mousemove', (e) => {
                const { width, height } = heroSection.getBoundingClientRect();
                const moveX = (e.clientX / width - 0.5) * 15; // Shift max 7.5px left/right
                const moveY = (e.clientY / height - 0.5) * 15; // Shift max 7.5px up/down
                heroMedia.style.transform = `scale(1.05) translate(${moveX}px, ${moveY}px)`;
            });
            
            heroSection.addEventListener('mouseleave', () => {
                heroMedia.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.5, 1)';
                heroMedia.style.transform = 'scale(1.05) translate(0px, 0px)';
            });
            
            heroSection.addEventListener('mouseenter', () => {
                heroMedia.style.transition = 'none';
            });
        }
    }

    // =========================================================================
    // 3. REVEAL ON SCROLL INTERRUPTS (IntersectionObserver API)
    // =========================================================================
    // Setup a Hardware-like Comparator Interrupt. Instead of polling scroll positions
    // at 60Hz, the browser engine monitors element intersections in native code,
    // firing our callback only when the elements cross the display threshold boundaries.
    const revealCallback = (entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Add class to trigger CSS transition matrix
                entry.target.classList.add('active');
                // Unregister the target (like disabling a single-shot timer interrupt once fired)
                observer.unobserve(entry.target);
            }
        });
    };

    // Instantiate native browser observer
    const revealObserver = new IntersectionObserver(revealCallback, {
        root: null,          // Use the screen viewport as coordinate base
        threshold: 0.1,      // Fire interrupt when 10% of target becomes visible
        rootMargin: '0px 0px -60px 0px' // Margins around viewport boundary
    });

    // Query all core modular elements we want to reveal smoothly
    const targetsToAnimate = document.querySelectorAll(
        '.about-text p, ' +
        '.section-container h2, ' +
        '.capability-card, ' +
        '.domain-card, ' +
        '.audience-card, ' +
        '.solutions-glow-card, ' +
        '.lets-build-card, ' +
        '.tech-category, ' +
        '.benefit-item, ' +
        '.value-item, ' +
        '.product-showcase-card, ' +
        '.card-image-wrapper, ' +
        '.card-stat, ' +
        '.flowchart-step, ' +
        '.timeline-item'
    );

    // Initialize their default off-screen variables and register them to the listener
    targetsToAnimate.forEach(target => {
        target.classList.add('reveal'); // Write CSS trigger class
        revealObserver.observe(target);  // Register interrupt vector
    });

    // =========================================================================
    // 4. MOBILE MENU DRAWER CONTROLLER
    // =========================================================================
    const mobileToggle = document.getElementById('mobile-nav-toggle');
    const primaryNav = document.getElementById('primary-navigation');

    if (mobileToggle && primaryNav) {
        const closePrimaryNav = () => {
            primaryNav.classList.remove('is-active', 'is-open');
            mobileToggle.classList.remove('is-active');
            mobileToggle.setAttribute('aria-expanded', 'false');
        };

        mobileToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isMenuExpanded = primaryNav.classList.toggle('is-active');
            primaryNav.classList.toggle('is-open', isMenuExpanded);
            mobileToggle.classList.toggle('is-active', isMenuExpanded);
            mobileToggle.setAttribute('aria-expanded', String(isMenuExpanded));
        });

        // Close menu drawer automatically on navigation link clicks
        const navLinks = primaryNav.querySelectorAll('a');
        navLinks.forEach(link => {
            link.addEventListener('click', closePrimaryNav);
        });

        // Close on outside click, Escape, or resize to desktop
        document.addEventListener('click', (e) => {
            if (!primaryNav.contains(e.target) && !mobileToggle.contains(e.target)) closePrimaryNav();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closePrimaryNav();
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 1024) closePrimaryNav();
        });
    }

    // =========================================================================
    // 5. PREMIUM HORIZONTAL PRODUCT SLIDER CONTROLLER (VANILLA JS)
    // =========================================================================
    const sliderTrack = document.getElementById('slider-track');
    const sliderViewport = document.getElementById('slider-viewport');
    const slides = document.querySelectorAll('.slider-slide');
    const prevBtn = document.getElementById('slider-prev');
    const nextBtn = document.getElementById('slider-next');
    const dots = document.querySelectorAll('.dot-indicator');

    if (sliderTrack && sliderViewport && slides.length > 0) {
        let currentSlideIndex = 0;
        let isDragging = false;
        let startX = 0;
        let currentTranslate = 0;
        let prevTranslate = 0;
        let slideWidth = 0;

        // Calculate dimensions
        function updateSlideWidth() {
            slideWidth = sliderViewport.clientWidth;
            // Force reset track translation on resize
            goToSlide(currentSlideIndex, false);
        }

        // Snap to target slide
        function goToSlide(index, animate = true) {
            // Bound safety checks
            if (index < 0) index = 0;
            if (index >= slides.length) index = slides.length - 1;
            
            currentSlideIndex = index;
            currentTranslate = -currentSlideIndex * slideWidth;
            prevTranslate = currentTranslate;

            // Apply style with or without transitions
            if (animate) {
                sliderTrack.style.transition = 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)';
            } else {
                sliderTrack.style.transition = 'none';
            }
            sliderTrack.style.transform = `translateX(${currentTranslate}px)`;

            // Update interactive buttons state
            if (prevBtn) prevBtn.disabled = (currentSlideIndex === 0);
            if (nextBtn) nextBtn.disabled = (currentSlideIndex === slides.length - 1);

            // Sync dots indicator active layout
            dots.forEach((dot, idx) => {
                if (idx === currentSlideIndex) {
                    dot.classList.add('active');
                    dot.setAttribute('aria-selected', 'true');
                } else {
                    dot.classList.remove('active');
                    dot.setAttribute('aria-selected', 'false');
                }
            });
        }

        // Click controllers
        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (currentSlideIndex > 0) goToSlide(currentSlideIndex - 1);
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (currentSlideIndex < slides.length - 1) goToSlide(currentSlideIndex + 1);
            });
        }

        dots.forEach((dot, idx) => {
            dot.addEventListener('click', () => goToSlide(idx));
        });

        // Unified pointer events for desktop drag + mobile swipe
        sliderTrack.addEventListener('pointerdown', (e) => {
            // Ignore if clicked on buttons or links
            if (e.target.closest('a') || e.target.closest('button')) return;

            isDragging = true;
            startX = e.clientX;
            sliderTrack.style.transition = 'none'; // Instant response
            sliderTrack.classList.add('dragging');
            sliderTrack.setPointerCapture(e.pointerId);
        });

        sliderTrack.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            const currentX = e.clientX;
            const diffX = currentX - startX;
            const translate = prevTranslate + diffX;
            
            // Limit over-scrolling resistance
            if (currentSlideIndex === 0 && diffX > 0) {
                // Dragging right at start boundary
                sliderTrack.style.transform = `translateX(${prevTranslate + diffX * 0.3}px)`;
            } else if (currentSlideIndex === slides.length - 1 && diffX < 0) {
                // Dragging left at end boundary
                sliderTrack.style.transform = `translateX(${prevTranslate + diffX * 0.3}px)`;
            } else {
                sliderTrack.style.transform = `translateX(${translate}px)`;
            }
        });

        function handlePointerUpOrCancel(e) {
            if (!isDragging) return;
            isDragging = false;
            sliderTrack.classList.remove('dragging');
            sliderTrack.releasePointerCapture(e.pointerId);

            const diffX = e.clientX - startX;
            const threshold = 80; // pixels to trigger slide transition

            if (Math.abs(diffX) > threshold) {
                if (diffX < 0 && currentSlideIndex < slides.length - 1) {
                    goToSlide(currentSlideIndex + 1);
                } else if (diffX > 0 && currentSlideIndex > 0) {
                    goToSlide(currentSlideIndex - 1);
                } else {
                    goToSlide(currentSlideIndex); // rebound
                }
            } else {
                goToSlide(currentSlideIndex); // rebound
            }
        }

        sliderTrack.addEventListener('pointerup', handlePointerUpOrCancel);
        sliderTrack.addEventListener('pointercancel', handlePointerUpOrCancel);

        // Prevent native HTML image dragging interfering with custom script
        sliderTrack.addEventListener('dragstart', (e) => e.preventDefault());

        // Initialize dimensions and bind resize event
        updateSlideWidth();
        window.addEventListener('resize', updateSlideWidth);
        
        // Re-calibrates layout width when document has fully rendered
        window.addEventListener('load', updateSlideWidth);
    }

    // =========================================================================
    // 6. INTERACTIVE CATALOGUE SPA VIEW CONTROLLER
    // =========================================================================
    const exploreButtons = document.querySelectorAll('.explore-catalogue-btn');
    const cataloguePage = document.getElementById('catalogue-page');
    const btnBackToHome = document.getElementById('btn-back-to-home');
    const catalogueScroller = document.getElementById('catalogue-scroller');
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    const sheets = document.querySelectorAll('.catalogue-sheet');

    let homeScrollPosition = 0;

    if (exploreButtons.length > 0 && cataloguePage) {
        exploreButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                // Cache home scroll position
                homeScrollPosition = window.scrollY;
                
                // Active catalogue view state
                document.body.classList.add('catalogue-active');
                
                // Reset scroll coordinates inside catalogue viewport
                if (catalogueScroller) {
                    catalogueScroller.scrollTop = 0;
                }
                
                // Scroll main window to top
                window.scrollTo(0, 0);
            });
        });

        if (btnBackToHome) {
            btnBackToHome.addEventListener('click', () => {
                // Remove catalogue active view state
                document.body.classList.remove('catalogue-active');
                
                // Restore original homepage scroll position
                window.scrollTo({
                    top: homeScrollPosition,
                    behavior: 'instant'
                });
            });
        }

        // Sidebar Navigation & Smooth Scrollspy (Desktop View Only)
        if (catalogueScroller && sidebarLinks.length > 0 && sheets.length > 0) {
            // Click to navigate
            sidebarLinks.forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const targetId = link.getAttribute('href');
                    const targetSheet = document.querySelector(targetId);
                    if (targetSheet) {
                        catalogueScroller.scrollTo({
                            top: targetSheet.offsetTop - 30, // Offset a tiny bit for border breathing room
                            behavior: 'smooth'
                        });
                    }
                });
            });

            // Scroll listener for auto link highlighting (Scrollspy)
            catalogueScroller.addEventListener('scroll', () => {
                let activeSheetId = '';
                
                sheets.forEach(sheet => {
                    const sheetTop = sheet.offsetTop - catalogueScroller.offsetTop;
                    // Detect which sheet is currently in view
                    if (catalogueScroller.scrollTop >= sheetTop - 120) {
                        activeSheetId = sheet.getAttribute('id');
                    }
                });

                if (activeSheetId) {
                    sidebarLinks.forEach(link => {
                        link.classList.remove('active');
                        if (link.getAttribute('href') === `#${activeSheetId}`) {
                            link.classList.add('active');
                        }
                    });
                }
            }, { passive: true });
        }
    }

    // 7. Admin Portal moved to standalone /ezhuminsuperadmin (Node.js + Express + Cloud Firestore).

    // =========================================================================
    // CINEMATIC AUTOMATIC MEDIA SHOWCASE (Anduril-Style Carousel)
    // =========================================================================
    const cinematicStage = document.getElementById('cinematic-stage');
    if (cinematicStage) {
        let slides = Array.from(cinematicStage.querySelectorAll('.cinematic-slide'));
        let dots = Array.from(cinematicStage.querySelectorAll('.cinematic-dot'));
        const prevBtn = document.getElementById('cinematic-prev');
        const nextBtn = document.getElementById('cinematic-next');
        const playToggleBtn = document.getElementById('cinematic-play-toggle');
        const progressFill = document.getElementById('cinematic-progress-fill');
        const slideCounter = document.getElementById('cinematic-counter');
        
        let currentIndex = 0;
        let isPlaying = true;
        let slideTimer = null;
        let progressInterval = null;
        let startTime = 0;
        let duration = 3500; // 3.5 seconds default for photos

        function refreshSlidesList() {
            slides = Array.from(cinematicStage.querySelectorAll('.cinematic-slide'));
            dots = Array.from(cinematicStage.querySelectorAll('.cinematic-dot'));
            
            // Re-bind dot click events
            dots.forEach((dot, idx) => {
                dot.onclick = () => updateSlide(idx);
            });
        }

        window.addEventListener('cinematicMediaLoaded', () => {
            refreshSlidesList();
            if (slideCounter) {
                const formattedCur = String(currentIndex + 1).padStart(2, '0');
                const formattedTot = String(slides.length).padStart(2, '0');
                slideCounter.textContent = `${formattedCur} / ${formattedTot}`;
            }
        });

        function updateSlide(index) {
            refreshSlidesList();
            if (slides.length === 0) return;
            
            // Clear ongoing timers
            clearTimeout(slideTimer);
            clearInterval(progressInterval);
            if (progressFill) progressFill.style.width = '0%';

            currentIndex = (index + slides.length) % slides.length;

            // Deactivate previous slides & assign horizontal transition classes
            slides.forEach((slide, idx) => {
                slide.classList.remove('active', 'prev-slide');
                if (dots[idx]) dots[idx].classList.remove('active');
                
                if (idx < currentIndex) {
                    slide.classList.add('prev-slide');
                }
                
                // Pause video if previous slide had a video
                const vid = slide.querySelector('video');
                if (vid) {
                    vid.pause();
                    vid.currentTime = 0;
                }
            });

            const currentSlide = slides[currentIndex];
            currentSlide.classList.add('active');
            
            if (dots[currentIndex]) dots[currentIndex].classList.add('active');
            if (slideCounter) {
                const formattedCur = String(currentIndex + 1).padStart(2, '0');
                const formattedTot = String(slides.length).padStart(2, '0');
                slideCounter.textContent = `${formattedCur} / ${formattedTot}`;
            }

            if (!isPlaying) return;

            const mediaType = currentSlide.dataset.type || 'photo';

            if (mediaType === 'video') {
                const videoEl = currentSlide.querySelector('video');
                if (videoEl) {
                    videoEl.currentTime = 0;
                    videoEl.play().catch(() => {});
                    
                    // Listen for video progress and end
                    const onTimeUpdate = () => {
                        if (videoEl.duration) {
                            const pct = (videoEl.currentTime / videoEl.duration) * 100;
                            if (progressFill) progressFill.style.width = `${pct}%`;
                        }
                    };

                    const onVideoEnded = () => {
                        videoEl.removeEventListener('timeupdate', onTimeUpdate);
                        videoEl.removeEventListener('ended', onVideoEnded);
                        nextSlide();
                    };

                    videoEl.addEventListener('timeupdate', onTimeUpdate);
                    videoEl.addEventListener('ended', onVideoEnded);
                } else {
                    // Fallback timer if video element is missing
                    startPhotoProgress(4000);
                }
            } else {
                // Photo slide: fixed duration e.g. 3.5s
                const slideDuration = parseInt(currentSlide.dataset.duration, 10) || 3500;
                startPhotoProgress(slideDuration);
            }
        }

        function startPhotoProgress(dur) {
            duration = dur;
            startTime = Date.now();
            
            progressInterval = setInterval(() => {
                if (!isPlaying) return;
                const elapsed = Date.now() - startTime;
                const pct = Math.min(100, (elapsed / duration) * 100);
                if (progressFill) progressFill.style.width = `${pct}%`;

                if (elapsed >= duration) {
                    clearInterval(progressInterval);
                    nextSlide();
                }
            }, 50);
        }

        function nextSlide() {
            updateSlide(currentIndex + 1);
        }

        function prevSlide() {
            updateSlide(currentIndex - 1);
        }

        if (nextBtn) nextBtn.addEventListener('click', nextSlide);
        if (prevBtn) prevBtn.addEventListener('click', prevSlide);

        dots.forEach((dot, idx) => {
            dot.addEventListener('click', () => updateSlide(idx));
        });

        // Touch / Swipe support for mobile & tablets
        let touchStartX = 0;
        let touchEndX = 0;

        cinematicStage.addEventListener('touchstart', (e) => {
            if (e.changedTouches.length > 0) {
                touchStartX = e.changedTouches[0].screenX;
            }
        }, { passive: true });

        cinematicStage.addEventListener('touchend', (e) => {
            if (e.changedTouches.length > 0) {
                touchEndX = e.changedTouches[0].screenX;
                handleSwipe();
            }
        }, { passive: true });

        function handleSwipe() {
            const diffX = touchEndX - touchStartX;
            if (Math.abs(diffX) > 45) {
                if (diffX < 0) {
                    nextSlide();
                } else {
                    prevSlide();
                }
            }
        }

        if (playToggleBtn) {
            const pauseIcon = playToggleBtn.querySelector('.pause-icon');
            const playIcon = playToggleBtn.querySelector('.play-icon');

            playToggleBtn.addEventListener('click', () => {
                isPlaying = !isPlaying;
                if (isPlaying) {
                    if (pauseIcon) pauseIcon.classList.remove('hidden');
                    if (playIcon) playIcon.classList.add('hidden');
                    updateSlide(currentIndex);
                } else {
                    if (pauseIcon) pauseIcon.classList.add('hidden');
                    if (playIcon) playIcon.classList.remove('hidden');
                    clearTimeout(slideTimer);
                    clearInterval(progressInterval);
                    
                    const activeSlide = slides[currentIndex];
                    const vid = activeSlide?.querySelector('video');
                    if (vid) vid.pause();
                }
            });
        }

        // Defer slideshow video loading/playback until user scrolls near #our-projects
        let showcaseStarted = false;
        const startShowcase = () => {
            if (showcaseStarted) return;
            showcaseStarted = true;
            updateSlide(0);
        };
        if ('IntersectionObserver' in window) {
            const showcaseObserver = new IntersectionObserver((entries) => {
                if (entries.some(e => e.isIntersecting)) {
                    showcaseObserver.disconnect();
                    startShowcase();
                }
            }, { rootMargin: '250px 0px' });
            showcaseObserver.observe(cinematicStage);
        } else {
            startShowcase();
        }
    }

    // =========================================================================
    // 14. ENGINEERING DEPARTMENTS & EDUCATION INTERACTION CONTROLLER
    // =========================================================================
    const deptCards = document.querySelectorAll('.dept-card');
    const deptFilterBtns = document.querySelectorAll('.dept-filter-btn');
    const dropdownDeptLinks = document.querySelectorAll('.dropdown-dept-link');
    const dropdownItem = document.querySelector('.nav-dropdown-item');

    // Function to activate & highlight a department card
    const highlightDeptCard = (deptId) => {
        const card = document.getElementById(deptId);
        if (!card) return;

        // Reset filter to 'all' so target card is visible
        deptCards.forEach(c => {
            c.style.display = 'flex';
            c.style.opacity = '1';
        });
        deptFilterBtns.forEach(btn => {
            if (btn.getAttribute('data-filter') === 'all') {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Smooth scroll to card
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Trigger neon pulse glow
        card.classList.remove('pulse-highlight');
        void card.offsetWidth; // Force reflow
        card.classList.add('pulse-highlight');
        setTimeout(() => card.classList.remove('pulse-highlight'), 2600);
    };

    // Dropdown department links click handler
    dropdownDeptLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const deptId = link.getAttribute('data-dept');
            if (deptId) {
                e.preventDefault();
                // Close mobile dropdown accordion if open
                if (dropdownItem) dropdownItem.classList.remove('is-open');
                highlightDeptCard(deptId);
            }
        });
    });

    // Department filter tabs handler
    deptFilterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter');
            
            // Set active state on button
            deptFilterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            if (filter === 'all') {
                deptCards.forEach(card => {
                    card.style.display = 'flex';
                    card.style.opacity = '1';
                });
            } else {
                deptCards.forEach(card => {
                    if (card.getAttribute('data-dept') === filter) {
                        card.style.display = 'flex';
                        card.style.opacity = '1';
                    } else {
                        card.style.display = 'none';
                    }
                });
            }
        });
    });

    // Handle direct URL hash landing (e.g. #dept-mechanical)
    if (window.location.hash && window.location.hash.startsWith('#dept-')) {
        const targetDept = window.location.hash.substring(1);
        setTimeout(() => highlightDeptCard(targetDept), 400);
    }
});


/* =========================================================================
   HOMEPAGE HERO CONTINUOUS LOOPING CAROUSEL (Images + Videos)
========================================================================== */
(function () {
    const IMAGE_INTERVAL_MS = 4000;
    const VIDEO_FALLBACK_MS = 20000;

    let slides = [];
    let dots = [];
    let current = 0;
    let timer = null;
    let initialized = false;

    function clearTimer() {
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }
    }

    function pauseAllVideos() {
        slides.forEach((el) => {
            if (el.tagName === 'VIDEO') {
                try {
                    el.pause();
                } catch (_) { }
            }
        });
    }

    function scheduleNext(activeSlide) {
        clearTimer();
        if (slides.length <= 1 || document.hidden) return;

        if (activeSlide && activeSlide.tagName === 'VIDEO') {
            // Video advances automatically on 'ended', with a fallback timeout
            const fallback = Number.isFinite(activeSlide.duration) && activeSlide.duration > 0
                ? Math.min(Math.max(activeSlide.duration * 1000 + 800, 4000), 60000)
                : VIDEO_FALLBACK_MS;
            timer = setTimeout(() => goToSlide(current + 1), fallback);
        } else {
            timer = setTimeout(() => goToSlide(current + 1), IMAGE_INTERVAL_MS);
        }
    }

    function playVideoSlide(video, isSingleSlide) {
        video.muted = true;
        video.defaultMuted = true;
        video.setAttribute('muted', '');
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('autoplay', '');
        video.loop = Boolean(isSingleSlide);

        if (!isSingleSlide) {
            try { video.currentTime = 0; } catch (_) { }
        }

        const attempt = video.play();
        if (attempt && typeof attempt.catch === 'function') {
            attempt.catch(() => {
                // Retry once metadata/canplay arrives
                const onCanPlay = () => {
                    video.removeEventListener('canplay', onCanPlay);
                    video.play().catch(() => { });
                };
                video.addEventListener('canplay', onCanPlay, { once: true });
            });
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
            playVideoSlide(activeSlide, isSingle);
        }

        scheduleNext(activeSlide);
    }

    function bindSlidesAndDots() {
        const dotsWrap = document.getElementById('hero-slide-dots');
        slides = Array.from(document.querySelectorAll('#hero-slideshow .hero-slide'));
        dots = Array.from(document.querySelectorAll('#hero-slide-dots .hero-slide-dot'));

        if (dotsWrap) {
            dotsWrap.style.display = slides.length > 1 ? 'flex' : 'none';
        }

        dots.forEach((dot, i) => {
            dot.addEventListener('click', () => goToSlide(i));
        });

        slides.forEach((slide, i) => {
            if (slide.tagName === 'VIDEO') {
                slide.onended = () => {
                    if (slides.length > 1 && current === i) {
                        goToSlide(current + 1);
                    }
                };
                slide.onerror = () => {
                    if (slides.length > 1 && current === i) {
                        goToSlide(current + 1);
                    }
                };
            }
        });

        goToSlide(0);
    }

    function setCustomItems(items) {
        const slideshow = document.getElementById('hero-slideshow');
        const dotsWrap = document.getElementById('hero-slide-dots');
        if (!slideshow || !Array.isArray(items) || items.length === 0) return;

        clearTimer();
        pauseAllVideos();
        slideshow.innerHTML = '';

        if (dotsWrap) dotsWrap.innerHTML = '';

        const isSingle = items.length === 1;

        items.forEach((item, idx) => {
            if (!item || !item.url) return;
            if (item.type === 'video') {
                const video = document.createElement('video');
                video.src = item.url;
                video.muted = true;
                video.defaultMuted = true;
                video.setAttribute('muted', '');
                video.autoplay = true;
                video.setAttribute('autoplay', '');
                video.playsInline = true;
                video.setAttribute('playsinline', '');
                video.preload = 'auto';
                video.loop = isSingle;
                video.className = idx === 0 ? 'hero-slide active' : 'hero-slide';
                slideshow.appendChild(video);
            } else {
                const img = document.createElement('img');
                img.src = item.url;
                img.alt = '';
                img.decoding = 'async';
                img.className = idx === 0 ? 'hero-slide active' : 'hero-slide';
                slideshow.appendChild(img);
            }

            if (dotsWrap && items.length > 1) {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = idx === 0 ? 'hero-slide-dot active' : 'hero-slide-dot';
                dot.setAttribute('role', 'tab');
                dot.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
                dot.setAttribute('aria-label', `Slide ${idx + 1}`);
                dotsWrap.appendChild(dot);
            }
        });

        bindSlidesAndDots();
    }

    function init() {
        if (initialized) return;
        initialized = true;
        bindSlidesAndDots();

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                clearTimer();
                pauseAllVideos();
            } else if (slides[current]) {
                if (slides[current].tagName === 'VIDEO') {
                    playVideoSlide(slides[current], slides.length === 1);
                }
                scheduleNext(slides[current]);
            }
        });
    }

    window.ezhuminHeroCarousel = { setItems: setCustomItems, goToSlide };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();


/* =========================================================================
   BULLETPROOF DEPARTMENT FILTER (Event Delegation — Works on Button & Spans)
========================================================================== */
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.dept-filter-btn');
    if (!btn) return;

    const filter = btn.getAttribute('data-filter');
    const allBtns = document.querySelectorAll('.dept-filter-btn');
    const allCards = document.querySelectorAll('.dept-card');

    allBtns.forEach(b => b.classList.toggle('active', b === btn));

    allCards.forEach(card => {
        const show = filter === 'all' || card.getAttribute('data-dept') === filter;
        card.classList.toggle('is-hidden-dept', !show);
        card.style.display = show ? '' : 'none';
        card.style.opacity = show ? '1' : '0';
    });
});
