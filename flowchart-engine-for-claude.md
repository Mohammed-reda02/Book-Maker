# مهمة لكلود — محرك رسم الفلوتشارت (Flowchart)


## الفرع

`V2`. الملفات:

| الملف | العملية |
|---|---|
| `diagram-flow.js` | **ملف جديد** — المحرك كامل |
| `index.html` | سطر واحد يتضاف |
| `app-editor.js` | بلوك واحد يتضاف جوه `diagramSvg()` |
| `styles-reader.css` | ٣ سطور (اختياري، للطباعة) |

**مفيش أي حاجة بتتشال.** محرك الـ mindmap القديم بيفضل مكانه، والمحرك الجديد بياخد الفلوتشارت بس ويرجع قبل ما الكود القديم يشتغل.

---

# ١) الملف الجديد `diagram-flow.js`

حطه في جذر الريبو، جنب `app-editor.js`. الكود كامل، مفيش أي مكتبة خارجية:

```js

/* bm-diagram-engine.js — Mermaid-subset flowchart renderer.
   Boxes are sized by measuring their own text, siblings wrap onto new rows when a
   row would squeeze them, and every connector is routed around the boxes with A*.
   No dependencies. Emits an SVG string. */
(function (global) {
  'use strict';
  var FONT = 'Segoe UI,system-ui,-apple-system,Arial,sans-serif';

  var ctx = null;
  var cache = new Map();
  function measure(text, fontPx) {
    var key = fontPx + '\u0000' + text;
    var hit = cache.get(key);
    if (hit !== undefined) return hit;
    if (!ctx) ctx = document.createElement('canvas').getContext('2d');
    ctx.font = fontPx + 'px ' + FONT;
    var w = ctx.measureText(text).width;
    cache.set(key, w);
    return w;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- parse ---------- */
  function parse(src) {
    var nodes = new Map(), order = [], edges = [], styles = new Map();
    String(src || '').split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      if (/^(flowchart|graph)\b/i.test(line) || /^%%/.test(line) || /^mindmap$/i.test(line)) return;
      var m = line.match(/^style\s+([\w-]+)\s+(.+)$/);
      if (m) {
        var st = {};
        m[2].split(',').forEach(function (part) {
          var mm = part.match(/^\s*(fill|stroke|color)\s*:\s*(\S+)\s*$/);
          if (mm) st[mm[1]] = mm[2];
        });
        styles.set(m[1], st);
        return;
      }
      if (line.indexOf('-->') !== -1) {
        var e = line.match(/^([\w-]+)\s*-->\s*(?:\|([^|]*)\|\s*)?([\w-]+)\s*$/);
        if (e) edges.push({ a: e[1], b: e[3], label: (e[2] || '').trim() });
        return;
      }
      var n = line.match(/^([\w-]+)(\[|\{|\()(.*?)(\]|\}|\))$/);
      if (n) {
        var label = n[3].trim();
        if (label.length >= 2 && label[0] === '"' && label[label.length - 1] === '"') label = label.slice(1, -1);
        var shape = n[2] === '{' ? 'diamond' : n[2] === '(' ? 'round' : 'rect';
        if (!nodes.has(n[1])) {
          nodes.set(n[1], { id: n[1], label: label, shape: shape });
          order.push(n[1]);
        }
      }
    });
    return { nodes: nodes, order: order, edges: edges, styles: styles };
  }

  function dirOf(text) {
    var s = String(text);
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if ((c >= 0x0590 && c <= 0x08FF) || (c >= 0xFB1D && c <= 0xFDFF) || (c >= 0xFE70 && c <= 0xFEFF)) return 'rtl';
      if ((c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A) || (c >= 0x00C0 && c <= 0x024F)) return 'ltr';
    }
    return 'ltr';
  }

  /* ---------- text wrapping ---------- */
  function wrap(text, maxw, fontPx) {
    var out = [];
    String(text).split(/<br\s*\/?>/i).forEach(function (seg) {
      seg = seg.trim();
      if (!seg) return;
      var line = '';
      seg.split(' ').forEach(function (word) {
        var t = (line ? line + ' ' : '') + word;
        if (line && measure(t, fontPx) > maxw) { out.push(line); line = word; }
        else line = t;
      });
      if (line) out.push(line);
    });
    return out.length ? out : [''];
  }

  /* ---------- A* router ---------- */
  function buildGrid(boxes, W, H, S, INF) {
    var cols = Math.floor(W / S) + 1, rows = Math.floor(H / S) + 1;
    var grid = [];
    for (var j = 0; j < rows; j++) grid.push(new Uint8Array(cols));
    boxes.forEach(function (b) {
      var x0 = Math.max(0, Math.floor((b.x - INF) / S)), x1 = Math.min(cols - 1, Math.floor((b.x + b.w + INF) / S));
      var y0 = Math.max(0, Math.floor((b.y - INF) / S)), y1 = Math.min(rows - 1, Math.floor((b.y + b.h + INF) / S));
      for (var jj = y0; jj <= y1; jj++) for (var ii = x0; ii <= x1; ii++) grid[jj][ii] = 1;
    });
    return { grid: grid, cols: cols, rows: rows };
  }

  function heapPush(h, item) {
    h.push(item);
    var i = h.length - 1;
    while (i > 0) {
      var p = (i - 1) >> 1;
      if (h[p][0] <= h[i][0]) break;
      var t = h[p]; h[p] = h[i]; h[i] = t; i = p;
    }
  }
  function heapPop(h) {
    var top = h[0], last = h.pop();
    if (h.length) {
      h[0] = last;
      var i = 0;
      for (;;) {
        var l = 2 * i + 1, r = l + 1, m = i;
        if (l < h.length && h[l][0] < h[m][0]) m = l;
        if (r < h.length && h[r][0] < h[m][0]) m = r;
        if (m === i) break;
        var t = h[m]; h[m] = h[i]; h[i] = t; i = m;
      }
    }
    return top;
  }

  function aStar(conf, S, start, end, BEND) {
    var grid = conf.grid, cols = conf.cols, rows = conf.rows;
    function cell(p) {
      return [Math.max(0, Math.min(cols - 1, Math.round(p[0] / S))), Math.max(0, Math.min(rows - 1, Math.round(p[1] / S)))];
    }
    var sc = cell(start), ec = cell(end);
    var restored = [];
    function open(c) {
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        var i = c[0] + di, j = c[1] + dj;
        if (i >= 0 && i < cols && j >= 0 && j < rows) { restored.push([i, j, grid[j][i]]); grid[j][i] = 0; }
      }
    }
    function restore() { restored.forEach(function (r) { grid[r[1]][r[0]] = r[2]; }); }
    open(sc); open(ec);
    var dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    var startKey = sc[0] + ',' + sc[1] + ',0';
    var best = new Map([[startKey, 0]]), prev = new Map();
    var heap = [[0, sc[0], sc[1], 0]], goal = null;
    while (heap.length) {
      var cur = heapPop(heap), cost = cur[0], i = cur[1], j = cur[2], d = cur[3];
      var sk = i + ',' + j + ',' + d;
      if (cost > (best.get(sk) === undefined ? Infinity : best.get(sk))) continue;
      if (i === ec[0] && j === ec[1]) { goal = sk; break; }
      for (var nd = 0; nd < 4; nd++) {
        var ni = i + dirs[nd][0], nj = j + dirs[nd][1];
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
        if (grid[nj][ni]) continue;
        var nc = cost + 1 + (nd !== d ? BEND : 0);
        var nk = ni + ',' + nj + ',' + nd;
        if (nc < (best.get(nk) === undefined ? Infinity : best.get(nk))) {
          best.set(nk, nc); prev.set(nk, sk); heapPush(heap, [nc, ni, nj, nd]);
        }
      }
    }
    restore();
    if (!goal) return null;
    var path = [], st = goal;
    while (prev.has(st)) { path.push(st); st = prev.get(st); }
    path.push(startKey); path.reverse();
    var pts = [[start[0], start[1]]];
    for (var k = 1; k < path.length; k++) {
      var parts = path[k].split(',');
      pts.push([parseInt(parts[0], 10) * S, parseInt(parts[1], 10) * S]);
    }
    pts.push([end[0], end[1]]);
    return simplify(pts);
  }

  function simplify(pts) {
    var out = [pts[0]];
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i], last = out[out.length - 1];
      if (Math.abs(p[0] - last[0]) < 0.6 && Math.abs(p[1] - last[1]) < 0.6) continue;
      out.push(p);
    }
    var orth = [out[0]];
    for (var j = 1; j < out.length; j++) {
      var q = out[j], prev = orth[orth.length - 1];
      if (Math.abs(q[0] - prev[0]) > 2 && Math.abs(q[1] - prev[1]) > 2) orth.push([prev[0], q[1]]);
      orth.push(q);
    }
    var clean = [orth[0]];
    for (var k = 1; k < orth.length; k++) {
      var r = orth[k], lastc = clean[clean.length - 1];
      if (Math.abs(r[0] - lastc[0]) + Math.abs(r[1] - lastc[1]) < 2) continue;
      clean.push(r);
    }
    var simp = [clean[0]];
    for (var m = 1; m < clean.length - 1; m++) {
      var a = simp[simp.length - 1], b = clean[m], c = clean[m + 1];
      if ((Math.abs(a[0] - b[0]) < 0.6 && Math.abs(b[0] - c[0]) < 0.6) ||
          (Math.abs(a[1] - b[1]) < 0.6 && Math.abs(b[1] - c[1]) < 0.6)) continue;
      simp.push(b);
    }
    simp.push(clean[clean.length - 1]);
    return simp;
  }

  function pathD(pts, r) {
    if (pts.length < 2) return '';
    var d = 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (var i = 1; i < pts.length - 1; i++) {
      var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      var v1 = [p1[0] - p0[0], p1[1] - p0[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
      var l1 = Math.max(1e-6, Math.hypot(v1[0], v1[1])), l2 = Math.max(1e-6, Math.hypot(v2[0], v2[1]));
      var rr = Math.min(r, l1 / 2, l2 / 2);
      var a = [p1[0] - v1[0] / l1 * rr, p1[1] - v1[1] / l1 * rr];
      var b = [p1[0] + v2[0] / l2 * rr, p1[1] + v2[1] / l2 * rr];
      d += ' L ' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' Q ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1);
    }
    d += ' L ' + pts[pts.length - 1][0].toFixed(1) + ' ' + pts[pts.length - 1][1].toFixed(1);
    return d;
  }

  /* ---------- layout + render ---------- */
  function renderFlowchart(source, options) {
    options = options || {};
    var W = Math.max(160, Number(options.width) || 360);
    var FS = Math.max(6, Math.min(40, Number(options.fontPx) || 12));
    var k = FS / 11;
    var LH = FS * 1.45, PADX = FS * 0.64, PADY = FS * 0.5;
    var HGAP = FS * 1.1, VROW = FS * 1.27, VGAP = FS * 2.0, MARGIN = FS * 0.73;
    var GRID = 4, INFLATE = Math.max(3, FS * 0.45), BEND = 14, MAXTEXT = FS * 13;

    var parsed = parse(source);
    var nodes = parsed.nodes, order = parsed.order, edges = parsed.edges, styles = parsed.styles;
    if (!order.length) return { svg: '', width: W, height: 0 };

    var kids = new Map(), parents = new Map();
    order.forEach(function (n) { kids.set(n, []); parents.set(n, []); });
    edges.forEach(function (e) { if (nodes.has(e.a) && nodes.has(e.b)) parents.get(e.b).push(e.a); });
    var roots = order.filter(function (n) { return !parents.get(n).length; });
    var root = roots.length ? roots[0] : order[0];
    var assigned = new Set([root]);
    edges.forEach(function (e) {
      if (nodes.has(e.a) && nodes.has(e.b) && !assigned.has(e.b)) { kids.get(e.a).push(e.b); assigned.add(e.b); }
    });
    // anything unreachable still gets drawn
    order.forEach(function (n) {
      if (!assigned.has(n)) { kids.get(root).push(n); assigned.add(n); }
    });

    function budget(depth) { return W - 2 * MARGIN - 2 * Math.min(depth, 4) * 7 * k; }

    function size(id, depth) {
      var nd = nodes.get(id);
      var avail = budget(depth) - 2 * PADX;
      var mt = Math.max(40 * k, Math.min(avail, MAXTEXT));
      if (nd.shape === 'diamond') mt = Math.max(36 * k, mt * 0.58);
      var lines = wrap(nd.label, mt, FS), tw = 0;
      for (var i = 0; i < 50; i++) {
        lines = wrap(nd.label, mt, FS);
        tw = Math.max.apply(null, lines.map(function (l) { return measure(l, FS); }));
        if (tw <= avail || mt <= 36 * k) break;
        mt -= 4 * k;
      }
      var th = lines.length * LH;
      if (nd.shape === 'diamond') { nd.w = Math.min(tw * 1.8 + 22 * k, budget(depth)); nd.h = th * 1.8 + 16 * k; }
      else { nd.w = Math.min(tw + 2 * PADX, budget(depth)); nd.h = th + 2 * PADY; }
      nd.lines = lines;
    }

    function block(id, depth) {
      size(id, depth);
      var nd = nodes.get(id), ks = kids.get(id) || [];
      if (!ks.length) return { id: id, w: nd.w, h: nd.h, nodeDx: 0, rows: [], rowW: [], rowH: [] };
      var cbs = ks.map(function (kid) { return block(kid, depth + 1); });
      var lim = budget(depth + 1), rows = [], cur = [], curw = 0;
      cbs.forEach(function (b) {
        var need = curw + (cur.length ? HGAP : 0) + b.w;
        if (cur.length && need > lim) { rows.push(cur); cur = []; curw = 0; need = b.w; }
        cur.push(b); curw = need;
      });
      if (cur.length) rows.push(cur);
      var rowW = rows.map(function (r) { return r.reduce(function (s, b) { return s + b.w; }, 0) + HGAP * (r.length - 1); });
      var rowH = rows.map(function (r) { return Math.max.apply(null, r.map(function (b) { return b.h; })); });
      var cw = Math.max.apply(null, rowW), ch = rowH.reduce(function (s, h) { return s + h; }, 0) + VROW * (rows.length - 1);
      var tw = Math.max(nd.w, cw);
      return { id: id, w: tw, h: nd.h + VGAP + ch, nodeDx: (tw - nd.w) / 2, rows: rows, rowW: rowW, rowH: rowH };
    }

    var tree = block(root, 0);
    var placed = new Map();
    function place(b, x, y) {
      var nd = nodes.get(b.id), nx = x + b.nodeDx;
      nd.x = nx; nd.y = y;
      placed.set(b.id, { x: nx, y: y, w: nd.w, h: nd.h });
      var cy = y + nd.h + VGAP;
      b.rows.forEach(function (row, ri) {
        var rx = x + (b.w - b.rowW[ri]) / 2;
        row.forEach(function (cb) { place(cb, rx, cy); rx += cb.w + HGAP; });
        cy += b.rowH[ri] + VROW;
      });
    }
    place(tree, MARGIN, MARGIN);

    var H = tree.h + 2 * MARGIN;
    var WW = tree.w + 2 * MARGIN;
    if (WW < W) {
      var shift = (W - WW) / 2;
      placed.forEach(function (p) { p.x += shift; });
    }

    var boxes = [];
    placed.forEach(function (p) { boxes.push(p); });
    var gridCache = new Map();
    function route(s0, e0, inflate, step) {
      var key = step + ':' + inflate;
      if (!gridCache.has(key)) gridCache.set(key, buildGrid(boxes, W, H, step, inflate));
      return aStar(gridCache.get(key), step, s0, e0, BEND);
    }

    var out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + Math.round(H) + '" viewBox="0 0 ' + W + ' ' + Math.round(H) + '" font-family="' + FONT + '" role="img">');
    out.push('<defs><marker id="bm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8"/></marker></defs>');
    out.push('<rect width="' + W + '" height="' + Math.round(H) + '" fill="#ffffff"/>');

    var labels = [];
    edges.forEach(function (e) {
      var a = placed.get(e.a), b = placed.get(e.b);
      if (!a || !b) return;
      var sx = a.x + a.w / 2, sy = a.y + a.h, tx = b.x + b.w / 2, ty = b.y;
      var gap = INFLATE + 4;
      var s0 = [sx, sy + gap], e0 = [tx, ty - gap];
      var pts = null;
      var tries = [[INFLATE, GRID], [2, 2], [0, 2]];
      for (var t = 0; t < tries.length && !pts; t++) {
        var r = route(s0, e0, tries[t][0], tries[t][1]);
        if (r) pts = r;
      }
      if (!pts) {
        var cx = tx < W / 2 ? 4 : W - 4;
        pts = [s0, [cx, s0[1]], [cx, e0[1]], e0];
      }
      pts = [[sx, sy]].concat(pts, [[tx, ty]]);
      var ded = [pts[0]];
      pts.slice(1).forEach(function (p) {
        var l = ded[ded.length - 1];
        if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) < 2.5) return;
        ded.push(p);
      });
      out.push('<path d="' + pathD(ded, 5 * k) + '" fill="none" stroke="#94a3b8" stroke-width="1.3" marker-end="url(#bm-arrow)" stroke-linejoin="round"/>');
      if (e.label) {
        var lfs = Math.max(6.5, FS - 2);
        labels.push({ x: tx, y: ty - 6 * k, w: measure(e.label, lfs) + 6, fs: lfs, text: e.label });
      }
    });
    labels.forEach(function (l) {
      out.push('<rect x="' + (l.x - l.w / 2).toFixed(1) + '" y="' + (l.y - l.fs + 1).toFixed(1) + '" width="' + l.w.toFixed(1) + '" height="' + (l.fs + 3).toFixed(1) + '" fill="#ffffff" opacity="0.95"/>');
      var ldir = dirOf(l.text) === 'rtl' ? ' direction="rtl" unicode-bidi="plaintext"' : '';
      out.push('<text x="' + l.x.toFixed(1) + '" y="' + l.y.toFixed(1) + '" font-size="' + l.fs + '" fill="#64748b" text-anchor="middle"' + ldir + '>' + esc(l.text) + '</text>');
    });

    order.forEach(function (id) {
      var nd = nodes.get(id), p = placed.get(id);
      if (!p) return;
      var st = { fill: '#f1f5f9', stroke: '#64748b', color: '#1f2937' };
      var custom = styles.get(id);
      if (custom) Object.keys(custom).forEach(function (key) { st[key] = custom[key]; });
      if (nd.shape === 'diamond') {
        var cx = p.x + p.w / 2, cy = p.y + p.h / 2;
        out.push('<polygon points="' + [cx.toFixed(1) + ',' + p.y.toFixed(1), (p.x + p.w).toFixed(1) + ',' + cy.toFixed(1), cx.toFixed(1) + ',' + (p.y + p.h).toFixed(1), p.x.toFixed(1) + ',' + cy.toFixed(1)].join(' ') + '" fill="' + st.fill + '" stroke="' + st.stroke + '" stroke-width="1.5"/>');
      } else {
        out.push('<rect x="' + p.x.toFixed(1) + '" y="' + p.y.toFixed(1) + '" width="' + p.w.toFixed(1) + '" height="' + p.h.toFixed(1) + '" rx="' + (nd.shape === 'round' ? p.h / 2 : 2 * k).toFixed(1) + '" fill="' + st.fill + '" stroke="' + st.stroke + '" stroke-width="1.5"/>');
      }
      var ty = p.y + p.h / 2 - (nd.lines.length - 1) * LH / 2 + FS * 0.35;
      nd.lines.forEach(function (ln, i) {
        var dir = dirOf(ln), bidi = dir === 'rtl' ? ' direction="rtl" unicode-bidi="plaintext"' : '';
        out.push('<text x="' + (p.x + p.w / 2).toFixed(1) + '" y="' + (ty + i * LH).toFixed(1) + '" font-size="' + FS + '" fill="' + st.color + '" text-anchor="middle"' + bidi + '>' + esc(ln) + '</text>');
      });
    });
    out.push('</svg>');
    return { svg: out.join('\n'), width: W, height: Math.round(H) };
  }

  global.BMDiagramEngine = { renderFlowchart: renderFlowchart, measure: measure, parse: parse };
})(typeof window !== 'undefined' ? window : this);
```

