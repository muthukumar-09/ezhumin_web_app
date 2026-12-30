/**
 * EZHUMIN TECHNOLOGIES — Career Candidate Auth
 * Supports:
 * - Continue with Google (Google Identity Services)
 * - Email / Password Sign Up & Log In
 * - Forgot Password (6-digit OTP via Gmail SMTP)
 */

(function () {
    const TOKEN_KEY = 'ezhumin_candidate_jwt';
    let currentUser = null;
    let googleClientId = '';
    let pendingAction = null;
    let authMode = 'login'; // 'login' | 'signup' | 'forgot'
    let forgotStep = 'send'; // 'send' | 'reset'
    let gisInitialized = false;

    function getToken() {
        return localStorage.getItem(TOKEN_KEY) || '';
    }

    function setToken(token) {
        if (token) localStorage.setItem(TOKEN_KEY, token);
        else localStorage.removeItem(TOKEN_KEY);
    }

    function isLoggedIn() {
        return Boolean(currentUser && getToken());
    }

    function clearMessages() {
        const err = document.getElementById('auth-modal-alert');
        const ok = document.getElementById('auth-modal-success');
        if (err) err.style.display = 'none';
        if (ok) ok.style.display = 'none';
    }

    function showAuthError(msg) {
        clearMessages();
        const el = document.getElementById('auth-modal-alert');
        if (!el) return;
        el.textContent = msg;
        el.style.display = 'block';
    }

    function showAuthSuccess(msg) {
        clearMessages();
        const el = document.getElementById('auth-modal-success');
        if (!el) return;
        el.textContent = msg;
        el.style.display = 'block';
    }

    function updateNavbarAndModal() {
        const guestWrap = document.getElementById('career-auth-guest');
        const userWrap = document.getElementById('career-auth-user');
        const userName = document.getElementById('career-user-name');
        const userAvatar = document.getElementById('career-user-avatar');
        const authGate = document.getElementById('modal-auth-gate');
        const formEl = document.getElementById('career-apply-form');
        const applyName = document.getElementById('apply-name');
        const applyEmail = document.getElementById('apply-email');

        if (isLoggedIn()) {
            if (guestWrap) guestWrap.style.display = 'none';
            if (userWrap) userWrap.style.display = 'inline-flex';
            if (userName) userName.textContent = currentUser.name || currentUser.email.split('@')[0];
            if (userAvatar) {
                if (currentUser.avatar) {
                    userAvatar.src = currentUser.avatar;
                    userAvatar.style.display = 'block';
                } else {
                    userAvatar.style.display = 'none';
                }
            }
            if (authGate) authGate.style.display = 'none';
            if (formEl) formEl.style.display = 'block';
            if (applyName && !applyName.value) applyName.value = currentUser.name || '';
            if (applyEmail && !applyEmail.value) applyEmail.value = currentUser.email || '';
        } else {
            if (guestWrap) guestWrap.style.display = 'inline-flex';
            if (userWrap) userWrap.style.display = 'none';
            if (authGate) authGate.style.display = 'block';
            if (formEl) formEl.style.display = 'none';
        }
    }

    function switchAuthTab(mode) {
        authMode = mode;
        clearMessages();

        const loginTab = document.getElementById('auth-tab-login');
        const signupTab = document.getElementById('auth-tab-signup');
        const tabsWrap = document.querySelector('.auth-mode-tabs');
        const authForm = document.getElementById('career-auth-form');
        const forgotForm = document.getElementById('career-forgot-form');
        const nameGroup = document.getElementById('auth-name-group');
        const forgotRow = document.getElementById('auth-forgot-row');
        const submitBtn = document.getElementById('auth-submit-btn');
        const title = document.getElementById('auth-modal-title');

        if (mode === 'forgot') {
            forgotStep = 'send';
            if (tabsWrap) tabsWrap.style.display = 'none';
            if (authForm) authForm.style.display = 'none';
            if (forgotForm) forgotForm.style.display = 'block';
            if (document.getElementById('forgot-step-reset')) document.getElementById('forgot-step-reset').style.display = 'none';
            if (document.getElementById('forgot-submit-btn')) document.getElementById('forgot-submit-btn').textContent = 'Send Reset Code';
            const loginEmail = document.getElementById('auth-email')?.value.trim();
            if (loginEmail && document.getElementById('forgot-email')) document.getElementById('forgot-email').value = loginEmail;
            if (title) title.textContent = 'Reset Password';
            return;
        }

        if (tabsWrap) tabsWrap.style.display = 'grid';
        if (authForm) authForm.style.display = 'block';
        if (forgotForm) forgotForm.style.display = 'none';
        if (loginTab) loginTab.classList.toggle('active', mode === 'login');
        if (signupTab) signupTab.classList.toggle('active', mode === 'signup');
        if (nameGroup) nameGroup.style.display = mode === 'signup' ? 'flex' : 'none';
        if (forgotRow) forgotRow.style.display = mode === 'login' ? 'block' : 'none';
        if (submitBtn) submitBtn.textContent = mode === 'signup' ? 'Create Account' : 'Log In';
        if (title) title.textContent = mode === 'signup' ? 'Create Candidate Account' : 'Log In to Apply';
    }

    function openAuthModal(mode = 'login', onSuccess = null) {
        if (typeof onSuccess === 'function') pendingAction = onSuccess;
        switchAuthTab(mode);
        const modal = document.getElementById('career-auth-modal');
        if (modal) {
            modal.classList.add('open');
            modal.setAttribute('aria-hidden', 'false');
        }
        renderGoogleButton();
    }

    function closeAuthModal() {
        const modal = document.getElementById('career-auth-modal');
        if (modal) {
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');
        }
    }

    function handleAuthSuccess(data) {
        setToken(data.token);
        currentUser = data.user;
        updateNavbarAndModal();
        closeAuthModal();
        if (typeof pendingAction === 'function') {
            const fn = pendingAction;
            pendingAction = null;
            fn();
        }
        window.dispatchEvent(new CustomEvent('ezhuminCareerAuthChanged', { detail: { user: currentUser } }));
    }

    async function handleEmailSubmit(e) {
        e.preventDefault();
        clearMessages();

        const name = document.getElementById('auth-name')?.value.trim() || '';
        const email = document.getElementById('auth-email')?.value.trim() || '';
        const password = document.getElementById('auth-password')?.value || '';
        const submitBtn = document.getElementById('auth-submit-btn');

        if (authMode === 'signup' && name.length < 2) return showAuthError('Please enter your full name.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showAuthError('Please enter a valid email address.');
        if (password.length < 6) return showAuthError('Password must be at least 6 characters.');

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = authMode === 'signup' ? 'Creating account...' : 'Logging in...';
        }

        try {
            const endpoint = authMode === 'signup' ? '/api/auth/register' : '/api/auth/login';
            const payload = authMode === 'signup' ? { name, email, password } : { email, password };
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Authentication failed.');
            handleAuthSuccess(data);
        } catch (err) {
            showAuthError(err.message);
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = authMode === 'signup' ? 'Create Account' : 'Log In';
            }
        }
    }

    async function handleForgotSubmit(e) {
        e.preventDefault();
        clearMessages();

        const email = document.getElementById('forgot-email')?.value.trim() || '';
        const code = document.getElementById('forgot-code')?.value.trim() || '';
        const newPassword = document.getElementById('forgot-new-password')?.value || '';
        const btn = document.getElementById('forgot-submit-btn');

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return showAuthError('Please enter a valid registered email address.');
        }

        btn.disabled = true;
        try {
            if (forgotStep === 'send') {
                btn.textContent = 'Sending code...';
                const res = await fetch('/api/auth/forgot-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || 'Could not send reset code.');
                forgotStep = 'reset';
                document.getElementById('forgot-step-reset').style.display = 'block';
                btn.textContent = 'Update Password';
                showAuthSuccess(data.message || 'Check your email for the 6-digit reset code.');
            } else {
                if (!/^\d{6}$/.test(code)) return showAuthError('Please enter the 6-digit code sent to your email.');
                if (newPassword.length < 6) return showAuthError('New password must be at least 6 characters.');
                btn.textContent = 'Updating...';
                const res = await fetch('/api/auth/reset-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, code, newPassword })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.error || 'Reset failed.');
                switchAuthTab('login');
                document.getElementById('auth-email').value = email;
                document.getElementById('auth-password').value = '';
                showAuthSuccess(data.message || 'Password updated! Please log in.');
            }
        } catch (err) {
            showAuthError(err.message);
        } finally {
            btn.disabled = false;
            if (forgotStep === 'send') btn.textContent = 'Send Reset Code';
            else if (authMode === 'forgot') btn.textContent = 'Update Password';
        }
    }

    async function handleGoogleCredential(response) {
        clearMessages();
        if (!response || !response.credential) {
            return showAuthError('Google sign-in did not return a credential.');
        }
        try {
            const res = await fetch('/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ credential: response.credential })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Google verification failed.');
            handleAuthSuccess(data);
        } catch (err) {
            showAuthError(err.message);
        }
    }

    function renderGoogleButton() {
        const container = document.getElementById('google-signin-btn');
        const fallbackBtn = document.getElementById('google-fallback-btn');
        if (!container) return;

        if (!googleClientId || !window.google || !window.google.accounts || !window.google.accounts.id) {
            if (fallbackBtn) fallbackBtn.style.display = 'inline-flex';
            if (googleClientId) setTimeout(renderGoogleButton, 450);
            return;
        }

        if (!gisInitialized) {
            window.google.accounts.id.initialize({
                client_id: googleClientId,
                callback: handleGoogleCredential,
                ux_mode: 'popup'
            });
            gisInitialized = true;
        }

        container.innerHTML = '';
        window.google.accounts.id.renderButton(container, {
            theme: 'outline',
            size: 'large',
            shape: 'pill',
            width: 360,
            text: 'continue_with'
        });

        if (fallbackBtn) fallbackBtn.style.display = 'none';
    }

    function logout() {
        setToken('');
        currentUser = null;
        if (window.google && window.google.accounts && window.google.accounts.id) {
            try { window.google.accounts.id.disableAutoSelect(); } catch { }
        }
        updateNavbarAndModal();
        window.dispatchEvent(new CustomEvent('ezhuminCareerAuthChanged', { detail: { user: null } }));
    }

    async function init() {
        try {
            const cfg = await fetch('/api/auth/config').then(r => r.json());
            googleClientId = cfg.googleClientId || '';
        } catch { }

        if (getToken()) {
            try {
                const res = await fetch('/api/auth/me', {
                    headers: { Authorization: `Bearer ${getToken()}` }
                });
                const data = await res.json().catch(() => ({}));
                if (res.ok && data.user) currentUser = data.user;
                else setToken('');
            } catch { }
        }

        updateNavbarAndModal();
        renderGoogleButton();
    }

    window.ezhuminCareerAuth = {
        getToken,
        getUser: () => currentUser,
        isLoggedIn,
        openAuthModal,
        closeAuthModal,
        logout,
        syncUI: updateNavbarAndModal
    };

    document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-nav-login')?.addEventListener('click', () => openAuthModal('login'));
        document.getElementById('btn-nav-signup')?.addEventListener('click', () => openAuthModal('signup'));
        document.getElementById('btn-nav-logout')?.addEventListener('click', logout);
        document.getElementById('btn-gate-login')?.addEventListener('click', () => openAuthModal('login'));
        document.getElementById('btn-gate-signup')?.addEventListener('click', () => openAuthModal('signup'));
        document.getElementById('auth-modal-close')?.addEventListener('click', closeAuthModal);
        document.getElementById('auth-tab-login')?.addEventListener('click', () => switchAuthTab('login'));
        document.getElementById('auth-tab-signup')?.addEventListener('click', () => switchAuthTab('signup'));
        document.getElementById('btn-show-forgot')?.addEventListener('click', () => switchAuthTab('forgot'));
        document.getElementById('btn-back-to-login')?.addEventListener('click', () => switchAuthTab('login'));
        document.getElementById('career-auth-form')?.addEventListener('submit', handleEmailSubmit);
        document.getElementById('career-forgot-form')?.addEventListener('submit', handleForgotSubmit);
        document.getElementById('google-fallback-btn')?.addEventListener('click', () => {
            if (window.google && window.google.accounts && window.google.accounts.id && googleClientId) {
                renderGoogleButton();
                window.google.accounts.id.prompt();
            } else {
                showAuthError('Google Sign-In is still loading. Please wait a second or use Email Log In.');
            }
        });
        document.getElementById('career-auth-modal')?.addEventListener('click', (e) => {
            if (e.target.id === 'career-auth-modal') closeAuthModal();
        });

        init();

        const params = new URLSearchParams(window.location.search);
        if (params.get('auth') === 'login' && !isLoggedIn()) {
            setTimeout(() => openAuthModal('login'), 300);
        }
    });
})();
