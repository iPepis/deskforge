/* Geometry, STL and zip. Pure functions, no DOM. */
// L: {cols:[inner mm], rows:[inner mm, back to front], cells:[row][col] id (0 = empty), h:{id:height}, t:wall, f:floor}
function buildHeights(L) {
  const nc = L.cols.length, nr = L.rows.length, t = L.t;
  const xs = [0], ys = [0];
  for (let c = 0; c < nc; c++) { xs.push(xs[xs.length - 1] + t); xs.push(xs[xs.length - 1] + L.cols[c]); }
  xs.push(xs[xs.length - 1] + t);
  for (let r = nr - 1; r >= 0; r--) { ys.push(ys[ys.length - 1] + t); ys.push(ys[ys.length - 1] + L.rows[r]); }
  ys.push(ys[ys.length - 1] + t);
  const cell = (gr, c) => (gr < 0 || gr >= nr || c < 0 || c >= nc) ? 0 : L.cells[nr - 1 - gr][c];
  const H = [];
  for (let b = 0; b <= 2 * nr; b++) {
    const row = [];
    const rI = b % 2 ? [(b - 1) / 2] : [b / 2 - 1, b / 2];
    for (let a = 0; a <= 2 * nc; a++) {
      const cI = a % 2 ? [(a - 1) / 2] : [a / 2 - 1, a / 2];
      let first = null, same = true, mx = 0;
      for (const r of rI) for (const c of cI) {
        const id = cell(r, c);
        if (first === null) first = id; else if (id !== first) same = false;
        if (id) mx = Math.max(mx, L.h[id]);
      }
      row.push(same ? (first ? L.f : 0) : mx);
    }
    H.push(row);
  }
  return { xs, ys, H };
}

// Heightfield solid: watertight, no overhangs. Returns Float32Array of triangle vertices.
/* ---------- wall patterns ----------
   A pattern returns convex holes, as [[s, z], ...] counter-clockwise, inside the box s0..s1 × z0..z1 of one wall face.
   s runs along the wall, z is height. Holes must not overlap. To add a pattern, add an entry here; nothing else
   in the geometry needs to change. Keep hole tops flat or steeper than 45° so they print without supports. */
