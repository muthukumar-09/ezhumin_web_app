/**
 * EZHUMIN TECHNOLOGIES — Standalone Career Page Logic (Node.js + MongoDB API)
 */

const DEFAULT_HERO = {
    badge: 'EZHUMIN TECHNOLOGIES • CAREERS & GROWTH',
    title: 'Build Real Engineering.\nShape Your Career.',
    subtitle:
        'Join our multidisciplinary engineering teams across Embedded Systems, IoT, Robotics, AI/ML, Mechanical, Aeronautical, Agriculture, and Biomedical divisions through hands-on internships, full-time roles, and live technical webinars.',
    ctaPrimaryText: 'Explore Opportunities',
    ctaPrimaryLink: '#opportunities',
    ctaSecondaryText: 'Join Upcoming Webinars',
    ctaSecondaryLink: '#opportunities',
    mediaUrl: '',
    mediaType: 'image'
};

const DEFAULT_DIVISIONS = [
    { id: 'mechanical', code: '01', name: 'Mechanical Engineering', subtitle: 'CAD, Robotics, Drone Frame', description: 'Design structural enclosures, robotic mechanisms, and UAV airframes from concept to fabrication.', skills: ['SolidWorks', 'CAD/CAM', '3D Printing', 'Robotics'], order: 1, active: true },
    { id: 'electrical', code: '02', name: 'Electrical Engineering', subtitle: 'Power Electronics, Drives', description: 'Build efficient power conversion systems, BMS units, motor drives, and renewable energy rigs.', skills: ['Power Electronics', 'BMS', 'Motor Drives', 'Solar/Wind'], order: 2, active: true },
    { id: 'eee', code: '03', name: 'Electrical & Electronics Engineering', subtitle: 'Embedded, PLC, Automation', description: 'Develop industrial automation panels, STM32/ESP32 firmware, and custom PCB prototypes.', skills: ['Embedded C', 'STM32', 'PLC', 'PCB Design'], order: 3, active: true },
    { id: 'cse', code: '04', name: 'Computer Science Engineering', subtitle: 'Embedded Linux, Cloud, Web', description: 'Ship dashboards, cloud IoT pipelines, real-time telemetry platforms, and full-stack web apps.', skills: ['JavaScript', 'Python', 'Cloud IoT', 'Linux'], order: 4, active: true },
    { id: 'aiml', code: '05', name: 'AI/ML Engineering', subtitle: 'Vision AI, Edge AI, TinyML', description: 'Train and deploy computer vision and edge intelligence models directly onto microcontrollers.', skills: ['PyTorch', 'OpenCV', 'TinyML', 'Edge AI'], order: 5, active: true },
    { id: 'agriculture', code: '06', name: 'Agriculture Engineering', subtitle: 'Agro-IoT, Drones, Irrigation', description: 'Engineer smart irrigation controllers, soil telemetry networks, and precision agro-drone workflows.', skills: ['Agro-IoT', 'Sensors', 'Automation', 'UAV'], order: 6, active: true },
    { id: 'aeronautical', code: '07', name: 'Aeronautical Engineering', subtitle: 'UAV Flight Systems, Avionics', description: 'Integrate flight controllers, autopilot tuning, telemetry links, and lightweight aerodynamic frames.', skills: ['ArduPilot', 'PX4', 'Avionics', 'FPV'], order: 7, active: true },
    { id: 'biomedical', code: '08', name: 'Biomedical Engineering', subtitle: 'Patient Telemetry, Bio-Sensors', description: 'Prototype wearable health monitors, bio-signal acquisition boards, and diagnostic telemetry tools.', skills: ['Bio-Sensors', 'Signal Processing', 'BLE', 'IoT'], order: 8, active: true }
];

