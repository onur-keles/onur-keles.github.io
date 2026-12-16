/* Onur Keleş — site behaviour
   - Hash-based sections (#publications etc.): links are shareable and Back works
   - Light/dark theme toggle (follows the system until the visitor picks one)
   - Mobile menu, BibTeX dialog, figure lightbox, copy-email
*/
(function () {
  'use strict';

  /* Footer year updates itself every January */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------------- Sections / routing ---------------- */
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var ids = pages.map(function (p) { return p.id.replace('page-', ''); });
  var sidebar = document.querySelector('.sidebar');
  var menuToggle = document.getElementById('menuToggle');
  var firstLoad = true;

  function show(id) {
    if (ids.indexOf(id) === -1) id = 'home';
    pages.forEach(function (p) {
      var on = p.id === 'page-' + id;
      p.hidden = !on;
      p.classList.remove('enter');
      if (on && !firstLoad) { void p.offsetWidth; p.classList.add('enter'); }
    });
    links.forEach(function (a) {
      var on = a.getAttribute('data-target') === id;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });

    var titles = {
      home: 'Onur Keleş, Ph.D. — AI Researcher',
      publications: 'Publications — Onur Keleş',
      experience: 'Experience — Onur Keleş',
      education: 'Education — Onur Keleş',
      research: 'Research & Service — Onur Keleş',
      awards: 'Achievements & Awards — Onur Keleş',
      skills: 'Skills — Onur Keleş',
      beyond: 'Beyond Research — Onur Keleş'
    };
    document.title = titles[id] || titles.home;

    if (!firstLoad) {
      window.scrollTo(0, 0);
      var heading = document.querySelector('#page-' + id + ' h1');
      if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
    }
    closeMenu();
    firstLoad = false;
  }

  function current() { return (location.hash || '#home').slice(1); }
  window.addEventListener('hashchange', function () { show(current()); trackView(); });

  /* Google Analytics only counts the first page load by itself. Sections change with #links,
     so each section switch is sent as its own page view, named by the section's tab title. */
  function trackView() {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_title: document.title,
        page_location: location.href
      });
    }
  }
  show(current());

  /* ---------------- Mobile menu ---------------- */
  function closeMenu() {
    if (!sidebar) return;
    sidebar.classList.remove('open');
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open menu');
      menuToggle.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    }
  }
  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      var open = !sidebar.classList.contains('open');
      sidebar.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menuToggle.innerHTML = open
        ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });
  }

  /* ---------------- Theme ---------------- */
  var root = document.documentElement;
  var themeBtn = document.getElementById('themeToggle');

  function setLabel() {
    if (!themeBtn) return;
    themeBtn.setAttribute('aria-label', root.getAttribute('data-theme') === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  setLabel();

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      setLabel();
    });
  }
  // Follow system changes unless the visitor chose a theme explicitly
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  var onSystemChange = function (e) {
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (saved) return;
    root.setAttribute('data-theme', e.matches ? 'dark' : 'light');
    setLabel();
  };
  if (mq.addEventListener) mq.addEventListener('change', onSystemChange);

  /* ---------------- Clipboard helper ---------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  /* ---------------- Copy email ---------------- */
  document.querySelectorAll('.copy-email').forEach(function (btn) {
    var original = btn.innerHTML;
    btn.addEventListener('click', function () {
      copyText(btn.getAttribute('data-email')).then(function () {
        btn.innerHTML = '<i class="fa-solid fa-check"></i><span>Copied</span>';
        setTimeout(function () { btn.innerHTML = original; }, 1800);
      });
    });
  });

  /* ---------------- Dialog helpers ---------------- */
  function wireDialog(d) {
    if (!d) return;
    d.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { d.close(); });
    });
    // Click on the backdrop closes the dialog
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  }

  /* ---------------- BibTeX ---------------- */
  var bibModal = document.getElementById('bibtexModal');
  var bibText = document.getElementById('bibtexText');
  var bibCopy = document.getElementById('copyBibtex');
  var bibCopyLabel = bibCopy ? bibCopy.innerHTML : '';
  wireDialog(bibModal);

  document.querySelectorAll('.bibtex-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      bibText.textContent = btn.getAttribute('data-bibtex');
      bibCopy.innerHTML = bibCopyLabel;
      bibModal.showModal();
    });
  });
  if (bibCopy) {
    bibCopy.addEventListener('click', function () {
      copyText(bibText.textContent).then(function () {
        bibCopy.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
      });
    });
  }

  /* ---------------- Figure lightbox ---------------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  wireDialog(lightbox);
  if (lightboxImg) lightboxImg.addEventListener('click', function () { lightbox.close(); });

  document.querySelectorAll('.pub-fig').forEach(function (fig) {
    fig.addEventListener('click', function () {
      var img = fig.querySelector('img');
      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt;
      lightbox.showModal();
    });
  });
})();