const PATTERN_SIZES = { s: 6, m: 9, l: 12 }; // kept so older saved designs still load
// Hole size limits for FDM printing. The smallest hole is about 8 nozzle widths, so it prints as a clean
// opening instead of a blob. The flat top of a hexagon is a bridge as long as one side (size / √3), and
// 9 mm is a bridge most printers manage without sagging, which caps the size at about 15.5 mm.
const HOLE = { minNozzles: 8, minAbs: 3, maxBridge: 9, step: 0.5 };
function holeLimits(nozzle) {
  const r = v => Math.round(v / HOLE.step) * HOLE.step;
  const min = r(Math.max(HOLE.minAbs, HOLE.minNozzles * nozzle));
  const max = Math.floor(HOLE.maxBridge * Math.sqrt(3) / HOLE.step) * HOLE.step;
  return { min, max: Math.max(min, max) };
}
const clampHole = (size, nozzle) => { const L = holeLimits(nozzle); return Math.min(L.max, Math.max(L.min, Math.round(size / HOLE.step) * HOLE.step)); };
const PATTERNS = {
  none: { label: 'Solid', holes: () => [] },
  hex: { label: 'Hexagons', holes: hexHoles }
};
// Flat-topped hexagons in a honeycomb: the hole roof is a short flat bridge, the other edges are 60° from horizontal.
function hexHoles(s0, s1, z0, z1, o) {
  const a = o.size, w = o.web, R = a / Math.sqrt(3), d = a + w, Ls = s1 - s0, Lz = z1 - z0;
  if (Ls < 2 * R || Lz < a) return [];
  const k = Math.floor((Lz - a) / d) + 1;
  const pitch = k > 1 ? d * Math.sqrt(3) / 2 : 2 * R + w; // one row: side by side; more: staggered columns
  const nCols = Math.floor((Ls - 2 * R) / pitch) + 1;
  // centred along the wall; the lowest row sits right at the start height, any spare room goes at the top
  const sStart = s0 + (Ls - (2 * R + (nCols - 1) * pitch)) / 2 + R, out = [];
  for (let i = 0; i < nCols; i++) {
    const odd = k > 1 && i % 2, n = odd ? k - 1 : k, cx = sStart + i * pitch;
    for (let j = 0; j < n; j++) {
      const cz = z0 + a / 2 + (odd ? d / 2 : 0) + j * d, poly = [];
      for (let q = 0; q < 6; q++) poly.push([cx + R * Math.cos(q * Math.PI / 3), cz + R * Math.sin(q * Math.PI / 3)]);
      out.push(poly);
    }
  }
  return out;
}
const PERF = { end: 3, bottom: 5, top: 4, pad: 0.8, minBottom: 2 };
// The start asked for if holes fit there; otherwise the lowest start allowed, so the pattern covers as much
// of the wall as it can. Works for any pattern; returns null when the wall is too low for any holes.
function fitBottom(key, len, lo, h, bottom, opts) {
  const pat = PATTERNS[key]; if (!pat || key === 'none') return null;
  const fits = b => pat.holes(PERF.end, len - PERF.end, lo + b, h - PERF.top, opts).length > 0;
  if (fits(bottom)) return bottom;
  return fits(PERF.minBottom) ? PERF.minBottom : null;
}
const near = (p, q) => Math.abs(p - q) < 1e-7;
const uniq = a => a.sort((p, q) => p - q).filter((v, i, A) => i === 0 || !near(v, A[i - 1]));
function sliceAt(poly, z) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    if (near(p[1], z)) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
    if ((p[1] - z) * (q[1] - z) < 0) { const s = p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); lo = Math.min(lo, s); hi = Math.max(hi, s); }
  }
  return [lo, hi];
}
// Split the area around the holes into horizontal bands of convex pieces. Every piece carries the corner points
// of its neighbours, so the faces meet edge to edge with no T-junctions.
function decompose(holes) {
  let sa = Infinity, sb = -Infinity, za = Infinity, zb = -Infinity;
  for (const h of holes) for (const [x, z] of h) { sa = Math.min(sa, x); sb = Math.max(sb, x); za = Math.min(za, z); zb = Math.max(zb, z); }
  sa -= PERF.pad; sb += PERF.pad; za -= PERF.pad; zb += PERF.pad;
  const zs = uniq([za, zb, ...holes.flatMap(h => h.map(p => p[1]))]);
  const ext = holes.map(h => [Math.min(...h.map(p => p[1])), Math.max(...h.map(p => p[1]))]);
  const traps = [], line = new Map(), key = z => z.toFixed(6);
  const addPt = (z, x) => { const k = key(z); if (!line.has(k)) line.set(k, []); line.get(k).push(x); };
  for (let i = 0; i < zs.length - 1; i++) {
    const z0 = zs[i], z1 = zs[i + 1];
    const act = holes.map((h, j) => j).filter(j => ext[j][0] < z1 - 1e-7 && ext[j][1] > z0 + 1e-7)
      .map(j => [sliceAt(holes[j], z0), sliceAt(holes[j], z1)]).sort((p, q) => (p[0][0] + p[1][0]) - (q[0][0] + q[1][0]));
    let L = [sa, sa];
    for (const [b, t] of act.concat([[[sb, sb], [sb, sb]]])) {
      traps.push({ z0, z1, lb: L[0], lt: L[1], rb: b[0], rt: t[0] });
      addPt(z0, L[0]); addPt(z0, b[0]); addPt(z1, L[1]); addPt(z1, t[0]);
      L = [b[1], t[1]];
    }
  }
  const ptsOn = (z, x0, x1) => uniq((line.get(key(z)) || []).filter(x => x > x0 + 1e-7 && x < x1 - 1e-7));
  const polys = traps.map(T => [[T.lb, T.z0], ...ptsOn(T.z0, T.lb, T.rb).map(x => [x, T.z0]), [T.rb, T.z0],
    [T.rt, T.z1], ...ptsOn(T.z1, T.lt, T.rt).reverse().map(x => [x, T.z1]), [T.lt, T.z1]]);
  return { sa, sb, za, zb, zs, polys, ptsOn };
}
// Convex polygon (with extra points along its edges) -> triangles fanned from its centre.
function fan(poly) {
  const P = poly.filter((p, i) => { const q = poly[(i + 1) % poly.length]; return !(near(p[0], q[0]) && near(p[1], q[1])); });
  if (P.length < 3) return [];
  const c = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length], out = [];
  for (let i = 0; i < P.length; i++) out.push([c, P[i], P[(i + 1) % P.length]]);
  return out;
}
// One face of a perforated wall: frame around the hole area plus the banded pieces. Returns triangles in (s, z).
function wallFace(D, s0, s1, lo, h, edgePts, levels) {
  const lv = levels.filter(z => z > lo + 1e-7 && z < h - 1e-7), mid = D.zs.filter(z => z > D.za + 1e-7 && z < D.zb - 1e-7);
  const frame = [
    [[s0, lo], ...edgePts.map(x => [x, lo]), [s1, lo], [D.sb, D.za], ...D.ptsOn(D.za, D.sa, D.sb).reverse().map(x => [x, D.za]), [D.sa, D.za]],
    [[s1, lo], ...lv.map(z => [s1, z]), [s1, h], [D.sb, D.zb], ...mid.slice().reverse().map(z => [D.sb, z]), [D.sb, D.za]],
    [[s1, h], ...edgePts.slice().reverse().map(x => [x, h]), [s0, h], [D.sa, D.zb], ...D.ptsOn(D.zb, D.sa, D.sb).map(x => [x, D.zb]), [D.sb, D.zb]],
    [[s0, h], ...lv.slice().reverse().map(z => [s0, z]), [s0, lo], [D.sa, D.za], ...mid.map(z => [D.sa, z]), [D.sa, D.zb]]
  ];
  return frame.concat(D.polys).flatMap(fan);
}
function meshFromHeights(g) {
  const { xs, ys, H } = g, out = [];
  const nb = H.length, na = H[0].length;
  const levels = [...new Set([0].concat(...H))].sort((p, q) => p - q);
  const quad = (p, q, r, s) => out.push(...p, ...q, ...r, ...p, ...r, ...s);
  const at = (b, a) => (b < 0 || b >= nb || a < 0 || a >= na) ? 0 : H[b][a];
  const P = g.P, runs = {};
  const tri = (p, q, r, n) => { // keep triangles facing out of the solid
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const d = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (d >= 0) out.push(...p, ...q, ...r); else out.push(...p, ...r, ...q);
  };
  // A perforated wall is one run of grid cells along the wall. Work it out once and cache it.
  const run = (b, a) => {
    const c = P && P[b] && P[b][a]; if (!c) return null;
    if (runs[c.gid] !== undefined) return runs[c.gid];
    const alongX = c.axis === 'x', cells = [];
    if (alongX) { let i = a; while (i > 0 && P[b][i - 1] && P[b][i - 1].gid === c.gid) i--; for (; i < na && P[b][i] && P[b][i].gid === c.gid; i++) cells.push([b, i]); }
    else { let j = b; while (j > 0 && P[j - 1][a] && P[j - 1][a].gid === c.gid) j--; for (; j < nb && P[j][a] && P[j][a].gid === c.gid; j++) cells.push([j, a]); }
    const h = H[cells[0][0]][cells[0][1]];
    const nbr = (sgn) => cells.map(([j, i]) => alongX ? at(j + sgn, i) : at(j, i + sgn));
    const loA = nbr(-1), loB = nbr(1);
    let R = null;
    if (cells.every(([j, i]) => H[j][i] === h) && loA.every(v => v === loA[0]) && loB.every(v => v === loB[0]) && loA[0] < h && loB[0] < h) {
      const [j0, i0] = cells[0], [j1, i1] = cells[cells.length - 1];
      const s0 = alongX ? xs[i0] : ys[j0], s1 = alongX ? xs[i1 + 1] : ys[j1 + 1];
      const lo = Math.max(loA[0], loB[0]), pat = PATTERNS[c.key] || PATTERNS.none;
      const po = g.patOpts || { size: 9, web: 2.4 };
      let bottom = c.bottom ?? PERF.bottom;
      // a wall picked on the plan whose start is too high gets its holes as low as needed to fit
      if (c.fit) { const fb = fitBottom(c.key, s1 - s0, lo, h, bottom, po); if (fb !== null) bottom = fb; }
      const holes = pat.holes(s0 + PERF.end, s1 - PERF.end, lo + bottom, h - PERF.top, po);
      if (holes.length) R = { cells, alongX, s0, s1, h, loA: loA[0], loB: loB[0], holes, D: decompose(holes), first: cells[0].join(',') };
    }
    return (runs[c.gid] = R);
  };
  const emitRun = (R) => {
    const [j0, i0] = R.cells[0], { alongX, s0, s1, h, D } = R;
    // plane positions of the two faces, and the cell boundaries along the wall
    const pA = alongX ? ys[j0] : xs[i0], pB = alongX ? ys[j0 + 1] : xs[i0 + 1];
    const edgePts = R.cells.slice(1).map(([j, i]) => alongX ? xs[i] : ys[j]);
    const P3 = (sv, z, p) => alongX ? [sv, p, z] : [p, sv, z];
    const nA = alongX ? [0, -1, 0] : [-1, 0, 0], nB = alongX ? [0, 1, 0] : [1, 0, 0];
    for (const [q, r, t] of wallFace(D, s0, s1, R.loA, h, edgePts, levels)) tri(P3(...q, pA), P3(...r, pA), P3(...t, pA), nA);
    for (const [q, r, t] of wallFace(D, s0, s1, R.loB, h, edgePts, levels)) tri(P3(...q, pB), P3(...r, pB), P3(...t, pB), nB);
    // the inside of each hole, split where the face bands are so the edges match
    for (const hole of R.holes) {
      const cs = hole.reduce((v, p) => v + p[0], 0) / hole.length, cz = hole.reduce((v, p) => v + p[1], 0) / hole.length;
      for (let k = 0; k < hole.length; k++) {
        const p = hole[k], q = hole[(k + 1) % hole.length];
        const cutZ = near(p[1], q[1]) ? [] : D.zs.filter(z => z > Math.min(p[1], q[1]) + 1e-7 && z < Math.max(p[1], q[1]) - 1e-7);
        const pts = [p, ...cutZ.sort((u, v) => (u - v) * Math.sign(q[1] - p[1])).map(z => [p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0]), z]), q];
        for (let m = 0; m < pts.length - 1; m++) {
          const u = pts[m], v = pts[m + 1], ms = (u[0] + v[0]) / 2, mz = (u[1] + v[1]) / 2;
          const n = alongX ? [cs - ms, 0, cz - mz] : [0, cs - ms, cz - mz];
          const A = P3(u[0], u[1], pA), B = P3(v[0], v[1], pA), C = P3(v[0], v[1], pB), Dd = P3(u[0], u[1], pB);
          tri(A, B, C, n); tri(A, C, Dd, n);
        }
      }
    }
  };
  for (let b = 0; b < nb; b++) for (let a = 0; a < na; a++) {
    const h = H[b][a]; if (!h) continue;
    const Rn = run(b, a);
    if (Rn && Rn.first === b + ',' + a) emitRun(Rn);
    const x0 = xs[a], x1 = xs[a + 1], y0 = ys[b], y1 = ys[b + 1];
    quad([x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]);
    quad([x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x0, y0, 0]);
    const side = (lo, f) => {
      if (lo >= h) return;
      for (let i = 0; i < levels.length - 1; i++) {
        const z0 = levels[i], z1 = levels[i + 1];
        if (z0 >= lo && z1 <= h) f(z0, z1);
      }
    };
    const skipX = Rn && !Rn.alongX, skipY = Rn && Rn.alongX; // the run draws these long faces itself
    if (!skipX) side(at(b, a + 1), (z0, z1) => quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]));
    if (!skipX) side(at(b, a - 1), (z0, z1) => quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]));
    if (!skipY) side(at(b + 1, a), (z0, z1) => quad([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]));
    if (!skipY) side(at(b - 1, a), (z0, z1) => quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]));
  }
  return new Float32Array(out);
}