let heroConfig = { ...DEFAULT_HERO };
let divisions = [...DEFAULT_DIVISIONS];
let posts = [];
let activeType = 'all';
let activeDepartment = 'all';
let searchQuery = '';
let selectedPost = null;

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function parseMediaUrl(url) {
    if (!url) return '';
    const trimmed = url.trim();
    const match = trimmed.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    if (match) return `https://drive.google.com/uc?export=view&id=${match[1]}`;
    const idMatch = trimmed.match(/[?&]id=([^&]+)/);
    if (trimmed.includes('drive.google.com') && idMatch) return `https://drive.google.com/uc?export=view&id=${idMatch[1]}`;
    return trimmed;
}

function isSafeUrl(url) {
    if (!url) return false;
    if (url.startsWith('/') || url.startsWith('assets/') || url.startsWith('data:')) return true;
    try {
        const parsed = new URL(url);
        return ['https:', 'http:', 'mailto:'].includes(parsed.protocol);
    } catch {
        return false;
    }
}

function formatTypeLabel(type) {
    if (type === 'internship') return 'Internship';
    if (type === 'job') return 'Full-Time Job';
    if (type === 'webinar') return 'Webinar';
    return 'Opportunity';
}

function formatStatusLabel(status) {
    if (status === 'closing_soon') return 'Closing Soon';
    if (status === 'closed') return 'Closed';
    return 'Open';
}

function normalizeList(val) {
    if (Array.isArray(val)) return val.map(v => String(v).trim()).filter(Boolean);
    if (typeof val === 'string') return val.split(/\r?\n|,/).map(v => v.trim()).filter(Boolean);
    return [];
}

function normalizeDepartmentKey(val) {
    return String(val || '').trim().toLowerCase();
}

function renderHero() {
    const badgeEl = document.getElementById('hero-badge');
    const titleEl = document.getElementById('hero-title');
    const subtitleEl = document.getElementById('hero-subtitle');
    const ctaPrimary = document.getElementById('hero-cta-primary');
    const ctaSecondary = document.getElementById('hero-cta-secondary');
    const mediaContainer = document.getElementById('hero-media-container');

    if (badgeEl) badgeEl.textContent = heroConfig.badge || DEFAULT_HERO.badge;
    if (titleEl) titleEl.innerHTML = escapeHtml(heroConfig.title || DEFAULT_HERO.title).replace(/\n/g, '<br>');
    if (subtitleEl) subtitleEl.textContent = heroConfig.subtitle || DEFAULT_HERO.subtitle;
    if (ctaPrimary) {
        ctaPrimary.textContent = heroConfig.ctaPrimaryText || DEFAULT_HERO.ctaPrimaryText;
        ctaPrimary.href = heroConfig.ctaPrimaryLink || '#opportunities';
    }
    if (ctaSecondary) {
        ctaSecondary.textContent = heroConfig.ctaSecondaryText || DEFAULT_HERO.ctaSecondaryText;
        ctaSecondary.href = heroConfig.ctaSecondaryLink || '#opportunities';
    }

    if (mediaContainer) {
        mediaContainer.innerHTML = '';
        const url = parseMediaUrl(heroConfig.mediaUrl);
        if (url && isSafeUrl(url)) {
            if (heroConfig.mediaType === 'video') {
                const video = document.createElement('video');
                video.src = url;
                video.autoplay = true;
                video.muted = true;
                video.loop = true;
                video.playsInline = true;
                mediaContainer.appendChild(video);
            } else {
                const img = document.createElement('img');
                img.src = url;
                img.alt = 'Ezhumin Technologies Careers Banner';
                mediaContainer.appendChild(img);
            }
        }
    }
}

function updateStats() {
    const activePosts = posts.filter(p => p.status !== 'closed');
    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
    };
    set('stat-internships', activePosts.filter(p => p.type === 'internship').length);
    set('stat-jobs', activePosts.filter(p => p.type === 'job').length);
    set('stat-webinars', activePosts.filter(p => p.type === 'webinar').length);
    set('stat-divisions', divisions.filter(d => d.active !== false).length);
    set('count-all', posts.length);
    set('count-internship', posts.filter(p => p.type === 'internship').length);
    set('count-job', posts.filter(p => p.type === 'job').length);
    set('count-webinar', posts.filter(p => p.type === 'webinar').length);
}