---

# ٢) `index.html` — سطر واحد

## قبل

```html
<script src="app-editor.js"></script>
```

## بعد

```html
<script src="diagram-flow.js"></script>
<script src="app-editor.js"></script>
```

لازم يكون **قبل** `app-editor.js`، لأن `diagramSvg` بتنادي `BMDiagramEngine`.

---

# ٣) `app-editor.js` — بلوك واحد يتضاف

## المكان

جوه `function diagramSvg(source,availableWidth,fontSize,observe=true)`، بعد ما فرع الـ SVG الخام بيرجع (البلوك اللي بيبدأ بـ `if(/^<svg[\s>]/i.test(raw)){`) وقبل السطر:

```js
const ns='http://www.w3.org/2000/svg';
```

## الكود اللي يتحط

```js

  // Flowcharts use the standalone engine: boxes measured from their own text, rows
  // that wrap to the page width, and connectors routed around the boxes.
  // Mind maps keep the existing renderer, so they fall through to the code below.
  if(!/\bmindmap\b/i.test(String(source||''))&&typeof BMDiagramEngine!=='undefined'){
    const page=document.querySelector('.reader .page')||document.querySelector('.page')||document.querySelector('#main');
    const pageStyle=page?getComputedStyle(page):null;
    const pagePad=(parseFloat(pageStyle?.paddingLeft)||0)+(parseFloat(pageStyle?.paddingRight)||0);
    const fallbackWidth=Math.max(160,Math.min(1200,(Number(availableWidth)||((page?.clientWidth||document.documentElement.clientWidth||720)-pagePad))));
    let baseFont=Number(fontSize)||0;
    if(!baseFont){
      try{baseFont=parseFloat(getComputedStyle(document.querySelector('.reader')||document.querySelector('.page')||document.body).fontSize)||14}
      catch(_){baseFont=14}
    }
    const wrap=h('div',{className:'diagram-wrap illustration flowchart-wrap',style:'font-size:inherit'});
    const draw=()=>{
      const w=Math.max(160,Math.min(1200,wrap.clientWidth||fallbackWidth));
      let fs=baseFont;
      try{fs=parseFloat(getComputedStyle(wrap).fontSize)||baseFont}catch(_){}
      wrap.innerHTML=BMDiagramEngine.renderFlowchart(source,{width:w,fontPx:fs}).svg;
    };
    draw();
    if(observe&&typeof ResizeObserver!=='undefined'){
      let lastWidth=0,busy=false;
      new ResizeObserver(()=>{
        if(busy)return;
        const w=wrap.clientWidth;
        if(Math.abs(w-lastWidth)<3)return;
        lastWidth=w;busy=true;
        try{draw()}finally{busy=false}
      }).observe(wrap);
      document.fonts?.ready.then(()=>{lastWidth=0;if(wrap.isConnected)draw()});
    }
    return wrap;
  }
```

