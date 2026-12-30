/**
 * EZHUMIN TECHNOLOGIES — Dynamic Domains Renderer & Detail Router
 * Same-tab routing using ?domain=<slug> with History API (Back/Forward works).
 */

(function () {
    const domains = Array.isArray(window.EZHUMIN_DOMAINS) ? window.EZHUMIN_DOMAINS : [];

    function esc(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getActiveSlug() {
        const params = new URLSearchParams(window.location.search);
        return (params.get('domain') || '').trim().toLowerCase();
    }

    function renderGrid() {
        const grid = document.getElementById('domains-grid');
        if (!grid) return;

        grid.innerHTML = '';
        domains.forEach((domain) => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'dm-card';

            card.innerHTML = `
                <img src="${esc(domain.image)}" alt="${esc(domain.title)}" class="dm-card-bg" loading="lazy">
                <div class="dm-card-overlay"></div>
                <div class="dm-card-inner">
                    <div class="dm-card-top">
                        <span class="dm-num-pill">${esc(domain.num)}</span>
                        <span class="dm-icon-box" aria-hidden="true">${domain.icon}</span>
                    </div>
                    <h2 class="dm-card-title">${esc(domain.title)}</h2>
                    <p class="dm-card-desc">${esc(domain.description)}</p>
                    <div class="dm-tags">
                        ${domain.tags.map(t => `<span class="dm-tag">${esc(t)}</span>`).join('')}
                    </div>
                    <div class="dm-card-cta">
                        <span>Explore Domain</span>
                        <span class="dm-card-arrow" aria-hidden="true">→</span>
                    </div>
                </div>
            `;

            card.addEventListener('click', () => navigateToDomain(domain.slug));
            grid.appendChild(card);
        });
    }

    function renderDetail(domain) {
        document.title = `${domain.title} | EZHUMIN TECHNOLOGIES`;

        document.getElementById('detail-hero-img').src = domain.image;
        document.getElementById('detail-hero-img').alt = domain.title;
        document.getElementById('detail-num').textContent = domain.num;
        document.getElementById('detail-category').textContent = domain.category;
        document.getElementById('detail-icon').innerHTML = domain.icon;
        document.getElementById('detail-title').textContent = domain.title;
        document.getElementById('detail-lead').textContent = domain.description;
        document.getElementById('detail-tags').innerHTML = domain.tags
            .map(t => `<span class="dm-tag">${esc(t)}</span>`).join('');

        document.getElementById('detail-overview').textContent = domain.overview;
        document.getElementById('detail-gallery-img').src = domain.galleryImage || domain.image;
        document.getElementById('detail-gallery-img').alt = `${domain.title} engineering`;

        document.getElementById('detail-technologies').innerHTML = domain.technologies
            .map(item => `<li>${esc(item)}</li>`).join('');
        document.getElementById('detail-applications').innerHTML = domain.applications
            .map(item => `<li>${esc(item)}</li>`).join('');

        document.getElementById('detail-capabilities').innerHTML = domain.capabilities
            .map(c => `
                <div class="cap-card">
                    <h3>${esc(c.title)}</h3>
                    <p>${esc(c.desc)}</p>
                </div>
            `).join('');

        const otherWrap = document.getElementById('detail-other-chips');
        otherWrap.innerHTML = '';
        domains
            .filter(d => d.slug !== domain.slug)
            .forEach(d => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'other-chip';
                btn.textContent = `${d.num} · ${d.shortTitle}`;
                btn.addEventListener('click', () => navigateToDomain(d.slug));
                otherWrap.appendChild(btn);
            });
    }

    function syncView() {
        const listView = document.getElementById('domains-list-view');
        const detailView = document.getElementById('domain-detail-view');
        const slug = getActiveSlug();
        const match = domains.find(d => d.slug === slug);

        if (match) {
            renderDetail(match);
            listView.style.display = 'none';
            detailView.style.display = 'block';
        } else {
            document.title = 'Technology Domains | EZHUMIN TECHNOLOGIES';
            detailView.style.display = 'none';
            listView.style.display = 'block';
        }
        window.ezhuminRefreshScrollAnimations?.();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function navigateToDomain(slug) {
        const url = slug ? `/domains?domain=${encodeURIComponent(slug)}` : '/domains';
        history.pushState({ slug }, '', url);
        syncView();
    }

    document.addEventListener('DOMContentLoaded', () => {
        renderGrid();
        syncView();

        document.getElementById('btn-back-domains')?.addEventListener('click', () => {
            navigateToDomain('');
        });

        window.addEventListener('popstate', syncView);

        // Mobile & Tablet navbar toggle
        const toggle = document.getElementById('domains-mobile-toggle');
        const nav = document.getElementById('primary-navigation');
        if (toggle && nav) {
            const closeNav = () => {
                nav.classList.remove('is-active', 'is-open');
                toggle.classList.remove('is-active');
                toggle.setAttribute('aria-expanded', 'false');
            };

            toggle.addEventListener('click', (e) => {
                e.stopPropagation();
                const open = nav.classList.toggle('is-active');
                nav.classList.toggle('is-open', open);
                toggle.classList.toggle('is-active', open);
                toggle.setAttribute('aria-expanded', String(open));
            });

            nav.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', closeNav);
            });

            document.addEventListener('click', (e) => {
                if (!nav.contains(e.target) && !toggle.contains(e.target)) closeNav();
            });

            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') closeNav();
            });

            window.addEventListener('resize', () => {
                if (window.innerWidth > 1024) closeNav();
            });
        }
    });
})();