function meshVolume(t) {
  let v = 0;
  for (let i = 0; i < t.length; i += 9) {
    const ax = t[i], ay = t[i + 1], az = t[i + 2], bx = t[i + 3], by = t[i + 4], bz = t[i + 5], cx = t[i + 6], cy = t[i + 7], cz = t[i + 8];
    v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return v / 6;
}

function stlBinary(t) {
  const n = t.length / 9, buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf);
  dv.setUint32(80, n, true);
  let o = 84;
  for (let i = 0; i < t.length; i += 9) {
    const ux = t[i + 3] - t[i], uy = t[i + 4] - t[i + 1], uz = t[i + 5] - t[i + 2];
    const vx = t[i + 6] - t[i], vy = t[i + 7] - t[i + 1], vz = t[i + 8] - t[i + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true);
    for (let k = 0; k < 9; k++) dv.setFloat32(o + 12 + k * 4, t[i + k], true);
    o += 50;
  }
  return new Uint8Array(buf);
}

// Greedy grouping of columns (or rows) so each printed piece is at most `limit` wide.
function groupSizes(sizes, t, limit) {
  const g = []; let s = 0, acc = t;
  for (let i = 0; i < sizes.length; i++) {
    const p = sizes[i] + t;
    if (p + t > limit + 1e-9) return null;
    if (acc + p > limit + 1e-9) { g.push([s, i]); s = i; acc = t; }
    acc += p;
  }
  g.push([s, sizes.length]);
  return g;
}
function splitPlan(cols, rows, t, bw, bd) {
  let best = null;
  for (const [w, d] of [[bw, bd], [bd, bw]]) {
    const cg = groupSizes(cols, t, w), rg = groupSizes(rows, t, d);
    if (cg && rg && (!best || cg.length * rg.length < best.colGroups.length * best.rowGroups.length))
      best = { colGroups: cg, rowGroups: rg, ok: true };
  }
  return best || { colGroups: [[0, cols.length]], rowGroups: [[0, rows.length]], ok: false };
}