function populateDepartmentFilter() {
    const select = document.getElementById('filter-department');
    if (!select) return;
    const activeDivs = divisions.filter(d => d.active !== false);
    const current = select.value || activeDepartment;
    select.innerHTML = `<option value="all">All Departments</option>`;
    activeDivs.forEach(div => {
        const opt = document.createElement('option');
        opt.value = div.name;
        opt.textContent = div.name;
        select.appendChild(opt);
    });
    const known = new Set(activeDivs.map(d => normalizeDepartmentKey(d.name)));
    posts.forEach(p => {
        if (p.department && !known.has(normalizeDepartmentKey(p.department))) {
            known.add(normalizeDepartmentKey(p.department));
            const opt = document.createElement('option');
            opt.value = p.department;
            opt.textContent = p.department;
            select.appendChild(opt);
        }
    });
    if ([...select.options].some(o => o.value === current)) select.value = current;
}

function renderDivisions() {
    const grid = document.getElementById('divisions-grid');
    if (!grid) return;
    const activeDivs = divisions
        .filter(d => d.active !== false)
        .sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));

    grid.innerHTML = '';
    activeDivs.forEach(div => {
        const matchingCount = posts.filter(p =>
            p.status !== 'closed' &&
            normalizeDepartmentKey(p.department) === normalizeDepartmentKey(div.name)
        ).length;
        const skills = normalizeList(div.skills).slice(0, 4);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'division-card' +
            (normalizeDepartmentKey(activeDepartment) === normalizeDepartmentKey(div.name) ? ' active' : '');
        card.innerHTML = `
            <div class="division-top">
                <span class="division-code">${escapeHtml(div.code || '00')}</span>
                <span class="division-count">${matchingCount} open</span>
            </div>
            <h3 class="division-name">${escapeHtml(div.name)}</h3>
            <p class="division-subtitle">${escapeHtml(div.subtitle || '')}</p>
            <p class="division-desc">${escapeHtml(div.description || '')}</p>
            <div class="division-skills">
                ${skills.map(s => `<span class="division-skill">${escapeHtml(s)}</span>`).join('')}
            </div>
        `;
        card.addEventListener('click', () => {
            activeDepartment = div.name;
            const deptSelect = document.getElementById('filter-department');
            if (deptSelect) deptSelect.value = div.name;
            renderDivisions();
            renderOpportunities();
            document.getElementById('opportunities')?.scrollIntoView({ behavior: 'smooth' });
        });
        grid.appendChild(card);
    });
}

function getFilteredPosts() {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter(post => {
        if (activeType !== 'all' && post.type !== activeType) return false;
        if (activeDepartment !== 'all' && normalizeDepartmentKey(post.department) !== normalizeDepartmentKey(activeDepartment)) {
            return false;
        }
        if (q) {
            const haystack = [
                post.title, post.department, post.location, post.mode, post.summary, post.speaker,
                normalizeList(post.requirements).join(' '),
                normalizeList(post.responsibilities).join(' ')
            ].join(' ').toLowerCase();
            if (!haystack.includes(q)) return false;
        }
        return true;
    });
}

