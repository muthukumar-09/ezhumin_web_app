/**
 * EZHUMIN TECHNOLOGIES — Dynamic Our Projects Page
 * - Fetches live published projects from GET /api/our-projects
 * - Dynamic category filtering
 * - Same-tab detail view routing (?project=<slug>) with multi-image/video gallery
 * - Mobile/tablet hamburger drawer toggle
 */
(function () {
    let allProjects = [];
    let activeCategory = 'All';

    function esc(str) {
        return String(str || '').replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[c]);
    }

    function initNav() {
        const header = document.getElementById('site-header');
        const toggle = document.getElementById('mobile-nav-toggle');
        const nav = document.getElementById('primary-navigation');

        function setOpen(open) {
            if (!toggle || !nav) return;
            toggle.classList.toggle('is-active', open);
            nav.classList.toggle('is-open', open);
            toggle.setAttribute('aria-expanded', String(open));
        }

        if (toggle && nav) {
            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                setOpen(!nav.classList.contains('is-open'));
            });
            nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setOpen(false)));
            document.addEventListener('click', (e) => {
                if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
                    setOpen(false);
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') setOpen(false);
            });
        }

        if (header) {
            const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }
    }

    function refreshAnimations() {
        if (typeof window.ezhuminRefreshScrollAnimations === 'function') {
            window.ezhuminRefreshScrollAnimations();
        }
    }

    function renderFilters() {
        const bar = document.getElementById('projects-filter-bar');
        if (!bar) return;
        const cats = ['All', ...new Set(allProjects.map(p => (p.category || 'Project').trim()).filter(Boolean))];
        if (cats.length <= 1) {
            bar.style.display = 'none';
            return;
        }
        bar.style.display = 'flex';
        bar.innerHTML = cats.map(cat => `
            <button type="button" class="projects-filter-chip ${cat === activeCategory ? 'active' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>
        `).join('');
        bar.querySelectorAll('.projects-filter-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                activeCategory = btn.getAttribute('data-cat') || 'All';
                renderFilters();
                renderGrid();
            });
        });
    }

    function renderGrid() {
        const grid = document.getElementById('projects-grid');
        if (!grid) return;

        const filtered = activeCategory === 'All'
            ? allProjects
            : allProjects.filter(p => (p.category || 'Project') === activeCategory);

        if (filtered.length === 0) {
            grid.innerHTML = `
                <div class="projects-state-box" style="grid-column:1/-1;">
                    <h3>No projects found yet</h3>
                    <p>Check back soon — new engineering projects, photos, and demo videos are added regularly from our Admin Panel.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = filtered.map(p => {
            const media = Array.isArray(p.media) ? p.media : [];
            const cover = media[0];
            const imgCount = media.filter(m => m.type === 'image').length;
            const vidCount = media.filter(m => m.type === 'video').length;
            const badgeParts = [];
            if (imgCount) badgeParts.push(`${imgCount} Photo${imgCount > 1 ? 's' : ''}`);
            if (vidCount) badgeParts.push(`${vidCount} Video${vidCount > 1 ? 's' : ''}`);

            let mediaHtml = `<div class="proj-card-placeholder">EZHUMIN PROJECT</div>`;
            if (cover) {
                if (cover.type === 'video') {
                    mediaHtml = `<video src="${esc(cover.url)}" muted playsinline preload="metadata"></video>`;
                } else {
                    mediaHtml = `<img src="${esc(cover.url)}" alt="${esc(p.title)}" loading="lazy">`;
                }
            }

            const tagsHtml = (p.technologies || []).slice(0, 4)
                .map(t => `<span class="proj-tag">${esc(t)}</span>`).join('');

            return `
                <article class="proj-card" data-slug="${esc(p.slug)}">
                    <div class="proj-card-media">
                        ${mediaHtml}
                        <span class="proj-card-cat">${esc(p.category || 'Project')}</span>
                        ${badgeParts.length ? `<span class="proj-card-media-count">${esc(badgeParts.join(' • '))}</span>` : ''}
                    </div>
                    <div class="proj-card-body">
                        <h2 class="proj-card-title">${esc(p.title)}</h2>
                        <p class="proj-card-summary">${esc(p.summary || (p.explanation || '').slice(0, 140))}</p>
                        ${tagsHtml ? `<div class="proj-tags">${tagsHtml}</div>` : ''}
                        <span class="proj-card-cta">View Full Project →</span>
                    </div>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('.proj-card').forEach(card => {
            card.addEventListener('click', () => {
                const slug = card.getAttribute('data-slug');
                if (slug) openDetail(slug, true);
            });
        });

        refreshAnimations();
    }

    function renderStageItem(item, title) {
        const stageMain = document.getElementById('proj-detail-stage-main');
        const capEl = document.getElementById('proj-detail-caption');
        if (!stageMain) return;

        if (!item) {
            stageMain.innerHTML = `<div class="proj-card-placeholder" style="color:#E2E8F0;background:#0B111B;">No media uploaded for this project yet.</div>`;
            if (capEl) capEl.style.display = 'none';
            return;
        }

        if (item.type === 'video') {
            stageMain.innerHTML = `<video src="${esc(item.url)}" controls playsinline preload="metadata" aria-label="${esc(item.caption || title)}"></video>`;
        } else {
            stageMain.innerHTML = `<img src="${esc(item.url)}" alt="${esc(item.caption || title)}">`;
        }

        if (capEl) {
            if (item.caption) {
                capEl.textContent = item.caption;
                capEl.style.display = 'block';
            } else {
                capEl.style.display = 'none';
            }
        }
    }

    function openDetail(slug, pushUrl) {
        const proj = allProjects.find(p => p.slug === slug || p._id === slug);
        if (!proj) {
            showListView(false);
            return;
        }

        if (pushUrl) {
            const url = `/projects?project=${encodeURIComponent(proj.slug)}`;
            window.history.pushState({ project: proj.slug }, '', url);
        }

        document.getElementById('projects-list-view').style.display = 'none';
        const detailView = document.getElementById('project-detail-view');
        detailView.style.display = 'block';

        document.getElementById('proj-detail-category').textContent = proj.category || 'Project';
        document.getElementById('proj-detail-client').textContent = proj.clientOrDomain || '';
        document.getElementById('proj-detail-client').style.display = proj.clientOrDomain ? 'inline-block' : 'none';
        document.getElementById('proj-detail-title').textContent = proj.title;
        document.getElementById('proj-detail-summary').textContent = proj.summary || '';
        document.getElementById('proj-detail-explanation').textContent =
            proj.explanation || proj.summary || 'Detailed project notes will be added soon.';

        const techWrap = document.getElementById('proj-detail-techs');
        if (techWrap) {
            const techs = Array.isArray(proj.technologies) ? proj.technologies : [];
            techWrap.innerHTML = techs.length
                ? techs.map(t => `<span class="proj-tag">${esc(t)}</span>`).join('')
                : `<span style="font-size:0.9rem;color:#64748B;">Custom Ezhumin Engineering Stack</span>`;
        }

        const media = Array.isArray(proj.media) ? proj.media : [];
        renderStageItem(media[0] || null, proj.title);

        const thumbsWrap = document.getElementById('proj-thumbs');
        if (thumbsWrap) {
            if (media.length <= 1) {
                thumbsWrap.style.display = 'none';
                thumbsWrap.innerHTML = '';
            } else {
                thumbsWrap.style.display = 'flex';
                thumbsWrap.innerHTML = media.map((m, idx) => `
                    <button type="button" class="proj-thumb-btn ${idx === 0 ? 'active' : ''}" data-idx="${idx}" aria-label="View media ${idx + 1}">
                        ${m.type === 'video'
                            ? `<video src="${esc(m.url)}" muted preload="metadata"></video><span class="proj-thumb-badge">VIDEO</span>`
                            : `<img src="${esc(m.url)}" alt="Thumbnail ${idx + 1}">`}
                    </button>
                `).join('');
                thumbsWrap.querySelectorAll('.proj-thumb-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const idx = Number(btn.getAttribute('data-idx'));
                        thumbsWrap.querySelectorAll('.proj-thumb-btn').forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');
                        renderStageItem(media[idx], proj.title);
                    });
                });
            }
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
        refreshAnimations();
    }

    function showListView(pushUrl) {
        if (pushUrl) window.history.pushState({}, '', '/projects');
        document.getElementById('project-detail-view').style.display = 'none';
        document.getElementById('projects-list-view').style.display = 'block';
        refreshAnimations();
    }

    async function loadProjects() {
        const grid = document.getElementById('projects-grid');
        try {
            const res = await fetch('/api/our-projects');
            const data = await res.json();
            allProjects = Array.isArray(data.projects) ? data.projects : [];
            renderFilters();
            renderGrid();

            const slug = new URLSearchParams(window.location.search).get('project');
            if (slug) openDetail(slug, false);
        } catch (err) {
            if (grid) {
                grid.innerHTML = `<div class="projects-state-box" style="grid-column:1/-1;"><h3>Unable to load projects right now</h3><p>Please try refreshing the page.</p></div>`;
            }
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        initNav();
        document.getElementById('proj-back-btn')?.addEventListener('click', () => showListView(true));
        window.addEventListener('popstate', () => {
            const slug = new URLSearchParams(window.location.search).get('project');
            if (slug) openDetail(slug, false);
            else showListView(false);
        });
        loadProjects();
    });
})();