let CRC_T = null;
function crc32(u8) {
  if (!CRC_T) { CRC_T = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; } }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
// Uncompressed zip. files: [{name, data: Uint8Array}]
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), n = f.data.length;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(12, 0x21, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, n, true); lh.setUint32(22, n, true); lh.setUint16(26, name.length, true);
    parts.push(new Uint8Array(lh.buffer), name, f.data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(14, 0x21, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, n, true); ch.setUint32(24, n, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    central.push(new Uint8Array(ch.buffer), name);
    off += 30 + name.length + n;
  }
  const cdSize = central.reduce((s, p) => s + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  const all = parts.concat(central, [new Uint8Array(end.buffer)]);
  const out = new Uint8Array(all.reduce((s, p) => s + p.length, 0)); let o = 0;
  for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}
if (typeof module !== 'undefined') module.exports = { buildHeights, meshFromHeights, meshVolume, stlBinary, splitPlan, zipStore };

/* ---------- parts and slide-together joints ---------- */
// T-shaped tab on one part, matching socket on the other. Both are vertical prisms, so they print without supports
// and the parts slide together from above.
const JOINT = { wn: 4, wh: 8, lh: 3, extra: 0.4 };
function jointSize(t, c) {
  const s = Math.max(1.2, t), n = t + JOINT.extra;
  return { s, n, depth: n + JOINT.lh + c + s, width: JOINT.wh + 2 * c + 2 * s };
}
// axis 'x': seam is the line x = seam, v is the y centre. axis 'y': seam is y = seam, v is the x centre.
// sign: direction from the tab part into the socket part.
function jointRects(axis, sign, seam, v, H, t, c) {
  const { s, n } = jointSize(t, c), wn = JOINT.wn / 2, wh = JOINT.wh / 2, lh = JOINT.lh;
  const R = (u0, u1, v0, v1) => {
    const a = seam + sign * u0, b = seam + sign * u1, p = Math.min(a, b), q = Math.max(a, b);
    return axis === 'x' ? { x0: p, x1: q, y0: v + v0, y1: v + v1 } : { x0: v + v0, x1: v + v1, y0: p, y1: q };
  };
  const withH = r => Object.assign(r, { h: H });
  return {
    tab: [R(0, n, -wn, wn), R(n, n + lh, -wh, wh)].map(withH),
    housing: [withH(R(0, n + lh + c + s, -(wh + c + s), wh + c + s))],
    cavity: [R(0, n, -(wn + c), wn + c), R(n - c, n + lh + c, -(wh + c), wh + c)]
  };
}
// Re-grid a heightfield with extra boxes added (max) and holes cut through (height 0).
function raster(base, add, cut) {
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const X = new Set(base.xs.map(r4)), Y = new Set(base.ys.map(r4));
  for (const q of add.concat(cut)) { X.add(r4(q.x0)); X.add(r4(q.x1)); Y.add(r4(q.y0)); Y.add(r4(q.y1)); }
  const xs = [...X].sort((p, q) => p - q), ys = [...Y].sort((p, q) => p - q);
  const find = (A, v) => { let lo = 0, hi = A.length - 2; if (v < A[0] || v > A[A.length - 1]) return -1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (A[m] <= v) lo = m; else hi = m - 1; } return lo; };
  const inside = (q, x, y) => x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1;
  const H = [], P = base.P ? [] : null, touched = new Set();
  if (P) for (const q of add.concat(cut)) {
    const i0 = Math.max(0, find(base.xs, Math.max(base.xs[0], q.x0 - 0.4))), i1 = find(base.xs, Math.min(base.xs[base.xs.length - 1], q.x1 + 0.4));
    const j0 = Math.max(0, find(base.ys, Math.max(base.ys[0], q.y0 - 0.4))), j1 = find(base.ys, Math.min(base.ys[base.ys.length - 1], q.y1 + 0.4));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) touched.add(j + ',' + i);
  }
  for (let b = 0; b < ys.length - 1; b++) {
    const row = [], cy = (ys[b] + ys[b + 1]) / 2, j = find(base.ys, cy), prow = [];
    for (let a = 0; a < xs.length - 1; a++) {
      const cx = (xs[a] + xs[a + 1]) / 2, i = find(base.xs, cx);
      let h = i >= 0 && j >= 0 ? base.H[j][i] : 0;
      for (const q of add) if (inside(q, cx, cy)) h = Math.max(h, q.h);
      for (const q of cut) if (inside(q, cx, cy)) { h = 0; break; }
      row.push(h);
      if (P) prow.push(i >= 0 && j >= 0 && !touched.has(j + ',' + i) ? base.P[j][i] : null);
    }
    H.push(row); if (P) P.push(prow);
  }
  return { xs, ys, H, P, patOpts: base.patOpts };
}

