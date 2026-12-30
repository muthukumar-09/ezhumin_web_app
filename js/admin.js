/**
 * EZHUMIN TECHNOLOGIES — Admin Portal Logic (Node.js + Express + MongoDB)
 *
 * Authentication: JWT stored in sessionStorage (cleared when browser tab closes).
 * API:
 * - POST /api/auth/login
 * - GET  /api/auth/me
 * - GET/POST/PUT/DELETE /api/projects
 * - POST /api/upload (Multer local storage -> /uploads/*)
 */

const TOKEN_KEY = 'ezhumin_admin_jwt';

const DEFAULT_PROJECTS = [
    {
        id: 'slide-video-1',
        title: 'Project Demo Video (WhatsApp Video)',
        description: 'Showcase Video Demonstration (WhatsApp Video 2026-10-06 at 9.53.23 PM).',
        category: 'embedded',
        tag: 'SHOWCASE VIDEO',
        defaultMediaUrl: 'assets/videos/project_demo_1.mp4',
        defaultMediaType: 'video'
    },
    {
        id: 'slide-photo-1',
        title: 'Hybrid Renewable Energy Unit - Day',
        description: 'Outdoor solar & wind installation field demonstration.',
        category: 'iot',
        tag: 'SHOWCASE PHOTO',
        defaultMediaUrl: 'assets/images/hybrid_renewable_day.jpg',
        defaultMediaType: 'image'
    },
    {
        id: 'slide-photo-2',
        title: 'Hybrid Renewable Energy Unit - Night',
        description: 'Illuminated nighttime field telemetry testing.',
        category: 'iot',
        tag: 'SHOWCASE PHOTO',
        defaultMediaUrl: 'assets/images/hybrid_renewable_night.jpg',
        defaultMediaType: 'image'
    },
    {
        id: 'slide-photo-3',
        title: 'Hybrid Renewable Mast Assembly',
        description: 'Structural wind mast assembly and sensor array.',
        category: 'mechanical',
        tag: 'SHOWCASE PHOTO',
        defaultMediaUrl: 'assets/images/hybrid_renewable_mast.jpg',
        defaultMediaType: 'image'
    }
];

let currentUser = null;
let allProjects = [];
let activeFilter = 'all';
let selectedFile = null;
let uploadTargetProjectId = null;
let currentUploadTab = 'file';

// =========================================================================
// AUTH & API HELPERS (shared with js/admin-career.js)
// =========================================================================
function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
}

function setToken(token) {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
}

