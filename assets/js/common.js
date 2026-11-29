/* =========================================================
   common.js — 테마, 내비게이션, 입력 보조, 복사
   ========================================================= */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---------- 테마 ---------- */
  function currentTheme() { return root.dataset.theme === 'dark' ? 'dark' : 'light'; }
  function syncThemeButtons() {
    var dark = currentTheme() === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
      b.textContent = dark ? '☀' : '☾';
      b.setAttribute('aria-label', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
      b.setAttribute('title', dark ? '라이트 모드' : '다크 모드');
      b.setAttribute('aria-pressed', dark ? 'true' : 'false');
    });
  }
  document.querySelectorAll('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('mch-theme', next); } catch (e) { }
      syncThemeButtons();
    });
  });
  syncThemeButtons();

  /* ---------- 모바일 메뉴 ---------- */
  var menuBtn = document.getElementById('menu-btn');
  var nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? '✕' : '☰';
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = '☰';
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = '☰';
        menuBtn.focus();
      }
    });
  }

  /* ---------- 빠른 입력 칩 ---------- */
  document.querySelectorAll('.chip[data-target]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var target = document.querySelector(chip.getAttribute('data-target'));
      if (!target) return;
      target.value = chip.getAttribute('data-value');
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
      var group = chip.parentElement;
      if (group) group.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      chip.setAttribute('aria-pressed', 'true');
    });
  });

  /* ---------- 숫자 입력 휠 스크롤 방지 ---------- */
  document.addEventListener('wheel', function (e) {
    if (document.activeElement && document.activeElement.type === 'number') {
      document.activeElement.blur();
    }
  }, { passive: true });

  /* ---------- 결과 복사 ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = document.querySelector(btn.getAttribute('data-copy'));
      if (!box) return;
      var text = box.innerText.replace(/\n{3,}/g, '\n\n').trim();
      var done = function () {
        var old = btn.textContent;
        btn.textContent = '복사되었습니다';
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () { fallback(text, done); });
      } else {
        fallback(text, done);
      }
    });
  });
  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { }
    document.body.removeChild(ta);
  }

  /* ---------- 연도 ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- 토글형 상세(접근성 보조) ---------- */
  document.querySelectorAll('.faq details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      var s = d.querySelector('summary');
      if (s) s.setAttribute('aria-expanded', d.open ? 'true' : 'false');
    });
  });
})();
