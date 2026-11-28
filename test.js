const g = require('./gen.js'), fs = require('fs');
function check(L, label) {
  const hh = g.buildHeights(L), t = g.meshFromHeights(hh);
  const e = new Map(), k = (i) => [t[i], t[i + 1], t[i + 2]].map(v => v.toFixed(3)).join(',');
  for (let i = 0; i < t.length; i += 9) for (let j = 0; j < 3; j++) {
    const a = k(i + j * 3), b = k(i + ((j + 1) % 3) * 3);
    e.set(a + '>' + b, (e.get(a + '>' + b) || 0) + 1);
  }
  let bad = 0;
  for (const [key, n] of e) { const [a, b] = key.split('>'); if ((e.get(b + '>' + a) || 0) !== n) bad++; }
  // brute-force volume from the heightfield
  let v = 0;
  hh.H.forEach((row, b) => row.forEach((h, a) => v += h * (hh.xs[a + 1] - hh.xs[a]) * (hh.ys[b + 1] - hh.ys[b])));
  console.log(label, 'tris', t.length / 9, 'unmatched edges', bad, 'vol', g.meshVolume(t).toFixed(1), 'expected', v.toFixed(1));
  return t;
}
const h = { 1: 95, 2: 30, 3: 60, 4: 18 };
const t1 = check({ cols: [60, 78, 50], rows: [78, 36], cells: [[1, 2, 3], [4, 4, 4]], h, t: 1.35, f: 1 }, 'everyday');
check({ cols: [70, 70, 70], rows: [60, 60, 60], cells: [[1, 0, 0], [2, 0, 0], [3, 3, 4]], h, t: 1.35, f: 1 }, 'L-shape');
check({ cols: [40, 40], rows: [40, 40], cells: [[1, 0], [0, 1]], h, t: 1.35, f: 1 }, 'checker');
check({ cols: [40, 40, 40], rows: [40, 40, 40], cells: [[1, 1, 1], [1, 2, 1], [1, 1, 1]], h, t: 1.35, f: 1 }, 'ring');
console.log(JSON.stringify(g.splitPlan([60, 78, 50], [78, 36], 1.35, 175, 175)));
console.log(JSON.stringify(g.splitPlan([60, 78, 50], [78, 36], 1.35, 215, 215)));
console.log(JSON.stringify(g.splitPlan([260], [78], 1.35, 215, 215)));
fs.writeFileSync('test-output.zip', g.zipStore([{ name: 'organizer.stl', data: g.stlBinary(t1) }, { name: 'print-notes.txt', data: new TextEncoder().encode('hi') }]));