async function authFetch(url, options = {}) {
    const token = getToken();
    const headers = { ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        if (res.status === 401) {
            setToken('');
            currentUser = null;
            showLoginScreen();
        }
        throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
}

async function uploadFile(file) {
    const fd = new FormData();
    fd.append('file', file);
    const data = await authFetch('/api/upload', { method: 'POST', body: fd });
    return data; // { url, filename, mediaType, size }
}

window.ezhuminAdmin = {
    getToken,
    authFetch,
    uploadFile,
    showToast
};

// =========================================================================
// DOM ELEMENTS
// =========================================================================
let loginScreen, dashboardScreen, loginEmailInput, loginPasswordInput, loginBtn;
let loginAlert, loginAlertMsg, togglePwBtn, userEmailEl, btnLogout;
let projectsGrid, modalOverlay, modalCloseBtn, modalCancelBtn, modalSaveBtn;
let uploadDropzone, fileInput, filePreview, filePreviewName, filePreviewSize, filePreviewRemove;
let progressWrap, progressFill, progressLabel, toastContainer;

function cacheDom() {
    loginScreen = document.getElementById('login-screen');
    dashboardScreen = document.getElementById('dashboard-screen');
    loginEmailInput = document.getElementById('login-email');
    loginPasswordInput = document.getElementById('login-password');
    loginBtn = document.getElementById('btn-login');
    loginAlert = document.getElementById('login-alert');
    loginAlertMsg = document.getElementById('login-alert-msg');
    togglePwBtn = document.getElementById('toggle-pw-btn');
    userEmailEl = document.getElementById('user-email-display');
    btnLogout = document.getElementById('btn-logout');
    projectsGrid = document.getElementById('projects-grid');
    modalOverlay = document.getElementById('modal-add-project');
    modalCloseBtn = document.getElementById('modal-close');
    modalCancelBtn = document.getElementById('modal-cancel');
    modalSaveBtn = document.getElementById('modal-save');
    uploadDropzone = document.getElementById('upload-dropzone');
    fileInput = document.getElementById('file-input-modal');
    filePreview = document.getElementById('file-preview');
    filePreviewName = document.getElementById('file-preview-name');
    filePreviewSize = document.getElementById('file-preview-size');
    filePreviewRemove = document.getElementById('file-preview-remove');
    progressWrap = document.getElementById('progress-wrap');
    progressFill = document.getElementById('progress-fill');
    progressLabel = document.getElementById('progress-label');
    toastContainer = document.getElementById('toast-container');
}

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function parseGoogleDriveUrl(url) {
    if (!url) return '';
    const trimmed = url.trim();
    const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (trimmed.includes('drive.google.com') && match && match[1]) {
        return `https://lh3.googleusercontent.com/d/${match[1]}`;
    }
    return trimmed;
}

// =========================================================================
// AUTH FLOW
// =========================================================================
function showDashboard(user) {
    if (loginScreen) loginScreen.style.display = 'none';
    if (dashboardScreen) dashboardScreen.style.display = 'flex';
    if (userEmailEl) userEmailEl.textContent = user.email;
    const mgmtNav = document.getElementById('nav-admin-management');
    if (mgmtNav) mgmtNav.style.display = user.isSuperAdmin ? 'flex' : 'none';
    loadProjects();
    window.dispatchEvent(new CustomEvent('ezhuminAdminReady', { detail: { user } }));
}

function showLoginScreen() {
    if (dashboardScreen) dashboardScreen.style.display = 'none';
    if (loginScreen) loginScreen.style.display = 'flex';
    if (loginBtn) {
        loginBtn.disabled = false;
        loginBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg> Sign In`;
    }
}

function showLoginAlert(msg) {
    if (loginAlertMsg) loginAlertMsg.textContent = msg;
    if (loginAlert) loginAlert.style.display = 'flex';
}

async function handleLogin() {
    const email = loginEmailInput ? loginEmailInput.value.trim() : '';
    const password = loginPasswordInput ? loginPasswordInput.value : '';
    if (!email || !password) {
        showLoginAlert('Email and password are required.');
        return;
    }

    if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.textContent = 'Signing in...';
    }
    if (loginAlert) loginAlert.style.display = 'none';

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            throw new Error(data.error || 'Invalid credentials.');
        }
        if (!data.user || data.user.role !== 'admin') {
            throw new Error('Access denied. This portal is restricted to Super Admin only.');
        }
        setToken(data.token);
        currentUser = data.user;
        showDashboard(currentUser);
    } catch (err) {
        showLoginAlert(err.message);
        if (loginBtn) {
            loginBtn.disabled = false;
            loginBtn.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/></svg> Sign In`;
        }
    }
}

async function restoreSession() {
    if (!getToken()) {
        showLoginScreen();
        return;
    }
    try {
        const data = await authFetch('/api/auth/me');
        if (!data.user || data.user.role !== 'admin') {
            setToken('');
            showLoginScreen();
            return;
        }
        currentUser = data.user;
        showDashboard(currentUser);
    } catch {
        setToken('');
        showLoginScreen();
    }
}

// =========================================================================
// PROJECTS CRUD
// =========================================================================
async function loadProjects() {
    try {
        const data = await fetch('/api/projects').then(r => r.json());
        const dbProjects = Array.isArray(data.projects) ? data.projects : [];
        const deletedSet = new Set(Array.isArray(data.deletedIds) ? data.deletedIds : []);

        const mergedMap = new Map();
        DEFAULT_PROJECTS.forEach(p => {
            if (!deletedSet.has(p.id)) {
                mergedMap.set(p.id, {
                    ...p,
                    mediaUrl: p.defaultMediaUrl,
                    mediaType: p.defaultMediaType
                });
            }
        });
        dbProjects.forEach(p => {
            mergedMap.set(p.id, { ...(mergedMap.get(p.id) || {}), ...p });
        });

        allProjects = Array.from(mergedMap.values());
        renderProjectsGrid(activeFilter);
    } catch (err) {
        showToast('Failed to load projects: ' + err.message, 'danger');
    }
}

