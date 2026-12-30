/**
 * EZHUMIN TECHNOLOGIES — Floating Groq AI Assistant Widget
 * - Available on index.html, domains.html, and career.html
 * - Strictly answers company-related questions only
 * - 3 free questions for guests, then Sign In required (Google / Email)
 * - Enforces server-side per-user rate limits (20/hr, 50/day)
 */

(function () {
    const GUEST_KEY = 'ezhumin_chat_guest_id';
    const CANDIDATE_TOKEN_KEY = 'ezhumin_candidate_jwt';

    function getGuestId() {
        let id = localStorage.getItem(GUEST_KEY);
        if (!id) {
            id = 'g_' + Math.random().toString(36).slice(2) + '_' + Date.now().toString(36);
            localStorage.setItem(GUEST_KEY, id);
        }
        return id;
    }

    function getAuthToken() {
        return localStorage.getItem(CANDIDATE_TOKEN_KEY) || '';
    }

    const history = [];
    let isBusy = false;

    function createWidget() {
        if (document.getElementById('ez-chat-launcher')) return;

        const launcher = document.createElement('button');
        launcher.id = 'ez-chat-launcher';
        launcher.type = 'button';
        launcher.className = 'ez-chat-launcher';
        launcher.setAttribute('aria-label', 'Open Ezhumin AI Assistant');
        launcher.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;

        const win = document.createElement('div');
        win.id = 'ez-chat-window';
        win.className = 'ez-chat-window';
        win.setAttribute('role', 'dialog');
        win.setAttribute('aria-label', 'Ezhumin AI Assistant');
        win.innerHTML = `
            <div class="ez-chat-header">
                <div class="ez-chat-header-left">
                    <img src="assets/logo.webp?v=3" alt="Ezhumin" width="36" height="18" class="ez-chat-logo" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='assets/logo.png?v=3';">
                    <div>
                        <strong>Ezhumin AI Assistant</strong>
                        <span class="ez-chat-status">Company info • Domains • Careers</span>
                    </div>
                </div>
                <button type="button" class="ez-chat-close" id="ez-chat-close" aria-label="Close chat">×</button>
            </div>
            <div class="ez-chat-messages" id="ez-chat-messages">
                <div class="ez-msg ez-msg-bot">Hey there! 👋 Welcome to Ezhumin Technologies! I'm happy to help with our services, 7 tech domains, internships, jobs, webinars, or contact details. What would you like to know? 😊</div>
            </div>
            <div class="ez-chat-gate" id="ez-chat-gate" style="display:none;">
                <p>You've used your 3 free questions! 😊 Sign in with Google or Email to keep chatting with us.</p>
                <button type="button" id="ez-gate-signin-btn" class="ez-gate-btn">Sign In / Sign Up</button>
            </div>
            <div class="ez-suggestions" id="ez-suggestions">
                <button type="button" class="ez-chip" data-q="What technology domains do you offer?">🤖 Domains</button>
                <button type="button" class="ez-chip" data-q="What internships, jobs, or webinars are currently open?">🚀 Careers</button>
                <button type="button" class="ez-chip" data-q="What is your phone number, email, and HQ address?">📞 Contact</button>
            </div>
            <div class="ez-chat-footer">
                <div class="ez-chat-quota">
                    <span id="ez-quota-text">3 free guest questions</span>
                    <span id="ez-auth-badge"></span>
                </div>
                <form class="ez-chat-form" id="ez-chat-form">
                    <input type="text" id="ez-chat-input" class="ez-chat-input" maxlength="800" placeholder="Ask about Ezhumin Technologies..." autocomplete="off">
                    <button type="submit" id="ez-chat-send" class="ez-chat-send" aria-label="Send message">
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    </button>
                </form>
            </div>
        `;

        document.body.appendChild(launcher);
        document.body.appendChild(win);

        const messagesEl = document.getElementById('ez-chat-messages');
        const form = document.getElementById('ez-chat-form');
        const input = document.getElementById('ez-chat-input');
        const sendBtn = document.getElementById('ez-chat-send');
        const gateEl = document.getElementById('ez-chat-gate');
        const quotaText = document.getElementById('ez-quota-text');
        const authBadge = document.getElementById('ez-auth-badge');
        const suggestions = document.getElementById('ez-suggestions');

        function cleanDisplayText(text) {
            return String(text || '')
                .replace(/\*\*(.*?)\*\*/g, '$1')
                .replace(/__(.*?)__/g, '$1')
                .replace(/`([^`]+)`/g, '$1')
                .replace(/\*\*/g, '')
                .trim();
        }

        function addMessage(text, role, extraClass = '') {
            const div = document.createElement('div');
            div.className = `ez-msg ez-msg-${role} ${extraClass}`.trim();
            div.textContent = role === 'bot' ? cleanDisplayText(text) : text;
            messagesEl.appendChild(div);
            messagesEl.scrollTop = messagesEl.scrollHeight;
            return div;
        }

        function updateQuotaUI(usage, requiresAuth) {
            if (!usage) return;
            if (usage.isGuest) {
                const left = Math.max(0, (usage.guestLimit || 3) - (usage.guestUsed || 0));
                quotaText.textContent = left > 0
                    ? `${left} of ${usage.guestLimit || 3} free questions left`
                    : 'Sign in required to continue';
                authBadge.textContent = 'Guest';
                gateEl.style.display = requiresAuth ? 'block' : 'none';
                input.disabled = Boolean(requiresAuth);
                sendBtn.disabled = Boolean(requiresAuth) || isBusy;
            } else {
                const hrLeft = Math.max(0, (usage.hourLimit || 20) - (usage.hourUsed || 0));
                quotaText.textContent = `${hrLeft}/${usage.hourLimit || 20} msgs left this hour`;
                authBadge.textContent = 'Signed In';
                gateEl.style.display = 'none';
                input.disabled = false;
                sendBtn.disabled = isBusy;
            }
        }

        async function refreshStatus() {
            try {
                const headers = { 'X-Guest-Id': getGuestId() };
                const token = getAuthToken();
                if (token) headers.Authorization = `Bearer ${token}`;
                const res = await fetch('/api/chat/status', { headers });
                if (res.ok) {
                    const data = await res.json();
                    updateQuotaUI(data, data.requiresAuth);
                }
            } catch { }
        }

        async function sendMessage(text) {
            const clean = String(text || '').trim();
            if (!clean || isBusy) return;

            isBusy = true;
            sendBtn.disabled = true;
            suggestions.style.display = 'none';
            addMessage(clean, 'user');
            input.value = '';

            const typing = addMessage('Thinking...', 'bot');

            try {
                const headers = {
                    'Content-Type': 'application/json',
                    'X-Guest-Id': getGuestId()
                };
                const token = getAuthToken();
                if (token) headers.Authorization = `Bearer ${token}`;

                const res = await fetch('/api/chat', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({
                        message: clean,
                        page: window.location.pathname,
                        guestId: getGuestId(),
                        history: history.slice(-6)
                    })
                });

                const data = await res.json().catch(() => ({}));
                typing.remove();

                if (res.status === 401 && data.code === 'AUTH_REQUIRED') {
                    addMessage(data.error || 'Please sign in to continue chatting.', 'bot', 'ez-msg-refused');
                    updateQuotaUI(data.usage, true);
                    return;
                }
                if (!res.ok) {
                    addMessage(data.error || 'Could not reach assistant. Please try again.', 'bot', 'ez-msg-refused');
                    return;
                }

                addMessage(data.answer, 'bot', data.refused ? 'ez-msg-refused' : '');
                history.push({ role: 'user', content: clean });
                history.push({ role: 'assistant', content: data.answer });
                updateQuotaUI(data.usage, data.requiresAuth);
            } catch {
                typing.remove();
                addMessage('Network error. Please try again.', 'bot', 'ez-msg-refused');
            } finally {
                isBusy = false;
                if (!input.disabled) sendBtn.disabled = false;
                input.focus();
            }
        }

        launcher.addEventListener('click', () => {
            const open = win.classList.toggle('open');
            if (open) {
                refreshStatus();
                setTimeout(() => input.focus(), 100);
            }
        });
        document.getElementById('ez-chat-close').addEventListener('click', () => win.classList.remove('open'));
        document.getElementById('ez-gate-signin-btn').addEventListener('click', () => {
            if (window.ezhuminCareerAuth && typeof window.ezhuminCareerAuth.openAuthModal === 'function') {
                win.classList.remove('open');
                window.ezhuminCareerAuth.openAuthModal('login', () => {
                    win.classList.add('open');
                    refreshStatus();
                });
            } else {
                window.location.href = '/career?auth=login';
            }
        });

        suggestions.querySelectorAll('.ez-chip').forEach(chip => {
            chip.addEventListener('click', () => sendMessage(chip.dataset.q));
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            sendMessage(input.value);
        });

        window.addEventListener('ezhuminCareerAuthChanged', refreshStatus);
        const scheduleStatus = () => {
            if ('requestIdleCallback' in window) {
                requestIdleCallback(refreshStatus, { timeout: 3000 });
            } else {
                setTimeout(refreshStatus, 1800);
            }
        };
        if (document.readyState === 'complete') {
            scheduleStatus();
        } else {
            window.addEventListener('load', scheduleStatus, { once: true });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', createWidget);
    } else {
        createWidget();
    }
})();
