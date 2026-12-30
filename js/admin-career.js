/**
 * EZHUMIN TECHNOLOGIES — Super Admin Career Controller (Node.js + MongoDB API)
 * Uses window.ezhuminAdmin helpers exposed by js/admin.js.
 */

(function () {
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

    let careerPosts = [];
    let careerDivisions = [];
    let careerApps = [];
    let careerHero = { ...DEFAULT_HERO };
    let postFilter = 'all';
    let appStatusFilter = 'all';
    let appPostFilter = 'all';
    let editingPostId = null;
    let editingDivId = null;

    const api = () => window.ezhuminAdmin;

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function notify(msg, type = 'info') {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    }

    function parseDrive(url) {
        if (!url) return '';
        const t = url.trim();
        const m = t.match(/drive\.google\.com\/file\/d\/([^/]+)/);
        if (m) return `https://drive.google.com/uc?export=view&id=${m[1]}`;
        const m2 = t.match(/[?&]id=([^&]+)/);
        if (t.includes('drive.google.com') && m2) return `https://drive.google.com/uc?export=view&id=${m2[1]}`;
        return t;
    }

    function linesToArray(text) {
        return String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    }

    function csvToArray(text) {
        return String(text || '').split(',').map(s => s.trim()).filter(Boolean);
    }

    function formatDate(ts) {
        if (!ts) return '—';
        const d = new Date(ts);
        return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
    }

    const TAB_TITLES = {
        projects: 'Projects',
        'our-projects-cms': 'Our Projects Page',
        'career-posts': 'Career Posts',
        'hero-structure': 'Hero & Structure',
        'about-hero': 'About Hero Banner',
        applications: 'Applications',
        'contact-inquiries': 'Contact Inquiries',
        'chatbot-logs': 'AI Chatbot Logs',
        'admin-management': 'Admin Management'
    };

    function closeAdminSidebar() {
        const sidebar = document.getElementById('admin-sidebar');
        const backdrop = document.getElementById('admin-sidebar-backdrop');
        const toggle = document.getElementById('admin-sidebar-toggle');
        if (sidebar) sidebar.classList.remove('open');
        if (backdrop) backdrop.classList.remove('open');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }

    function openAdminSidebar() {
        const sidebar = document.getElementById('admin-sidebar');
        const backdrop = document.getElementById('admin-sidebar-backdrop');
        const toggle = document.getElementById('admin-sidebar-toggle');
        if (sidebar) sidebar.classList.add('open');
        if (backdrop) backdrop.classList.add('open');
        if (toggle) toggle.setAttribute('aria-expanded', 'true');
    }

    function switchAdminTab(tab) {
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });
        const titleEl = document.getElementById('admin-active-title');
        if (titleEl && TAB_TITLES[tab]) {
            titleEl.textContent = TAB_TITLES[tab];
        }
        const panels = {
            projects: document.getElementById('our-projects'),
            'our-projects-cms': document.getElementById('panel-our-projects-cms'),
            'career-posts': document.getElementById('panel-career-posts'),
            'hero-structure': document.getElementById('panel-hero-structure'),
            'about-hero': document.getElementById('panel-about-hero'),
            applications: document.getElementById('panel-applications'),
            'contact-inquiries': document.getElementById('panel-contact-inquiries'),
            'chatbot-logs': document.getElementById('panel-chatbot-logs'),
            'admin-management': document.getElementById('panel-admin-management')
        };
        Object.entries(panels).forEach(([key, el]) => {
            if (el) el.style.display = key === tab ? 'block' : 'none';
        });
        closeAdminSidebar();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('admin-sidebar-toggle')?.addEventListener('click', () => {
            const sidebar = document.getElementById('admin-sidebar');
            if (sidebar && sidebar.classList.contains('open')) closeAdminSidebar();
            else openAdminSidebar();
        });
        document.getElementById('admin-sidebar-close')?.addEventListener('click', closeAdminSidebar);
        document.getElementById('admin-sidebar-backdrop')?.addEventListener('click', closeAdminSidebar);
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeAdminSidebar();
        });
    });

    async function loadAllCareerAdminData() {
        try {
            const [heroRes, divRes, postsRes, appsRes] = await Promise.all([
                fetch('/api/career/hero').then(r => r.ok ? r.json() : null),
                fetch('/api/career/divisions').then(r => r.ok ? r.json() : []),
                fetch('/api/career/posts').then(r => r.ok ? r.json() : []),
                api().authFetch('/api/career/applications')
            ]);

            careerHero = heroRes ? { ...DEFAULT_HERO, ...heroRes } : { ...DEFAULT_HERO };
            careerDivisions = Array.isArray(divRes) ? divRes : [];
            careerPosts = Array.isArray(postsRes) ? postsRes : [];
            careerApps = Array.isArray(appsRes) ? appsRes : [];

            updateTabBadges();
            renderCareerPostsPanel();
            renderHeroForm();
            renderDivisionsPanel();
            populateAppPostFilter();
            renderApplicationsPanel();
        } catch (err) {
            console.error('[Admin Career] Load error:', err);
            notify('Career data load error: ' + err.message, 'danger');
        }
    }

    function updateTabBadges() {
        const postsBadge = document.getElementById('badge-career-posts');
        const appsBadge = document.getElementById('badge-career-apps');
        if (postsBadge) postsBadge.textContent = String(careerPosts.length);
        if (appsBadge) {
            const newCount = careerApps.filter(a => a.status === 'new').length;
            appsBadge.textContent = String(newCount > 0 ? newCount : careerApps.length);
        }
    }

    // CAREER POSTS
    function renderCareerPostsPanel() {
        const set = (id, v) => {
            const el = document.getElementById(id);
            if (el) el.textContent = String(v);
        };
        set('kpi-internships', careerPosts.filter(p => p.type === 'internship').length);
        set('kpi-jobs', careerPosts.filter(p => p.type === 'job').length);
        set('kpi-webinars', careerPosts.filter(p => p.type === 'webinar').length);
        set('kpi-open', careerPosts.filter(p => p.status !== 'closed').length);

        const grid = document.getElementById('admin-career-grid');
        if (!grid) return;

        const filtered = postFilter === 'all' ? careerPosts : careerPosts.filter(p => p.type === postFilter);
        if (filtered.length === 0) {
            grid.innerHTML = `<div class="admin-empty-box" style="grid-column:1/-1;">No career posts found. Click <strong>+ Add New Post</strong> to publish an Internship, Job, or Webinar!</div>`;
            return;
        }

        grid.innerHTML = '';
        filtered.forEach(post => {
            const card = document.createElement('div');
            card.className = 'admin-career-card';
            const status = post.status || 'open';
            const type = post.type || 'internship';
            const appCount = careerApps.filter(a => a.postId === post.id).length;

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                    <span class="admin-pill pill-${esc(type)}">${esc(type)}</span>
                    <span class="admin-pill pill-${esc(status)}">${esc(status.replace('_', ' '))}</span>
                </div>
                <h3>${esc(post.title)}</h3>
                <div class="admin-career-meta">
                    <span>${esc(post.department || 'General')}</span>
                    ${post.location ? `<span>• ${esc(post.location)}</span>` : ''}
                    ${post.mode ? `<span>• ${esc(post.mode)}</span>` : ''}
                </div>
                <div class="admin-career-meta">
                    <span>Apply: <strong>${esc(post.applyMode || 'form')}</strong></span>
                    <span>• Submissions: <strong>${appCount}</strong></span>
                    ${post.deadline ? `<span>• Due: ${esc(post.deadline)}</span>` : ''}
                </div>
                <div class="admin-card-actions">
                    <button type="button" class="admin-btn-ghost" data-act="edit">Edit</button>
                    <button type="button" class="admin-btn-ghost" data-act="toggle">${status === 'closed' ? 'Reopen' : 'Close'}</button>
                    <button type="button" class="admin-btn-ghost" data-act="dup">Duplicate</button>
                    <button type="button" class="admin-btn-ghost admin-btn-danger" data-act="del">Delete</button>
                </div>
            `;
            card.querySelector('[data-act="edit"]').addEventListener('click', () => openPostModal(post));
            card.querySelector('[data-act="toggle"]').addEventListener('click', () => togglePostStatus(post));
            card.querySelector('[data-act="dup"]').addEventListener('click', () => duplicatePost(post));
            card.querySelector('[data-act="del"]').addEventListener('click', () => deletePost(post));
            grid.appendChild(card);
        });
    }

    function updatePostModalFields() {
        const type = document.getElementById('cp-type').value;
        document.getElementById('cp-webinar-fields').style.display = type === 'webinar' ? 'grid' : 'none';
        document.getElementById('cp-comp-label').textContent = type === 'webinar' ? 'Fee (e.g. Free / ₹199)' : (type === 'job' ? 'Salary / CTC' : 'Stipend');
        document.getElementById('cp-dur-label').textContent = type === 'webinar' ? 'Session Length' : (type === 'job' ? 'Job Type' : 'Duration');
        const applyMode = document.getElementById('cp-apply-mode').value;
        document.getElementById('cp-ext-url-group').style.display = (applyMode === 'external' || applyMode === 'both') ? 'flex' : 'none';
    }

    function openPostModal(post = null) {
        editingPostId = post ? post.id : null;
        document.getElementById('cp-modal-title').textContent = post ? 'Edit Career Post' : 'Add New Career Post';

        const deptSelect = document.getElementById('cp-department');
        const names = careerDivisions.length > 0
            ? careerDivisions.map(d => d.name)
            : ['Mechanical Engineering', 'Electrical Engineering', 'Electrical & Electronics Engineering', 'Computer Science Engineering', 'AI/ML Engineering', 'Agriculture Engineering', 'Aeronautical Engineering', 'Biomedical Engineering'];
        deptSelect.innerHTML = names.map(n => `<option value="${esc(n)}">${esc(n)}</option>`).join('') +
            `<option value="General / Multi-Disciplinary">General / Multi-Disciplinary</option>`;

        document.getElementById('cp-type').value = post?.type || 'internship';
        document.getElementById('cp-status').value = post?.status || 'open';
        document.getElementById('cp-title').value = post?.title || '';
        document.getElementById('cp-department').value = post?.department || names[0];
        document.getElementById('cp-mode').value = post?.mode || 'Onsite';
        document.getElementById('cp-location').value = post?.location || 'Kumbakonam / Tamil Nadu';
        document.getElementById('cp-duration').value = post?.durationOrType || '';
        document.getElementById('cp-compensation').value = post?.compensation || '';
        document.getElementById('cp-deadline').value = post?.deadline || '';
        document.getElementById('cp-event-datetime').value = post?.eventDateTime || '';
        document.getElementById('cp-speaker').value = post?.speaker || '';
        document.getElementById('cp-summary').value = post?.summary || '';
        document.getElementById('cp-responsibilities').value = Array.isArray(post?.responsibilities) ? post.responsibilities.join('\n') : '';
        document.getElementById('cp-requirements').value = Array.isArray(post?.requirements) ? post.requirements.join('\n') : '';
        document.getElementById('cp-apply-mode').value = post?.applyMode || 'form';
        document.getElementById('cp-external-url').value = post?.externalUrl || '';
        document.getElementById('cp-banner-url').value = post?.bannerUrl || '';
        document.getElementById('cp-banner-file').value = '';
        document.getElementById('cp-featured').checked = Boolean(post?.featured);

        updatePostModalFields();
        document.getElementById('modal-career-post').classList.add('open');
    }

    function closePostModal() {
        document.getElementById('modal-career-post').classList.remove('open');
        editingPostId = null;
    }

    async function savePost() {
        const title = document.getElementById('cp-title').value.trim();
        if (!title) return notify('Please enter a title for the post.', 'danger');

        const saveBtn = document.getElementById('cp-save-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        try {
            let bannerUrl = parseDrive(document.getElementById('cp-banner-url').value.trim());
            const bannerFile = document.getElementById('cp-banner-file').files[0];
            if (bannerFile) {
                const uploaded = await api().uploadFile(bannerFile);
                bannerUrl = uploaded.url;
            }

            const payload = {
                type: document.getElementById('cp-type').value,
                status: document.getElementById('cp-status').value,
                title,
                department: document.getElementById('cp-department').value,
                mode: document.getElementById('cp-mode').value,
                location: document.getElementById('cp-location').value.trim(),
                durationOrType: document.getElementById('cp-duration').value.trim(),
                compensation: document.getElementById('cp-compensation').value.trim(),
                deadline: document.getElementById('cp-deadline').value.trim(),
                eventDateTime: document.getElementById('cp-event-datetime').value.trim(),
                speaker: document.getElementById('cp-speaker').value.trim(),
                summary: document.getElementById('cp-summary').value.trim(),
                responsibilities: linesToArray(document.getElementById('cp-responsibilities').value),
                requirements: linesToArray(document.getElementById('cp-requirements').value),
                applyMode: document.getElementById('cp-apply-mode').value,
                externalUrl: document.getElementById('cp-external-url').value.trim(),
                bannerUrl,
                featured: document.getElementById('cp-featured').checked
            };

            if (editingPostId) {
                await api().authFetch(`/api/career/posts/${editingPostId}`, { method: 'PUT', body: JSON.stringify(payload) });
                notify(`Updated "${title}"!`, 'success');
            } else {
                await api().authFetch('/api/career/posts', { method: 'POST', body: JSON.stringify(payload) });
                notify(`Published "${title}" to Career page!`, 'success');
            }

            closePostModal();
            await loadAllCareerAdminData();
        } catch (err) {
            notify('Failed to save post: ' + err.message, 'danger');
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save & Publish';
        }
    }

    async function togglePostStatus(post) {
        const nextStatus = post.status === 'closed' ? 'open' : 'closed';
        try {
            await api().authFetch(`/api/career/posts/${post.id}`, {
                method: 'PUT',
                body: JSON.stringify({ status: nextStatus })
            });
            notify(`Marked "${post.title}" as ${nextStatus}.`, 'success');
            await loadAllCareerAdminData();
        } catch (err) {
            notify('Status update failed: ' + err.message, 'danger');
        }
    }

    async function duplicatePost(post) {
        try {
            const copy = { ...post, title: `${post.title} (Copy)`, status: 'closed' };
            delete copy.id;
            delete copy._id;
            await api().authFetch('/api/career/posts', { method: 'POST', body: JSON.stringify(copy) });
            notify(`Duplicated "${post.title}" (saved as Closed).`, 'success');
            await loadAllCareerAdminData();
        } catch (err) {
            notify('Duplicate failed: ' + err.message, 'danger');
        }
    }

    async function deletePost(post) {
        if (!confirm(`Delete "${post.title}"? This removes it from the live Career page.`)) return;
        try {
            await api().authFetch(`/api/career/posts/${post.id}`, { method: 'DELETE' });
            notify(`Deleted "${post.title}".`, 'success');
            await loadAllCareerAdminData();
        } catch (err) {
            notify('Delete failed: ' + err.message, 'danger');
        }
    }

    // HERO BANNER
    function renderHeroForm() {
        document.getElementById('hero-in-badge').value = careerHero.badge || '';
        document.getElementById('hero-in-title').value = careerHero.title || '';
        document.getElementById('hero-in-subtitle').value = careerHero.subtitle || '';
        document.getElementById('hero-in-cta1-text').value = careerHero.ctaPrimaryText || '';
        document.getElementById('hero-in-cta1-link').value = careerHero.ctaPrimaryLink || '#opportunities';
        document.getElementById('hero-in-cta2-text').value = careerHero.ctaSecondaryText || '';
        document.getElementById('hero-in-cta2-link').value = careerHero.ctaSecondaryLink || '#opportunities';
        document.getElementById('hero-in-media-url').value = careerHero.mediaUrl || '';
        document.getElementById('hero-in-media-type').value = careerHero.mediaType || 'image';
        updateHeroPreview();
    }

    function updateHeroPreview() {
        const badge = document.getElementById('hero-in-badge').value || DEFAULT_HERO.badge;
        const title = document.getElementById('hero-in-title').value || DEFAULT_HERO.title;
        const subtitle = document.getElementById('hero-in-subtitle').value || DEFAULT_HERO.subtitle;
        const mediaUrl = parseDrive(document.getElementById('hero-in-media-url').value);
        const mediaType = document.getElementById('hero-in-media-type').value;

        document.getElementById('hero-prev-badge').textContent = badge;
        document.getElementById('hero-prev-title').innerHTML = esc(title).replace(/\n/g, '<br>');
        document.getElementById('hero-prev-subtitle').textContent = subtitle;
        const prevBg = document.getElementById('hero-prev-media');
        prevBg.innerHTML = '';
        if (mediaUrl) {
            const el = document.createElement(mediaType === 'video' ? 'video' : 'img');
            el.src = mediaUrl;
            if (mediaType === 'video') { el.muted = true; el.autoplay = true; el.loop = true; }
            el.className = 'admin-hero-preview-bg';
            prevBg.appendChild(el);
        }
    }

    async function saveHeroConfig() {
        const btn = document.getElementById('btn-save-hero');
        btn.disabled = true;
        btn.textContent = 'Saving Hero...';
        try {
            let mediaUrl = parseDrive(document.getElementById('hero-in-media-url').value.trim());
            let mediaType = document.getElementById('hero-in-media-type').value;
            const mediaFile = document.getElementById('hero-in-media-file').files[0];
            if (mediaFile) {
                const uploaded = await api().uploadFile(mediaFile);
                mediaUrl = uploaded.url;
                mediaType = uploaded.mediaType;
            }
            const payload = {
                badge: document.getElementById('hero-in-badge').value.trim() || DEFAULT_HERO.badge,
                title: document.getElementById('hero-in-title').value.trim() || DEFAULT_HERO.title,
                subtitle: document.getElementById('hero-in-subtitle').value.trim() || DEFAULT_HERO.subtitle,
                ctaPrimaryText: document.getElementById('hero-in-cta1-text').value.trim() || DEFAULT_HERO.ctaPrimaryText,
                ctaPrimaryLink: document.getElementById('hero-in-cta1-link').value.trim() || '#opportunities',
                ctaSecondaryText: document.getElementById('hero-in-cta2-text').value.trim() || DEFAULT_HERO.ctaSecondaryText,
                ctaSecondaryLink: document.getElementById('hero-in-cta2-link').value.trim() || '#opportunities',
                mediaUrl,
                mediaType
            };
            careerHero = await api().authFetch('/api/career/hero', { method: 'PUT', body: JSON.stringify(payload) });
            document.getElementById('hero-in-media-file').value = '';
            renderHeroForm();
            notify('Career hero banner updated live!', 'success');
        } catch (err) {
            notify('Failed to save hero banner: ' + err.message, 'danger');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Save Hero Banner';
        }
    }

    // DIVISIONS
    function renderDivisionsPanel() {
        const grid = document.getElementById('admin-divisions-grid');
        if (!grid) return;
        if (careerDivisions.length === 0) {
            grid.innerHTML = `<div class="admin-empty-box" style="grid-column:1/-1;">No custom divisions saved yet. Click <strong>Seed Default 8 Divisions</strong> to customize them here.</div>`;
            return;
        }
        grid.innerHTML = '';
        careerDivisions.forEach(div => {
            const card = document.createElement('div');
            card.className = 'admin-career-card';
            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span class="admin-pill pill-internship">${esc(div.code || '00')}</span>
                    <span class="admin-pill ${div.active === false ? 'pill-closed' : 'pill-open'}">${div.active === false ? 'Hidden' : 'Active'}</span>
                </div>
                <h3>${esc(div.name)}</h3>
                <div class="admin-career-meta">${esc(div.subtitle || '')}</div>
                <p style="font-size:0.8rem; color:#94a3b8; margin:0;">${esc(div.description || '')}</p>
                <div class="admin-card-actions">
                    <button type="button" class="admin-btn-ghost" data-act="edit">Edit</button>
                    <button type="button" class="admin-btn-ghost admin-btn-danger" data-act="del">Delete</button>
                </div>
            `;
            card.querySelector('[data-act="edit"]').addEventListener('click', () => openDivisionModal(div));
            card.querySelector('[data-act="del"]').addEventListener('click', () => deleteDivision(div));
            grid.appendChild(card);
        });
    }

    async function seedDefaultDivisions() {
        if (!confirm('Seed all 8 default Ezhumin engineering divisions into MongoDB?')) return;
        try {
            await api().authFetch('/api/career/divisions/seed', { method: 'POST' });
            notify('Seeded all 8 default divisions!', 'success');
            await loadAllCareerAdminData();
        } catch (err) {
            notify('Seed failed: ' + err.message, 'danger');
        }
    }

    function openDivisionModal(div = null) {
        editingDivId = div ? div.id : null;
        document.getElementById('div-modal-title').textContent = div ? 'Edit Division' : 'Add Engineering Division';
        document.getElementById('div-code').value = div?.code || String(careerDivisions.length + 1).padStart(2, '0');
        document.getElementById('div-order').value = div?.order ?? careerDivisions.length + 1;
        document.getElementById('div-name').value = div?.name || '';
        document.getElementById('div-subtitle').value = div?.subtitle || '';
        document.getElementById('div-description').value = div?.description || '';
        document.getElementById('div-skills').value = Array.isArray(div?.skills) ? div.skills.join(', ') : '';
        document.getElementById('div-active').checked = div ? div.active !== false : true;
        document.getElementById('modal-division').classList.add('open');
    }

    function closeDivisionModal() {
        document.getElementById('modal-division').classList.remove('open');
        editingDivId = null;
    }

    async function saveDivision() {
        const name = document.getElementById('div-name').value.trim();
        if (!name) return notify('Please enter a division name.', 'danger');
        const payload = {
            code: document.getElementById('div-code').value.trim() || '00',
            order: Number(document.getElementById('div-order').value) || 99,
            name,
            subtitle: document.getElementById('div-subtitle').value.trim(),
            description: document.getElementById('div-description').value.trim(),
            skills: csvToArray(document.getElementById('div-skills').value),
            active: document.getElementById('div-active').checked
        };
        try {
            if (editingDivId) {
                await api().authFetch(`/api/career/divisions/${editingDivId}`, { method: 'PUT', body: JSON.stringify(payload) });
                notify(`Updated "${name}"!`, 'success');
            } else {
                await api().authFetch('/api/career/divisions', { method: 'POST', body: JSON.stringify(payload) });
                notify(`Added division "${name}"!`, 'success');
            }
            closeDivisionModal();
            await loadAllCareerAdminData();
        } catch (err) {
            notify('Failed to save division: ' + err.message, 'danger');
        }
    }

    async function deleteDivision(div) {
        if (!confirm(`Delete division "${div.name}"?`)) return;
        try {
            await api().authFetch(`/api/career/divisions/${div.id}`, { method: 'DELETE' });
            notify(`Deleted "${div.name}".`, 'success');
            await loadAllCareerAdminData();
        } catch (err) {
            notify('Delete failed: ' + err.message, 'danger');
        }
    }

    // APPLICATIONS
    function populateAppPostFilter() {
        const sel = document.getElementById('app-post-filter');
        if (!sel) return;
        const current = sel.value || appPostFilter;
        const seen = new Map();
        careerApps.forEach(a => {
            if (a.postId && !seen.has(a.postId)) seen.set(a.postId, a.postTitle || a.postId);
        });
        sel.innerHTML = `<option value="all">All Posts</option>`;
        seen.forEach((title, id) => {
            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = title;
            sel.appendChild(opt);
        });
        if ([...sel.options].some(o => o.value === current)) sel.value = current;
    }

    function getFilteredApps() {
        return careerApps.filter(a => {
            if (appStatusFilter !== 'all' && a.status !== appStatusFilter) return false;
            if (appPostFilter !== 'all' && a.postId !== appPostFilter) return false;
            return true;
        });
    }

    function renderApplicationsPanel() {
        const tbody = document.getElementById('admin-apps-tbody');
        const empty = document.getElementById('admin-apps-empty');
        const tableWrap = document.getElementById('admin-apps-table-wrap');
        if (!tbody) return;
        const filtered = getFilteredApps();
        if (filtered.length === 0) {
            if (tableWrap) tableWrap.style.display = 'none';
            if (empty) empty.style.display = 'block';
            return;
        }
        if (empty) empty.style.display = 'none';
        if (tableWrap) tableWrap.style.display = 'block';
        tbody.innerHTML = '';

        filtered.forEach(app => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${esc(app.fullName)}</strong><br><span style="color:#94a3b8; font-size:0.76rem;">${esc(app.email)}</span></td>
                <td>${esc(app.phone)}</td>
                <td>${esc(app.postTitle)}<br><span class="admin-pill pill-${esc(app.postType || 'internship')}">${esc(app.postType || 'internship')}</span></td>
                <td>${esc(app.collegeOrCompany || '—')}<br><span style="color:#94a3b8; font-size:0.76rem;">${esc(app.department || '')}</span></td>
                <td>${app.resumeUrl ? `<a href="${esc(app.resumeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0B3D91;">Open ↗</a>` : '—'}</td>
                <td>
                    <select class="app-status-select">
                        <option value="new" ${app.status === 'new' ? 'selected' : ''}>New</option>
                        <option value="shortlisted" ${app.status === 'shortlisted' ? 'selected' : ''}>Shortlisted</option>
                        <option value="selected" ${app.status === 'selected' ? 'selected' : ''}>Selected</option>
                        <option value="rejected" ${app.status === 'rejected' ? 'selected' : ''}>Rejected</option>
                    </select>
                </td>
                <td style="font-size:0.76rem; color:#94a3b8;">${esc(formatDate(app.createdAt))}</td>
                <td style="white-space:nowrap;">
                    <button type="button" class="admin-btn-ghost" data-act="view">View</button>
                    <button type="button" class="admin-btn-ghost admin-btn-danger" data-act="del">Delete</button>
                </td>
            `;
            tr.querySelector('.app-status-select').addEventListener('change', async (e) => {
                try {
                    await api().authFetch(`/api/career/applications/${app.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: e.target.value })
                    });
                    app.status = e.target.value;
                    updateTabBadges();
                    notify(`Updated ${app.fullName} to "${e.target.value}".`, 'success');
                } catch (err) {
                    notify('Status update failed: ' + err.message, 'danger');
                }
            });
            tr.querySelector('[data-act="view"]').addEventListener('click', () => openAppModal(app));
            tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
                if (!confirm(`Delete submission from ${app.fullName}?`)) return;
                try {
                    await api().authFetch(`/api/career/applications/${app.id}`, { method: 'DELETE' });
                    notify('Application deleted.', 'success');
                    await loadAllCareerAdminData();
                } catch (err) {
                    notify('Delete failed: ' + err.message, 'danger');
                }
            });
            tbody.appendChild(tr);
        });
    }

    function openAppModal(app) {
        document.getElementById('app-modal-body').innerHTML = `
            <div style="display:grid; gap:10px; font-size:0.88rem;">
                <div><strong>Name:</strong> ${esc(app.fullName)}</div>
                <div><strong>Email:</strong> ${esc(app.email)}</div>
                <div><strong>Phone / WhatsApp:</strong> ${esc(app.phone)}</div>
                <div><strong>Post:</strong> ${esc(app.postTitle)} (${esc(app.postType)})</div>
                <div><strong>College / Company:</strong> ${esc(app.collegeOrCompany || '—')}</div>
                <div><strong>Department:</strong> ${esc(app.department || '—')}</div>
                <div><strong>Year / Experience:</strong> ${esc(app.yearOrExperience || '—')}</div>
                <div><strong>Resume / Portfolio:</strong> ${app.resumeUrl ? `<a href="${esc(app.resumeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0B3D91;">${esc(app.resumeUrl)}</a>` : '—'}</div>
                <div><strong>Status:</strong> <span class="admin-pill pill-${esc(app.status)}">${esc(app.status)}</span></div>
                <div><strong>Submitted At:</strong> ${esc(formatDate(app.createdAt))}</div>
                <div style="background:#060A12; padding:0.85rem; border-radius:8px; border:1px solid rgba(255,255,255,0.1);">
                    <strong>Short Note:</strong><br>${esc(app.message || 'No message provided.')}
                </div>
            </div>
        `;
        document.getElementById('modal-view-app').classList.add('open');
    }

    function exportApplicationsCsv() {
        const rows = getFilteredApps();
        if (rows.length === 0) return notify('No applications to export.', 'info');
        const headers = ['Name', 'Email', 'Phone', 'Post', 'Type', 'College/Company', 'Department', 'Year/Experience', 'Resume URL', 'Status', 'Submitted At', 'Message'];
        const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
        const lines = [headers.map(csvCell).join(',')];
        rows.forEach(a => lines.push([a.fullName, a.email, a.phone, a.postTitle, a.postType, a.collegeOrCompany, a.department, a.yearOrExperience, a.resumeUrl, a.status, formatDate(a.createdAt), a.message].map(csvCell).join(',')));
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `ezhumin_career_applications_${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        notify(`Exported ${rows.length} applications to CSV.`, 'success');
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.admin-tab-btn').forEach(btn => btn.addEventListener('click', () => switchAdminTab(btn.dataset.tab)));
        document.getElementById('btn-add-career-post')?.addEventListener('click', () => openPostModal(null));
        document.getElementById('cp-close-btn')?.addEventListener('click', closePostModal);
        document.getElementById('cp-cancel-btn')?.addEventListener('click', closePostModal);
        document.getElementById('cp-save-btn')?.addEventListener('click', savePost);
        document.getElementById('cp-type')?.addEventListener('change', updatePostModalFields);
        document.getElementById('cp-apply-mode')?.addEventListener('change', updatePostModalFields);
        document.getElementById('modal-career-post')?.addEventListener('click', (e) => { if (e.target.id === 'modal-career-post') closePostModal(); });

        document.querySelectorAll('.cp-filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                document.querySelectorAll('.cp-filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                postFilter = chip.dataset.filter || 'all';
                renderCareerPostsPanel();
            });
        });

        ['hero-in-badge', 'hero-in-title', 'hero-in-subtitle', 'hero-in-media-url', 'hero-in-media-type'].forEach(id => {
            document.getElementById(id)?.addEventListener('input', updateHeroPreview);
            document.getElementById(id)?.addEventListener('change', updateHeroPreview);
        });
        document.getElementById('btn-save-hero')?.addEventListener('click', saveHeroConfig);

        document.getElementById('btn-seed-divisions')?.addEventListener('click', seedDefaultDivisions);
        document.getElementById('btn-add-division')?.addEventListener('click', () => openDivisionModal(null));
        document.getElementById('div-close-btn')?.addEventListener('click', closeDivisionModal);
        document.getElementById('div-cancel-btn')?.addEventListener('click', closeDivisionModal);
        document.getElementById('div-save-btn')?.addEventListener('click', saveDivision);
        document.getElementById('modal-division')?.addEventListener('click', (e) => { if (e.target.id === 'modal-division') closeDivisionModal(); });

        document.querySelectorAll('.app-filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                document.querySelectorAll('.app-filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                appStatusFilter = chip.dataset.status || 'all';
                renderApplicationsPanel();
            });
        });
        document.getElementById('app-post-filter')?.addEventListener('change', (e) => {
            appPostFilter = e.target.value;
            renderApplicationsPanel();
        });
        document.getElementById('btn-export-apps')?.addEventListener('click', exportApplicationsCsv);
        document.getElementById('app-close-btn')?.addEventListener('click', () => document.getElementById('modal-view-app').classList.remove('open'));
        document.getElementById('app-done-btn')?.addEventListener('click', () => document.getElementById('modal-view-app').classList.remove('open'));

        window.addEventListener('ezhuminAdminReady', () => {
            loadAllCareerAdminData();
        });
    });
})();


/* =========================================================================
   HOME PAGE HERO BACKGROUND CONTROLLER (Multiple Images & Videos -> /api/home-hero)
   Limits: Maximum 4 images, Maximum 3 videos
========================================================================== */
(function () {
    const api = () => window.ezhuminAdmin;
    const notify = (msg, type = 'info') => {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    };

    const MAX_IMAGES = 4;
    const MAX_VIDEOS = 3;

    let heroState = {
        useDefaultSlideshow: true,
        mediaItems: [],
        counts: { images: 0, videos: 0, total: 0 }
    };

    function showLimitAlert(msg) {
        const el = document.getElementById('home-hero-limit-msg');
        if (!el) return;
        if (msg) {
            el.textContent = msg;
            el.style.display = 'block';
        } else {
            el.textContent = '';
            el.style.display = 'none';
        }
    }

    function applyServerState(data) {
        const items = Array.isArray(data?.mediaItems) ? data.mediaItems : [];
        const images = items.filter(i => i.type === 'image').length;
        const videos = items.filter(i => i.type === 'video').length;
        heroState = {
            useDefaultSlideshow: items.length === 0,
            mediaItems: items,
            counts: { images, videos, total: items.length }
        };
    }

    function renderHomeHeroUI() {
        const grid = document.getElementById('home-hero-items-grid');
        const statusEl = document.getElementById('home-hero-prev-status');
        const imgCountEl = document.getElementById('home-hero-count-images');
        const vidCountEl = document.getElementById('home-hero-count-videos');
        const fileInput = document.getElementById('home-hero-media-file');
        const urlInput = document.getElementById('home-hero-media-url');
        const typeSelect = document.getElementById('home-hero-media-type');
        const addBtn = document.getElementById('btn-save-home-hero');

        const { images, videos, total } = heroState.counts;
        const imgFull = images >= MAX_IMAGES;
        const vidFull = videos >= MAX_VIDEOS;
        const allFull = imgFull && vidFull;

        if (imgCountEl) {
            imgCountEl.textContent = `Images: ${images} / ${MAX_IMAGES}`;
            imgCountEl.className = imgFull ? 'admin-pill pill-closed' : 'admin-pill pill-internship';
        }
        if (vidCountEl) {
            vidCountEl.textContent = `Videos: ${videos} / ${MAX_VIDEOS}`;
            vidCountEl.className = vidFull ? 'admin-pill pill-closed' : 'admin-pill pill-webinar';
        }

        // Restrict file accept & select options based on remaining quota
        if (typeSelect) {
            const imgOpt = typeSelect.querySelector('option[value="image"]');
            const vidOpt = typeSelect.querySelector('option[value="video"]');
            if (imgOpt) imgOpt.disabled = imgFull;
            if (vidOpt) vidOpt.disabled = vidFull;
            if (imgFull && !vidFull && typeSelect.value === 'image') typeSelect.value = 'video';
            if (vidFull && !imgFull && typeSelect.value === 'video') typeSelect.value = 'image';
            typeSelect.disabled = allFull;
        }
        if (fileInput) {
            if (allFull) {
                fileInput.disabled = true;
            } else {
                fileInput.disabled = false;
                if (imgFull && !vidFull) fileInput.accept = 'video/*';
                else if (vidFull && !imgFull) fileInput.accept = 'image/*';
                else fileInput.accept = 'image/*,video/*';
            }
        }
        if (urlInput) urlInput.disabled = allFull;
        if (addBtn) {
            addBtn.disabled = allFull;
            addBtn.textContent = allFull ? 'Upload Limit Reached (4 Images, 3 Videos)' : 'Add Banner Media';
        }

        if (allFull) {
            showLimitAlert(`Maximum ${MAX_IMAGES} images allowed and Maximum ${MAX_VIDEOS} videos allowed. Remove an item to upload more.`);
        } else if (imgFull) {
            showLimitAlert(`Maximum ${MAX_IMAGES} images allowed. You can still add up to ${MAX_VIDEOS - videos} video(s).`);
        } else if (vidFull) {
            showLimitAlert(`Maximum ${MAX_VIDEOS} videos allowed. You can still add up to ${MAX_IMAGES - images} image(s).`);
        } else {
            showLimitAlert('');
        }

        if (statusEl) {
            if (total > 0) {
                statusEl.textContent = `Active: Looping ${total} Banner Item(s) (${images} Image, ${videos} Video)`;
                statusEl.className = 'admin-pill pill-open';
            } else {
                statusEl.textContent = 'Using Default 4-Slide Slideshow';
                statusEl.className = 'admin-pill pill-internship';
            }
        }

        if (!grid) return;
        if (total === 0) {
            grid.innerHTML = `<div style="grid-column:1/-1; padding:18px; border:1px dashed #cbd5e1; border-radius:10px; text-align:center; color:#64748b; font-size:0.86rem;">No custom banner media uploaded yet. Currently showing the default 4-slide slideshow.</div>`;
            return;
        }

        grid.innerHTML = heroState.mediaItems.map((item, idx) => {
            const isVideo = item.type === 'video';
            const mediaHtml = isVideo
                ? `<video src="${item.url}" muted autoplay loop playsinline style="width:100%; height:105px; object-fit:cover; display:block; background:#0b111b;"></video>`
                : `<img src="${item.url}" alt="Banner ${idx + 1}" style="width:100%; height:105px; object-fit:cover; display:block;">`;
            return `
                <div style="border:1px solid #dce4ef; border-radius:10px; overflow:hidden; background:#fff; box-shadow:0 2px 8px rgba(15,23,42,0.05);">
                    <div style="position:relative;">
                        ${mediaHtml}
                        <span style="position:absolute; top:6px; left:6px; background:rgba(15,23,42,0.78); color:#fff; font-size:0.7rem; font-weight:700; padding:2px 7px; border-radius:999px;">#${idx + 1}</span>
                        <span style="position:absolute; top:6px; right:6px; background:${isVideo ? '#0052d4' : '#0284c7'}; color:#fff; font-size:0.68rem; font-weight:700; padding:2px 7px; border-radius:999px;">${isVideo ? 'VIDEO' : 'IMAGE'}</span>
                    </div>
                    <div style="padding:8px; display:flex; justify-content:space-between; align-items:center; gap:6px;">
                        <span style="font-size:0.72rem; color:#475569; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${item.url}">${isVideo ? 'Looping Video' : 'Hero Image'}</span>
                        <button type="button" class="admin-btn-danger" data-remove-hero-id="${item._id}" style="padding:4px 9px; font-size:0.72rem;">Remove</button>
                    </div>
                </div>
            `;
        }).join('');

        grid.querySelectorAll('[data-remove-hero-id]').forEach(btn => {
            btn.addEventListener('click', () => removeHomeHeroItem(btn.getAttribute('data-remove-hero-id')));
        });
    }

    async function loadHomeHero() {
        try {
            const res = await fetch('/api/home-hero');
            if (res.ok) {
                const data = await res.json();
                applyServerState(data);
            }
        } catch (err) {
            console.warn('[HomeHero Admin] Load failed:', err.message);
        }
        renderHomeHeroUI();
    }

    async function addHomeHeroItem() {
        const btn = document.getElementById('btn-save-home-hero');
        const fileInput = document.getElementById('home-hero-media-file');
        const urlInput = document.getElementById('home-hero-media-url');
        const typeSelect = document.getElementById('home-hero-media-type');
        if (!btn) return;

        const file = fileInput?.files?.[0];
        let mediaUrl = urlInput ? urlInput.value.trim() : '';
        let mediaType = typeSelect ? typeSelect.value : 'image';

        if (file) {
            mediaType = file.type.startsWith('video/') ? 'video' : 'image';
        }

        // Strict frontend validation before uploading
        if (mediaType === 'image' && heroState.counts.images >= MAX_IMAGES) {
            showLimitAlert(`Maximum ${MAX_IMAGES} images allowed`);
            notify(`Maximum ${MAX_IMAGES} images allowed`, 'danger');
            return;
        }
        if (mediaType === 'video' && heroState.counts.videos >= MAX_VIDEOS) {
            showLimitAlert(`Maximum ${MAX_VIDEOS} videos allowed`);
            notify(`Maximum ${MAX_VIDEOS} videos allowed`, 'danger');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Uploading & Adding...';

        try {
            if (file) {
                const uploaded = await api().uploadFile(file);
                mediaUrl = uploaded.url;
                mediaType = uploaded.mediaType;
            }

            if (!mediaUrl) {
                throw new Error('Please upload an image/video file or paste a valid URL.');
            }

            const saved = await api().authFetch('/api/home-hero/items', {
                method: 'POST',
                body: JSON.stringify({ url: mediaUrl, type: mediaType })
            });

            applyServerState(saved);
            if (fileInput) fileInput.value = '';
            if (urlInput) urlInput.value = '';
            renderHomeHeroUI();
            notify(`Banner ${mediaType} added to homepage loop!`, 'success');
        } catch (err) {
            showLimitAlert(err.message);
            notify(err.message || 'Failed to add banner media.', 'danger');
        } finally {
            renderHomeHeroUI();
        }
    }

    async function removeHomeHeroItem(id) {
        if (!id) return;
        if (!confirm('Remove this item from the homepage hero banner loop?')) return;
        try {
            const saved = await api().authFetch(`/api/home-hero/items/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            });
            applyServerState(saved);
            renderHomeHeroUI();
            notify('Banner media removed.', 'success');
        } catch (err) {
            notify('Failed to remove item: ' + err.message, 'danger');
        }
    }

    async function resetHomeHero() {
        if (!confirm('Remove all custom banner items and reset back to the default 4-slide slideshow?')) return;
        try {
            const saved = await api().authFetch('/api/home-hero', { method: 'DELETE' });
            applyServerState(saved);
            const fileInput = document.getElementById('home-hero-media-file');
            const urlInput = document.getElementById('home-hero-media-url');
            if (fileInput) fileInput.value = '';
            if (urlInput) urlInput.value = '';
            renderHomeHeroUI();
            notify('Home Page hero reset to default 4-slide slideshow!', 'success');
        } catch (err) {
            notify('Reset failed: ' + err.message, 'danger');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-save-home-hero')?.addEventListener('click', addHomeHeroItem);
        document.getElementById('btn-reset-home-hero')?.addEventListener('click', resetHomeHero);
        document.getElementById('home-hero-media-file')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const isVid = file.type.startsWith('video/');
            if (!isVid && heroState.counts.images >= MAX_IMAGES) {
                e.target.value = '';
                showLimitAlert(`Maximum ${MAX_IMAGES} images allowed`);
                notify(`Maximum ${MAX_IMAGES} images allowed`, 'danger');
                return;
            }
            if (isVid && heroState.counts.videos >= MAX_VIDEOS) {
                e.target.value = '';
                showLimitAlert(`Maximum ${MAX_VIDEOS} videos allowed`);
                notify(`Maximum ${MAX_VIDEOS} videos allowed`, 'danger');
                return;
            }
            const typeSelect = document.getElementById('home-hero-media-type');
            if (typeSelect) typeSelect.value = isVid ? 'video' : 'image';
        });
        window.addEventListener('ezhuminAdminReady', loadHomeHero);
    });
})();