/* Edge keys: 'v,r,i' is the wall segment on vertical line i in row r, between cells (r,i-1) and (r,i).
   'h,j,c' is the segment on horizontal line j in column c, between cells (j-1,c) (back) and (j,c) (front).
   Rows are numbered from the back. */
function edgeCells(k) {
  const p = k.split(','), A = +p[1], B = +p[2];
  return p[0] === 'v' ? [[A, B - 1], [A, B]] : [[A - 1, B], [A, B]];
}
function components(L, cutSet) {
  const nr = L.rows.length, nc = L.cols.length, id = (r, c) => (r < 0 || r >= nr || c < 0 || c >= nc) ? 0 : L.cells[r][c];
  const par = {}, f = x => par[x] === x ? x : (par[x] = f(par[x]));
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) if (id(r, c)) par[r * 64 + c] = r * 64 + c;
  const join = (a, b) => { par[f(a)] = f(b); };
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    if (!id(r, c)) continue;
    if (id(r, c + 1) && !cutSet.has(`v,${r},${c + 1}`)) join(r * 64 + c, r * 64 + c + 1);
    if (id(r + 1, c) && !cutSet.has(`h,${r + 1},${c}`)) join(r * 64 + c, (r + 1) * 64 + c);
  }
  // number parts in reading order (back to front, left to right)
  const comp = {}, order = {}; let n = 0;
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    if (!id(r, c)) continue;
    const root = f(r * 64 + c); if (!(root in order)) order[root] = n++;
    comp[r * 64 + c] = order[root];
  }
  const eff = new Set(), ineff = [];
  for (const k of cutSet) {
    const [[r1, c1], [r2, c2]] = edgeCells(k);
    if (!id(r1, c1) || !id(r2, c2)) { ineff.push(k); continue; }
    if (comp[r1 * 64 + c1] === comp[r2 * 64 + c2]) ineff.push(k); else eff.add(k);
  }
  return { comp, n, eff, ineff };
}
function spanSize(sizes, a, b, t, doubled) {
  let w = (b - a + 2) * t;
  for (let i = a; i <= b; i++) w += sizes[i];
  for (let i = a + 1; i <= b; i++) if (doubled[i]) w += t;
  return w;
}
function doubledLines(L, eff) {
  const dv = new Array(L.cols.length + 1).fill(false), dh = new Array(L.rows.length + 1).fill(false);
  for (const k of eff) { const p = k.split(','); (p[0] === 'v' ? dv : dh)[+p[2 - (p[0] === 'v' ? 0 : 1)]] = true; }
  return { dv, dh };
}
function compBoxes(L, C, eff, extra) {
  const { dv, dh } = doubledLines(L, eff), box = [];
  for (let r = 0; r < L.rows.length; r++) for (let c = 0; c < L.cols.length; c++) {
    const k = C.comp[r * 64 + c]; if (k === undefined) continue;
    const b = box[k] || (box[k] = { c0: c, c1: c, r0: r, r1: r });
    b.c0 = Math.min(b.c0, c); b.c1 = Math.max(b.c1, c); b.r0 = Math.min(b.r0, r); b.r1 = Math.max(b.r1, r);
  }
  return box.map(b => ({ w: spanSize(L.cols, b.c0, b.c1, L.t, dv) + extra, d: spanSize(L.rows, b.r0, b.r1, L.t, dh) + extra }));
}
const fits = (b, bw, bd) => (b.w <= bw && b.d <= bd) || (b.w <= bd && b.d <= bw);