function renderProjectsGrid(filter = 'all') {
    if (!projectsGrid) return;
    const list = filter === 'all' ? allProjects : allProjects.filter(p => p.category === filter);

    if (list.length === 0) {
        projectsGrid.innerHTML = `<div class="admin-empty-box" style="grid-column:1/-1;">No projects found in this category. Click <strong>+ Add New Project Media</strong> to add one.</div>`;
        return;
    }

    projectsGrid.innerHTML = '';
    list.forEach(proj => {
        const card = document.createElement('div');
        card.className = 'project-card admin-proj-card';

        const mediaUrl = parseGoogleDriveUrl(proj.mediaUrl);
        const mediaHtml = proj.mediaType === 'video'
            ? `<video src="${escapeHtml(mediaUrl)}" muted controls playsinline preload="metadata" class="admin-proj-media"></video>`
            : `<img src="${escapeHtml(mediaUrl)}" alt="${escapeHtml(proj.title)}" class="admin-proj-media">`;

        card.innerHTML = `
            <div class="admin-proj-media-wrap">
                <span class="admin-card-badge">${escapeHtml(proj.tag || proj.category || 'PROJECT')}</span>
                ${mediaHtml}
            </div>
            <div class="admin-proj-body">
                <h3>${escapeHtml(proj.title)}</h3>
                <p>${escapeHtml(proj.description || '')}</p>
            </div>
            <div class="admin-card-controls">
                <button type="button" class="admin-btn-action" data-act="edit">Edit / Replace Media</button>
                <button type="button" class="admin-btn-action admin-btn-danger" data-act="delete">Delete</button>
            </div>
        `;

        card.querySelector('[data-act="edit"]').addEventListener('click', () => openUploadModal(proj, false));
        card.querySelector('[data-act="delete"]').addEventListener('click', () => deleteProject(proj));
        projectsGrid.appendChild(card);
    });
}

function setupModalTabs() {
    const tabFile = document.getElementById('tab-btn-file');
    const tabUrl = document.getElementById('tab-btn-url');
    const contentFile = document.getElementById('tab-content-file');
    const contentUrl = document.getElementById('tab-content-url');

    if (!tabFile || !tabUrl) return;
    tabFile.addEventListener('click', () => {
        currentUploadTab = 'file';
        tabFile.style.background = '#0096FF';
        tabFile.style.color = '#000';
        tabUrl.style.background = 'var(--color-bg-base)';
        tabUrl.style.color = 'var(--color-text-muted)';
        if (contentFile) contentFile.style.display = 'block';
        if (contentUrl) contentUrl.style.display = 'none';
    });
    tabUrl.addEventListener('click', () => {
        currentUploadTab = 'url';
        tabUrl.style.background = '#0096FF';
        tabUrl.style.color = '#000';
        tabFile.style.background = 'var(--color-bg-base)';
        tabFile.style.color = 'var(--color-text-muted)';
        if (contentUrl) contentUrl.style.display = 'block';
        if (contentFile) contentFile.style.display = 'none';
    });
}

function openUploadModal(project = null, isNew = false) {
    selectedFile = null;
    uploadTargetProjectId = isNew || !project ? `proj-${Date.now()}` : project.id;

    document.getElementById('modal-proj-title').value = project?.title || '';
    document.getElementById('modal-proj-subtitle').value = project?.description || '';
    document.getElementById('modal-proj-category').value = project?.category || 'embedded';
    document.getElementById('url-input-modal').value = project?.mediaUrl || '';
    document.getElementById('url-type-modal').value = project?.mediaType || 'image';

    if (fileInput) fileInput.value = '';
    if (filePreview) filePreview.style.display = 'none';
    if (progressWrap) progressWrap.style.display = 'none';
    if (modalSaveBtn) {
        modalSaveBtn.disabled = false;
        modalSaveBtn.textContent = 'Confirm Upload & Publish';
    }
    if (modalOverlay) modalOverlay.classList.add('open');
}

function closeUploadModal() {
    if (modalOverlay) modalOverlay.classList.remove('open');
    selectedFile = null;
}

function handleFileSelected(file) {
    selectedFile = file;
    if (filePreviewName) filePreviewName.textContent = file.name;
    if (filePreviewSize) filePreviewSize.textContent = `${(file.size / 1024 / 1024).toFixed(2)} MB`;
    if (filePreview) filePreview.style.display = 'flex';
}