/* =========================================================================
   CONTACT INQUIRIES ADMIN CONTROLLER (-> /api/contact)
========================================================================== */
(function () {
    const api = () => window.ezhuminAdmin;
    const notify = (msg, type = 'info') => {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    };
    const esc = (str) => String(str ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const fmtDate = (ts) => {
        if (!ts) return '—';
        const d = new Date(ts);
        return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
    };

    let inquiries = [];

    function updateBadge() {
        const badge = document.getElementById('badge-contact-inquiries');
        if (!badge) return;
        const newCount = inquiries.filter(i => i.status === 'new').length;
        badge.textContent = String(newCount > 0 ? newCount : inquiries.length);
    }

    function renderInquiries() {
        const wrap = document.getElementById('admin-inquiries-table-wrap');
        const empty = document.getElementById('admin-inquiries-empty');
        const tbody = document.getElementById('admin-inquiries-tbody');
        if (!tbody) return;

        if (inquiries.length === 0) {
            if (wrap) wrap.style.display = 'none';
            if (empty) empty.style.display = 'block';
            return;
        }
        if (empty) empty.style.display = 'none';
        if (wrap) wrap.style.display = 'block';
        tbody.innerHTML = '';

        inquiries.forEach(item => {
            const cleanWa = String(item.whatsapp || '').replace(/[^\d]/g, '');
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${esc(item.phone)}</strong></td>
                <td>${cleanWa ? `<a href="https://wa.me/${esc(cleanWa)}" target="_blank" rel="noopener noreferrer" style="color:#0B3D91;font-weight:600;text-decoration:none;">${esc(item.whatsapp)} ↗</a>` : esc(item.whatsapp)}</td>
                <td><a href="mailto:${esc(item.email)}" style="color:#0B3D91;text-decoration:none;">${esc(item.email)}</a></td>
                <td style="max-width:340px;white-space:pre-wrap;">${esc(item.message)}</td>
                <td>
                    <select class="inq-status-select">
                        <option value="new" ${item.status === 'new' ? 'selected' : ''}>New</option>
                        <option value="contacted" ${item.status === 'contacted' ? 'selected' : ''}>Contacted</option>
                        <option value="resolved" ${item.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                    </select>
                </td>
                <td style="font-size:0.76rem;color:#475569;white-space:nowrap;">${esc(fmtDate(item.createdAt))}</td>
                <td><button type="button" class="admin-btn-ghost admin-btn-danger" data-act="del">Delete</button></td>
            `;

            tr.querySelector('.inq-status-select').addEventListener('change', async (e) => {
                try {
                    await api().authFetch(`/api/contact/${item.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: e.target.value })
                    });
                    item.status = e.target.value;
                    updateBadge();
                    notify(`Inquiry marked "${e.target.value}".`, 'success');
                } catch (err) {
                    notify('Status update failed: ' + err.message, 'danger');
                }
            });

            tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
                if (!confirm(`Delete inquiry from ${item.email}?`)) return;
                try {
                    await api().authFetch(`/api/contact/${item.id}`, { method: 'DELETE' });
                    inquiries = inquiries.filter(i => i.id !== item.id);
                    updateBadge();
                    renderInquiries();
                    notify('Inquiry deleted.', 'success');
                } catch (err) {
                    notify('Delete failed: ' + err.message, 'danger');
                }
            });

            tbody.appendChild(tr);
        });
    }

    async function loadInquiries() {
        try {
            const data = await api().authFetch('/api/contact');
            inquiries = Array.isArray(data) ? data : [];
            updateBadge();
            renderInquiries();
        } catch (err) {
            console.warn('[Contact Admin] Load failed:', err.message);
        }
    }

    function exportCsv() {
        if (inquiries.length === 0) return notify('No inquiries to export.', 'info');
        const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [['Phone', 'WhatsApp', 'Email', 'Message', 'Status', 'Submitted At'].map(cell).join(',')];
        inquiries.forEach(i => lines.push([i.phone, i.whatsapp, i.email, i.message, i.status, fmtDate(i.createdAt)].map(cell).join(',')));
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ezhumin_contact_inquiries_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        notify(`Exported ${inquiries.length} inquiries to CSV.`, 'success');
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const panel = document.getElementById('panel-contact-inquiries');
                if (panel) panel.style.display = btn.dataset.tab === 'contact-inquiries' ? 'block' : 'none';
            });
        });
        document.getElementById('btn-export-inquiries')?.addEventListener('click', exportCsv);
        window.addEventListener('ezhuminAdminReady', loadInquiries);
    });
})();


