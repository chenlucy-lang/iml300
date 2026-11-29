(function () {
  /* ================= Treemap data =================
     Layout is data-driven: "split" nodes divide their space between children
     (dir "h" = side by side, "v" = stacked) in proportion to value; "group" nodes
     draw a colored frame with a header; "leaf" nodes are the company tiles.
     Each leaf's `lines` is the label text (name / share) with font sizes.
     All text is measured and shrunk to fit, so labels never spill out of their box. */
  var DATA = {
    split: 'h', gap: 4, children: [
      {
        group: true, id: 'taiwan', name: 'Taiwan', share: '64%', color: '#2e6491',
        inner: {
          split: 'v', children: [
            { leaf: true, id: 'tsmc', name: 'TSMC', v: 54, share: '54%',
              lines: [{ t: 'TSMC', fs: 72, b: 1 }, { t: '54%', fs: 64 }] },
            { split: 'h', children: [
              { leaf: true, id: 'umc',  name: 'UMC',  v: 7,   share: '7%',
                lines: [{ t: 'UMC', fs: 56, b: 1 }, { t: '7%', fs: 52 }] },
              { leaf: true, id: 'psmc', name: 'PSMC', v: 2,   share: '2%',
                lines: [{ t: 'PSMC', fs: 36, b: 1 }, { t: '2%', fs: 34 }] },
              { leaf: true, id: 'vis',  name: 'VIS',  v: 1.5, share: '1.5%',
                lines: [{ t: 'VIS', fs: 36, b: 1 }, { t: '1.5%', fs: 34 }] }
            ] }
          ]
        }
      },
      {
        split: 'v', gap: 4, children: [
          {
            group: true, id: 'south-korea', name: 'South Korea', share: '18%', color: '#e0a92c',
            inner: {
              split: 'v', children: [
                { leaf: true, id: 'samsung', name: 'Samsung', v: 16, share: '16%',
                  lines: [{ t: 'Samsung', fs: 62, b: 1 }, { t: '16%', fs: 58 }] },
                { leaf: true, id: 'nexchip', name: 'Nexchip', v: 1.4, share: '1.4%',
                  lines: [{ t: 'Nexchip 1.4%', fs: 24 }] }
              ]
            }
          },
          {
            split: 'h', gap: 4, children: [
              {
                group: true, id: 'china', name: 'China', share: '9%', color: '#7fae4e',
                inner: {
                  split: 'v', children: [
                    { leaf: true, id: 'smic', name: 'SMIC', v: 6, share: '6%',
                      lines: [{ t: 'SMIC', fs: 62, b: 1 }, { t: '6%', fs: 56 }] },
                    { leaf: true, id: 'huahong', name: 'HuaHong Group', v: 3, share: '3%',
                      lines: [{ t: 'HuaHong', fs: 36, b: 1 }, { t: 'Group', fs: 36, b: 1 }, { t: '3%', fs: 34 }] }
                  ]
                }
              },
              {
                split: 'v', gap: 4, children: [
                  {
                    group: true, id: 'us', name: 'US', share: '6%', color: '#8e3a6f',
                    inner: { leaf: true, id: 'globalfoundries', name: 'GlobalFoundries', v: 6, share: '6%',
                      lines: [{ t: 'GlobalFoundries', fs: 30, b: 1 }, { t: '6%', fs: 28 }] }
                  },
                  {
                    split: 'h', gap: 4, children: [
                      {
                        group: true, id: 'others', name: 'Others', share: '2%', color: '#e08a37',
                        inner: { leaf: true, id: 'others-leaf', name: 'Others', v: 2, share: '2%',
                          lines: [{ t: 'Others', fs: 28, b: 1 }, { t: '2%', fs: 26 }] }
                      },
                      {
                        group: true, id: 'israel', name: 'Israel', share: '1.3%', color: '#3d9c9c',
                        inner: { leaf: true, id: 'tower', name: 'Tower', v: 1.3, share: '1.3%',
                          lines: [{ t: 'Tower', fs: 22, b: 1 }, { t: '1.3%', fs: 22 }] }
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  };

  /* ================= Text measuring =================
     Uses a canvas with the same font stack as the SVG, so we can size text
     before drawing it. tw() returns the width of a string at 1px font size. */
  var FONT_STACK = '"DejaVu Sans", Verdana, Inter, system-ui, sans-serif';
  var mctx = document.createElement('canvas').getContext('2d');
  function tw(text, bold) {
    mctx.font = (bold ? '700 ' : '400 ') + '100px ' + FONT_STACK;
    return mctx.measureText(text).width / 100;
  }

  /* ================= Layout ================= */
  // The SVG viewBox is exactly the treemap's rectangle (origin 0,0), so the graph
  // sits flush on all four sides and lines up with the caption below it.
  var ROOT = { x: 0, y: 0, w: 1545, h: 999 };
  var VB = { x: 0, y: 0, w: ROOT.w, h: ROOT.h };
  var PAD = { side: 24, bottom: 24 };            // group frame padding (top is per group)
  var HEAD = { x: 18, fs: 28, min: 19 };         // group header settings

  function val(n) {
    if (n.leaf) return n.v;
    if (n.group) return val(n.inner);
    return n.children.reduce(function (s, c) { return s + val(c); }, 0);
  }

  // Decide how a group's header fits: one line if there is room, otherwise two
  // lines (name, then share) with the frame's top padding grown to match.
  function headerFor(g, width) {
    var availW = width - HEAD.x * 2;
    var full = g.name + ' (' + g.share + ')';
    var fs = Math.min(HEAD.fs, availW / tw(full, true));
    if (fs >= HEAD.min) {
      return { lines: [full], fs: fs, top: 44 };
    }
    var l1 = g.name, l2 = '(' + g.share + ')';
    var fs2 = Math.min(24, availW / Math.max(tw(l1, true), tw(l2, true)));
    fs2 = Math.max(fs2, 11);
    return { lines: [l1, l2], fs: fs2, top: 14 + fs2 * 1.15 * 2 + 12 };
  }

  var groups = [], leaves = [];

  function place(n, r, groupNode) {
    if (n.leaf) {
      leaves.push({ node: n, rect: r, group: groupNode });
    } else if (n.group) {
      var head = headerFor(n, r.w);
      groups.push({ node: n, rect: r, head: head });
      place(n.inner, {
        x: r.x + PAD.side,
        y: r.y + head.top,
        w: r.w - PAD.side * 2,
        h: r.h - head.top - PAD.bottom
      }, n);
    } else {
      var horiz = n.split === 'h';
      var gap = n.gap || 0;
      var count = n.children.length;
      var total = val(n);
      var avail = (horiz ? r.w : r.h) - gap * (count - 1);
      var pos = 0;
      n.children.forEach(function (c) {
        var size = avail * val(c) / total;
        var cr = horiz
          ? { x: r.x + pos, y: r.y, w: size, h: r.h }
          : { x: r.x, y: r.y + pos, w: r.w, h: size };
        place(c, cr, groupNode);
        pos += size + gap;
      });
    }
  }
  place(DATA, ROOT, null);

  /* ================= Render (SVG) ================= */
  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  var host = document.getElementById('treemap');
  var svg = el('svg', { viewBox: VB.x + ' ' + VB.y + ' ' + VB.w + ' ' + VB.h, role: 'img',
                        'aria-label': 'Foundry market share by country and company' }, host);

  // group frames
  groups.forEach(function (g) {
    el('rect', { x: g.rect.x, y: g.rect.y, width: g.rect.w, height: g.rect.h,
                 fill: g.node.color, 'data-group': g.node.id }, svg);
  });

  // leaf tiles + labels (labels are scaled down so they always fit the tile)
  var leafEls = {};
  leaves.forEach(function (l) {
    var n = l.node, r = l.rect;
    var g = el('g', {
      'class': 'leaf', 'data-id': n.id, tabindex: 0, role: 'button',
      'aria-label': n.name + ', ' + n.share + (l.group ? ' (' + l.group.name + ')' : '')
    }, svg);

    el('rect', { 'class': 'tile', x: r.x, y: r.y, width: r.w, height: r.h }, g);

    var LH = 1.15;
    var maxW = 0, totalH = 0;
    n.lines.forEach(function (ln) {
      maxW = Math.max(maxW, tw(ln.t, ln.b) * ln.fs);
      totalH += ln.fs * LH;
    });
    var scale = Math.min(1, (r.w - 24) / maxW, (r.h - 16) / totalH);

    var y = r.y + r.h / 2 - (totalH * scale) / 2;
    n.lines.forEach(function (ln) {
      var fs = ln.fs * scale, h = fs * LH;
      var t = el('text', {
        x: r.x + r.w / 2, y: y + h / 2,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': fs, 'font-weight': ln.b ? 700 : 400
      }, g);
      t.textContent = ln.t;
      y += h;
    });

    leafEls[n.id] = g;
  });

  // group headers (drawn last so they sit on top); wrapped to two lines when narrow
  groups.forEach(function (g) {
    var h = g.head;
    h.lines.forEach(function (line, i) {
      var cy = h.lines.length === 1
        ? g.rect.y + 22
        : g.rect.y + 14 + h.fs * 1.15 * (i + 0.5);
      var t = el('text', {
        'class': 'group-label',
        x: g.rect.x + HEAD.x, y: cy,
        'dominant-baseline': 'central',
        'font-size': h.fs
      }, svg);
      t.textContent = line;
    });
  });

  /* ================= Interactivity hooks =================
     Clicking (or Enter/Space on) a tile selects it and fires a "treemap:select"
     event on #treemap with { id, name, share, group }. Listen for it later:
       document.getElementById('treemap').addEventListener('treemap:select', e => ...)
     window.treemap also exposes the data and a select(id) helper. */
  var selectedId = null;

  function select(id) {
    selectedId = (selectedId === id) ? null : id;     // click again to deselect
    Object.keys(leafEls).forEach(function (k) {
      leafEls[k].classList.toggle('selected', k === selectedId);
    });
    var info = null;
    leaves.forEach(function (l) {
      if (l.node.id === selectedId) {
        info = { id: l.node.id, name: l.node.name, share: l.node.share,
                 group: l.group ? l.group.name : null };
      }
    });
    host.dispatchEvent(new CustomEvent('treemap:select', { detail: info, bubbles: true }));
  }

  Object.keys(leafEls).forEach(function (id) {
    var g = leafEls[id];
    g.addEventListener('click', function () { select(id); });
    g.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(id); }
    });
  });

  window.treemap = {
    data: DATA,
    leaves: leaves.map(function (l) {
      return { id: l.node.id, name: l.node.name, share: l.node.share,
               group: l.group ? l.group.name : null, rect: l.rect };
    }),
    select: select,
    element: svg
  };
})();