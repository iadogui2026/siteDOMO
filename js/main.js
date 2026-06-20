// Mark JS as loaded so CSS scroll-reveal hidden states activate
document.documentElement.classList.add('js-loaded');

(function () {
  'use strict';

  // --- DOM Cache ---
  var nav        = document.getElementById('nav');
  var hamburger  = document.querySelector('.nav__hamburger');
  var mobileMenu = document.getElementById('nav-mobile');
  var navLinks   = document.querySelectorAll('.nav__link');
  var sections   = document.querySelectorAll('section[id]');
  var revealEls  = document.querySelectorAll('.reveal');
  var statValues = document.querySelectorAll('[data-count]');
  var ctaForm    = document.getElementById('cta-form');
  var orbs       = document.querySelectorAll('[data-orb]');

  // -----------------------------------------------
  // Smooth scroll — offset by sticky nav height
  // -----------------------------------------------
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener('click', function (e) {
        var target = document.querySelector(this.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        var offset = nav.offsetHeight + 16;
        var top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: top, behavior: 'smooth' });
        if (mobileMenu.classList.contains('nav__mobile--open')) {
          toggleMobileMenu();
        }
      });
    });
  }

  // -----------------------------------------------
  // Nav: add scrolled class after 20px
  // -----------------------------------------------
  function initNavScroll() {
    window.addEventListener('scroll', function () {
      nav.classList.toggle('nav--scrolled', window.scrollY > 20);
    }, { passive: true });
    // Run once on load in case page is already scrolled
    nav.classList.toggle('nav--scrolled', window.scrollY > 20);
  }

  // -----------------------------------------------
  // Active nav link: highlight when section is in
  // the middle third of the viewport
  // -----------------------------------------------
  function initActiveNav() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.getAttribute('id');
        navLinks.forEach(function (link) {
          link.classList.toggle(
            'nav__link--active',
            link.getAttribute('href') === '#' + id
          );
        });
      });
    }, {
      rootMargin: '-20% 0px -70% 0px',
      threshold: 0
    });
    sections.forEach(function (s) { io.observe(s); });
  }

  // -----------------------------------------------
  // Mobile hamburger menu
  // -----------------------------------------------
  function toggleMobileMenu() {
    var isOpen = mobileMenu.classList.toggle('nav__mobile--open');
    hamburger.setAttribute('aria-expanded', String(isOpen));
    mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    document.body.classList.toggle('no-scroll', isOpen);
    hamburger.classList.toggle('nav__hamburger--open', isOpen);
  }

  function initMobileMenu() {
    hamburger.addEventListener('click', toggleMobileMenu);
    // Close on Escape and return focus to trigger
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('nav__mobile--open')) {
        toggleMobileMenu();
        hamburger.focus();
      }
    });
  }

  // -----------------------------------------------
  // Scroll reveal — fire once, stagger siblings
  // -----------------------------------------------
  function initScrollReveal() {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('revealed');
        io.unobserve(entry.target);
      });
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -40px 0px'
    });

    revealEls.forEach(function (el) {
      // Stagger by sibling index so cards cascade in order
      var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.transitionDelay = (idx * 80) + 'ms';
      io.observe(el);
    });
  }

  // -----------------------------------------------
  // Hero orb parallax (desktop/mouse only)
  // Disable CSS float animation and drive movement
  // via mouse position with lerp for smooth damping
  // -----------------------------------------------
  function initOrbParallax() {
    if (window.matchMedia('(hover: none)').matches) return;

    // Stop CSS keyframe animations so they don't fight JS transforms
    orbs.forEach(function (orb) { orb.style.animation = 'none'; });

    var depths  = [0.018, 0.028, 0.012];
    var rafId   = null;
    var targetX = 0, targetY = 0;
    var curX    = 0, curY    = 0;

    document.addEventListener('mousemove', function (e) {
      // Normalize to -1…+1 from viewport center
      targetX = (e.clientX / window.innerWidth  - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!rafId) rafId = requestAnimationFrame(step);
    });

    function step() {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;

      orbs.forEach(function (orb, i) {
        var d = (depths[i] || 0.01) * 280;
        orb.style.transform = 'translate(' + (curX * d) + 'px,' + (curY * d) + 'px)';
      });

      rafId = null;
      // Keep animating until motion has settled
      if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
        rafId = requestAnimationFrame(step);
      }
    }
  }

  // -----------------------------------------------
  // Stats counter animation — ease-out cubic
  // -----------------------------------------------
  function initCounters() {
    function animate(el) {
      var target   = parseInt(el.dataset.count, 10);
      var duration = 1800;
      var start    = performance.now();

      (function tick(now) {
        var t = Math.min((now - start) / duration, 1);
        // Ease-out cubic: fast start, smooth deceleration
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.floor(eased * target).toLocaleString();
        if (t < 1) requestAnimationFrame(tick);
      })(start);
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.5 });

    statValues.forEach(function (el) { io.observe(el); });
  }

  // -----------------------------------------------
  // CTA email form — client-side validation +
  // simulated async submit with aria-live feedback
  // -----------------------------------------------
  function initForm() {
    if (!ctaForm) return;
    var feedback   = document.getElementById('cta-feedback');
    var emailInput = document.getElementById('cta-email');
    var submitBtn  = ctaForm.querySelector('button[type="submit"]');

    ctaForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = emailInput.value.trim();
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      feedback.className = 'cta-section__feedback';
      feedback.textContent = '';

      if (!valid) {
        feedback.classList.add('cta-section__feedback--error');
        feedback.textContent = 'Please enter a valid email address.';
        emailInput.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';

      setTimeout(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Get early access';
        emailInput.value = '';
        feedback.classList.add('cta-section__feedback--success');
        feedback.textContent = "You’re on the list! Check your inbox shortly.";
      }, 1200);
    });
  }

  // -----------------------------------------------
  // Orchestrate all modules
  // -----------------------------------------------
  function init() {
    initSmoothScroll();
    initNavScroll();
    initActiveNav();
    initMobileMenu();
    initScrollReveal();
    initOrbParallax();
    initCounters();
    initForm();
  }

  // defer guarantees DOM is ready, but guard anyway
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