function renderOpportunities() {
    const loading = document.getElementById('career-loading');
    const grid = document.getElementById('opportunities-grid');
    const empty = document.getElementById('career-empty');
    const emptyTitle = document.getElementById('career-empty-title');
    const emptyDesc = document.getElementById('career-empty-desc');
    const banner = document.getElementById('active-filter-banner');
    const bannerLabel = document.getElementById('active-filter-label');

    if (loading) loading.style.display = 'none';

    const hasFilter = activeDepartment !== 'all' || searchQuery.trim() !== '';
    if (banner && bannerLabel) {
        if (hasFilter) {
            const parts = [];
            if (activeDepartment !== 'all') parts.push(activeDepartment);
            if (searchQuery.trim()) parts.push(`"${searchQuery.trim()}"`);
            bannerLabel.textContent = parts.join(' • ');
            banner.style.display = 'flex';
        } else {
            banner.style.display = 'none';
        }
    }

    const filtered = getFilteredPosts();
    if (filtered.length === 0) {
        if (grid) grid.style.display = 'none';
        if (empty) empty.style.display = 'block';
        if (emptyTitle && emptyDesc) {
            if (posts.length === 0) {
                emptyTitle.textContent = 'New Opportunities Coming Soon';
                emptyDesc.textContent = 'We are preparing our next batch of internships, jobs, and live webinars. Check back shortly!';
            } else {
                emptyTitle.textContent = 'No opportunities match your filters';
                emptyDesc.textContent = 'Try switching tabs or clearing your search filter to see other openings and webinars.';
            }
        }
        return;
    }

    if (empty) empty.style.display = 'none';
    if (!grid) return;
    grid.style.display = 'grid';
    grid.innerHTML = '';

    filtered.forEach(post => {
        const card = document.createElement('article');
        card.className = 'opp-card';
        const bannerUrl = parseMediaUrl(post.bannerUrl);
        const bannerHtml = (bannerUrl && isSafeUrl(bannerUrl))
            ? `<img class="opp-banner" src="${escapeHtml(bannerUrl)}" alt="${escapeHtml(post.title)}">`
            : '';
        const status = post.status || 'open';
        const ctaLabel = status === 'closed' ? 'View Details' : (post.type === 'webinar' ? 'Register Now' : 'View & Apply');
        const chips = [post.mode, post.location, post.durationOrType, post.compensation, post.type === 'webinar' ? post.eventDateTime : ''].filter(Boolean);
        const deadlineText = post.type === 'webinar' && post.speaker
            ? `Speaker: ${post.speaker}`
            : (post.deadline ? `Deadline: ${post.deadline}` : 'Rolling admissions');

        card.innerHTML = `
            ${bannerHtml}
            <div class="opp-body">
                <div class="opp-badges">
                    <span class="opp-badge badge-${escapeHtml(post.type || 'internship')}">${escapeHtml(formatTypeLabel(post.type))}</span>
                    <span class="status-pill status-${escapeHtml(status)}">${escapeHtml(formatStatusLabel(status))}</span>
                </div>
                <h3 class="opp-title">${escapeHtml(post.title)}</h3>
                <div class="opp-dept">${escapeHtml(post.department || 'General Engineering')}</div>
                <p class="opp-summary">${escapeHtml(post.summary || '')}</p>
                <div class="opp-meta">${chips.map(c => `<span class="opp-chip">${escapeHtml(c)}</span>`).join('')}</div>
                <div class="opp-footer">
                    <span class="opp-deadline">${escapeHtml(deadlineText)}</span>
                    <button type="button" class="opp-cta ${status === 'closed' ? 'opp-cta-muted' : ''}">${escapeHtml(ctaLabel)}</button>
                </div>
            </div>
        `;
        card.querySelector('.opp-cta').addEventListener('click', () => openPostModal(post));
        grid.appendChild(card);
    });
    window.ezhuminRefreshScrollAnimations?.();
}