---

# ٤) `styles-reader.css` — اختياري

عشان الرسمة متتقصّش في الطباعة:

```css
.flowchart-wrap{width:100%;max-width:100%;overflow:hidden}
.flowchart-wrap svg{display:block;width:100%;height:auto;max-width:100%}
@media print{.flowchart-wrap{break-inside:avoid}}
```

---

# إيه اللي المحرك بيعمله

| الحاجة | إزاي |
|---|---|
| **الترتيب** | الأب فوق، وكل فرع في عموده. الأشقاء في صف واحد طالما الكلام لسه مقروء |
| **الالتفاف** | لما صف الأشقاء ميكفيش عرض الصفحة، اللي مش لاقي مكان ينزل صف جديد تحت — بدل ما يتزنق |
| **حجم المستطيل** | بيتقاس على الكلام نفسه بـ canvas `measureText`، مش على عدد الحروف. الخط العريض أو العربي الطويل بياخد مستطيل أوسع |
| **حجم الخط** | بياخده من حجم خط القارئ (`getComputedStyle(wrap).fontSize`)، فبيتغير مع «نص الكتابة» |
| **الأسهم** | كل خط ليه `marker-end`، فكل وصلة ليها رأس سهم |
| **مفيش خط ورا مستطيل** | كل وصلة بتتخطط بـ A* على شبكة، والمستطيلات عوائق متضخّمة ٥px، فالمسار بيلف حواليها |
| **العربي** | كل سطر بيتحدد اتجاهه من أول حرف قوي، وبيتكتب بـ `direction` + `unicode-bidi:plaintext` |

