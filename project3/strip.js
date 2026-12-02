/* strip.js: fills the scrolling strip at the bottom of the home page with clickable images.
   (Replaces the gray rectangles. Image names and links come from data - Sheet1.csv.)
   Loaded after main.js, so it takes over #track and keeps main.js from putting the rectangles back. */
(function () {
  var track = document.getElementById('track');
  if (!track) return;

  // Name, image file, and where it links (each opens in a new tab)
  var ITEMS = [
    { name: 'TSMC',          file: 'tsmc.png',    url: 'https://www.foxbusiness.com/politics/trump-break-ground-massive-arizona-chip-plant-expansion-expected-support-21000-jobs' },
    { name: 'Current',       file: 'current.png', url: 'https://247wallst.com/investing/2026/12/01/taiwan-semiconductor-will-cross-200b-in-annual-revenue-before-asml-reaches-60b-making-foundry-scale-the-faster-cash-growth-bet/' },
    { name: 'Fujifilm',      file: 'fuji.png',    url: 'https://markets.businessinsider.com/news/stocks/fujifilm-completes-new-advanced-semiconductor-materials-plant-in-hsinchu-taiwan-1036812335' },
    { name: 'Yahoo Finance', file: 'yahoo.png',   url: 'https://finance.yahoo.com/markets/stocks/articles/taiwan-semiconductor-manufacturing-tsm-moved-161422154.html?guccounter=1' }
  ];
  var SPEED = 45;   // how fast the strip scrolls, in pixels per second

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url; }
  }

  function makeTile(item, isCopy) {
    var a = document.createElement('a');
    a.className = 'tile';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    var img = document.createElement('img');
    img.src = item.file;
    img.alt = isCopy ? '' : item.name;
    img.draggable = false;
    a.appendChild(img);

    if (isCopy) {                       // the repeat that makes the loop seamless: hidden from keyboards and screen readers
      a.setAttribute('aria-hidden', 'true');
      a.tabIndex = -1;
    } else {
      a.setAttribute('aria-label', item.name + ' (opens an article on ' + hostOf(item.url) + ' in a new tab)');
    }
    return a;
  }

  function loaded(img) {
    return new Promise(function (resolve) {
      if (img.complete) return resolve();
      img.addEventListener('load', resolve);
      img.addEventListener('error', resolve);      // a missing picture shouldn't stop the strip
    });
  }

  var building = 0;
  function build() {
    var id = ++building;
    track.textContent = '';
    track.style.animation = 'none';                // hold still while measuring
    var first = ITEMS.map(function (it) { return makeTile(it, false); });
    first.forEach(function (t) { track.appendChild(t); });

    Promise.all(first.map(function (t) { return loaded(t.firstChild); })).then(function () {
      if (id !== building) return;                 // a newer build has started
      var gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      var setW = track.scrollWidth + gap;          // one full set of pictures, plus the gap after it
      if (!setW) return;

      // The strip slides left by exactly half of the track, so the track is two identical halves.
      // Each half must be at least as wide as the screen, so there are never blank gaps.
      var perHalf = Math.max(1, Math.ceil(window.innerWidth / setW));
      var halfWidth = perHalf * setW;
      for (var i = 0; i < perHalf * 2 - 1; i++) {
        ITEMS.forEach(function (it) { track.appendChild(makeTile(it, true)); });
      }
      track.style.animation = '';                   // back to the stylesheet's slide animation
      track.style.animationDuration = (halfWidth / SPEED).toFixed(1) + 's';
    });
  }

  build();

  // rebuild when the window size changes (more or fewer repeats are needed)
  var timer;
  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(build, 200);
  });

  // if main.js adds its gray rectangles (now or later), take them out again
  new MutationObserver(function (changes) {
    changes.forEach(function (c) {
      Array.prototype.forEach.call(c.addedNodes, function (n) {
        if (n.nodeType === 1 && n.classList.contains('box')) n.remove();
      });
    });
  }).observe(track, { childList: true });
})();