async function saveProjectMedia() {
    const title = document.getElementById('modal-proj-title').value.trim();
    const description = document.getElementById('modal-proj-subtitle').value.trim();
    const category = document.getElementById('modal-proj-category').value;
    const rawUrl = document.getElementById('url-input-modal').value.trim();
    const urlType = document.getElementById('url-type-modal').value;

    if (!title) return showToast('Please enter a project title.', 'danger');

    if (modalSaveBtn) {
        modalSaveBtn.disabled = true;
        modalSaveBtn.textContent = 'Publishing...';
    }

    try {
        let mediaUrl = parseGoogleDriveUrl(rawUrl);
        let mediaType = urlType || 'image';

        if (selectedFile && currentUploadTab === 'file') {
            if (progressWrap) progressWrap.style.display = 'block';
            if (progressFill) progressFill.style.width = '50%';
            if (progressLabel) progressLabel.textContent = 'Uploading to server...';

            const uploaded = await uploadFile(selectedFile);
            mediaUrl = uploaded.url;
            mediaType = uploaded.mediaType;

            if (progressFill) progressFill.style.width = '100%';
        }

        const tagMap = {
            embedded: 'EMBEDDED SYSTEMS',
            iot: 'IOT',
            robotics: 'ROBOTICS',
            drone: 'DRONE TECHNOLOGY',
            mechanical: 'MECHANICAL DESIGN',
            software: 'SOFTWARE & AI'
        };

        await authFetch('/api/projects', {
            method: 'POST',
            body: JSON.stringify({
                id: uploadTargetProjectId,
                title,
                description,
                category,
                tag: tagMap[category] || category.toUpperCase(),
                mediaUrl,
                mediaType
            })
        });

        showToast(`Published "${title}" successfully!`, 'success');
        closeUploadModal();
        await loadProjects();
    } catch (err) {
        showToast('Save error: ' + err.message, 'danger');
    } finally {
        if (progressWrap) progressWrap.style.display = 'none';
        if (modalSaveBtn) {
            modalSaveBtn.disabled = false;
            modalSaveBtn.textContent = 'Confirm Upload & Publish';
        }
    }
}

async function deleteProject(proj) {
    if (!confirm(`Delete "${proj.title}"? This will remove it from the website.`)) return;
    try {
        await authFetch(`/api/projects/${encodeURIComponent(proj.id)}`, { method: 'DELETE' });
        showToast(`Deleted "${proj.title}".`, 'success');
        await loadProjects();
    } catch (err) {
        showToast('Delete failed: ' + err.message, 'danger');
    }
}

// =========================================================================
// TOAST SYSTEM
// =========================================================================
function showToast(message, type = 'info') {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-msg">${escapeHtml(message)}</span>
        <button type="button" class="toast-close" onclick="this.closest('.toast').remove()">×</button>
    `;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.25s ease';
        setTimeout(() => toast.remove(), 250);
    }, 4500);
}
window.showToast = showToast;

// =========================================================================
// INIT
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
    cacheDom();
    setupModalTabs();

    if (loginBtn) loginBtn.addEventListener('click', handleLogin);
    if (loginPasswordInput) {
        loginPasswordInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') handleLogin();
        });
    }
    if (loginEmailInput) {
        loginEmailInput.addEventListener('input', () => {
            if (loginAlert) loginAlert.style.display = 'none';
        });
    }
    if (togglePwBtn && loginPasswordInput) {
        togglePwBtn.addEventListener('click', () => {
            loginPasswordInput.type = loginPasswordInput.type === 'password' ? 'text' : 'password';
        });
    }
    if (btnLogout) {
        btnLogout.addEventListener('click', () => {
            if (confirm('Sign out from Super Admin?')) {
                setToken('');
                currentUser = null;
                showLoginScreen();
            }
        });
    }

    document.getElementById('btn-add-new-project')?.addEventListener('click', () => openUploadModal(null, true));

    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeFilter = tab.dataset.filter || 'all';
            renderProjectsGrid(activeFilter);
        });
    });

    if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeUploadModal);
    if (modalCancelBtn) modalCancelBtn.addEventListener('click', closeUploadModal);
    if (modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) closeUploadModal();
        });
    }
    if (modalSaveBtn) modalSaveBtn.addEventListener('click', saveProjectMedia);

    if (uploadDropzone && fileInput) {
        uploadDropzone.addEventListener('click', (e) => {
            if (e.target.closest('#file-input-modal')) return;
            fileInput.click();
        });
        fileInput.addEventListener('change', () => {
            if (fileInput.files.length > 0) handleFileSelected(fileInput.files[0]);
        });
    }
    if (filePreviewRemove) {
        filePreviewRemove.addEventListener('click', () => {
            selectedFile = null;
            if (fileInput) fileInput.value = '';
            if (filePreview) filePreview.style.display = 'none';
        });
    }

    restoreSession();
});