// L: {cols, rows, cells, h, t, f}. o: {cuts:{key:true}, ends:{key:'tab'|'pocket'}, bw, bd, joints, clearance, gap}
// Where a box spans several squares, its outside wall runs straight past the spot where the squares meet.
// Give that spot the same pattern and join the pieces into one run, so the holes carry on with no solid gap.
function joinRuns(P, H, xs, ys) {
  const nb = H.length, na = H[0].length;
  const hb = (j, i) => (j < 0 || j >= nb || i < 0 || i >= na) ? 0 : H[j][i];
  const same = (p, q) => p && q && p.key === q.key && p.bottom === q.bottom && p.fit === q.fit;
  const single = s => s.cand.length === 2 && s.cand.every(q => q[1]);
  for (let b = 0; b < nb; b++) for (let a = 0; a < na; a++) {
    if (P[b][a] || !single(xs[a]) || !single(ys[b])) continue;
    const h = hb(b, a);
    // straight wall along x through this spot
    const l = P[b][a - 1], r = P[b][a + 1];
    if (l && r && l.axis === 'x' && r.axis === 'x' && same(l, r) && hb(b, a - 1) === h && hb(b, a + 1) === h &&
        [b - 1, b + 1].every(j => hb(j, a) < h && hb(j, a) === hb(j, a - 1) && hb(j, a) === hb(j, a + 1))) { P[b][a] = Object.assign({}, l); continue; }
    // straight wall along y
    const d = b > 0 ? P[b - 1][a] : null, u = b < nb - 1 ? P[b + 1][a] : null;
    if (d && u && d.axis === 'y' && u.axis === 'y' && same(d, u) && hb(b - 1, a) === h && hb(b + 1, a) === h &&
        [a - 1, a + 1].every(i => hb(b, i) < h && hb(b, i) === hb(b - 1, i) && hb(b, i) === hb(b + 1, i))) P[b][a] = Object.assign({}, d);
  }
  // one id per straight run with the same settings and the same surroundings
  for (let b = 0; b < nb; b++) for (let a = 1; a < na; a++) {
    const p = P[b][a], q = P[b][a - 1];
    if (p && q && p.axis === 'x' && q.axis === 'x' && same(p, q) && hb(b, a) === hb(b, a - 1) &&
        hb(b - 1, a) === hb(b - 1, a - 1) && hb(b + 1, a) === hb(b + 1, a - 1)) p.gid = q.gid;
  }
  for (let a = 0; a < na; a++) for (let b = 1; b < nb; b++) {
    const p = P[b][a], q = P[b - 1][a];
    if (p && q && p.axis === 'y' && q.axis === 'y' && same(p, q) && hb(b, a) === hb(b - 1, a) &&
        hb(b, a - 1) === hb(b - 1, a - 1) && hb(b, a + 1) === hb(b - 1, a + 1)) p.gid = q.gid;
  }
}
function planParts(L, o) {
  const t = L.t, cl = o.clearance, nc = L.cols.length, nr = L.rows.length;
  const id = (r, c) => (r < 0 || r >= nr || c < 0 || c >= nc) ? 0 : L.cells[r][c];
  const ends = o.ends || {};
  const hasTabs = o.joints || Object.values(ends).includes('tab');
  const extra = hasTabs ? 6 : 0, M = 5;
  const userCuts = new Set(Object.keys(o.cuts || {}).filter(k => o.cuts[k]));
  // automatic cuts along whole lines, only when a part is too big for the plate
  let C = components(L, userCuts), cutSet = userCuts, auto = [], ok = true;
  if (!compBoxes(L, C, C.eff, extra).every(b => fits(b, o.bw - M, o.bd - M))) {
    let best = null;
    for (const [w, d] of [[o.bw, o.bd], [o.bd, o.bw]]) {
      const cg = groupSizes(L.cols, t, w - M - extra) , rg = groupSizes(L.rows, t, d - M - extra);
      if (!cg || !rg) continue;
      const add = [];
      cg.slice(1).forEach(([i]) => { for (let r = 0; r < nr; r++) if (id(r, i - 1) && id(r, i)) add.push(`v,${r},${i}`); });
      rg.slice(1).forEach(([j]) => { for (let c = 0; c < nc; c++) if (id(j - 1, c) && id(j, c)) add.push(`h,${j},${c}`); });
      const set = new Set([...userCuts, ...add]), C2 = components(L, set);
      const good = compBoxes(L, C2, C2.eff, extra).every(b => fits(b, o.bw - M, o.bd - M));
      if (!best || (good && !best.good) || (good === best.good && C2.n < best.C.n)) best = { set, C: C2, add, good };
    }
    if (best) { cutSet = best.set; C = best.C; auto = best.add.filter(k => !userCuts.has(k)); ok = best.good; }
    else ok = false;
  }
  const eff = C.eff, { dv, dh } = doubledLines(L, eff);
  const cutAt = k => eff.has(k);
  // fine grid: wall strips (split in two halves on lines that carry a cut) and pocket strips
  const xs = [], ys = []; let x = 0;
  const lineX = [];
  for (let i = 0; i <= nc; i++) {
    const s0 = x;
    if (dv[i]) { xs.push({ a: x, b: x + t, line: i, cand: [[i - 1, 1], [i, 0]] }); x += t; xs.push({ a: x, b: x + t, line: i, cand: [[i, 1], [i - 1, 0]] }); x += t; }
    else { xs.push({ a: x, b: x + t, line: i, cand: [[i - 1, 1], [i, 1]] }); x += t; }
    lineX.push({ a: s0, mid: dv[i] ? s0 + t : null, b: x });
    if (i < nc) { xs.push({ a: x, b: x + L.cols[i], cand: [[i, 1]], cell: i }); x += L.cols[i]; }
  }
  let y = 0; const lineY = [], rowY = [];
  for (let j = nr; j >= 0; j--) { // y grows toward the back; line j sits between row j-1 (back) and row j (front)
    const s0 = y;
    if (dh[j]) { ys.push({ a: y, b: y + t, line: j, cand: [[j, 1], [j - 1, 0]] }); y += t; ys.push({ a: y, b: y + t, line: j, cand: [[j - 1, 1], [j, 0]] }); y += t; }
    else { ys.push({ a: y, b: y + t, line: j, cand: [[j - 1, 1], [j, 1]] }); y += t; }
    lineY[j] = { a: s0, mid: dh[j] ? s0 + t : null, b: y };
    if (j > 0) { rowY[j - 1] = { a: y, b: y + L.rows[j - 1] }; ys.push({ a: y, b: y + L.rows[j - 1], row: j - 1, cand: [[j - 1, 1]] }); y += L.rows[j - 1]; }
  }
  const colX = []; xs.forEach(s => { if (s.cell !== undefined) colX[s.cell] = { a: s.a, b: s.b }; });
  const W = x, D = y;
  const vCut = (r, c1, c2) => cutAt(`v,${r},${Math.max(c1, c2)}`);
  const hCut = (c, r1, r2) => cutAt(`h,${Math.max(r1, r2)},${c}`);
  // which cells a grid node "sees": its own side always, the far side of a split wall only through uncut edges
  const node = [];
  for (let b = 0; b < ys.length; b++) {
    const row = [];
    for (let a = 0; a < xs.length; a++) {
      const list = [], ox = xs[a].cand.find(q => q[1]), oy = ys[b].cand.find(q => q[1]);
      for (const [cx, xo] of xs[a].cand) for (const [ry, yo] of ys[b].cand) {
        // reaching across a split wall needs a filled cell on this side and an uncut edge
        let inc = true;
        if (!xo && yo) inc = !!id(ry, ox[0]) && !vCut(ry, ox[0], cx);
        else if (xo && !yo) inc = !!id(oy[0], cx) && !hCut(cx, oy[0], ry);
        else if (!xo && !yo) inc = !!id(oy[0], ox[0]) && (
          (!!id(oy[0], cx) && !vCut(oy[0], ox[0], cx) && !hCut(cx, oy[0], ry)) ||
          (!!id(ry, ox[0]) && !hCut(ox[0], oy[0], ry) && !vCut(ry, ox[0], cx)));
        list.push(inc && id(ry, cx) ? [ry, cx] : null);
      }
      row.push(list);
    }
    node.push(row);
  }
  const base = { xs: [xs[0].a, ...xs.map(s => s.b)], ys: [ys[0].a, ...ys.map(s => s.b)] };
  const parts = [];
  for (let k = 0; k < C.n; k++) {
    const H = node.map(row => row.map(list => {
      const v = list.map(q => q && C.comp[q[0] * 64 + q[1]] === k ? id(q[0], q[1]) : 0);
      if (v.every(z => z === v[0])) return v[0] ? L.f : 0;
      return Math.max(...v.map(z => z ? L.h[z] : 0));
    }));
    // wall patterns: outside walls take their box's pattern; a shared wall only when both boxes use the same one
    let P = null;
    if (L.pat || L.walls) {
      L.pat = L.pat || {};
      P = node.map((row, b) => row.map((list, a) => {
        const xLine = xs[a].cand.length === 2, yLine = ys[b].cand.length === 2;
        if (xLine === yLine || H[b][a] <= L.f) return null;
        if ((xLine && !xs[a].cand.every(q => q[1])) || (yLine && !ys[b].cand.every(q => q[1]))) return null; // cut seam
        const v = list.map(q => q && C.comp[q[0] * 64 + q[1]] === k ? id(q[0], q[1]) : 0);
        // a wall picked on the plan wins over the box rule
        const wk = xLine ? `v,${ys[b].row},${xs[a].line}` : `h,${ys[b].line},${xs[a].cell}`, ov = L.walls && L.walls[wk];
        let pk, bottom = PERF.bottom;
        let fit = false;
        if (ov) { pk = ov.pattern; bottom = ov.bottom; fit = true; }
        else pk = (v[0] && v[1]) ? (L.pat[v[0]] === L.pat[v[1]] ? L.pat[v[0]] : null) : L.pat[v[0] || v[1]];
        return pk && pk !== 'none' ? { key: pk, axis: yLine ? 'x' : 'y', gid: b + ',' + a, bottom, fit } : null;
      }));
    }
    if (P) joinRuns(P, H, xs, ys);
    parts.push({ add: [], cut: [], joints: 0, grid: { xs: base.xs, ys: base.ys, H, P, patOpts: L.patOpts } });
  }
  const js = jointSize(t, cl);
  const count = len => len >= 2 * js.width + 30 ? 2 : 1;
  const centers = (v0, len) => { const k = count(len); return Array.from({ length: k }, (_, i) => v0 + len * (2 * i + 1) / (2 * k)); };
  // joints on cuts
  let missing = 0;
  if (o.joints) for (const k of eff) {
    const p = k.split(','), A = +p[1], B = +p[2];
    let P, Q, axis, seam, sign, v0, len, roomP, roomQ;
    if (p[0] === 'v') { P = [A, B - 1]; Q = [A, B]; axis = 'x'; seam = lineX[B].mid; sign = 1; v0 = rowY[A].a; len = L.rows[A]; roomP = L.cols[B - 1]; roomQ = L.cols[B]; }
    else { P = [A - 1, B]; Q = [A, B]; axis = 'y'; seam = lineY[A].mid; sign = -1; v0 = colX[B].a; len = L.cols[B]; roomP = L.rows[A - 1]; roomQ = L.rows[A]; }
    const iP = id(...P), iQ = id(...Q), H = Math.min(L.h[iP], L.h[iQ]);
    let tab = P, sock = Q, room = roomQ;
    if (L.h[iP] < L.h[iQ]) { tab = Q; sock = P; sign = -sign; room = roomP; }
    if (len < js.width + 4 || room < js.depth + 2) { missing++; continue; }
    const kt = C.comp[tab[0] * 64 + tab[1]], ks = C.comp[sock[0] * 64 + sock[1]];
    for (const v of centers(v0, len)) {
      const R = jointRects(axis, sign, seam, v, H, t, cl);
      parts[kt].add.push(...R.tab); parts[ks].add.push(...R.housing); parts[ks].cut.push(...R.cavity);
      parts[kt].joints++; parts[ks].joints++;
    }
  }
  // tabs and pockets on outside walls, for parts you print later
  const endInfo = {};
  for (const k of Object.keys(ends)) {
    const kind = ends[k]; if (kind !== 'tab' && kind !== 'pocket') continue;
    const [c1, c2] = edgeCells(k), a1 = id(...c1), a2 = id(...c2);
    if (!!a1 === !!a2) { endInfo[k] = { status: 'invalid' }; continue; }
    const own = a1 ? c1 : c2, p = k.split(','), A = +p[1], B = +p[2];
    let axis, out, face, v0, len, room, thick, side;
    if (p[0] === 'v') {
      axis = 'x'; v0 = rowY[A].a; len = L.rows[A]; room = L.cols[own[1]]; thick = t;
      // on a split line the wall next to an empty square is only the near half
      if (a1) { out = 1; face = dv[B] ? lineX[B].mid : lineX[B].b; side = 'right'; } else { out = -1; face = dv[B] ? lineX[B].mid : lineX[B].a; side = 'left'; }
    } else {
      axis = 'y'; v0 = colX[B].a; len = L.cols[B]; room = L.rows[own[0]]; thick = t;
      if (a1) { out = -1; face = dh[A] ? lineY[A].mid : lineY[A].a; side = 'front'; } else { out = 1; face = dh[A] ? lineY[A].mid : lineY[A].b; side = 'back'; }
    }
    const kk = C.comp[own[0] * 64 + own[1]], H = L.h[id(...own)];
    if (len < js.width + 4 || (kind === 'pocket' && room < js.depth + thick)) { endInfo[k] = { status: 'nospace', part: kk, kind, side }; continue; }
    const pos = centers(0, len);
    for (const off of pos) {
      if (kind === 'tab') { parts[kk].add.push(...jointRects(axis, out, face, v0 + off, H, t, cl).tab); }
      else { const R = jointRects(axis, -out, face, v0 + off, H, t, cl); parts[kk].add.push(...R.housing); parts[kk].cut.push(...R.cavity); }
      parts[kk].joints++;
    }
    endInfo[k] = { status: 'ok', part: kk, kind, side, pos, len, cell: own, height: H };
  }
  // meshes
  const gcx = W / 2, gcy = D / 2, gap = o.gap || 0;
  const pieces = parts.map((P, k) => {
    const g = raster(P.grid, P.add, P.cut), tris = meshFromHeights(g);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, hz = 0;
    g.H.forEach((row, b) => row.forEach((h, a) => { if (!h) return; hz = Math.max(hz, h);
      x0 = Math.min(x0, g.xs[a]); x1 = Math.max(x1, g.xs[a + 1]); y0 = Math.min(y0, g.ys[b]); y1 = Math.max(y1, g.ys[b + 1]); }));
    let dx = (x0 + x1) / 2 - gcx, dy = (y0 + y1) / 2 - gcy; const l = Math.hypot(dx, dy);
    if (C.n < 2 || l < 1e-6) { dx = 0; dy = 0; } else { dx = dx / l * gap * 1.4; dy = dy / l * gap * 1.4; }
    return { tris, grid: g, joints: P.joints, ax: 0, ay: 0, ex: dx, ey: dy, x0, x1, y0, y1, hz, vol: meshVolume(tris) };
  });
  pieces.forEach(p => { if (!fits({ w: p.x1 - p.x0, d: p.y1 - p.y0 }, o.bw, o.bd)) ok = false; });
  return { pieces, ok, W, D, comp: C.comp, eff: [...eff], ineff: C.ineff, auto, missing, endInfo };
}
if (typeof module !== 'undefined') Object.assign(module.exports, { HOLE, holeLimits, clampHole, fitBottom, PERF, PATTERNS, PATTERN_SIZES, planParts, raster, jointRects, jointSize, components, edgeCells });
