/* story.js
   1. Click the duffel bag: the five items come out from under it (click again to put them back).
   2. Click an item: its story fades in over a blurred page. Click anywhere (or press Esc) and the
      story fades out, leaving the items laid out as they were. */
(function () {
  var scene  = document.getElementById('scene');
  var bag    = document.getElementById('bag');
  var img    = bag.querySelector('img');
  var items  = Array.prototype.slice.call(document.querySelectorAll('.item'));
  var reader = document.getElementById('reader');
  var stories = Array.prototype.slice.call(reader.querySelectorAll('article'));
  var lastItem = null;      // the item that opened the story, so focus can go back to it

  /* ---------- Bag ---------- */

  // How far the bag slides down when it opens, so the items have room above it.
  // About 39% of the bag's height; measured once the picture has loaded, and again on resize.
  var SHIFT = 0.39;
  function measure() {
    scene.style.setProperty('--shift', Math.round(img.clientHeight * SHIFT) + 'px');
  }
  if (img.complete) measure(); else img.addEventListener('load', measure);
  window.addEventListener('resize', measure);

  function setOpen(open) {
    scene.classList.toggle('open', open);
    bag.setAttribute('aria-expanded', open ? 'true' : 'false');
    bag.setAttribute('aria-label', open ? 'Close the bag' : 'Open the bag');
    items.forEach(function (it) { it.disabled = !open; });   // items can only be clicked or tabbed to while out
  }

  bag.addEventListener('click', function () {
    measure();                                   // make sure the slide distance is current
    setOpen(!scene.classList.contains('open'));
  });

  /* ---------- Stories ---------- */

  function openStory(item) {
    var n = item.getAttribute('data-story');
    stories.forEach(function (a) { a.hidden = (a.getAttribute('data-story') !== n); });
    lastItem = item;
    reader.hidden = false;
    reader.scrollTop = 0;
    void reader.offsetWidth;                     // so the fade-in plays
    reader.classList.add('show');
    reader.focus();
  }

  function closeStory() {
    if (reader.hidden) return;
    reader.classList.remove('show');
    var done = function () { reader.hidden = true; };
    // wait for the fade-out, then take it out of the page (with a fallback if no transition runs)
    var t = setTimeout(done, 450);
    reader.addEventListener('transitionend', function once(e) {
      if (e.target !== reader) return;
      clearTimeout(t); done();
      reader.removeEventListener('transitionend', once);
    });
    if (lastItem && !lastItem.disabled) lastItem.focus({ preventScroll: true });
  }

  items.forEach(function (it) {
    it.addEventListener('click', function () { openStory(it); });
  });

  reader.addEventListener('click', closeStory);   // a click anywhere closes it
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeStory();
  });
  reader.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); closeStory(); }
  });
})();