/* boom.js: tabs, dashboard animation, and hover-to-highlight for boom.html */
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));
  var dash = document.getElementById('dash');
  var waffle = document.getElementById('waffle');

  /* ---- Waffle: 100 squares, about 63 filled (14.83M accounts, "over 6 in 10") ---- */
  var FILLED = 63;
  for (var i = 0; i < 100; i++) {
    var sq = document.createElement('i');
    if (i < FILLED) {
      sq.className = 'f';
      sq.style.transitionDelay = (i * 9) + 'ms';   // fills in one square at a time
    }
    waffle.appendChild(sq);
  }

  /* ---- Play the dashboard animation (bars grow, share bar widens, waffle fills) ---- */
  function playDash() {
    dash.classList.remove('go');
    void dash.offsetWidth;                          // restart the transitions
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { dash.classList.add('go'); });
    });
  }

  /* ---- Hover (or keyboard focus) on a graph part -> matching text turns yellow ----
     A graph part has data-hl="key"; the copy has <span class="hl" data-hl="key">. */
  function setLit(key, on) {
    var spans = document.querySelectorAll('.hl[data-hl="' + key + '"]');
    for (var k = 0; k < spans.length; k++) spans[k].classList.toggle('lit', on);
  }
  Array.prototype.forEach.call(dash.querySelectorAll('[data-hl]'), function (el) {
    var key = el.getAttribute('data-hl');
    el.addEventListener('pointerenter', function () { setLit(key, true); });
    el.addEventListener('pointerleave', function () { setLit(key, false); });
    el.addEventListener('focus', function () { setLit(key, true); });
    el.addEventListener('blur', function () { setLit(key, false); });
  });

  /* ---- Tabs ---- */
  function select(name, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach(function (p) {
      p.hidden = p.getAttribute('data-panel') !== name;
    });
    if (name === 'good') playDash();
  }

  tabs.forEach(function (t, idx) {
    t.addEventListener('click', function () { select(t.getAttribute('data-tab')); });
    t.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
      if (e.key === 'ArrowLeft')  next = tabs[(idx - 1 + tabs.length) % tabs.length];
      if (next) { e.preventDefault(); select(next.getAttribute('data-tab'), true); }
    });
  });

  select('good');
})();