---

# معايير القبول

## أ) flowchart الأنفلونزا

- على 350px: مفيش كلمة مقطوعة، وكل مستطيل على قد كلامه، والصفوف اللي فيها أكتر من شقيق بتتقسم
- على 700px: نفس الترتيب، والصفوف بتتوسع أفقياً بدل ما تنزل
- غيّر «نص الكتابة» في القارئ: الرسمة بتكبر وتصغر معاه

## ب) flowchart الشق الشرجي (فيه عربي)

- العربي بيتقرأ صح من اليمين للشمال، ومش متقطّع
- علامة الاستفهام في المعينات في آخر السطر مش في أوله
- الأسهم داخلة في المعين من فوق بالظبط، ومفيش خط بيعدي من ورا مستطيل

## ج) أي مفيش تراجع

- mindmap: زي ما هو بالظبط، من نفس الكود القديم
- رسمة `<svg>` جاهزة: زي ما هي
- flowchart بسيط من ٣ مستطيلات: بيتظبط عادي

---

# ملاحظات

- المحرك بيدعم `flowchart TD` / `TB` بس دلوقتي. `LR` بيتعامل كـ TD.
- الأشكال المدعومة: `[مستطيل]` و `(دائري)` و `{معين}`، و`-->` و `-->|نص|`.
- `style X fill:#...,stroke:#...` شغال.
- `innerHTML` هنا آمن لأن المحرك بيعمل escape لكل نص خارج منه، ومفيش أي حاجة من المستخدم بتتدخل كـ HTML.
- بعد التعديل: غيّر رقم الكاش في `sw.js` أو اعمل hard refresh.
