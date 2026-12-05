// ProcIndex — Interactions

document.documentElement.classList.add('js');

// The shared header loads this file, and some pages load it too; run once.
if (!window.__procindexUi) {
window.__procindexUi = true;
document.addEventListener('DOMContentLoaded', () => {
    initNav();
    initScrollAnimations();
    initMobileMenu();
    initSmoothScroll();
    initCounters();
});
}

function initNav() {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    window.addEventListener('scroll', () => {
        nav.classList.toggle('scrolled', window.pageYOffset > 20);
    }, { passive: true });
}

// Progressive enhancement: content stays visible without JS.
// With .js + motion allowed, elements start unset and receive .is-visible on scroll.
function initScrollAnimations() {
    const nodes = document.querySelectorAll('[data-animate]');
    if (!nodes.length) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        nodes.forEach((el) => el.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.1 });

    nodes.forEach(el => observer.observe(el));
}

function initMobileMenu() {
    const toggle = document.querySelector('.mobile-toggle');
    const links = document.querySelector('.nav-links');
    if (!toggle || !links) return;

    if (!links.id) links.id = 'nav-links';
    if (!toggle.getAttribute('aria-controls')) {
        toggle.setAttribute('aria-controls', links.id);
    }
    if (!toggle.hasAttribute('aria-expanded')) {
        toggle.setAttribute('aria-expanded', 'false');
    }

    let lastFocus = null;

    function isOpen() {
        return toggle.getAttribute('aria-expanded') === 'true';
    }

    function setOpen(open) {
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.classList.toggle('active', open);
        links.classList.toggle('active', open);
        document.body.classList.toggle('nav-open', open);

        if (open) {
            lastFocus = document.activeElement;
            const firstLink = links.querySelector('a');
            if (firstLink) firstLink.focus({ preventScroll: true });
        } else if (lastFocus && typeof lastFocus.focus === 'function') {
            lastFocus.focus({ preventScroll: true });
            lastFocus = null;
        }
    }

    function closeMenu() {
        if (isOpen()) setOpen(false);
    }

    toggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(!isOpen());
    });

    links.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => {
            closeMenu();
        });
    });

    document.addEventListener('click', (e) => {
        if (!isOpen()) return;
        if (!toggle.contains(e.target) && !links.contains(e.target)) {
            closeMenu();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Esc') {
            if (isOpen()) {
                e.preventDefault();
                closeMenu();
                toggle.focus({ preventScroll: true });
            }
        }
    });
}

function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const id = this.getAttribute('href');
            if (!id || id === '#') return;

            let el = null;
            try {
                el = document.querySelector(id);
            } catch {
                return;
            }
            if (!el) return;

            e.preventDefault();
            const top = el.getBoundingClientRect().top + window.pageYOffset - 80;
            const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
        });
    });
}

function initCounters() {
    const els = document.querySelectorAll('[data-count-to]');
    if (!els.length) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        els.forEach((el) => {
            const target = parseFloat(el.dataset.countTo);
            const suffix = el.dataset.suffix || '';
            const prefix = el.dataset.prefix || '';
            const isDecimal = target % 1 !== 0;
            el.textContent = prefix + (isDecimal ? target.toFixed(1) : Math.round(target)) + suffix;
        });
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.3 });

    els.forEach(el => observer.observe(el));
}

function animateCounter(el) {
    const target = parseFloat(el.dataset.countTo);
    if (Number.isNaN(target)) return;
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const duration = 1450;
    const start = performance.now();
    const isDecimal = target % 1 !== 0;

    function update(now) {
        const t = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = target * eased;

        el.textContent = prefix + (isDecimal ? val.toFixed(1) : Math.round(val)) + suffix;

        if (t < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
}