/* =========================================================================
   CHATBOT LOGS ADMIN CONTROLLER (-> /api/chat/logs)
========================================================================== */
(function () {
    const api = () => window.ezhuminAdmin;
    const notify = (msg, type = 'info') => {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    };
    const esc = (str) => String(str ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const fmtDate = (ts) => {
        if (!ts) return '—';
        const d = new Date(ts);
        return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
    };

    let chatLogs = [];
    let chatFilter = 'all';
    let chatSearch = '';

    function getFilteredLogs() {
        const q = chatSearch.trim().toLowerCase();
        return chatLogs.filter(l => {
            if (chatFilter === 'guest' && !l.isGuest) return false;
            if (chatFilter === 'user' && l.isGuest) return false;
            if (chatFilter === 'refused' && !l.refused) return false;
            if (q) {
                const hay = [l.question, l.answer, l.userEmail, l.userName, l.guestId, l.page].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function renderChatLogs() {
        const wrap = document.getElementById('admin-chats-table-wrap');
        const empty = document.getElementById('admin-chats-empty');
        const tbody = document.getElementById('admin-chats-tbody');
        if (!tbody) return;

        const filtered = getFilteredLogs();
        if (filtered.length === 0) {
            if (wrap) wrap.style.display = 'none';
            if (empty) empty.style.display = 'block';
            return;
        }
        if (empty) empty.style.display = 'none';
        if (wrap) wrap.style.display = 'block';
        tbody.innerHTML = '';

        filtered.forEach(log => {
            const who = log.isGuest
                ? `<strong>Guest</strong><br><span style="font-size:0.72rem;color:#64748B;">${esc((log.guestId || log.ip || '').slice(0, 18))}</span>`
                : `<strong>${esc(log.userName || 'User')}</strong><br><span style="font-size:0.74rem;color:#0B3D91;">${esc(log.userEmail)}</span>`;

            const statusPill = log.refused
                ? `<span class="admin-pill pill-closing_soon">Blocked</span>`
                : `<span class="admin-pill pill-open">Allowed</span>`;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${who}</td>
                <td style="font-size:0.76rem;color:#475569;">${esc(log.page || '/')}</td>
                <td style="max-width:220px;white-space:pre-wrap;">${esc(log.question)}</td>
                <td style="max-width:280px;white-space:pre-wrap;font-size:0.8rem;color:#334155;">${esc(log.answer)}</td>
                <td>${statusPill}</td>
                <td style="font-size:0.74rem;color:#475569;white-space:nowrap;">${esc(fmtDate(log.createdAt))}</td>
                <td><button type="button" class="admin-btn-ghost admin-btn-danger" data-act="del">Delete</button></td>
            `;

            tr.querySelector('[data-act="del"]').addEventListener('click', async () => {
                if (!confirm('Delete this chat log entry?')) return;
                try {
                    await api().authFetch(`/api/chat/logs/${log.id}`, { method: 'DELETE' });
                    chatLogs = chatLogs.filter(x => x.id !== log.id);
                    const badge = document.getElementById('badge-chat-logs');
                    if (badge) badge.textContent = String(chatLogs.length);
                    renderChatLogs();
                    notify('Chat log deleted.', 'success');
                } catch (err) {
                    notify('Delete failed: ' + err.message, 'danger');
                }
            });

            tbody.appendChild(tr);
        });
    }

    async function loadChatLogs() {
        try {
            const data = await api().authFetch('/api/chat/logs');
            const stats = data.stats || {};
            chatLogs = Array.isArray(data.logs) ? data.logs : [];

            const set = (id, v) => {
                const el = document.getElementById(id);
                if (el) el.textContent = String(v ?? 0);
            };
            set('badge-chat-logs', stats.totalMessages || chatLogs.length);
            set('chat-kpi-total', stats.totalMessages || 0);
            set('chat-kpi-today', stats.todayCount || 0);
            set('chat-kpi-users', stats.uniqueUsers || 0);
            set('chat-kpi-guests', stats.uniqueGuests || 0);
            set('chat-kpi-refused', stats.refusedCount || 0);

            renderChatLogs();
        } catch (err) {
            console.warn('[Chat Admin] Load failed:', err.message);
        }
    }

    function exportChatCsv() {
        const rows = getFilteredLogs();
        if (rows.length === 0) return notify('No chat logs to export.', 'info');
        const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const lines = [['User Type', 'Email/Guest', 'Page', 'Question', 'Answer', 'Refused', 'Time'].map(cell).join(',')];
        rows.forEach(l => lines.push([
            l.isGuest ? 'Guest' : 'Signed-In',
            l.isGuest ? (l.guestId || l.ip) : l.userEmail,
            l.page, l.question, l.answer, l.refused ? 'Yes' : 'No', fmtDate(l.createdAt)
        ].map(cell).join(',')));
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ezhumin_chatbot_logs_${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
        notify(`Exported ${rows.length} chat logs to CSV.`, 'success');
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.admin-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const panel = document.getElementById('panel-chatbot-logs');
                if (panel) panel.style.display = btn.dataset.tab === 'chatbot-logs' ? 'block' : 'none';
                if (btn.dataset.tab === 'chatbot-logs') loadChatLogs();
            });
        });
        document.querySelectorAll('.chat-filter-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                document.querySelectorAll('.chat-filter-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                chatFilter = chip.dataset.filter || 'all';
                renderChatLogs();
            });
        });
        document.getElementById('chat-log-search')?.addEventListener('input', (e) => {
            chatSearch = e.target.value;
            renderChatLogs();
        });
        document.getElementById('btn-refresh-chats')?.addEventListener('click', loadChatLogs);
        document.getElementById('btn-export-chats')?.addEventListener('click', exportChatCsv);
        window.addEventListener('ezhuminAdminReady', loadChatLogs);
    });
})();


/* =========================================================================
   ABOUT PAGE HERO BANNER CONTROLLER (Multiple Images & Videos -> /api/about-hero)
   Limits: Maximum 4 images, Maximum 3 videos
========================================================================== */
(function () {
    const api = () => window.ezhuminAdmin;
    const notify = (msg, type = 'info') => {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    };

    const MAX_IMAGES = 4;
    const MAX_VIDEOS = 3;

    let aboutState = {
        useDefaultSlideshow: true,
        mediaItems: [],
        counts: { images: 0, videos: 0, total: 0 }
    };

    function showAboutLimitAlert(msg) {
        const el = document.getElementById('about-hero-limit-msg');
        if (!el) return;
        if (msg) {
            el.textContent = msg;
            el.style.display = 'block';
        } else {
            el.textContent = '';
            el.style.display = 'none';
        }
    }

    function applyAboutState(data) {
        const items = Array.isArray(data?.mediaItems) ? data.mediaItems : [];
        const images = items.filter(i => i.type === 'image').length;
        const videos = items.filter(i => i.type === 'video').length;
        aboutState = {
            useDefaultSlideshow: items.length === 0,
            mediaItems: items,
            counts: { images, videos, total: items.length }
        };
        const badge = document.getElementById('badge-about-hero');
        if (badge) badge.textContent = String(items.length);
    }

    function renderAboutHeroUI() {
        const grid = document.getElementById('about-hero-items-grid');
        const statusEl = document.getElementById('about-hero-prev-status');
        const imgCountEl = document.getElementById('about-hero-count-images');
        const vidCountEl = document.getElementById('about-hero-count-videos');
        const fileInput = document.getElementById('about-hero-media-file');
        const urlInput = document.getElementById('about-hero-media-url');
        const typeSelect = document.getElementById('about-hero-media-type');
        const addBtn = document.getElementById('btn-save-about-hero');

        const { images, videos, total } = aboutState.counts;
        const imgFull = images >= MAX_IMAGES;
        const vidFull = videos >= MAX_VIDEOS;
        const allFull = imgFull && vidFull;

        if (imgCountEl) {
            imgCountEl.textContent = `Images: ${images} / ${MAX_IMAGES}`;
            imgCountEl.className = imgFull ? 'admin-pill pill-closed' : 'admin-pill pill-internship';
        }
        if (vidCountEl) {
            vidCountEl.textContent = `Videos: ${videos} / ${MAX_VIDEOS}`;
            vidCountEl.className = vidFull ? 'admin-pill pill-closed' : 'admin-pill pill-webinar';
        }

        if (typeSelect) {
            const imgOpt = typeSelect.querySelector('option[value="image"]');
            const vidOpt = typeSelect.querySelector('option[value="video"]');
            if (imgOpt) imgOpt.disabled = imgFull;
            if (vidOpt) vidOpt.disabled = vidFull;
            if (imgFull && !vidFull && typeSelect.value === 'image') typeSelect.value = 'video';
            if (vidFull && !imgFull && typeSelect.value === 'video') typeSelect.value = 'image';
            typeSelect.disabled = allFull;
        }
        if (fileInput) {
            fileInput.disabled = allFull;
            if (!allFull) {
                if (imgFull && !vidFull) fileInput.accept = 'video/*';
                else if (vidFull && !imgFull) fileInput.accept = 'image/*';
                else fileInput.accept = 'image/*,video/*';
            }
        }
        if (urlInput) urlInput.disabled = allFull;
        if (addBtn) {
            addBtn.disabled = allFull;
            addBtn.textContent = allFull ? 'Upload Limit Reached (4 Images, 3 Videos)' : 'Add About Banner Media';
        }

        if (allFull) showAboutLimitAlert(`Maximum ${MAX_IMAGES} images allowed and Maximum ${MAX_VIDEOS} videos allowed. Remove an item to upload more.`);
        else if (imgFull) showAboutLimitAlert(`Maximum ${MAX_IMAGES} images allowed. You can still add up to ${MAX_VIDEOS - videos} video(s).`);
        else if (vidFull) showAboutLimitAlert(`Maximum ${MAX_VIDEOS} videos allowed. You can still add up to ${MAX_IMAGES - images} image(s).`);
        else showAboutLimitAlert('');

        if (statusEl) {
            if (total > 0) {
                statusEl.textContent = `Active: Looping ${total} About Banner Item(s) (${images} Image, ${videos} Video)`;
                statusEl.className = 'admin-pill pill-open';
            } else {
                statusEl.textContent = 'Using Default About Slideshow';
                statusEl.className = 'admin-pill pill-internship';
            }
        }

        if (!grid) return;
        if (total === 0) {
            grid.innerHTML = `<div style="grid-column:1/-1; padding:18px; border:1px dashed #cbd5e1; border-radius:10px; text-align:center; color:#64748b; font-size:0.86rem;">No custom About banner media uploaded yet. Showing default slideshow on the About page.</div>`;
            return;
        }

        grid.innerHTML = aboutState.mediaItems.map((item, idx) => {
            const isVideo = item.type === 'video';
            const mediaHtml = isVideo
                ? `<video src="${item.url}" muted autoplay loop playsinline style="width:100%; height:105px; object-fit:cover; display:block; background:#0b111b;"></video>`
                : `<img src="${item.url}" alt="About Banner ${idx + 1}" style="width:100%; height:105px; object-fit:cover; display:block;">`;
            return `
                <div style="border:1px solid #dce4ef; border-radius:10px; overflow:hidden; background:#fff; box-shadow:0 2px 8px rgba(15,23,42,0.05);">
                    <div style="position:relative;">
                        ${mediaHtml}
                        <span style="position:absolute; top:6px; left:6px; background:rgba(15,23,42,0.78); color:#fff; font-size:0.7rem; font-weight:700; padding:2px 7px; border-radius:999px;">#${idx + 1}</span>
                        <span style="position:absolute; top:6px; right:6px; background:${isVideo ? '#0052d4' : '#0284c7'}; color:#fff; font-size:0.68rem; font-weight:700; padding:2px 7px; border-radius:999px;">${isVideo ? 'VIDEO' : 'IMAGE'}</span>
                    </div>
                    <div style="padding:8px; display:flex; justify-content:space-between; align-items:center; gap:6px;">
                        <span style="font-size:0.72rem; color:#475569; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${isVideo ? 'Looping Video' : 'About Image'}</span>
                        <button type="button" class="admin-btn-danger" data-remove-about-id="${item._id}" style="padding:4px 9px; font-size:0.72rem;">Remove</button>
                    </div>
                </div>
            `;
        }).join('');

        grid.querySelectorAll('[data-remove-about-id]').forEach(btn => {
            btn.addEventListener('click', () => removeAboutHeroItem(btn.getAttribute('data-remove-about-id')));
        });
    }

    async function loadAboutHero() {
        try {
            const res = await fetch('/api/about-hero');
            if (res.ok) applyAboutState(await res.json());
        } catch (err) {
            console.warn('[AboutHero Admin] Load failed:', err.message);
        }
        renderAboutHeroUI();
    }

    async function addAboutHeroItem() {
        const btn = document.getElementById('btn-save-about-hero');
        const fileInput = document.getElementById('about-hero-media-file');
        const urlInput = document.getElementById('about-hero-media-url');
        const typeSelect = document.getElementById('about-hero-media-type');
        if (!btn) return;

        const file = fileInput?.files?.[0];
        let mediaUrl = urlInput ? urlInput.value.trim() : '';
        let mediaType = typeSelect ? typeSelect.value : 'image';
        if (file) mediaType = file.type.startsWith('video/') ? 'video' : 'image';

        if (mediaType === 'image' && aboutState.counts.images >= MAX_IMAGES) {
            showAboutLimitAlert(`Maximum ${MAX_IMAGES} images allowed`);
            notify(`Maximum ${MAX_IMAGES} images allowed`, 'danger');
            return;
        }
        if (mediaType === 'video' && aboutState.counts.videos >= MAX_VIDEOS) {
            showAboutLimitAlert(`Maximum ${MAX_VIDEOS} videos allowed`);
            notify(`Maximum ${MAX_VIDEOS} videos allowed`, 'danger');
            return;
        }

        btn.disabled = true;
        btn.textContent = 'Uploading & Adding...';

        try {
            if (file) {
                const uploaded = await api().uploadFile(file);
                mediaUrl = uploaded.url;
                mediaType = uploaded.mediaType;
            }
            if (!mediaUrl) throw new Error('Please upload an image/video file or paste a valid URL.');

            const saved = await api().authFetch('/api/about-hero/items', {
                method: 'POST',
                body: JSON.stringify({ url: mediaUrl, type: mediaType })
            });
            applyAboutState(saved);
            if (fileInput) fileInput.value = '';
            if (urlInput) urlInput.value = '';
            renderAboutHeroUI();
            notify(`About banner ${mediaType} added!`, 'success');
        } catch (err) {
            showAboutLimitAlert(err.message);
            notify(err.message || 'Failed to add about banner media.', 'danger');
        } finally {
            renderAboutHeroUI();
        }
    }

    async function removeAboutHeroItem(id) {
        if (!id || !confirm('Remove this item from the About Page hero banner?')) return;
        try {
            const saved = await api().authFetch(`/api/about-hero/items/${encodeURIComponent(id)}`, { method: 'DELETE' });
            applyAboutState(saved);
            renderAboutHeroUI();
            notify('About banner media removed.', 'success');
        } catch (err) {
            notify('Failed to remove item: ' + err.message, 'danger');
        }
    }

    async function resetAboutHero() {
        if (!confirm('Remove all custom About banner items and reset to default slideshow?')) return;
        try {
            const saved = await api().authFetch('/api/about-hero', { method: 'DELETE' });
            applyAboutState(saved);
            const fileInput = document.getElementById('about-hero-media-file');
            const urlInput = document.getElementById('about-hero-media-url');
            if (fileInput) fileInput.value = '';
            if (urlInput) urlInput.value = '';
            renderAboutHeroUI();
            notify('About banner reset to default slideshow!', 'success');
        } catch (err) {
            notify('Reset failed: ' + err.message, 'danger');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-save-about-hero')?.addEventListener('click', addAboutHeroItem);
        document.getElementById('btn-reset-about-hero')?.addEventListener('click', resetAboutHero);
        document.getElementById('about-hero-media-file')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const isVid = file.type.startsWith('video/');
            if (!isVid && aboutState.counts.images >= MAX_IMAGES) {
                e.target.value = '';
                showAboutLimitAlert(`Maximum ${MAX_IMAGES} images allowed`);
                notify(`Maximum ${MAX_IMAGES} images allowed`, 'danger');
                return;
            }
            if (isVid && aboutState.counts.videos >= MAX_VIDEOS) {
                e.target.value = '';
                showAboutLimitAlert(`Maximum ${MAX_VIDEOS} videos allowed`);
                notify(`Maximum ${MAX_VIDEOS} videos allowed`, 'danger');
                return;
            }
            const typeSelect = document.getElementById('about-hero-media-type');
            if (typeSelect) typeSelect.value = isVid ? 'video' : 'image';
        });
        window.addEventListener('ezhuminAdminReady', loadAboutHero);
    });
})();


/* =========================================================================
   OUR PROJECTS PAGE CMS CONTROLLER (-> /api/our-projects)
   Full CRUD + Multiple Images & Videos + Replace/Delete per Media Item
========================================================================== */
(function () {
    const api = () => window.ezhuminAdmin;
    const notify = (msg, type = 'info') => {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    };

    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);

    let allProjects = [];
    let activeMediaProjectId = null;
    let pendingReplaceMediaId = null;
    let queuedInlineFiles = [];

    function renderInlinePreview() {
        const wrap = document.getElementById('our-proj-inline-preview');
        if (!wrap) return;
        if (queuedInlineFiles.length === 0) {
            wrap.innerHTML = '';
            return;
        }
        wrap.innerHTML = queuedInlineFiles.map((file, idx) => {
            const isVid = file.type && file.type.startsWith('video/');
            return `
                <div style="display:inline-flex; align-items:center; gap:6px; background:#eff6ff; border:1px solid #bfdbfe; color:#0B3D91; padding:5px 10px; border-radius:999px; font-size:0.75rem; font-weight:600;">
                    <span>${isVid ? '🎥' : '🖼️'} ${esc(file.name)}</span>
                    <button type="button" data-q-remove="${idx}" style="background:none; border:none; color:#dc2626; font-weight:700; cursor:pointer; padding:0 2px;" title="Remove">×</button>
                </div>
            `;
        }).join('');
        wrap.querySelectorAll('[data-q-remove]').forEach(btn => {
            btn.addEventListener('click', () => {
                const i = Number(btn.getAttribute('data-q-remove'));
                queuedInlineFiles.splice(i, 1);
                renderInlinePreview();
            });
        });
    }

    function openModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add('open');
    }

    function closeModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
    }

    function updateBadge() {
        const badge = document.getElementById('badge-our-projects-cms');
        if (badge) badge.textContent = String(allProjects.length);
    }

    function renderProjectsGrid() {
        const grid = document.getElementById('admin-our-projects-grid');
        if (!grid) return;

        const q = (document.getElementById('our-proj-search')?.value || '').trim().toLowerCase();
        const st = document.getElementById('our-proj-status-filter')?.value || 'all';

        const list = allProjects.filter(p => {
            if (st !== 'all' && p.status !== st) return false;
            if (!q) return true;
            const hay = `${p.title} ${p.category} ${p.summary} ${(p.technologies || []).join(' ')}`.toLowerCase();
            return hay.includes(q);
        });

        if (list.length === 0) {
            grid.innerHTML = `<div style="grid-column:1/-1; padding:32px; background:#fff; border:1px dashed #cbd5e1; border-radius:14px; text-align:center; color:#64748b;">No projects yet. Click <strong>+ Add New Project</strong> to publish your first project on the Our Projects page.</div>`;
            return;
        }

        grid.innerHTML = list.map(p => {
            const media = Array.isArray(p.media) ? p.media : [];
            const imgCount = media.filter(m => m.type === 'image').length;
            const vidCount = media.filter(m => m.type === 'video').length;
            const cover = media[0];
            const thumb = cover
                ? (cover.type === 'video'
                    ? `<video src="${esc(cover.url)}" muted playsinline preload="metadata" style="width:100%; height:140px; object-fit:cover; display:block; background:#0b111b;"></video>`
                    : `<img src="${esc(cover.url)}" alt="${esc(p.title)}" style="width:100%; height:140px; object-fit:cover; display:block;">`)
                : `<div style="width:100%; height:140px; background:#e8f2fc; color:#0B3D91; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.85rem;">No Media Yet</div>`;

            return `
                <article class="admin-career-card" style="padding:0; overflow:hidden;">
                    <div style="position:relative;">
                        ${thumb}
                        <span class="admin-pill ${p.status === 'published' ? 'pill-open' : 'pill-closed'}" style="position:absolute; top:8px; left:8px;">${p.status === 'published' ? 'Published' : 'Draft'}</span>
                        <span class="admin-pill pill-internship" style="position:absolute; top:8px; right:8px;">${esc(p.category)}</span>
                    </div>
                    <div style="padding:14px 16px 16px;">
                        <h3 style="margin:0 0 6px; font-size:1.05rem;">${esc(p.title)}</h3>
                        <p class="admin-career-meta" style="margin:0 0 10px; font-size:0.83rem;">${esc(p.summary || (p.explanation || '').slice(0, 100) || 'No summary')}</p>
                        <div style="font-size:0.78rem; color:#475569; font-weight:600; margin-bottom:12px;">
                            ${imgCount} image(s) &bull; ${vidCount} video(s)
                            ${p.featured ? ' &bull; Featured' : ''}
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button type="button" class="admin-btn-cyan" data-op-media="${esc(p._id)}" style="padding:6px 10px; font-size:0.78rem;">Media (${media.length})</button>
                            <button type="button" class="admin-btn-ghost" data-op-edit="${esc(p._id)}" style="padding:6px 10px; font-size:0.78rem;">Edit</button>
                            <button type="button" class="admin-btn-danger" data-op-del="${esc(p._id)}" style="padding:6px 10px; font-size:0.78rem;">Delete</button>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('[data-op-media]').forEach(btn => btn.addEventListener('click', () => openMediaModal(btn.getAttribute('data-op-media'))));
        grid.querySelectorAll('[data-op-edit]').forEach(btn => btn.addEventListener('click', () => openProjectModal(btn.getAttribute('data-op-edit'))));
        grid.querySelectorAll('[data-op-del]').forEach(btn => btn.addEventListener('click', () => deleteProject(btn.getAttribute('data-op-del'))));
    }

    async function loadOurProjects() {
        try {
            const data = await api().authFetch('/api/our-projects?all=true');
            allProjects = Array.isArray(data?.projects) ? data.projects : [];
            updateBadge();
            renderProjectsGrid();
        } catch (err) {
            console.warn('[OurProjects Admin] Load error:', err.message);
        }
    }

    function openProjectModal(id = null) {
        const proj = id ? allProjects.find(p => p._id === id) : null;
        document.getElementById('our-proj-modal-title').textContent = proj ? 'Edit Project' : 'Add New Project';
        document.getElementById('our-proj-edit-id').value = proj ? proj._id : '';
        document.getElementById('our-proj-title').value = proj ? proj.title : '';
        document.getElementById('our-proj-category').value = proj ? (proj.category || 'Embedded Systems') : 'Embedded Systems';
        document.getElementById('our-proj-status').value = proj ? (proj.status || 'published') : 'published';
        document.getElementById('our-proj-client').value = proj ? (proj.clientOrDomain || '') : '';
        document.getElementById('our-proj-techs').value = proj ? (proj.technologies || []).join(', ') : '';
        document.getElementById('our-proj-summary').value = proj ? (proj.summary || '') : '';
        document.getElementById('our-proj-explanation').value = proj ? (proj.explanation || '') : '';
        document.getElementById('our-proj-featured').checked = Boolean(proj && proj.featured);
        queuedInlineFiles = [];
        const fIn = document.getElementById('our-proj-inline-files');
        const uIn = document.getElementById('our-proj-inline-url');
        if (fIn) fIn.value = '';
        if (uIn) uIn.value = '';
        renderInlinePreview();
        openModal('modal-our-project');
    }

    async function saveProject() {
        const btn = document.getElementById('our-proj-save-btn');
        const id = document.getElementById('our-proj-edit-id').value.trim();
        const title = document.getElementById('our-proj-title').value.trim();
        if (!title) {
            notify('Please enter a project title.', 'danger');
            return;
        }

        const payload = {
            title,
            category: document.getElementById('our-proj-category').value,
            status: document.getElementById('our-proj-status').value,
            clientOrDomain: document.getElementById('our-proj-client').value.trim(),
            technologies: document.getElementById('our-proj-techs').value,
            summary: document.getElementById('our-proj-summary').value.trim(),
            explanation: document.getElementById('our-proj-explanation').value.trim(),
            featured: document.getElementById('our-proj-featured').checked
        };

        btn.disabled = true;
        btn.textContent = 'Saving...';
        try {
            let savedProject;
            if (id) {
                savedProject = await api().authFetch(`/api/our-projects/${encodeURIComponent(id)}`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
            } else {
                savedProject = await api().authFetch('/api/our-projects', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
            }

            // Upload any queued inline images/videos immediately
            const projId = savedProject._id;
            const inlineUrl = (document.getElementById('our-proj-inline-url')?.value || '').trim();
            let uploadedCount = 0;

            for (let i = 0; i < queuedInlineFiles.length; i++) {
                btn.textContent = `Uploading media ${i + 1}/${queuedInlineFiles.length}...`;
                const uploaded = await api().uploadFile(queuedInlineFiles[i]);
                await api().authFetch(`/api/our-projects/${encodeURIComponent(projId)}/media`, {
                    method: 'POST',
                    body: JSON.stringify({ url: uploaded.url, type: uploaded.mediaType, caption: '' })
                });
                uploadedCount += 1;
            }

            if (inlineUrl) {
                const isVid = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(inlineUrl);
                await api().authFetch(`/api/our-projects/${encodeURIComponent(projId)}/media`, {
                    method: 'POST',
                    body: JSON.stringify({ url: inlineUrl, type: isVid ? 'video' : 'image', caption: '' })
                });
                uploadedCount += 1;
            }

            queuedInlineFiles = [];
            renderInlinePreview();
            closeModal('modal-our-project');
            await loadOurProjects();
            notify(
                uploadedCount > 0
                    ? `Project saved with ${uploadedCount} uploaded media item(s)!`
                    : (id ? 'Project updated successfully!' : 'Project created successfully!'),
                'success'
            );
        } catch (err) {
            notify('Save failed: ' + err.message, 'danger');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Save Project';
        }
    }

    async function deleteProject(id) {
        const proj = allProjects.find(p => p._id === id);
        if (!proj || !confirm(`Delete project "${proj.title}" and all its media links?`)) return;
        try {
            await api().authFetch(`/api/our-projects/${encodeURIComponent(id)}`, { method: 'DELETE' });
            notify('Project deleted.', 'success');
            await loadOurProjects();
        } catch (err) {
            notify('Delete failed: ' + err.message, 'danger');
        }
    }

    function renderMediaList(proj) {
        const list = document.getElementById('our-proj-media-list');
        if (!list) return;
        const media = Array.isArray(proj?.media) ? proj.media : [];
        if (media.length === 0) {
            list.innerHTML = `<div style="grid-column:1/-1; padding:18px; border:1px dashed #cbd5e1; border-radius:10px; text-align:center; color:#64748b; font-size:0.86rem;">No images or videos attached yet. Upload one above!</div>`;
            return;
        }
        list.innerHTML = media.map((m, idx) => {
            const isVid = m.type === 'video';
            const preview = isVid
                ? `<video src="${esc(m.url)}" muted controls playsinline preload="metadata" style="width:100%; height:115px; object-fit:cover; display:block; background:#0b111b;"></video>`
                : `<img src="${esc(m.url)}" alt="${esc(m.caption || 'Project media')}" style="width:100%; height:115px; object-fit:cover; display:block;">`;
            return `
                <div style="border:1px solid #dce4ef; border-radius:10px; overflow:hidden; background:#fff;">
                    <div style="position:relative;">
                        ${preview}
                        <span style="position:absolute; top:6px; left:6px; background:rgba(15,23,42,0.78); color:#fff; font-size:0.68rem; font-weight:700; padding:2px 6px; border-radius:999px;">#${idx + 1}</span>
                        <span style="position:absolute; top:6px; right:6px; background:${isVid ? '#0052d4' : '#0284c7'}; color:#fff; font-size:0.66rem; font-weight:700; padding:2px 6px; border-radius:999px;">${isVid ? 'VIDEO' : 'IMAGE'}</span>
                    </div>
                    <div style="padding:8px;">
                        <div style="font-size:0.74rem; color:#475569; margin-bottom:7px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${esc(m.caption || m.url)}">${esc(m.caption || (isVid ? 'Video clip' : 'Photo'))}</div>
                        <div style="display:flex; gap:6px;">
                            <button type="button" class="admin-btn-ghost" data-op-replace="${esc(m._id)}" style="flex:1; padding:4px 8px; font-size:0.72rem;">Replace</button>
                            <button type="button" class="admin-btn-danger" data-op-remove-media="${esc(m._id)}" style="padding:4px 8px; font-size:0.72rem;">Delete</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        list.querySelectorAll('[data-op-replace]').forEach(btn => {
            btn.addEventListener('click', () => {
                pendingReplaceMediaId = btn.getAttribute('data-op-replace');
                const picker = document.getElementById('our-proj-replace-file-input');
                if (picker) {
                    picker.value = '';
                    picker.click();
                }
            });
        });

        list.querySelectorAll('[data-op-remove-media]').forEach(btn => {
            btn.addEventListener('click', () => removeProjectMedia(btn.getAttribute('data-op-remove-media')));
        });
    }

    function openMediaModal(projectId) {
        const proj = allProjects.find(p => p._id === projectId);
        if (!proj) return;
        activeMediaProjectId = projectId;
        document.getElementById('our-proj-media-title').textContent = `Manage Media — ${proj.title}`;
        document.getElementById('our-proj-media-file').value = '';
        document.getElementById('our-proj-media-url').value = '';
        document.getElementById('our-proj-media-caption').value = '';
        renderMediaList(proj);
        openModal('modal-our-project-media');
    }

    async function addProjectMedia() {
        if (!activeMediaProjectId) return;
        const btn = document.getElementById('our-proj-media-add-btn');
        const fileInput = document.getElementById('our-proj-media-file');
        const urlInput = document.getElementById('our-proj-media-url');
        const typeSelect = document.getElementById('our-proj-media-type');
        const captionInput = document.getElementById('our-proj-media-caption');

        const file = fileInput?.files?.[0];
        let url = urlInput ? urlInput.value.trim() : '';
        let type = typeSelect ? typeSelect.value : 'image';
        const caption = captionInput ? captionInput.value.trim() : '';

        btn.disabled = true;
        btn.textContent = 'Uploading...';
        try {
            if (file) {
                const uploaded = await api().uploadFile(file);
                url = uploaded.url;
                type = uploaded.mediaType;
            }
            if (!url) throw new Error('Please choose a file or paste a valid URL.');

            const updated = await api().authFetch(`/api/our-projects/${encodeURIComponent(activeMediaProjectId)}/media`, {
                method: 'POST',
                body: JSON.stringify({ url, type, caption })
            });
            const idx = allProjects.findIndex(p => p._id === updated._id);
            if (idx >= 0) allProjects[idx] = updated;
            fileInput.value = '';
            urlInput.value = '';
            captionInput.value = '';
            renderMediaList(updated);
            renderProjectsGrid();
            notify(`Added ${type} to project!`, 'success');
        } catch (err) {
            notify('Upload failed: ' + err.message, 'danger');
        } finally {
            btn.disabled = false;
            btn.textContent = '+ Upload & Add Media';
        }
    }

    async function replaceProjectMedia(file) {
        if (!activeMediaProjectId || !pendingReplaceMediaId || !file) return;
        try {
            notify('Uploading replacement file...', 'info');
            const uploaded = await api().uploadFile(file);
            const updated = await api().authFetch(
                `/api/our-projects/${encodeURIComponent(activeMediaProjectId)}/media/${encodeURIComponent(pendingReplaceMediaId)}`,
                {
                    method: 'PUT',
                    body: JSON.stringify({ url: uploaded.url, type: uploaded.mediaType })
                }
            );
            const idx = allProjects.findIndex(p => p._id === updated._id);
            if (idx >= 0) allProjects[idx] = updated;
            renderMediaList(updated);
            renderProjectsGrid();
            notify('Media replaced successfully!', 'success');
        } catch (err) {
            notify('Replace failed: ' + err.message, 'danger');
        } finally {
            pendingReplaceMediaId = null;
        }
    }

    async function removeProjectMedia(mediaId) {
        if (!activeMediaProjectId || !mediaId || !confirm('Remove this media item from the project?')) return;
        try {
            const updated = await api().authFetch(
                `/api/our-projects/${encodeURIComponent(activeMediaProjectId)}/media/${encodeURIComponent(mediaId)}`,
                { method: 'DELETE' }
            );
            const idx = allProjects.findIndex(p => p._id === updated._id);
            if (idx >= 0) allProjects[idx] = updated;
            renderMediaList(updated);
            renderProjectsGrid();
            notify('Media removed.', 'success');
        } catch (err) {
            notify('Remove failed: ' + err.message, 'danger');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-add-our-project')?.addEventListener('click', () => openProjectModal(null));
        document.getElementById('our-proj-save-btn')?.addEventListener('click', saveProject);
        document.getElementById('our-proj-close-btn')?.addEventListener('click', () => closeModal('modal-our-project'));
        document.getElementById('our-proj-cancel-btn')?.addEventListener('click', () => closeModal('modal-our-project'));
        document.getElementById('our-proj-media-close-btn')?.addEventListener('click', () => closeModal('modal-our-project-media'));
        document.getElementById('our-proj-media-done-btn')?.addEventListener('click', () => closeModal('modal-our-project-media'));
        document.getElementById('our-proj-media-add-btn')?.addEventListener('click', addProjectMedia);
        document.getElementById('our-proj-media-file')?.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const sel = document.getElementById('our-proj-media-type');
            if (sel) sel.value = f.type.startsWith('video/') ? 'video' : 'image';
        });
        document.getElementById('our-proj-replace-file-input')?.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            if (f) replaceProjectMedia(f);
        });
        document.getElementById('our-proj-search')?.addEventListener('input', renderProjectsGrid);
        document.getElementById('our-proj-status-filter')?.addEventListener('change', renderProjectsGrid);
        document.getElementById('our-proj-inline-files')?.addEventListener('change', (e) => {
            const files = Array.from(e.target.files || []);
            if (files.length > 0) {
                queuedInlineFiles = [...queuedInlineFiles, ...files];
                renderInlinePreview();
                e.target.value = '';
            }
        });
        window.addEventListener('ezhuminAdminReady', loadOurProjects);
    });
})();


/* =========================================================================
   MOBILE HOME HERO BANNER CONTROLLER (-> /api/mobile-hero)
   Dedicated portrait media for phones <= 768px (Max 4 images, Max 3 videos)
========================================================================== */
(function () {
    const api = () => window.ezhuminAdmin;
    const notify = (msg, type = 'info') => {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    };

    const MAX_IMAGES = 4;
    const MAX_VIDEOS = 3;
    let state = { mediaItems: [], counts: { images: 0, videos: 0, total: 0 } };

    function showLimit(msg) {
        const el = document.getElementById('mobile-hero-limit-msg');
        if (!el) return;
        el.textContent = msg || '';
        el.style.display = msg ? 'block' : 'none';
    }

    function applyState(data) {
        const items = Array.isArray(data?.mediaItems) ? data.mediaItems : [];
        state = {
            mediaItems: items,
            counts: {
                images: items.filter(i => i.type === 'image').length,
                videos: items.filter(i => i.type === 'video').length,
                total: items.length
            }
        };
    }

    function renderUI() {
        const grid = document.getElementById('mobile-hero-items-grid');
        const statusEl = document.getElementById('mobile-hero-prev-status');
        const imgCountEl = document.getElementById('mobile-hero-count-images');
        const vidCountEl = document.getElementById('mobile-hero-count-videos');
        const fileInput = document.getElementById('mobile-hero-media-file');
        const urlInput = document.getElementById('mobile-hero-media-url');
        const typeSelect = document.getElementById('mobile-hero-media-type');
        const addBtn = document.getElementById('btn-save-mobile-hero');

        const { images, videos, total } = state.counts;
        const imgFull = images >= MAX_IMAGES;
        const vidFull = videos >= MAX_VIDEOS;
        const allFull = imgFull && vidFull;

        if (imgCountEl) {
            imgCountEl.textContent = `Images: ${images} / ${MAX_IMAGES}`;
            imgCountEl.className = imgFull ? 'admin-pill pill-closed' : 'admin-pill pill-internship';
        }
        if (vidCountEl) {
            vidCountEl.textContent = `Videos: ${videos} / ${MAX_VIDEOS}`;
            vidCountEl.className = vidFull ? 'admin-pill pill-closed' : 'admin-pill pill-webinar';
        }
        if (typeSelect) {
            const io = typeSelect.querySelector('option[value="image"]');
            const vo = typeSelect.querySelector('option[value="video"]');
            if (io) io.disabled = imgFull;
            if (vo) vo.disabled = vidFull;
            if (imgFull && !vidFull && typeSelect.value === 'image') typeSelect.value = 'video';
            if (vidFull && !imgFull && typeSelect.value === 'video') typeSelect.value = 'image';
            typeSelect.disabled = allFull;
        }
        if (fileInput) {
            fileInput.disabled = allFull;
            if (!allFull) fileInput.accept = imgFull ? 'video/*' : (vidFull ? 'image/*' : 'image/*,video/*');
        }
        if (urlInput) urlInput.disabled = allFull;
        if (addBtn) {
            addBtn.disabled = allFull;
            addBtn.textContent = allFull ? 'Upload Limit Reached (4 Images, 3 Videos)' : 'Add Mobile Banner Media';
        }

        if (allFull) showLimit(`Maximum ${MAX_IMAGES} images and ${MAX_VIDEOS} videos allowed.`);
        else if (imgFull) showLimit(`Maximum ${MAX_IMAGES} images allowed. You can still add ${MAX_VIDEOS - videos} video(s).`);
        else if (vidFull) showLimit(`Maximum ${MAX_VIDEOS} videos allowed. You can still add ${MAX_IMAGES - images} image(s).`);
        else showLimit('');

        if (statusEl) {
            statusEl.textContent = total > 0
                ? `Active: ${total} Custom Mobile Slide(s) (${images} Image, ${videos} Video)`
                : 'Using Built-In 4 Portrait Mobile Slides';
            statusEl.className = total > 0 ? 'admin-pill pill-open' : 'admin-pill pill-internship';
        }
        if (!grid) return;
        if (total === 0) {
            grid.innerHTML = `<div style="grid-column:1/-1; padding:16px; border:1px dashed #cbd5e1; border-radius:10px; text-align:center; color:#64748b; font-size:0.84rem;">No custom mobile media uploaded. Showing the built-in 4 portrait mobile hero slides.</div>`;
            return;
        }
        grid.innerHTML = state.mediaItems.map((item, idx) => {
            const isVid = item.type === 'video';
            const mediaHtml = isVid
                ? `<video src="${item.url}" muted autoplay loop playsinline style="width:100%; height:130px; object-fit:cover; display:block; background:#0b111b;"></video>`
                : `<img src="${item.url}" alt="Mobile Banner ${idx + 1}" style="width:100%; height:130px; object-fit:cover; display:block;">`;
            return `
                <div style="border:1px solid #dce4ef; border-radius:10px; overflow:hidden; background:#fff;">
                    <div style="position:relative;">
                        ${mediaHtml}
                        <span style="position:absolute; top:6px; left:6px; background:rgba(15,23,42,0.78); color:#fff; font-size:0.68rem; font-weight:700; padding:2px 6px; border-radius:999px;">#${idx + 1}</span>
                        <span style="position:absolute; top:6px; right:6px; background:${isVid ? '#0052d4' : '#0284c7'}; color:#fff; font-size:0.64rem; font-weight:700; padding:2px 6px; border-radius:999px;">${isVid ? 'VIDEO' : 'IMAGE'}</span>
                    </div>
                    <div style="padding:8px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-size:0.72rem; color:#475569;">${isVid ? 'Mobile Video' : 'Mobile Image'}</span>
                        <button type="button" class="admin-btn-danger" data-rm-mob="${item._id}" style="padding:4px 8px; font-size:0.72rem;">Remove</button>
                    </div>
                </div>
            `;
        }).join('');
        grid.querySelectorAll('[data-rm-mob]').forEach(b => b.addEventListener('click', () => removeItem(b.getAttribute('data-rm-mob'))));
    }

    async function loadMobileHero() {
        try {
            const res = await fetch('/api/mobile-hero');
            if (res.ok) applyState(await res.json());
        } catch { }
        renderUI();
    }

    async function addItem() {
        const btn = document.getElementById('btn-save-mobile-hero');
        const fileInput = document.getElementById('mobile-hero-media-file');
        const urlInput = document.getElementById('mobile-hero-media-url');
        const typeSelect = document.getElementById('mobile-hero-media-type');
        const file = fileInput?.files?.[0];
        let url = urlInput ? urlInput.value.trim() : '';
        let type = typeSelect ? typeSelect.value : 'image';
        if (file) type = file.type.startsWith('video/') ? 'video' : 'image';

        if (type === 'image' && state.counts.images >= MAX_IMAGES) return showLimit(`Maximum ${MAX_IMAGES} images allowed`);
        if (type === 'video' && state.counts.videos >= MAX_VIDEOS) return showLimit(`Maximum ${MAX_VIDEOS} videos allowed`);

        btn.disabled = true;
        btn.textContent = 'Uploading...';
        try {
            if (file) {
                const up = await api().uploadFile(file);
                url = up.url;
                type = up.mediaType;
            }
            if (!url) throw new Error('Please upload a file or paste a valid URL.');
            const saved = await api().authFetch('/api/mobile-hero/items', { method: 'POST', body: JSON.stringify({ url, type }) });
            applyState(saved);
            if (fileInput) fileInput.value = '';
            if (urlInput) urlInput.value = '';
            notify(`Mobile hero ${type} added!`, 'success');
        } catch (err) {
            showLimit(err.message);
            notify(err.message, 'danger');
        } finally {
            renderUI();
        }
    }

    async function removeItem(id) {
        if (!id || !confirm('Remove this mobile hero item?')) return;
        try {
            applyState(await api().authFetch(`/api/mobile-hero/items/${encodeURIComponent(id)}`, { method: 'DELETE' }));
            renderUI();
            notify('Mobile hero item removed.', 'success');
        } catch (err) { notify(err.message, 'danger'); }
    }

    async function resetAll() {
        if (!confirm('Reset mobile hero back to the built-in 4 portrait slides?')) return;
        try {
            applyState(await api().authFetch('/api/mobile-hero', { method: 'DELETE' }));
            renderUI();
            notify('Mobile hero reset to built-in portrait slides!', 'success');
        } catch (err) { notify(err.message, 'danger'); }
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-save-mobile-hero')?.addEventListener('click', addItem);
        document.getElementById('btn-reset-mobile-hero')?.addEventListener('click', resetAll);
        document.getElementById('mobile-hero-media-file')?.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const sel = document.getElementById('mobile-hero-media-type');
            if (sel) sel.value = f.type.startsWith('video/') ? 'video' : 'image';
        });
        window.addEventListener('ezhuminAdminReady', loadMobileHero);
    });
})();


/* =========================================================================
   ADMIN MANAGEMENT CONTROLLER (SUPER ADMIN ONLY -> /api/admins)
========================================================================== */
(function () {
    const api = () => window.ezhuminAdmin;
    const notify = (msg, type = 'info') => {
        if (api() && typeof api().showToast === 'function') api().showToast(msg, type);
        else alert(msg);
    };
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);

    let isSuperAdmin = false;
    let adminsList = [];

    function setAlert(msg) {
        const el = document.getElementById('admin-mgmt-alert');
        if (!el) return;
        el.textContent = msg || '';
        el.style.display = msg ? 'block' : 'none';
    }

    function renderTable() {
        const tbody = document.getElementById('admin-accounts-tbody');
        const badge = document.getElementById('badge-admins');
        if (badge) badge.textContent = String(adminsList.length);
        if (!tbody) return;

        if (adminsList.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#64748b;">No admin accounts found.</td></tr>`;
            return;
        }

        tbody.innerHTML = adminsList.map(a => {
            const dt = a.createdAt ? new Date(a.createdAt).toLocaleDateString() : '—';
            const rolePill = a.isSuperAdmin
                ? `<span class="admin-pill pill-internship">Super Admin</span>`
                : `<span class="admin-pill pill-webinar">Admin</span>`;
            const statusPill = a.isActive
                ? `<span class="admin-pill pill-open">Active</span>`
                : `<span class="admin-pill pill-closed">Deactivated</span>`;
            const actions = a.isSuperAdmin
                ? `<span style="font-size:0.78rem; color:#64748b; font-weight:600;">Protected</span>`
                : `
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" class="${a.isActive ? 'admin-btn-ghost' : 'admin-btn-cyan'}" data-adm-toggle="${esc(a.id)}" data-next="${!a.isActive}" style="padding:4px 10px; font-size:0.74rem;">
                            ${a.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button type="button" class="admin-btn-danger" data-adm-del="${esc(a.id)}" style="padding:4px 10px; font-size:0.74rem;">Delete</button>
                    </div>
                `;
            return `
                <tr>
                    <td><strong>${esc(a.name)}</strong></td>
                    <td>${esc(a.email)}</td>
                    <td>${rolePill}</td>
                    <td>${statusPill}</td>
                    <td>${esc(dt)}</td>
                    <td>${actions}</td>
                </tr>
            `;
        }).join('');

        tbody.querySelectorAll('[data-adm-toggle]').forEach(btn => {
            btn.addEventListener('click', () => toggleStatus(btn.getAttribute('data-adm-toggle'), btn.getAttribute('data-next') === 'true'));
        });
        tbody.querySelectorAll('[data-adm-del]').forEach(btn => {
            btn.addEventListener('click', () => deleteAdmin(btn.getAttribute('data-adm-del')));
        });
    }

    async function loadAdmins() {
        if (!isSuperAdmin) return;
        try {
            const data = await api().authFetch('/api/admins');
            adminsList = Array.isArray(data.admins) ? data.admins : [];
            renderTable();
        } catch (err) {
            setAlert(err.message);
        }
    }

    async function createAdmin() {
        const btn = document.getElementById('btn-create-admin');
        const name = document.getElementById('new-admin-name').value.trim();
        const email = document.getElementById('new-admin-email').value.trim();
        const password = document.getElementById('new-admin-password').value;
        const confirmPassword = document.getElementById('new-admin-confirm').value;

        setAlert('');
        if (name.length < 2) return setAlert('Please enter the full name.');
        if (!email) return setAlert('Please enter a valid email address.');
        if (password.length < 6) return setAlert('Password must be at least 6 characters.');
        if (password !== confirmPassword) return setAlert('Password and Confirm Password do not match.');

        btn.disabled = true;
        btn.textContent = 'Creating...';
        try {
            await api().authFetch('/api/admins', {
                method: 'POST',
                body: JSON.stringify({ name, email, password, confirmPassword })
            });
            document.getElementById('new-admin-name').value = '';
            document.getElementById('new-admin-email').value = '';
            document.getElementById('new-admin-password').value = '';
            document.getElementById('new-admin-confirm').value = '';
            notify(`Admin account created for ${email}!`, 'success');
            await loadAdmins();
        } catch (err) {
            setAlert(err.message);
            notify(err.message, 'danger');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Create Admin';
        }
    }

    async function toggleStatus(id, isActive) {
        try {
            await api().authFetch(`/api/admins/${encodeURIComponent(id)}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ isActive })
            });
            notify(`Admin account ${isActive ? 'activated' : 'deactivated'}.`, 'success');
            await loadAdmins();
        } catch (err) {
            notify(err.message, 'danger');
        }
    }

    async function deleteAdmin(id) {
        const target = adminsList.find(a => a.id === id);
        if (!target || !confirm(`Permanently delete admin account "${target.email}"?`)) return;
        try {
            await api().authFetch(`/api/admins/${encodeURIComponent(id)}`, { method: 'DELETE' });
            notify(`Deleted admin "${target.email}".`, 'success');
            await loadAdmins();
        } catch (err) {
            notify(err.message, 'danger');
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-create-admin')?.addEventListener('click', createAdmin);
        window.addEventListener('ezhuminAdminReady', (e) => {
            isSuperAdmin = Boolean(e?.detail?.user?.isSuperAdmin);
            if (isSuperAdmin) loadAdmins();
        });
    });
})();