function openPostModal(post) {
    selectedPost = post;
    const modal = document.getElementById('career-modal');
    if (!modal) return;

    document.getElementById('career-apply-form')?.reset();
    document.getElementById('apply-alert').style.display = 'none';
    document.getElementById('modal-success-wrap').style.display = 'none';

    const bannerWrap = document.getElementById('modal-banner-wrap');
    const bannerImg = document.getElementById('modal-banner-img');
    const bannerUrl = parseMediaUrl(post.bannerUrl);
    if (bannerUrl && isSafeUrl(bannerUrl)) {
        bannerImg.src = bannerUrl;
        bannerWrap.style.display = 'block';
    } else {
        bannerWrap.style.display = 'none';
    }

    const status = post.status || 'open';
    document.getElementById('modal-badges').innerHTML = `
        <span class="opp-badge badge-${escapeHtml(post.type || 'internship')}">${escapeHtml(formatTypeLabel(post.type))}</span>
        <span class="status-pill status-${escapeHtml(status)}">${escapeHtml(formatStatusLabel(status))}</span>
        ${post.department ? `<span class="opp-chip">${escapeHtml(post.department)}</span>` : ''}
    `;
    document.getElementById('modal-post-title').textContent = post.title || 'Opportunity';

    const metaItems = [];
    if (post.mode) metaItems.push(`Mode: ${post.mode}`);
    if (post.location) metaItems.push(`Location: ${post.location}`);
    if (post.durationOrType) metaItems.push(`Duration/Type: ${post.durationOrType}`);
    if (post.compensation) metaItems.push(post.type === 'webinar' ? `Fee: ${post.compensation}` : `Compensation: ${post.compensation}`);
    if (post.eventDateTime) metaItems.push(`Schedule: ${post.eventDateTime}`);
    if (post.speaker) metaItems.push(`Speaker: ${post.speaker}`);
    if (post.deadline) metaItems.push(`Deadline: ${post.deadline}`);
    document.getElementById('modal-meta').innerHTML = metaItems.map(m => `<span class="opp-chip">${escapeHtml(m)}</span>`).join('');
    document.getElementById('modal-summary').textContent = post.summary || 'No additional details provided.';

    const resp = normalizeList(post.responsibilities);
    document.getElementById('modal-responsibilities-wrap').style.display = resp.length ? 'block' : 'none';
    document.getElementById('modal-responsibilities').innerHTML = resp.map(r => `<li>${escapeHtml(r)}</li>`).join('');

    const req = normalizeList(post.requirements);
    document.getElementById('modal-requirements-wrap').style.display = req.length ? 'block' : 'none';
    document.getElementById('modal-requirements').innerHTML = req.map(r => `<li>${escapeHtml(r)}</li>`).join('');

    const extWrap = document.getElementById('modal-external-wrap');
    const extLink = document.getElementById('modal-external-link');
    const formWrap = document.getElementById('modal-form-wrap');
    const closedWrap = document.getElementById('modal-closed-wrap');
    const applyMode = post.applyMode || 'form';
    const hasExt = isSafeUrl(post.externalUrl) && /^https?:|^mailto:/.test(post.externalUrl || '');

    if (status === 'closed') {
        extWrap.style.display = 'none';
        formWrap.style.display = 'none';
        closedWrap.style.display = 'block';
    } else {
        closedWrap.style.display = 'none';
        if ((applyMode === 'external' || applyMode === 'both') && hasExt) {
            extLink.href = post.externalUrl;
            extLink.textContent = post.type === 'webinar' ? 'Register via External Link ↗' : 'Apply via External Link ↗';
            extWrap.style.display = 'block';
        } else {
            extWrap.style.display = 'none';
        }

        if (applyMode === 'form' || applyMode === 'both' || !hasExt) {
            formWrap.style.display = 'block';
            document.getElementById('modal-form-heading').textContent = post.type === 'webinar' ? 'Register for this Webinar' : 'Apply Directly';
            const btn = document.getElementById('apply-submit-btn');
            btn.disabled = false;
            btn.textContent = post.type === 'webinar' ? 'Complete Registration' : 'Submit Application';
            document.getElementById('apply-resume-group').style.display = post.type === 'webinar' ? 'none' : 'flex';
            const deptInput = document.getElementById('apply-dept');
            if (deptInput && post.department) deptInput.value = post.department;
            if (window.ezhuminCareerAuth) window.ezhuminCareerAuth.syncUI();
        } else {
            formWrap.style.display = 'none';
        }
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
}

function closePostModal() {
    const modal = document.getElementById('career-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    selectedPost = null;
}

function showApplyError(msg) {
    const el = document.getElementById('apply-alert');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
}

async function handleApplicationSubmit(e) {
    e.preventDefault();
    if (!selectedPost) return;
    document.getElementById('apply-alert').style.display = 'none';

    const auth = window.ezhuminCareerAuth;
    if (!auth || !auth.isLoggedIn()) {
        if (auth) auth.openAuthModal('login');
        return;
    }

    const payload = {
        postId: String(selectedPost.id || 'general'),
        postTitle: String(selectedPost.title || 'Opportunity'),
        postType: selectedPost.type || 'internship',
        fullName: document.getElementById('apply-name').value.trim(),
        email: document.getElementById('apply-email').value.trim(),
        phone: document.getElementById('apply-phone').value.trim(),
        collegeOrCompany: document.getElementById('apply-org').value.trim(),
        department: document.getElementById('apply-dept').value.trim(),
        yearOrExperience: document.getElementById('apply-exp').value.trim(),
        resumeUrl: document.getElementById('apply-resume').value.trim(),
        message: document.getElementById('apply-message').value.trim()
    };

    const btn = document.getElementById('apply-submit-btn');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    try {
        const res = await fetch('/api/career/applications', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${auth.getToken()}`
            },
            body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
            auth.logout();
            auth.openAuthModal('login');
            throw new Error(data.error || 'Please sign in to submit.');
        }
        if (!res.ok) throw new Error(data.error || 'Submission failed.');

        document.getElementById('modal-form-wrap').style.display = 'none';
        document.getElementById('modal-external-wrap').style.display = 'none';
        document.getElementById('success-title').textContent = selectedPost.type === 'webinar' ? 'Registration Confirmed!' : 'Application Submitted!';
        document.getElementById('success-desc').textContent = `Thank you! We received your submission for "${selectedPost.title}" and sent a confirmation email to ${payload.email}.`;
        document.getElementById('modal-success-wrap').style.display = 'block';
    } catch (err) {
        showApplyError(err.message);
        btn.disabled = false;
        btn.textContent = selectedPost.type === 'webinar' ? 'Complete Registration' : 'Submit Application';
    }
}

async function loadCareerData() {
    try {
        const [heroRes, divRes, postsRes] = await Promise.all([
            fetch('/api/career/hero').then(r => r.ok ? r.json() : null),
            fetch('/api/career/divisions').then(r => r.ok ? r.json() : []),
            fetch('/api/career/posts').then(r => r.ok ? r.json() : [])
        ]);

        if (heroRes) heroConfig = { ...DEFAULT_HERO, ...heroRes };
        if (Array.isArray(divRes) && divRes.length > 0) divisions = divRes;
        if (Array.isArray(postsRes)) posts = postsRes;
    } catch (err) {
        console.warn('[EZHUMIN Career] API load warning:', err.message);
    }
    renderHero();
    updateStats();
    populateDepartmentFilter();
    renderDivisions();
    renderOpportunities();
}

function setActiveTypeTab(type) {
    activeType = type;
    document.querySelectorAll('.career-type-tab').forEach(tab => {
        const match = tab.dataset.type === type;
        tab.classList.toggle('active', match);
        tab.setAttribute('aria-selected', String(match));
    });
    renderOpportunities();
}

function resetFilters() {
    activeType = 'all';
    activeDepartment = 'all';
    searchQuery = '';
    const d = document.getElementById('filter-department');
    const s = document.getElementById('filter-search');
    if (d) d.value = 'all';
    if (s) s.value = '';
    setActiveTypeTab('all');
    renderDivisions();
}

document.addEventListener('DOMContentLoaded', () => {
    const header = document.getElementById('career-header');
    window.addEventListener('scroll', () => header?.classList.toggle('scrolled', window.scrollY > 24), { passive: true });

    const mobileToggle = document.getElementById('career-mobile-toggle');
    const nav = document.getElementById('career-nav');
    if (mobileToggle && nav) {
        const closeCareerNav = () => {
            nav.classList.remove('open');
            mobileToggle.classList.remove('is-active');
            mobileToggle.setAttribute('aria-expanded', 'false');
        };
        mobileToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = nav.classList.toggle('open');
            mobileToggle.classList.toggle('is-active', open);
            mobileToggle.setAttribute('aria-expanded', String(open));
        });
        nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeCareerNav));
        document.addEventListener('click', (e) => {
            if (!nav.contains(e.target) && !mobileToggle.contains(e.target)) closeCareerNav();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeCareerNav();
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 1024) closeCareerNav();
        });
    }

    document.querySelectorAll('.career-type-tab').forEach(tab => {
        tab.addEventListener('click', () => setActiveTypeTab(tab.dataset.type || 'all'));
    });
    document.querySelectorAll('[data-jump-tab]').forEach(el => {
        el.addEventListener('click', () => setActiveTypeTab(el.dataset.jumpTab));
    });
    document.querySelectorAll('.career-stat-card').forEach(card => {
        const activate = () => {
            if (card.dataset.statTab) {
                setActiveTypeTab(card.dataset.statTab);
                document.getElementById('opportunities')?.scrollIntoView({ behavior: 'smooth' });
            } else if (card.dataset.scrollTarget) {
                document.querySelector(card.dataset.scrollTarget)?.scrollIntoView({ behavior: 'smooth' });
            }
        };
        card.addEventListener('click', activate);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate();
            }
        });
    });

    document.getElementById('filter-department')?.addEventListener('change', (e) => {
        activeDepartment = e.target.value;
        renderDivisions();
        renderOpportunities();
    });
    document.getElementById('filter-search')?.addEventListener('input', (e) => {
        searchQuery = e.target.value;
        renderOpportunities();
    });
    document.getElementById('btn-clear-filters')?.addEventListener('click', resetFilters);
    document.getElementById('btn-empty-reset')?.addEventListener('click', resetFilters);

    document.getElementById('career-modal-close')?.addEventListener('click', closePostModal);
    document.getElementById('btn-success-close')?.addEventListener('click', closePostModal);
    document.getElementById('career-modal')?.addEventListener('click', (e) => {
        if (e.target.id === 'career-modal') closePostModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closePostModal();
    });
    document.getElementById('career-apply-form')?.addEventListener('submit', handleApplicationSubmit);

    renderHero();
    renderDivisions();
    loadCareerData();
});


/* =========================================================================
   CAREER PAGE — 4-SECOND AUTO-ROTATING HERO BANNER SLIDESHOW
========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    const slides = Array.from(document.querySelectorAll('#career-hero-slideshow .career-hero-slide'));
    const dots = Array.from(document.querySelectorAll('#career-hero-dots .career-hero-dot'));
    if (slides.length <= 1) return;

    const INTERVAL_MS = 4000;
    let current = 0;
    let timer = null;

    function goToSlide(index) {
        current = (index + slides.length) % slides.length;
        slides.forEach((slide, i) => slide.classList.toggle('active', i === current));
        dots.forEach((dot, i) => {
            const active = i === current;
            dot.classList.toggle('active', active);
            dot.setAttribute('aria-selected', String(active));
        });
    }

    function startTimer() {
        stopTimer();
        timer = setInterval(() => goToSlide(current + 1), INTERVAL_MS);
    }

    function stopTimer() {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
    }

    dots.forEach((dot, i) => {
        dot.addEventListener('click', () => {
            goToSlide(i);
            startTimer();
        });
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopTimer();
        else startTimer();
    });

    startTimer();
});
