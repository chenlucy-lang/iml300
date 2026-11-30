/* costs.js: tabs, plus the TV on the "Hear from the Farmers" tab */
(function () {
  var page   = document.getElementById('page');
  var tabs   = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[data-panel]'));

  var screen = document.getElementById('tv-screen');
  var frame  = document.getElementById('tv-frame');
  var hint   = document.getElementById('tv-hint');
  var videos = [document.getElementById('clip1'), document.getElementById('clip2')];  // channel 1, channel 2
  var current = 0;       // which channel is on
  var onTv = false;      // true while the "Hear from the Farmers" tab is open
  var playing = false;   // the clips stay paused until K is pressed

  var status = document.getElementById('tv-status');

  /* ---------- TV channels ---------- */
  // A small message under the TV when a clip can't be played, so it's clear why
  function say(msg) {
    status.textContent = msg || '';
    status.hidden = !msg;
  }
  function describe(v, reason) {
    var n = videos.indexOf(v) + 1, file = v.getAttribute('src');
    return 'Channel ' + n + ' (' + file + ') can’t play: ' + reason;
  }

  videos.forEach(function (v) {
    v.muted = false;                                // sound on (playback only starts from a key press, which browsers allow)
    v.volume = 1;
    v.addEventListener('error', function () {
      say(describe(v, 'the file is missing or this browser can’t play its format. Try an H.264 .mp4.'));
    });
    v.addEventListener('playing', function () { say(''); });
  });

  function play(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function (err) {
      if (err && err.name === 'AbortError') return;  // interrupted by a channel change; not a problem
      say(describe(v, err && err.name === 'NotAllowedError'
        ? 'the browser blocked playback. Click the page, then press K.'
        : 'the file is missing or this browser can’t play its format. Try an H.264 .mp4.'));
    });
  }

  function showChannel(i, flash) {
    current = i;
    videos.forEach(function (v, k) {
      v.hidden = (k !== i);
      if (k === i && playing) play(v); else v.pause();
    });
    screen.href = videos[i].getAttribute('data-href');
    screen.setAttribute('aria-label', 'Channel ' + (i + 1) + ' of ' + videos.length + ': open the related article in a new tab');
    if (flash) {
      screen.classList.remove('switching');
      void screen.offsetWidth;                      // restart the animation
      screen.classList.add('switching');
    }
  }

  function nextChannel() { showChannel((current + 1) % videos.length, true); }
  function prevChannel() { showChannel((current - 1 + videos.length) % videos.length, true); }

  function stopAll() { videos.forEach(function (v) { v.pause(); }); }

  // M mutes / unmutes the sound
  function toggleMute() {
    var m = !videos[0].muted;
    videos.forEach(function (v) { v.muted = m; });
  }

  // K starts the clips; pressing K again pauses them
  function togglePlay() {
    playing = !playing;
    if (playing) play(videos[current]); else videos[current].pause();
  }

  // K = play / pause, SPACE = next channel, Shift+SPACE = previous channel, 1 / 2 = jump to that channel, M = mute.
  // Keys are matched by their physical position (e.code), not the letter they type (e.key), so they
  // still work when a non-English input method is active (those report e.key as "Process").
  document.addEventListener('keydown', function (e) {
    if (!onTv) return;
    var code = e.code, key = (e.key || '').toLowerCase();
    if (code === 'Space' || key === ' ') {
      e.preventDefault();                           // no page scroll, no button click
      if (!e.repeat) { if (e.shiftKey) prevChannel(); else nextChannel(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (code === 'KeyK' || key === 'k') {
      if (!e.repeat) togglePlay();
      return;
    }
    if (code === 'KeyM' || key === 'm') {
      if (!e.repeat) toggleMute();
      return;
    }
    var m = /^(?:Digit|Numpad)([0-9])$/.exec(code);
    var n = m ? parseInt(m[1], 10) : parseInt(key, 10);
    if (n >= 1 && n <= videos.length && n - 1 !== current) showChannel(n - 1, true);
  });
  document.addEventListener('keyup', function (e) {
    if (onTv && (e.code === 'Space' || e.key === ' ')) e.preventDefault();
  });
  // the caption is also a button, so touch screens can switch channels too
  hint.addEventListener('click', nextChannel);

  /* ---------- Fit the video layer to the TV's screen opening ----------
     The video layer's position is set in the page's CSS as a % of tv.png. When the browser lets
     us read the picture's pixels (not possible for a page opened straight from disk), this finds
     the see-through screen opening in tv.png and fits the video to it, whatever margin the file
     has around the TV. Otherwise the CSS numbers are used. */
  function calibrate() {
    var nw = frame.naturalWidth, nh = frame.naturalHeight;
    if (!nw || !nh) return;
    try {
      var s = Math.min(1, 500 / nw), w = Math.round(nw * s), h = Math.round(nh * s);
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      var ctx = c.getContext('2d');
      ctx.drawImage(frame, 0, 0, w, h);
      var d = ctx.getImageData(0, 0, w, h).data;

      // a "hole" pixel is see-through (or, if the picture has no transparency, near-black)
      function isHole(x, y) {
        var i = (y * w + x) * 4;
        return d[i + 3] < 30 || (d[i] + d[i + 1] + d[i + 2]) * d[i + 3] / 255 < 40;
      }
      var sx = Math.floor(w / 2), sy = Math.floor(h / 2);
      if (!isHole(sx, sy)) return;                  // the middle of the TV isn't its screen: keep CSS numbers

      // flood-fill outward from the middle to find the whole opening
      var seen = new Uint8Array(w * h), stack = [sy * w + sx];
      seen[sy * w + sx] = 1;
      var x0 = w, y0 = h, x1 = -1, y1 = -1, count = 0;
      while (stack.length) {
        var p = stack.pop(), x = p % w, y = (p - x) / w;
        count++;
        if (x < x0) x0 = x;  if (x > x1) x1 = x;
        if (y < y0) y0 = y;  if (y > y1) y1 = y;
        if (x > 0     && !seen[p - 1] && isHole(x - 1, y)) { seen[p - 1] = 1; stack.push(p - 1); }
        if (x < w - 1 && !seen[p + 1] && isHole(x + 1, y)) { seen[p + 1] = 1; stack.push(p + 1); }
        if (y > 0     && !seen[p - w] && isHole(x, y - 1)) { seen[p - w] = 1; stack.push(p - w); }
        if (y < h - 1 && !seen[p + w] && isHole(x, y + 1)) { seen[p + w] = 1; stack.push(p + w); }
      }
      var bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      // sanity check: the opening should be a decent chunk of the picture, but not nearly all of it
      if (count > 0.7 * w * h || bw < 0.25 * w || bh < 0.25 * h) return;

      var e = 0.012 * w;                            // a little bigger than the opening; the bezel hides the extra
      screen.style.setProperty('--sl', (((x0 - e) / w) * 100).toFixed(2) + '%');
      screen.style.setProperty('--st', (((y0 - e) / h) * 100).toFixed(2) + '%');
      screen.style.setProperty('--sw', (((bw + 2 * e) / w) * 100).toFixed(2) + '%');
      screen.style.setProperty('--sh', (((bh + 2 * e) / h) * 100).toFixed(2) + '%');
    } catch (err) { /* keep the CSS numbers */ }
  }
  if (frame.complete) calibrate(); else frame.addEventListener('load', calibrate);

  /* ---------- Tabs ---------- */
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
    onTv = (name === 'farmers');
    page.classList.toggle('farmers', onTv);
    playing = false;                                  // each visit starts paused, waiting for K
    say('');
    if (onTv) showChannel(current, false); else stopAll();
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

  select('damages');
})();