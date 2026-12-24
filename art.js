/*
  Dish drawings, seen from above, written as code.
  ART.draw(dish) returns an <svg> string. Every drawing fits a circle of radius 100 around 0,0.
  A dish picks one with "art" in menu.json; without it we look at the name, then fall back to a covered pot.
*/
const ART = (() => {
  /* ---------- Small tools ---------- */
  // Repeatable randomness, so a dish looks the same every time.
  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = (text) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7) >>> 0;
  const f = (n) => Math.round(n * 10) / 10;
  const polar = (r, deg) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join("");
  const circle = (x, y, r, fill, more = "") => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${more}/>`;
  const ellipse = (x, y, rx, ry, turn, fill, more = "") => `<ellipse rx="${f(rx)}" ry="${f(ry)}" transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})" fill="${fill}" ${more}/>`;
  const ring = (r, color, width, more = "") => `<circle r="${r}" fill="none" stroke="${color}" stroke-width="${width}" ${more}/>`;
  const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
  const line = (d, color, width, more = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const at = (x, y, turn, inside, size = 1) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)}) scale(${size})">${inside}</g>`;

  // A smooth closed shape through points.
  function smooth(points) {
    const n = points.length;
    let d = `M${f(points[0][0])} ${f(points[0][1])}`;
    for (let i = 0; i < n; i++) {
      const [a, b, c, e] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]];
      d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
    }
    return d + "Z";
  }
  function blob(rx, ry, seed, wobble = 0.16, n = 8) {
    const r = random(seed);
    return smooth(Array.from({ length: n }, (_, i) => {
      const k = 1 - wobble + r() * wobble * 2, [x, y] = polar(1, i * 360 / n);
      return [x * rx * k, y * ry * k];
    }));
  }
  // One bite-size piece: dark edge, body, soft highlight.
  function chunk(x, y, rx, ry, turn, [dark, body, light], seed, wobble) {
    const d = blob(rx, ry, seed, wobble);
    return at(x, y, turn,
      path(d, dark, 'transform="translate(1.5 3.5) scale(1.06)"') + path(d, body) +
      path(blob(rx * .56, ry * .42, seed + 9, .2), light, `transform="translate(${f(-rx * .16)} ${f(-ry * .3)})" opacity=".75"`));
  }
  // Points spread evenly inside a circle.
  function spread(n, radius, seed, jitter = 5) {
    const r = random(seed);
    return Array.from({ length: n }, (_, i) => {
      const [x, y] = polar(radius * Math.sqrt((i + .5) / n), i * 137.5);
      return [x + (r() - .5) * jitter * 2, y + (r() - .5) * jitter * 2, r() * 360, r()];
    });
  }

  /* ---------- Things to eat from ---------- */
  const plate = (rim = "#fffdf6", edge = "#2b4c9b") =>
    circle(0, 0, 98, edge) + circle(0, 0, 94, rim) + circle(0, 0, 72, "#000", 'opacity=".07"') + circle(0, 1.5, 70, rim) + ring(83, edge, 1.2, 'opacity=".45"');
  const bowl = (outside, inside, lip) =>
    circle(0, 0, 97, outside) + circle(0, 0, 93, lip) + circle(0, 0, 85, inside) + circle(0, 4, 80, "#000", 'opacity=".16"');
  const steel = () =>
    circle(0, 0, 98, "#8e9aa3") + circle(0, 0, 95, "url(#art-steel)") + circle(0, 0, 80, "#aab4bb") + circle(0, 1.5, 79, "url(#art-steel-in)");
  const board = () =>
    circle(0, 0, 98, "#8a4f22") + circle(0, 0, 95, "#c98343") +
    [-62, -31, 0, 31, 62].map((y) => line(`M${-Math.sqrt(8600 - y * y)} ${y}H${Math.sqrt(8600 - y * y)}`, "#a8652d", 1.6, 'opacity=".55"')).join("");
  const karahi = (metal = "#3a3f4a", inside = "#565d6b") =>
    [0, 180].map((a) => at(0, 0, a, line("M80 -20C104 -20 104 20 80 20", metal, 9))).join("") +
    circle(0, 0, 90, metal) + circle(0, 0, 86, inside) + circle(0, 0, 80, metal);

  /* ---------- Garnish ---------- */
  const leaf = (x, y, turn, size = 1, [body, vein] = ["#2f8a45", "#a9da7f"]) =>
    at(x, y, turn, path("M-13 0C-7 -9 6 -9 14 0C6 9 -7 9 -13 0Z", body) + line("M-11 0H11", vein, 1.3), size);
  const mint = (x, y, turn, size = 1) => at(x, y, turn, leaf(-7, -5, 30) + leaf(8, -5, 150) + leaf(0, 8, 90, .9), size);
  const curryLeaf = (x, y, turn, size = 1) => leaf(x, y, turn, size, ["#23683a", "#7fb867"]);
  const chilli = (x, y, turn, size = 1, red = "#e0301e") => at(x, y, turn,
    path("M-20 -4C-8 -9 12 -6 24 6C10 7 -8 9 -20 5Z", red) + line("M-13 -2C-4 -5 5 -3 11 0", "#fff", 1.8, 'opacity=".5"') + line("M-20 0C-25 -1 -27 -4 -29 -8", "#3c8f3f", 4), size);
  const chilliRing = (x, y, size = 1, red = "#e0301e") => at(x, y, 0, circle(0, 0, 5.5, red) + circle(0, 0, 3, "#ffd9a8") + circle(-.8, .4, .9, "#f3a03c") + circle(1, -.7, .9, "#f3a03c"), size);
  const onion = (x, y, r, turn = 0) => at(x, y, turn, [r, r * .68].map((k) => ring(f(k), "#a8326e", 2.6) + ring(f(k - 1.5), "#f7d3e4", 1.8)).join(""));
  const lemon = (x, y, turn, size = 1) => at(x, y, turn,
    path("M-20 0A20 20 0 0 1 20 0Z", "#f2c21a") + path("M-17 -1.6A17 17 0 0 1 17 -1.6Z", "#fff6c9") +
    [-150, -120, -90, -60, -30].map((a) => { const [x1, y1] = polar(14.5, a - 11), [x2, y2] = polar(14.5, a + 11), [x0, y0] = polar(4, a); return path(`M${f(x0)} ${f(y0 - 1.6)}L${f(x1)} ${f(y1 - 1.6)}L${f(x2)} ${f(y2 - 1.6)}Z`, "#ffdf4f"); }).join(""), size);
  const egg = (x, y, r, seed) => at(x, y, 0,
    path(blob(r, r * .92, seed, .13, 9), "#d9b98a", 'transform="translate(1 3)" opacity=".6"') + path(blob(r, r * .92, seed, .13, 9), "#fffdf5") +
    circle(-1, 0, r * .42, "#f0940f") + circle(-1, -1, r * .38, "#ffb61f") + ellipse(-r * .16, -r * .17, r * .13, r * .07, -35, "#fff", 'opacity=".9"'));
  const rice = (n, radius, seed, colors, size = 1) => spread(n, radius, seed, 4).map(([x, y, turn, k]) => ellipse(x, y, 7.5 * size, 2.7 * size, turn, colors[Math.floor(k * colors.length)])).join("");
  const cubes = (n, radius, seed, colors, size) => spread(n, radius, seed, 9).map(([x, y, turn, k]) => {
    const c = colors[Math.floor(k * colors.length)];
    return at(x, y, turn, `<rect x="${-size / 2 + .8}" y="${-size / 2 + 1.8}" width="${size}" height="${size}" rx="2" fill="#5a2a0a" opacity=".3"/><rect x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" rx="2" fill="${c}"/><path d="M${-size / 2 + 2} ${-size / 2 + 1.6}h${size - 4}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>`);
  }).join("");
  const peas = (n, radius, seed) => spread(n, radius, seed, 9).map(([x, y]) => circle(x + .6, y + 1.4, 4.6, "#3c6b1e", 'opacity=".5"') + circle(x, y, 4.5, "#79b83a") + circle(x - 1.2, y - 1.4, 1.4, "#d3f09a")).join("");
  const shine = (x, y, rx, ry, turn = -30, o = .45) => ellipse(x, y, rx, ry, turn, "#fff", `opacity="${o}"`);

  /* ---------- Noodles, seafood, fruit and cups ---------- */
  // A tangle of noodles: each strand has a dark edge so the pile has depth.
  function strands(n, radius, seed, colors, edge, width) {
    return spread(n, radius, seed, 6).map(([x, y, turn, k]) => {
      const d = `M-24 ${f(4 + k * 6)}C-14 ${f(-12 - k * 10)} 12 ${f(-14 - k * 6)} 24 ${f(4 - k * 4)}`;
      return at(x * .82, y * .82, turn, line(d, edge, width + 1.8) + line(d, colors[Math.floor(k * colors.length)], width) + line(d, "#fff", 1.2, 'opacity=".4" transform="translate(0 -1.2)"'));
    }).join("");
  }
  const shrimp = (x, y, turn, size, seed) => at(x, y, turn + seed % 7, line("M-15 8C-16 -14 14 -17 16 4", "#8a2a0b", 14, 'opacity=".45" transform="translate(1 4)"') + line("M-15 8C-16 -14 14 -17 16 4", "#ee7440", 13) + line("M-14 6C-14 -11 12 -14 14 3", "#ffb48a", 5) + line("M-13 -5L-7 0M-3 -12L-1 -5M8 -11L5 -4", "#d9552a", 2.2) + path("M16 4L25 14L17 13L10 17Z", "#d9402a"), size);
  const berry = (x, y, turn, size) => at(x, y, turn, path("M0 17C-17 6 -17 -10 -7 -12C-3 -13 3 -13 7 -12C17 -10 17 6 0 17Z", "#7f0f24", 'transform="translate(1 3)" opacity=".5"') + path("M0 17C-17 6 -17 -10 -7 -12C-3 -13 3 -13 7 -12C17 -10 17 6 0 17Z", "#e42f3e") + [[-6, -3], [6, -3], [0, 4], [-3, 10], [0, -7]].map(([a, b]) => circle(a, b, 1.2, "#ffd7a0")).join("") + path("M-9 -12L-3 -10L0 -17L3 -10L9 -12L3 -5H-3Z", "#4aa04b"), size);
  const citrus = (x, y, r, peel, flesh) => at(x, y, 12, circle(1, 3, r, "#3a1a06", 'opacity=".3"') + circle(0, 0, r, peel) + circle(0, 0, r * .87, "#fffbe6") + many(8, (i) => { const [a, b] = polar(r * .78, i * 45 - 17), [c, d] = polar(r * .78, i * 45 + 17), [e, g] = polar(r * .14, i * 45); return path(`M${f(e)} ${f(g)}L${f(a)} ${f(b)}Q${f(polar(r * .88, i * 45)[0])} ${f(polar(r * .88, i * 45)[1])} ${f(c)} ${f(d)}Z`, flesh); }));
  const ice = (x, y, turn) => at(x, y, turn, `<rect x="-14" y="-14" width="28" height="28" rx="6" fill="#fff" opacity=".38"/><rect x="-14" y="-14" width="28" height="28" rx="6" fill="none" stroke="#fff" stroke-width="2" opacity=".75"/><path d="M-8 -7H4M-8 -7V2" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`);
  const straw = (x, y, turn, color, stripe, width = 5) => at(x, y, turn, `<rect x="-6" y="${-width + 4}" width="76" height="${2 * width}" rx="${width}" fill="#2b0a10" opacity=".25"/><rect x="-6" y="${-width}" width="76" height="${2 * width}" rx="${width}" fill="${color}"/><path d="M8 ${-width}l5 ${2 * width}M24 ${-width}l5 ${2 * width}M40 ${-width}l5 ${2 * width}M56 ${-width}l5 ${2 * width}" stroke="${stripe}" stroke-width="5"/>` + ellipse(-4, 0, 3.4, width, 0, "#2b0a10", 'opacity=".55"'));
  const bean = (x, y, turn, size = 1) => at(x, y, turn, ellipse(1, 3, 11, 7.6, 0, "#2a0f06", 'opacity=".3"') + ellipse(0, 0, 11, 7.6, 0, "#5a2a14") + ellipse(-2, -2, 7, 3.4, 0, "#8a4a2a", 'opacity=".7"') + line("M-9 1C-3 -4 3 4 9 -1", "#2a0f06", 2), size);
  // A cup on its saucer, and a glass on its coaster. Both from above, like the plates.
  const cup = (color, shade, deep, drink, top) =>
    circle(0, 0, 98, shade) + circle(0, 0, 95, "#fffdf6") + circle(0, 0, 90, color, 'opacity=".16"') + ring(86, color === "#fffdf6" ? "#d2412a" : color, 3) + circle(0, 4, 68, "#3a1a10", 'opacity=".22"') +
    at(0, 0, -38, `<rect x="58" y="-10" width="36" height="24" rx="11" fill="#3a1a10" opacity=".22"/>` + line("M60 -12H78A11 11 0 0 1 78 12H60", shade, 11) + line("M60 -12H78A11 11 0 0 1 78 12H60", color, 7)) + circle(0, 0, 66, shade) + circle(0, -1, 64, color) + circle(0, 0, 57, shade) + circle(0, 0, 55, deep) + circle(0, 2, 53, drink) + top + line("M-50 -36A62 62 0 0 1 -26 -56", "#fff", 3, 'opacity=".55"');
  const glass = (coaster, deep, drink, top) =>
    circle(0, 0, 98, "#2b1a10", 'opacity=".25"') + circle(0, -1, 97, coaster) + ring(89, "#fffdf6", 2.4, 'stroke-dasharray="7 7" opacity=".8"') + circle(0, 5, 72, "#1a0a06", 'opacity=".28"') + circle(0, 0, 71, "#e6f3f6") + ring(68, "#a9cdd6", 2) + circle(0, 0, 63, "#bfdde4") + circle(0, 0, 61, deep) + circle(0, 2, 58, drink) + top + line("M-60 -28A66 66 0 0 1 -28 -60", "#fff", 5) + line("M62 24A66 66 0 0 1 48 45", "#fff", 4, 'opacity=".8"');

  /* ---------- The dishes ---------- */
  const flakyBread = (x, y, r, seed, turn) => {
    const wobbly = random(seed);
    let swirl = "", d = "";
    for (let a = 0; a <= 360 * 4.4; a += 15) {
      const [px, py] = polar(3 + (r - 9) * a / (360 * 4.4) + (wobbly() - .5) * 1.5, a);
      d += (a ? "L" : "M") + f(px) + " " + f(py);
    }
    swirl = line(d, "#b8691f", 2.6, 'opacity=".75"') + line(d, "#ffe9b0", 1.9, 'transform="translate(-1.4 -2)" opacity=".9"');
    const char = spread(7, r * .8, seed + 3, 6).map(([cx, cy, t, k]) => ellipse(cx, cy, 4 + k * 5, 2.6 + k * 2, t, "#8f4312", 'opacity=".62"')).join("");
    return at(x, y, turn, path(blob(r, r, seed, .045, 14), "#7c3c10", 'transform="translate(1.5 4.5)" opacity=".5"') + path(blob(r, r, seed, .045, 14), "#e9ad4d") + circle(0, 0, r * .8, "#f3c56c") + swirl + char);
  };

  const drumstick = (x, y, turn, seed, size = 1) => {
    const crust = ["#a14d0e", "#df8a26", "#f7bd5b"];
    const body = "M-34 -2C-36 -22 -14 -30 4 -22C18 -16 26 -9 40 -6L40 7C24 10 16 18 2 23C-16 29 -33 20 -34 -2Z";
    return at(x, y, turn,
      at(46, 0, 0, `<rect x="-10" y="-5.5" width="22" height="11" rx="5" fill="#fff3da"/>` + circle(13, -4.5, 6, "#fff3da") + circle(13, 4.5, 6, "#fff3da") + line("M-6 4H10", "#dcc295", 2)) +
      path(body, crust[0], 'transform="translate(1 5)"') + path(body, crust[1]) +
      spread(26, 26, seed, 6).map(([cx, cy, t, k]) => ellipse(cx * .95 - 4, cy * .74, 3 + k * 4.5, 2 + k * 2.6, t, k > .5 ? crust[2] : "#c56f17", 'opacity=".85"')).join("") +
      line("M-24 -9C-20 -18 -8 -20 0 -17", "#ffe2a3", 3.4, 'opacity=".8"'), size);
  };

  const DISHES = {
    parotta: { ground: "#ffc93c", draw: () =>
      circle(0, 0, 98, "#1c5a33") + circle(0, 0, 95, "#3a934d") + many(11, (i) => line(`M${-78 + i * 15} -${f(Math.sqrt(8400 - (-78 + i * 15) ** 2))}L${-70 + i * 14} ${f(Math.sqrt(8400 - (-70 + i * 14) ** 2))}`, "#2c7a40", 1.6)) + line("M-94 -8C-40 4 40 4 94 -4", "#a5d77a", 3.4) +
      flakyBread(-22, 22, 53, 4, 0) + flakyBread(24, -22, 53, 12, 70) },

    biryani: { ground: "#ffb52e", garnish: "herb", draw: () =>
      circle(0, 0, 98, "#8c4517") + circle(0, 0, 95, "url(#art-copper)") + circle(0, 0, 82, "#7a3a12") + circle(0, 1, 80, "#e8a437") +
      rice(230, 72, 21, ["#fff3cf", "#fff8e4", "#ffe08a", "#f9b63c", "#ef8f1f"]) +
      chunk(-24, -20, 30, 21, -25, ["#6e2a0c", "#b9551b", "#e8913f"], 5) + chunk(30, 28, 27, 19, 35, ["#6e2a0c", "#b9551b", "#e8913f"], 8) +
      at(28, -30, 20, ellipse(1, 3, 20, 16, 0, "#7a3a12", 'opacity=".4"') + ellipse(0, 0, 20, 16, 0, "#fffdf5") + circle(1, 0, 9, "#f5a21b") + circle(-1, -2, 5, "#ffc64a")) +
      at(-32, 34, -30, ellipse(1, 3, 20, 16, 0, "#7a3a12", 'opacity=".4"') + ellipse(0, 0, 20, 16, 0, "#fffdf5") + circle(1, 0, 9, "#f5a21b") + circle(-1, -2, 5, "#ffc64a")) +
      [[4, 2, 10], [-54, 2, 80], [56, -4, 120], [2, 56, 40], [-6, -58, 200]].map(([x, y, t]) => mint(x, y, t, .85)).join("") +
      [[14, 12, 20], [-10, 20, 100], [48, 10, 60], [-48, -34, 10], [10, -52, 150]].map(([x, y, t]) => at(x, y, t, line("M-9 0C-4 -5 3 4 9 -2", "#7a2f0c", 2.8))).join("") },

    dosa: { ground: "#ff9478", garnish: "herb", draw: () =>
      steel() +
      at(-4, 9, -34,
        `<rect x="-88" y="-17" width="176" height="44" rx="21" fill="#59606a" opacity=".35"/>` +
        path("M-84 -20C-40 -29 40 -29 86 -19C93 -8 93 8 86 19C40 25 -40 25 -84 20C-91 8 -91 -8 -84 -20Z", "#d98a2b") + path("M-82 -18C-40 -27 40 -27 84 -17C88 -10 88 -4 86 2C40 -6 -40 -6 -86 2C-88 -6 -86 -12 -82 -18Z", "#f6c268") +
        many(15, (i) => line(`M${-72 + i * 10} ${-19 - (i % 3)}C${-66 + i * 10} -8 ${-66 + i * 10} 8 ${-73 + i * 10} 18`, i % 2 ? "#b8651a" : "#f9d58d", i % 2 ? 1.6 : 2.2, 'opacity=".6"')) +
        ellipse(-30, -4, 26, 7, -3, "#b8651a", 'opacity=".45"') + ellipse(34, 3, 30, 6, 4, "#b8651a", 'opacity=".4"') +
        line("M-86 0C-40 -8 40 -8 88 0", "#8f4712", 2.4, 'opacity=".7"'), .93) +
      [[-46, -44, "#fbf7e6", "#e4ddbf"], [6, -62, "#e4482a", "#b52e17"], [54, 50, "#e2961f", "#b56d10"]].map(([x, y, c, d], i) =>
        circle(x + 1, y + 4, 24, "#59606a", 'opacity=".4"') + circle(x, y, 24, "#7f8b94") + circle(x, y, 22.5, "url(#art-steel)") + circle(x, y, 18.5, d) + circle(x, y + 1.5, 17, c) +
        (i === 2 ? circle(x - 5, y + 2, 4, "#c0391b") + circle(x + 6, y - 5, 3, "#c0391b") : line(`M${x - 7} ${y - 3}C${x - 2} ${y - 8} ${x + 4} ${y - 8} ${x + 8} ${y - 4}`, "#fff", 2, 'opacity=".5"')) + curryLeaf(x + 2, y + 5, 25 + i * 60, .55)).join("") },

    chickengravy: { ground: "#ffc93c", garnish: "herb", draw: () =>
      karahi() + circle(0, 0, 77, "#a92f0e") + circle(0, 2, 74, "#d94e18") +
      line("M-60 -20C-40 -52 20 -60 52 -30M-54 34C-24 62 34 58 58 22", "#f28a2e", 9, 'opacity=".7"') +
      chunk(-28, -20, 27, 21, 20, ["#8a2a0b", "#ef8a33", "#ffc67a"], 3) + chunk(28, -26, 23, 19, -30, ["#8a2a0b", "#e97b28", "#ffbd6b"], 14) + chunk(24, 26, 28, 20, 15, ["#8a2a0b", "#ef8a33", "#ffc67a"], 25) + chunk(-28, 32, 21, 18, 60, ["#8a2a0b", "#e97b28", "#ffbd6b"], 31) +
      line("M-6 -56C22 -52 -26 -8 2 0C26 8 -8 34 2 58", "#fff1d3", 4.6) +
      spread(12, 66, 4, 6).map(([x, y, , k]) => circle(x, y, 2 + k * 2, "#ffb52e", 'opacity=".9"')).join("") +
      mint(2, 3, 20, 1.05) + leaf(-54, 4, 70, .8) + leaf(54, 0, 110, .8) + shine(-44, -44, 16, 4, -42, .4) },

    mutton: { ground: "#ff9478", garnish: "chilli", draw: () =>
      circle(0, 0, 98, "#8a5a14") + circle(0, 0, 95, "#e9b949") + ring(90, "#fff0b8", 2, 'opacity=".7"') + circle(0, 0, 84, "#8a5a14") + circle(0, 3, 80, "#3b2018") +
      spread(17, 62, 9, 5).map(([x, y, t, k], i) => chunk(x, y, 17 + k * 4, 14 + k * 3, t, ["#2d0f07", ["#86401d", "#74331a", "#9a4d22"][i % 3], "#d18a4c"], 40 + i, .2)).join("") +
      onion(-26, 22, 15, 10) + onion(34, -24, 13, 50) +
      [[-6, -8, 20], [30, 34, 110], [-46, -20, 70], [8, 54, 10], [-16, -54, 150], [56, 6, 60]].map(([x, y, t]) => curryLeaf(x, y, t, .95)).join("") +
      chilliRing(14, 12) + chilliRing(-46, 40) + chilliRing(6, -36) + chilliRing(58, -26) },

    beef: { ground: "#8fcde8", garnish: "chilli", draw: () =>
      plate("#fffdf6", "#d2412a") + ellipse(1, 5, 64, 60, 0, "#3f1d10", 'opacity=".25"') +
      spread(24, 52, 17, 4).map(([x, y, t, k], i) => chunk(x, y, 19 + k * 4, 9.5 + k * 2, t, ["#35120a", ["#70301a", "#5d2615", "#83401f"][i % 3], "#bd774a"], 70 + i, .15)).join("") +
      spread(11, 50, 5, 9).map(([x, y, t]) => at(x, y, t, line("M-9 1C-3 -4 4 -4 9 0", "#fff4dc", 4.2))).join("") +
      [[-20, -26, 20], [26, 18, 100], [-14, 38, 160], [34, -30, 50]].map(([x, y, t]) => curryLeaf(x, y, t, .95)).join("") + chilli(4, 0, 30, .75) + lemon(62, 48, -40, .85) },

    fish65: { ground: "#a9d66b", garnish: "chilli", draw: () =>
      plate("#fff8e2", "#1f7a6d") + ellipse(1, 6, 62, 58, 0, "#5a1408", 'opacity=".25"') +
      spread(13, 47, 33, 4).map(([x, y, t, k], i) => chunk(x, y, 21 + k * 4, 15 + k * 3, t, ["#8d1a08", ["#e2451c", "#d2361a", "#ec5a22"][i % 3], "#ff9d5c"], 90 + i, .17) + circle(x + 5, y + 4, 1.7, "#7a1606") + circle(x - 6, y + 2, 1.4, "#7a1606")).join("") +
      onion(-46, 34, 15, 10) + onion(-20, 54, 11, 0) + lemon(52, 44, -35, 1.05) + [[-10, -16, 20], [24, -34, 80], [12, 22, 140]].map(([x, y, t]) => curryLeaf(x, y, t)).join("") + chilli(-34, -34, -40, .7, "#3f9a3f") },

    bulgogi: { ground: "#ff9fb8", garnish: "sesame", draw: () =>
      circle(0, 0, 98, "#1d2026") + circle(0, 0, 95, "#697280") + circle(0, 0, 91, "#3d424c") + circle(0, 0, 84, "#23262d") + circle(0, 2, 80, "#4a2212") +
      spread(20, 60, 41, 4).map(([x, y, t, k], i) => {
        const d = "M-24 -5C-14 -15 -4 -5 6 -11C15 -16 26 -9 24 1C22 11 10 6 1 11C-8 16 -26 9 -24 -5Z";
        return at(x, y, t, path(d, "#321006", 'transform="translate(1 4)"') + path(d, ["#8a4320", "#9c5128", "#77381b"][i % 3]) + line("M-17 -3C-8 -10 0 -1 8 -6C13 -9 18 -6 19 -2", "#e2a06a", 2.6, 'opacity=".8"') + line("M-13 4C-5 0 3 7 12 1", "#5d2612", 1.8), .92 + k * .2);
      }).join("") +
      spread(16, 56, 8, 8).map(([x, y, t]) => at(x, y, t, ring(4.6, "#3f9a45", 3) + ring(4.6, "#b7e88e", 1))).join("") +
      spread(36, 64, 11, 6).map(([x, y, t]) => ellipse(x, y, 2.8, 1.7, t, "#fff3d6")).join("") + chilliRing(-26, 16) + chilliRing(30, -14) + chilliRing(8, 44) },

    thaicurry: { ground: "#ffd23f", garnish: "chilli", draw: () =>
      bowl("#157a73", "#0f5f5a", "#3ba69b") + circle(0, 1, 79, "#cf7b12") + circle(0, 3, 76, "#f2a62b") +
      line("M-56 -8C-48 -48 12 -66 46 -36C70 -12 50 40 8 46C-24 50 -40 20 -20 6", "#fff0c4", 7, 'opacity=".85"') +
      chunk(-34, -26, 23, 18, 25, ["#b4660c", "#ffe3ae", "#fff6df"], 6) + chunk(26, -18, 25, 18, -20, ["#b4660c", "#ffe3ae", "#fff6df"], 15) + chunk(-8, 34, 25, 18, 10, ["#b4660c", "#ffe3ae", "#fff6df"], 22) +
      [[-50, 24, 40], [46, 32, -30], [2, -54, 5]].map(([x, y, t]) => at(x, y, t, `<rect x="-17" y="-4" width="34" height="11" rx="4" fill="#8f3a0c" opacity=".45"/><rect x="-17" y="-6" width="34" height="11" rx="4" fill="#e2452a"/><path d="M-12 -3H11" stroke="#ff9e80" stroke-width="2.4" stroke-linecap="round"/>`)).join("") +
      leaf(0, 0, -30, 1.35) + leaf(14, 8, 50, 1.2) + leaf(-8, 12, 120, 1.05) + chilliRing(-38, 6, 1.15) + chilliRing(48, 6, 1.15) + chilliRing(26, 40, 1.15) + chilliRing(28, -48, 1.15) +
      spread(10, 68, 3, 6).map(([x, y, , k]) => circle(x, y, 2 + k * 2, "#e4571c", 'opacity=".7"')).join("") },

    friedrice: { ground: "#ff9478", garnish: "herb", draw: () =>
      bowl("#2a55a8", "#1d3f82", "#fffdf6") + ring(93, "#2a55a8", 1.6) + circle(0, 1, 78, "#d99a3c") +
      rice(210, 74, 52, ["#fff0c4", "#ffe7a6", "#fbd67c", "#f3bd55"]) +
      cubes(13, 62, 61, ["#f47a20", "#ff9434"], 10) + peas(13, 64, 77) + cubes(9, 58, 83, ["#ffd23c", "#ffdf62"], 14) +
      spread(12, 60, 19, 9).map(([x, y, t]) => at(x, y, t, ring(4, "#3f9a45", 2.8) + ring(4, "#c5ef9f", 1))).join("") +
      at(30, -34, 35, `<rect x="-12" y="-6" width="100" height="6" rx="3" fill="#2b0a10" opacity=".25" transform="translate(2 5)"/><path d="M-14 -9L84 -8V-2L-14 -5Z" fill="#c2342a"/><path d="M-14 1L84 6V12L-14 5Z" fill="#c2342a"/><path d="M62 -8.2L84 -8V-2L62 -2.8ZM62 5L84 6V12L62 10.5Z" fill="#ffcf5a"/>`) },

    garlicrice: { ground: "#a9d66b", garnish: "herb", draw: () =>
      plate("#fffdf6", "#2b4c9b") + ellipse(1, 6, 66, 63, 0, "#8a5a12", 'opacity=".25"') + circle(0, 0, 64, "#e2b04c") +
      rice(180, 62, 91, ["#fff6da", "#ffeebb", "#fbdd90", "#f1c468"]) +
      spread(17, 60, 95, 5).map(([x, y, t]) => at(x, y, t, path("M-7 2C-6 -6 5 -7 7 0C6 5 -5 7 -7 2Z", "#a5570f") + path("M-6 0C-5 -6 4 -6 6 -1C4 3 -4 4 -6 0Z", "#e59a35"))).join("") +
      egg(2, -2, 37, 7) +
      spread(15, 58, 13, 6).map(([x, y, t]) => at(x, y, t, `<rect x="-5" y="-1.8" width="10" height="3.6" rx="1.8" fill="#4aa04b"/>`)).join("") + chilliRing(-44, 26) + chilliRing(42, 34) + chilliRing(36, -42) },

    pizza: { ground: "#a9d66b", garnish: "herb", draw: () => {
      const slice = (a) => {
        const seed = 200 + a, [x1, y1] = polar(88, -22.5), [x2, y2] = polar(88, 22.5), [c1, d1] = polar(76, -22), [c2, d2] = polar(76, 22);
        const salami = (x, y, r) => circle(x + 1, y + 2, r, "#7e1709", 'opacity=".5"') + circle(x, y, r, "#c9301c") + circle(x, y, r * .8, "#df4a2e") + circle(x - r * .3, y - r * .2, r * .16, "#ffb28a") + circle(x + r * .25, y + r * .3, r * .14, "#ffb28a");
        return at(0, 0, a, path(`M0 0L${f(x1)} ${f(y1)}A88 88 0 0 1 ${f(x2)} ${f(y2)}Z`, "#8a4212", 'transform="translate(1 4)" opacity=".5"') + path(`M0 0L${f(x1)} ${f(y1)}A88 88 0 0 1 ${f(x2)} ${f(y2)}Z`, "#dc8f36") + line(`M${f(polar(84, -19)[0])} ${f(polar(84, -19)[1])}A84 84 0 0 1 ${f(polar(84, 14)[0])} ${f(polar(84, 14)[1])}`, "#f6c777", 4) +
          path(`M2 0L${f(c1)} ${f(d1)}A76 76 0 0 1 ${f(c2)} ${f(d2)}Z`, "#cf3a1b") + path(`M7 0L${f(c1 - 3)} ${f(d1 + 2.6)}A73 73 0 0 1 ${f(c2 - 3)} ${f(d2 - 2.6)}Z`, "#ffc845") +
          spread(3, 13, seed, 4).map(([x, y, t, k]) => ellipse(48 + x, y, 7 + k * 5, 4 + k * 3, t, "#fff0b0", 'opacity=".9"')).join("") + (a % 90 ? salami(58, -8, 11) + salami(36, 5, 8) : salami(60, 9, 10.5) + leaf(38, -2, 60, .85)));
      };
      return board() + many(8, (i) => i === 7 ? "" : slice(i * 45)) + at(...polar(9, 315), 0, slice(315));
    } },

    friedchicken: { ground: "#8fcde8", draw: () =>
      circle(0, 0, 98, "#a3231c") + circle(0, 0, 94, "#e0392b") + circle(0, 0, 84, "#a3231c") +
      `<g clip-path="url(#art-basket)"><rect x="-84" y="-84" width="168" height="168" fill="#fffaf0"/>${many(11, (i) => `<rect x="${-84 + i * 16}" y="-84" width="8" height="168" fill="#e0392b" opacity=".32"/><rect x="-84" y="${-84 + i * 16}" width="168" height="8" fill="#e0392b" opacity=".32"/>`)}</g>` +
      drumstick(14, 40, 172, 23, 1.05) + drumstick(-8, -36, -8, 5, 1.05) + drumstick(-8, 6, 16, 44, 1.05) },

    sandwich: { ground: "#8fcde8", draw: () => {
      const half = at(0, 0, 0,
        path("M-46 22L0 -40L46 22Z", "#5a2a0a", 'transform="translate(2 9)" opacity=".28"') +
        line("M-42 23L0 -34L42 23Z", "#b9702a", 12) + path("M-42 23L0 -34L42 23Z", "#fbe6b7") + line("M-42 23L0 -34L42 23Z", "#e7bd77", 3) +
        spread(12, 20, 3, 4).map(([x, y]) => circle(x, y + 4, 1.4, "#e3c184")).join(""));
      const filling = path("M-49 20C-44 30 -36 22 -30 30C-24 37 -16 25 -9 32C-2 39 6 26 13 32C20 38 27 24 34 30C40 34 46 28 50 20V34H-49Z", "#6cb33f") + `<rect x="-47" y="31" width="94" height="8" rx="4" fill="#e6402c"/>` +
        many(9, (i) => ellipse(-39 + i * 10, 44, 8, 6, i * 40, i % 2 ? "#f6d9b8" : "#e9bd93")) + `<rect x="-49" y="48" width="98" height="13" rx="6" fill="#c47a31"/><rect x="-47" y="48" width="94" height="8" rx="4" fill="#fbe6b7"/>`;
      return plate("#fffdf6", "#f2a51c") + ellipse(-15, 6, 58, 50, -20, "#7a4a12", 'opacity=".12"') + at(-20, -22, -18, filling + half, .92) + at(24, 26, 162, filling + half, .92) +
        [[-58, 38], [-46, 52]].map(([x, y]) => circle(x + 1, y + 2, 10, "#8d1a08", 'opacity=".35"') + circle(x, y, 10, "#e8432c") + shine(x - 3, y - 4, 3, 1.8)).join("") + leaf(-38, 40, -50, .8);
    } },

    english: { ground: "#8fcde8", draw: () =>
      plate("#fffdf6", "#2b4c9b") +
      at(-36, -36, -45, `<rect x="-27" y="-20" width="54" height="46" rx="9" fill="#7a4a12" opacity=".3"/><rect x="-27" y="-23" width="54" height="46" rx="9" fill="#b9702a"/><rect x="-23" y="-19" width="46" height="38" rx="6" fill="#f0bb66"/>` + ellipse(0, 0, 16, 11, 10, "#dd9a3f", 'opacity=".7"') + `<rect x="-8" y="-8" width="16" height="13" rx="3" fill="#ffe88f"/>`) +
      egg(24, -40, 27, 11) + egg(46, 4, 25, 29) +
      [[-6, 16, 12], [-2, 32, 14]].map(([x, y, t]) => at(x, y, t, `<rect x="-31" y="-5" width="62" height="17" rx="8.5" fill="#5e210c"/><rect x="-31" y="-9" width="62" height="17" rx="8.5" fill="#a8481f"/><path d="M-23 -4.5H16" stroke="#e59058" stroke-width="3.2" stroke-linecap="round"/><path d="M-12 1l5 5M2 1l5 5M15 1l5 5" stroke="#6b260d" stroke-width="2.4" stroke-linecap="round"/>`)).join("") +
      path(blob(27, 21, 55, .1), "#b03c10", 'transform="translate(-45 24) rotate(60)"') +
      spread(17, 21, 66, 2).map(([x, y, t]) => at(x * .85 - 45, y * 1.05 + 24, t, ellipse(0, 1, 5.6, 4, 0, "#8d2c08") + ellipse(0, 0, 5.2, 3.6, 0, "#ea7b2c") + ellipse(-1, -1, 2, 1, 0, "#ffc58c"))).join("") +
      at(24, 58, 0, circle(1, 3, 13, "#8d1a08", 'opacity=".4"') + circle(0, 0, 13, "#df3a26") + circle(0, 0, 9.5, "#f46a4e") + [0, 120, 240].map((a) => ellipse(...polar(5, a), 3, 2, a, "#ffd9a8")).join("")) +
      at(52, 40, 25, ellipse(0, 2, 11, 9, 0, "#5a3a20", 'opacity=".4"') + ellipse(0, 0, 11, 9, 0, "#a77b52") + ellipse(-2, -2, 6, 4, 0, "#d3ae82")) },

    continental: { ground: "#ff9fb8", draw: () => {
      const croissant = [["M-58 26C-66 4 -52 -20 -36 -26L-24 -4C-34 2 -40 12 -58 26Z", 0], ["M-38 -27C-28 -38 -14 -44 -6 -44L-4 -12C-12 -12 -20 -8 -26 -3Z", 0], ["M58 26C66 4 52 -20 36 -26L24 -4C34 2 40 12 58 26Z", 0], ["M38 -27C28 -38 14 -44 6 -44L4 -12C12 -12 20 -8 26 -3Z", 0], ["M-15 -46C-8 -51 8 -51 15 -46L11 -9C6 -7 -6 -7 -11 -9Z", 0]];
      return plate("#fffdf6", "#e0563f") +
        at(-15, 17, -30, croissant.map(([d]) => path(d, "#7a3c0c", 'transform="translate(1 5)" opacity=".4"')).join("") + croissant.map(([d], i) => path(d, i % 2 ? "#d98429" : "#e39a3c", 'stroke="#a75a14" stroke-width="2" stroke-linejoin="round"')).join("") +
          line("M-54 10C-52 -4 -46 -14 -38 -20M-30 -29C-24 -34 -16 -37 -12 -38M-9 -44C-3 -46 4 -46 9 -44M14 -38C18 -37 26 -33 30 -29M38 -20C45 -14 51 -5 53 8", "#ffd58c", 3.6), .95) +
        at(38, -34, 30, circle(1, 4, 31, "#6b3a16", 'opacity=".25"') + `<rect x="24" y="-6" width="22" height="12" rx="6" fill="#2b6f8f"/><rect x="26" y="-2.5" width="14" height="5" rx="2.5" fill="#fffdf6"/>` + circle(0, 0, 30, "#2b6f8f") + circle(0, 0, 27.5, "#fffdf6") + circle(0, 0, 24, "#6b3411") + circle(0, 1, 22, "#a8652d") + path("M0 14C-18 2 -13 -12 -5 -11C-2 -11 0 -8 0 -6C0 -8 2 -11 5 -11C13 -12 18 2 0 14Z", "#f9e3bd")) +
        at(44, 34, 0, circle(1, 3, 18, "#6b3a16", 'opacity=".25"') + circle(0, 0, 18, "#f3e7cf") + circle(0, 0, 14.5, "#a3152f") + circle(0, 1, 13, "#d32a45") + shine(-4, -5, 5, 2.2) + circle(4, 4, 2, "#7f0f24") + circle(-3, 3, 1.6, "#7f0f24")) +
        at(-42, -46, 20, `<rect x="-13" y="-8" width="26" height="20" rx="4" fill="#6b3a16" opacity=".25"/><rect x="-13" y="-11" width="26" height="20" rx="4" fill="#f2c230"/><rect x="-13" y="-11" width="26" height="14" rx="4" fill="#ffe27a"/>`);
    } },

    shawarma: { ground: "#a9d66b", garnish: "herb", draw: () => {
      const wrap = path("M-70 -22C-40 -30 34 -30 54 -27V27C34 30 -40 30 -70 22C-78 10 -78 -10 -70 -22Z", "#5a2a0a", 'transform="translate(2 7)" opacity=".28"') +
        path("M-6 -28C20 -30 40 -29 54 -27C62 -14 62 14 54 27C40 29 20 30 -6 28Z", "#edc07a") + [[14, -14, 20], [30, 8, -10], [8, 12, 40], [42, -12, 80], [24, -20, 10]].map(([x, y, t]) => ellipse(x, y, 7, 4, t, "#b46a22", 'opacity=".7"')).join("") + line("M0 -20C20 -23 36 -23 48 -21", "#fff0cb", 3, 'opacity=".8"') +
        ellipse(56, 0, 10, 27, 0, "#c98a3b") + ellipse(57, 0, 8, 24, 0, "#7a3414") + [[56, -15, "#e6402c"], [59, -7, "#c97a3c"], [55, 1, "#fff6df"], [59, 8, "#6cb33f"], [56, 16, "#c97a3c"], [54, -9, "#6cb33f"], [58, 1, "#a8326e"]].map(([x, y, c]) => ellipse(x, y, 4.6, 4.6, 0, c)).join("") +
        path("M-70 -24C-44 -32 -14 -31 4 -31L-6 -18L6 -6L-5 6L6 18L-4 31C-24 31 -46 30 -70 24C-79 10 -79 -10 -70 -24Z", "#fffdf6") + path("M-73 6C-50 13 -26 13 -3 9L-5 6L6 18L-4 31C-24 31 -46 30 -70 24C-73 19 -74 12 -73 6Z", "#d8d2c4", 'opacity=".7"') + [-56, -38, -20].map((x) => line(`M${x} -27C${x + 6} -10 ${x + 6} 10 ${x} 26`, "#e0563f", 4)).join("");
      return board() + at(-2, -20, -14, wrap, .98) + at(2, 32, 166, wrap, .92) +
        at(58, -52, 0, circle(1, 3, 17, "#5a2a0a", 'opacity=".25"') + circle(0, 0, 17, "#1f7a6d") + circle(0, 0, 13.5, "#fffdf6") + line("M-6 1C-3 -5 5 -4 5 1C5 5 -1 5 -1 1", "#e2dcc6", 2.4));
    } },

    waffles: { ground: "#ff9fb8", garnish: "berry", draw: () =>
      plate("#fffdf6", "#2b6f8f") + ellipse(2, 7, 71, 70, 0, "#7a4a12", 'opacity=".28"') +
      path(blob(71, 71, 2, .02, 16), "#b96a1c") + circle(0, -1, 67, "#e8a743") + `<g clip-path="url(#art-waffle)">` +
      many(49, (i) => { const x = -66 + (i % 7) * 22, y = -66 + Math.floor(i / 7) * 22; return `<rect x="${x - 8}" y="${y - 8}" width="16" height="16" rx="3.4" fill="#b5681c"/><rect x="${x - 7}" y="${y - 4}" width="15" height="12" rx="3" fill="#d18a30"/>`; }) + `</g>` +
      path("M-34 -30C-18 -50 22 -44 36 -26C52 -6 44 8 50 26C54 40 40 42 36 30C32 20 26 26 22 40C18 56 2 54 2 38C2 26 -8 24 -16 30C-28 38 -36 26 -32 14C-28 0 -46 -12 -34 -30Z", "#9a3f0a", 'opacity=".82"') + line("M-26 -26C-12 -40 14 -36 26 -22", "#f0a35a", 4, 'opacity=".8"') +
      at(-4, -6, 18, `<rect x="-15" y="-10" width="32" height="27" rx="6" fill="#5e2604" opacity=".45"/><rect x="-16" y="-15" width="32" height="28" rx="6" fill="#f4c834"/><rect x="-16" y="-15" width="32" height="21" rx="6" fill="#ffe98c"/>`) +
      [[38, -42, 20], [54, -20, 80], [-44, 38, 200]].map(([x, y, t]) => at(x, y, t, path("M0 17C-17 6 -17 -10 -7 -12C-3 -13 3 -13 7 -12C17 -10 17 6 0 17Z", "#7f0f24", 'transform="translate(1 3)" opacity=".5"') + path("M0 17C-17 6 -17 -10 -7 -12C-3 -13 3 -13 7 -12C17 -10 17 6 0 17Z", "#e42f3e") + [[-6, -3], [6, -3], [0, 4], [-3, 10], [0, -7]].map(([a, b]) => circle(a, b, 1.2, "#ffd7a0")).join("") + path("M-9 -12L-3 -10L0 -17L3 -10L9 -12L3 -5H-3Z", "#4aa04b"))).join("") +
      [[20, -56], [-58, 16], [-28, 54]].map(([x, y]) => circle(x + 1, y + 2, 7.5, "#1b2350", 'opacity=".4"') + circle(x, y, 7.5, "#40549c") + circle(x - 1, y - 1, 3, "#1f2b62") + shine(x - 3, y - 4, 2.4, 1.3)).join("") },

    icecream: { ground: "#8fcde8", garnish: "berry", draw: () => {
      const scoop = (x, y, [dark, body, light], seed) => at(x, y, 0, path(blob(35, 34, seed, .06, 12), dark, 'transform="translate(1 5)"') + path(blob(35, 34, seed, .06, 12), body) + path(blob(27, 25, seed + 1, .08, 10), light, 'transform="translate(-3 -4)" opacity=".55"') + line("M-20 -10C-12 -22 6 -25 16 -18M-22 4C-10 -8 12 -10 24 -2M-14 18C-4 10 10 10 18 14", "#fff", 2.4, 'opacity=".4"'));
      return bowl("#ef6f8a", "#c94c6b", "#ffd6de") + circle(0, 2, 79, "#a93a58") +
        at(14, -52, -62, `<rect x="-14" y="-12" width="64" height="24" rx="4" fill="#4a0f1e" opacity=".2" transform="translate(1 5)"/><rect x="-14" y="-12" width="64" height="24" rx="4" fill="#e6a548"/><path d="M-6 -12V12M6 -12V12M18 -12V12M30 -12V12M42 -12V12M-14 0H50" stroke="#b9701f" stroke-width="2"/>`) +
        scoop(-29, -14, ["#5b2a16", "#8a4a2a", "#b57145"], 4) + scoop(29, -10, ["#c98a9a", "#ffb3c4", "#ffd9e1"], 9) + scoop(-1, 32, ["#d9b978", "#fff0c9", "#fffaea"], 14) +
        spread(24, 22, 6, 4).map(([x, y, t, k]) => at(x - 1, y + 30, t, `<rect x="-3.6" y="-1.3" width="7.2" height="2.6" rx="1.3" fill="${["#e42f3e", "#2a8f86", "#f2a51c", "#40549c"][Math.floor(k * 4)]}"/>`)).join("") +
        line("M-46 -26C-38 -12 -30 -34 -22 -18C-16 -8 -12 -22 -10 -26", "#3b170a", 4.4) + at(2, 3, 0, line("M0 -4C4 -16 12 -22 20 -24", "#4a7a2a", 2.6) + circle(1, 3, 10.5, "#5e0a18", 'opacity=".4"') + circle(0, 0, 10.5, "#cf1f36") + shine(-3.5, -4, 3.4, 2));
    } },

    /* Noodles, rice and dumplings */
    sushi: { ground: "#8fcde8", garnish: "sesame", draw: () => {
      const roll = (x, y, c, d) => at(x, y, 0, circle(2, 5, 21, "#1a2a24", 'opacity=".35"') + circle(0, 0, 21, "#1d3a30") + circle(0, 0, 18, "#fffdf5") + spread(16, 15, x + 80, 2).map(([a, b, t]) => ellipse(a, b, 3.4, 1.5, t, "#ebe6d6")).join("") + circle(0, 0, 9, d) + circle(-.6, -1, 8, c) + shine(-3, -4, 3, 1.6));
      const nigiri = (x, y, t, c, d, l) => at(x, y, t, `<rect x="-29" y="-10" width="60" height="28" rx="13" fill="#1a2a24" opacity=".3"/><rect x="-28" y="-14" width="56" height="28" rx="13" fill="#fffdf5"/>` + path("M-31 -8C-26 -20 24 -20 31 -8C34 2 28 11 20 11H-20C-28 11 -34 2 -31 -8Z", d, 'transform="translate(0 2)"') + path("M-31 -8C-26 -20 24 -20 31 -8C34 2 28 11 20 11H-20C-28 11 -34 2 -31 -8Z", c) + [-18, -4, 10].map((k) => line(`M${k} -15C${k + 7} -8 ${k + 7} 2 ${k + 2} 9`, l, 2.6)).join(""));
      return circle(0, 0, 98, "#16181d") + circle(0, 0, 94, "#343a46") + circle(0, 0, 84, "#272c36") + ring(89, "#e0563f", 1.6) +
        nigiri(-26, -46, -14, "#ff8a5c", "#c9502a", "#ffd0b5") + nigiri(30, -22, -14, "#f2566a", "#a82038", "#ffb3bd") +
        roll(-48, 6, "#ff8a5c", "#c9502a") + roll(-10, 24, "#8ccf5a", "#4c8a2c") + roll(30, 32, "#ffd23c", "#c9930f") + roll(-34, 54, "#ff8a5c", "#c9502a") +
        at(8, 64, 10, path(blob(15, 9, 4, .2), "#d97a92") + path(blob(13, 7, 5, .2), "#ffc2d0") + line("M-8 0C-3 -5 3 4 8 -1", "#e895a9", 2)) + at(56, 52, 0, circle(1, 3, 10, "#0c0e12", 'opacity=".5"') + path(blob(10, 9, 9, .14), "#7fb83f") + path(blob(6, 5, 7, .14), "#b2dd74", 'transform="translate(-2 -2)"')) +
        at(56, -58, 0, circle(0, 2, 15, "#0c0e12", 'opacity=".5"') + circle(0, 0, 15, "#fffdf6") + circle(0, 0, 11.5, "#4a1a0c") + shine(-3, -4, 4, 1.8));
    } },
    nasigoreng: { ground: "#a9d66b", garnish: "chilli", draw: () =>
      circle(0, 0, 98, "#1c5a33") + circle(0, 0, 95, "#3a934d") + line("M-94 -8C-40 4 40 4 94 -4", "#a5d77a", 3) + many(9, (i) => line(`M${-72 + i * 18} -58L${-66 + i * 17} 60`, "#2c7a40", 1.5)) +
      ellipse(2, 7, 74, 70, 0, "#12351f", 'opacity=".4"') + path(blob(73, 69, 8, .05, 14), "#9c4a15") + rice(210, 66, 57, ["#d98436", "#e79a48", "#c56d26", "#f3b566"]) + peas(8, 58, 27) + cubes(9, 58, 35, ["#f47a20", "#ff9434"], 8) +
      egg(-4, -8, 38, 21) + chilliRing(-46, 20, 1.2) + chilliRing(40, -30, 1.2) + chilliRing(-30, -48, 1.2) +
      [[50, 26], [42, 40], [30, 51]].map(([x, y]) => circle(x + 1, y + 3, 13, "#12351f", 'opacity=".3"') + circle(x, y, 13, "#4f9a3f") + circle(x, y, 11, "#d9f0b0") + many(6, (i) => ellipse(x + polar(5.5, i * 60)[0], y + polar(5.5, i * 60)[1], 2.3, 1, i * 60, "#fffbe0"))).join("") +
      [[-40, 46], [-24, 56]].map(([x, y]) => circle(x, y + 2, 9, "#7e1709") + circle(x, y, 9, "#e8432c") + shine(x - 3, y - 3, 2.6, 1.5)).join("") },
    miegoreng: { ground: "#ffd23f", garnish: "chilli", draw: () =>
      bowl("#a3231c", "#7d1712", "#e0392b") + circle(0, 1, 79, "#7a340f") + strands(64, 66, 17, ["#d98a2c", "#eda640", "#c97722", "#f7bf62"], "#7a340f", 5.6) +
      [[-30, -30, 20], [36, 20, 100], [-14, 44, 60]].map(([x, y, t], i) => shrimp(x, y, t, 1, 60 + i)).join("") + [[24, -38, 30], [-48, 14, 120], [6, 4, 70], [44, -8, 160]].map(([x, y, t]) => at(x, y, t, path("M-16 0C-8 -11 8 -11 16 0C8 5 -8 5 -16 0Z", "#2f8a45") + line("M-13 -1H13", "#c5ef9f", 2.4))).join("") +
      cubes(6, 50, 3, ["#ffd23c", "#ffe27a"], 13) + chilliRing(-4, -56, 1.2) + chilliRing(16, 30, 1.2) + chilliRing(-34, 2, 1.2) + lemon(50, 48, -40, .8) },
    padthai: { ground: "#ff9fb8", garnish: "herb", draw: () =>
      plate("#fffdf6", "#2a9d92") + ellipse(1, 7, 68, 64, 0, "#5a2a0a", 'opacity=".25"') + path(blob(66, 62, 12, .06, 14), "#a85a1c") + strands(56, 56, 29, ["#f0b066", "#f8c98a", "#e39a4c", "#ffdcab"], "#a85a1c", 6.4) +
      [[-28, -24, 10], [28, -20, 80], [2, 34, 40]].map(([x, y, t], i) => shrimp(x, y, t, 1.1, 30 + i)).join("") +
      [[-40, 18, 20], [-34, 28, -10], [14, 6, 60], [38, 22, 130], [-4, -46, 150]].map(([x, y, t]) => at(x, y, t, line("M-14 0C-6 -5 6 5 14 0", "#d9e8c0", 5) + line("M-14 0C-6 -5 6 5 14 0", "#fffef4", 3))).join("") +
      spread(26, 56, 5, 7).map(([x, y, t]) => at(x, y, t, `<rect x="-2.6" y="-2" width="5.2" height="4" rx="1.4" fill="#8a4a16"/><rect x="-2.6" y="-2.6" width="5" height="3.6" rx="1.4" fill="#f3cf95"/>`)).join("") +
      spread(9, 50, 45, 8).map(([x, y, t]) => at(x, y, t, `<rect x="-8" y="-1.8" width="16" height="3.6" rx="1.8" fill="#4aa04b"/>`)).join("") + lemon(60, 46, -40, .9) + chilliRing(-20, 6) },
    ramen: { ground: "#ff9478", garnish: "sesame", draw: () => {
      const half = (x, y, t) => at(x, y, t, ellipse(1, 3, 17, 14, 0, "#5a2408", 'opacity=".45"') + ellipse(0, 0, 17, 14, 0, "#e8cfa4") + ellipse(0, -.5, 15, 12, 0, "#fffaf0") + circle(0, 0, 8, "#e87f14") + circle(-1, -1.5, 5.5, "#ffb02e"));
      const pork = (x, y, t) => at(x, y, t, circle(1, 4, 23, "#5a2408", 'opacity=".45"') + path(blob(23, 22, 6, .05, 12), "#8a4320") + path(blob(20, 19, 6, .05, 12), "#f0b9a0") + line("M-12 2C-12 -12 10 -14 12 0C13 10 -2 12 -4 4C-4 -1 3 -2 4 1", "#b9603c", 4.2) + line("M-14 8C-8 16 6 17 13 10", "#ffe3d3", 3));
      return bowl("#1d2026", "#0f1116", "#c2342a") + circle(0, 1, 79, "#a85414") + circle(0, 3, 76, "#dd8f3a") + strands(34, 56, 71, ["#ffe39a", "#ffd577", "#fff0bd"], "#b86a1c", 5.4) +
        at(-48, -40, -30, `<rect x="-17" y="-22" width="34" height="44" rx="2" fill="#12291f"/><path d="M-12 -18V18M-4 -18V18M4 -18V18M12 -18V18" stroke="#24513c" stroke-width="2"/>`) + pork(-34, 24, 10) + pork(4, 44, 60) + half(34, -28, 20) + half(48, 8, 70) +
        at(-4, -30, 0, circle(1, 3, 14, "#5a2408", 'opacity=".4"') + path(blob(14, 14, 3, .08, 14), "#fffdf5") + line("M-5 3C-9 -6 4 -10 6 -2C7 4 -1 5 -1 0", "#f2668a", 3)) +
        spread(18, 40, 14, 8).map(([x, y, t]) => at(x * .7 + 6, y * .7 + 2, t, ring(3.8, "#3f9a45", 2.6) + ring(3.8, "#c5ef9f", 1))).join("") + spread(10, 66, 4, 6).map(([x, y]) => circle(x, y, 2.6, "#ffcf6a", 'opacity=".85"')).join("");
    } },
    pasta: { ground: "#a9d66b", garnish: "herb", draw: () =>
      plate("#fffdf6", "#d2412a") + ellipse(1, 7, 67, 64, 0, "#5a1a08", 'opacity=".22"') + path(blob(65, 62, 5, .05, 14), "#d99a35") + strands(62, 56, 88, ["#ffdc85", "#ffe8a8", "#f7c65c", "#ffd06a"], "#c98a2a", 5.6) +
      path(blob(42, 38, 19, .16, 11), "#9c1f0c", 'transform="translate(1 3)"') + path(blob(41, 37, 19, .16, 11), "#dd3f22") + path(blob(28, 22, 23, .2, 9), "#f2694a", 'transform="translate(-6 -7)" opacity=".6"') +
      [[-16, -14, 14], [18, -6, 15], [-4, 18, 14]].map(([x, y, r], i) => circle(x + 1, y + 4, r, "#5e1206", 'opacity=".55"') + path(blob(r, r, 30 + i, .07, 10), "#7a3417", `transform="translate(${x} ${y})"`) + path(blob(r * .7, r * .6, 33 + i, .1, 9), "#a9552c", `transform="translate(${x - 2} ${y - 3})"`) + shine(x - 4, y - 6, 4, 2)).join("") +
      spread(26, 46, 9, 8).map(([x, y, t]) => at(x, y, t, `<rect x="-4.4" y="-1.2" width="8.8" height="2.6" rx="1.3" fill="#fffbe6"/>`)).join("") + leaf(30, 24, 30, 1.2) + leaf(-34, 14, 130, 1.1) + leaf(6, -34, -20, 1.15) },
    momos: { ground: "#ff9478", garnish: "chilli", draw: () => {
      const momo = (x, y, s, seed) => at(x, y, seed * 9, circle(2, 5, 25, "#5a3210", 'opacity=".4"') + path(blob(25, 25, seed, .04, 14), "#d9c39a") + path(blob(24, 24, seed, .04, 14), "#fff6e2", 'transform="translate(-.6 -1.2)"') + many(11, (i) => { const [a, b] = polar(5, i * 32.7 + 14), [c, d] = polar(20, i * 32.7 - 8), [m, n] = polar(13, i * 32.7 + 10); return line(`M${f(a)} ${f(b)}Q${f(m)} ${f(n)} ${f(c)} ${f(d)}`, "#dcc59a", 2.4); }) + circle(0, 0, 5, "#e3cda4") + circle(0, 0, 2.6, "#b8935a"), s);
      return circle(0, 0, 98, "#8a5a20") + circle(0, 0, 95, "#dba75a") + ring(90, "#f6d596", 2.4) + circle(0, 0, 84, "#9c6a2c") + circle(0, 1, 81, "#e9c485") + [-60, -40, -20, 0, 20, 40, 60].map((y) => line(`M${-f(Math.sqrt(6300 - y * y))} ${y}H${f(Math.sqrt(6300 - y * y))}`, "#c0914c", 3)).join("") +
        [[-2, -52], [-48, -26], [46, -26], [-46, 26], [46, 28], [0, 54]].map(([x, y], i) => momo(x, y, .98, i + 2)).join("") + circle(1, 5, 23, "#5a3210", 'opacity=".4"') + circle(0, 1, 23, "#fffdf6") + circle(0, 1, 18.5, "#a3200c") + circle(0, 2, 17, "#e2391c") + spread(8, 13, 4, 3).map(([x, y]) => circle(x, y + 2, 1.5, "#ffd98a")).join("") + shine(-6, -6, 5, 2.2);
    } },
    chickenrice: { ground: "#8fcde8", garnish: "herb", draw: () =>
      plate("#fffdf6", "#1f7a6d") + at(-26, -20, 0, circle(1, 6, 42, "#5a3a10", 'opacity=".22"') + circle(0, 0, 42, "#e9d28e") + rice(105, 39, 6, ["#fff8dc", "#fff2c4", "#fbe6a4"])) +
      many(6, (i) => at(-34 + i * 15, 44 - i * 7.5, 64, path("M-25 -7C-14 -14 14 -14 25 -7L24 7C12 12 -12 12 -24 7Z", "#a87a35", 'transform="translate(2 4)" opacity=".5"') + path("M-25 -7C-14 -14 14 -14 25 -7L24 7C12 12 -12 12 -24 7Z", "#fff4dc") + path("M-25 -7C-14 -14 14 -14 25 -7L24.6 -2C12 -8 -12 -8 -24.6 -2Z", "#e9b552"))) +
      [[34, -42], [48, -30], [54, -14]].map(([x, y]) => circle(x + 1, y + 3, 13, "#33502a", 'opacity=".3"') + circle(x, y, 13, "#4f9a3f") + circle(x, y, 11, "#d9f0b0") + circle(x, y, 4, "#f1f9d8")).join("") + at(6, 62, 0, circle(1, 3, 15, "#5a1408", 'opacity=".3"') + circle(0, 0, 15, "#1f7a6d") + circle(0, 0, 11.5, "#e2391c") + shine(-3, -4, 4, 1.8)) + mint(-42, 24, 20, .8) },
    teriyaki: { ground: "#ffd23f", garnish: "sesame", draw: () =>
      bowl("#2a55a8", "#1d3f82", "#fffdf6") + ring(93, "#2a55a8", 1.6) + circle(0, 1, 79, "#e6dcc0") + rice(170, 74, 32, ["#fffdf2", "#fff8e2", "#f5ecd0"]) +
      many(6, (i) => at(-30 + i * 13, -26 + i * 8, 62, path("M-32 -8C-18 -14 18 -14 32 -8V8C18 14 -18 14 -32 8Z", "#3a1406", 'transform="translate(2 5)" opacity=".5"') + path("M-32 -8C-18 -14 18 -14 32 -8V8C18 14 -18 14 -32 8Z", i % 2 ? "#a5521b" : "#b9601f") + line("M-24 -6C-10 -10 10 -10 22 -6", "#ffbf73", 3.2, 'opacity=".9"') + line("M-22 5H20", "#6d2c0c", 2.4, 'opacity=".7"'))) +
      [[-46, 28], [-30, 44], [-54, 8]].map(([x, y], i) => at(x, y, i * 50, path("M-3 6H3V16H-3Z", "#8fc35a") + circle(0, 1, 13, "#23683a") + spread(9, 11, i + 3, 2).map(([a, b]) => circle(a, b, 4, "#4aa04b") + circle(a - 1, b - 1, 1.6, "#8fd070")).join(""))).join("") +
      spread(30, 40, 10, 8).map(([x, y, t]) => ellipse(x + 2, y - 4, 2.6, 1.6, t, "#fff3d6")).join("") + spread(8, 40, 21, 8).map(([x, y, t]) => at(x + 4, y - 4, t, ring(4, "#3f9a45", 2.8) + ring(4, "#c5ef9f", 1))).join("") },
    springrolls: { ground: "#8fcde8", garnish: "herb", draw: () =>
      plate("#fff8e2", "#e0563f") + ellipse(-4, 6, 58, 54, 0, "#5a2a0a", 'opacity=".18"') + leaf(-52, -44, 30, 2.2) + leaf(-60, 20, 100, 2) +
      [[-22, -34, -24], [-14, -8, -24], [-6, 18, -24], [2, 44, -24]].map(([x, y, t], i) => at(x, y, t, `<rect x="-46" y="-6" width="92" height="24" rx="11" fill="#5a2a0a" opacity=".35"/><rect x="-46" y="-12" width="92" height="25" rx="11" fill="#b8661a"/><rect x="-45" y="-12" width="90" height="19" rx="9.5" fill="#e59a35"/>` + line("M-20 -11C-8 -2 0 4 6 12", "#b8661a", 2) + line("M-36 -6H30", "#ffd58c", 3.4, 'opacity=".9"') + spread(8, 30, i + 5, 4).map(([a, b, r]) => ellipse(a * 1.2, b * .22 + 1, 3.6, 2, r, "#a75a14", 'opacity=".6"')).join("") + ellipse(45, 0, 6, 11, 0, "#8f4712") + circle(45, -4, 2.6, "#ff9434") + circle(46, 2, 2.6, "#8ccf5a") + circle(44, 6, 2.2, "#fff6df"))).join("") +
      at(54, 38, 0, circle(1, 4, 21, "#5a1408", 'opacity=".25"') + circle(0, 0, 21, "#fffdf6") + circle(0, 0, 17, "#b5310c") + circle(0, 1, 15.5, "#f0642a") + chilliRing(-3, 3, .8) + shine(-5, -6, 5, 2)) },

    /* Breakfast, buns and bakes */
    toast: { ground: "#8fcde8", draw: () => {
      const slice = "M-34 34V-8C-46 -14 -44 -38 -24 -38H24C44 -38 46 -14 34 -8V34C34 39 31 41 27 41H-27C-31 41 -34 39 -34 34Z";
      const bread = (seed) => path(slice, "#5a2a0a", 'transform="translate(2 7)" opacity=".28"') + path(slice, "#a86020") + path(slice, "#f1bd6a", 'transform="translate(0 1) scale(.87)"') + path(blob(24, 25, seed, .14, 10), "#dc9238", 'opacity=".6"') + spread(12, 25, seed, 4).map(([x, y]) => circle(x, y, 1.5, "#b8701f", 'opacity=".6"')).join("");
      return plate("#fffdf6", "#40549c") + at(-22, -14, -16, bread(4) + path(blob(24, 21, 40, .2, 9), "#a3152f", 'transform="translate(0 2)"') + path(blob(23, 20, 40, .2, 9), "#d92f49") + shine(-8, -7, 8, 3) + [[6, 5], [-6, 8], [10, -6]].map(([x, y]) => circle(x, y, 1.8, "#8a1026")).join("")) +
        at(26, 24, 14, bread(9) + path(blob(25, 20, 61, .16, 9), "#ffe07a", 'opacity=".75"') + `<rect x="-11" y="-9" width="24" height="20" rx="4" fill="#7a4a12" opacity=".35"/><rect x="-12" y="-13" width="24" height="20" rx="4" fill="#f4c834"/><rect x="-12" y="-13" width="24" height="15" rx="4" fill="#ffee9c"/>`);
    } },
    bacon: { ground: "#a9d66b", draw: () => {
      const rasher = (x, y, t, s) => { const d = (o) => `M-58 ${o}C-44 ${o - 13} -32 ${o + 12} -17 ${o}S10 ${o - 11} 24 ${o}S48 ${o + 10} 58 ${o - 2}`; return at(x, y, t, line(d(5), "#4a1206", 21, 'opacity=".32"') + line(d(0), "#8f2414", 21) + line(d(0), "#c23d25", 17) + line(d(-4), "#ffd9b8", 4.6) + line(d(4.4), "#f0a583", 3) + line(d(-8), "#8f2414", 1.6), s); };
      return plate("#fffdf6", "#2b6f8f") + rasher(-10, 26, -14, 1) + rasher(-4, 50, -14, .84) + rasher(-14, 2, -14, .94) + egg(16, -40, 32, 11) + egg(-34, -36, 26, 25) + leaf(52, -4, 60, 1.1) + leaf(56, 10, 110, 1) + circle(55, 26, 9, "#7e1709", 'opacity=".5"') + circle(54, 24, 9, "#e8432c") + shine(51, 21, 2.8, 1.6);
    } },
    eggs: { ground: "#ff9fb8", garnish: "herb", draw: () =>
      circle(0, 0, 94, "#16181d") + at(0, 0, 45, `<rect x="82" y="-11" width="22" height="22" rx="6" fill="#3a3f4a"/>`) + circle(0, 0, 90, "#4a505d") + circle(0, 0, 82, "#22252c") + ring(76, "#5a6170", 1.6, 'opacity=".6"') +
      egg(-24, -24, 41, 7) + egg(28, 0, 40, 18) + egg(-16, 38, 36, 27) + spread(30, 66, 12, 8).map(([x, y]) => circle(x, y, 1.4, "#1a1a1a", 'opacity=".75"')).join("") + spread(12, 60, 19, 8).map(([x, y, t]) => at(x, y, t, `<rect x="-5" y="-1.6" width="10" height="3.4" rx="1.7" fill="#4aa04b"/>`)).join("") },
    oats: { ground: "#ffd23f", garnish: "berry", draw: () =>
      bowl("#e8628a", "#b93d63", "#ffd6e2") + circle(0, 1, 79, "#c9a26a") + circle(0, 3, 76, "#f2ddb3") + spread(90, 72, 14, 4).map(([x, y, t, k]) => at(x, y, t, ellipse(.6, 1.4, 6.4, 4.4, 0, "#b98d4f", 'opacity=".6"') + ellipse(0, 0, 6, 4, 0, ["#fbeccb", "#f3d9a6", "#e9c98d"][Math.floor(k * 3)]) + line("M-3.6 0H3.6", "#c9a063", 1))).join("") +
      [[-40, -30], [-22, -44], [-52, -8], [-30, -14]].map(([x, y], i) => at(x, y, i * 40, circle(1, 4, 14, "#8a5a20", 'opacity=".4"') + circle(0, 0, 14, "#f0d27a") + circle(0, 0, 12, "#fff3c4") + many(3, (k) => ellipse(...polar(3.4, k * 120), 2, .9, k * 120, "#a5793a")))).join("") +
      [[30, -36, 20], [48, -14, 80], [22, -10, 200]].map(([x, y, t]) => berry(x, y, t, 1.05)).join("") + [[0, 34], [18, 46], [-18, 46], [2, 56], [34, 28]].map(([x, y]) => circle(x + 1, y + 3, 8, "#1b2350", 'opacity=".4"') + circle(x, y, 8, "#40549c") + circle(x - 1, y - 1, 3.2, "#1f2b62") + shine(x - 3, y - 4, 2.4, 1.3)).join("") + line("M-60 24C-40 10 -34 40 -12 18S20 20 60 6", "#d9861a", 4.4, 'opacity=".9"') + line("M-58 22C-40 9 -34 38 -12 16S20 18 58 5", "#ffc54a", 2) },
    pancakes: { ground: "#8fcde8", garnish: "berry", draw: () => {
      const cake = (x, y, r, seed) => at(x, y, 0, path(blob(r, r * .97, seed, .025, 14), "#8a4a14", 'transform="translate(1 6)" opacity=".5"') + path(blob(r, r * .97, seed, .025, 14), "#f3cb80") + path(blob(r - 4, (r - 4) * .97, seed, .025, 14), "#c9772a") + path(blob(r * .8, r * .77, seed + 1, .05, 12), "#dd9440"));
      return plate("#fffdf6", "#e8628a") + cake(-8, 12, 62, 3) + cake(6, 5, 61, 6) + cake(-1, -3, 60, 9) +
        path("M-30 -22C-14 -42 18 -38 30 -20C44 -4 36 12 44 32C48 46 34 48 30 36C26 26 20 30 17 46C14 62 0 58 0 42C0 28 -10 28 -16 34C-28 42 -34 28 -30 14C-26 2 -40 -8 -30 -22Z", "#8f3a0a", 'opacity=".85"') + line("M-22 -20C-10 -32 12 -30 22 -18", "#f0a35a", 3.6) +
        `<g transform="translate(-2 -4) rotate(14)"><rect x="-13" y="-8" width="30" height="25" rx="5" fill="#5e2604" opacity=".45"/><rect x="-14" y="-13" width="30" height="25" rx="5" fill="#f4c834"/><rect x="-14" y="-13" width="30" height="18" rx="5" fill="#ffe98c"/></g>` + berry(48, -40, 20, 1.05) + berry(62, -18, 80, .95) + [[34, -56], [-62, 28], [-50, 44]].map(([x, y]) => circle(x + 1, y + 2, 7.5, "#1b2350", 'opacity=".4"') + circle(x, y, 7.5, "#40549c") + circle(x - 1, y - 1, 3, "#1f2b62")).join("");
    } },
    burger: { ground: "#8fcde8", garnish: "sesame", draw: () =>
      board() + many(9, (i) => at(48 + (i % 3) * 9 - 2, 8 + i * 6.4, 20 + (i * 47) % 70, `<rect x="-26" y="-2" width="50" height="10" rx="2" fill="#5a2a0a" opacity=".3"/><rect x="-26" y="-5" width="50" height="10" rx="2" fill="#e9a52c"/><rect x="-25" y="-5" width="48" height="5" rx="2" fill="#ffd967"/>`)) +
      at(-14, -8, 0, circle(3, 9, 62, "#4a230a", 'opacity=".35"') + path(smooth(Array.from({ length: 26 }, (_, i) => polar(i % 2 ? 67 : 59, i * 360 / 26))), "#5fae3a") + path(smooth(Array.from({ length: 26 }, (_, i) => polar(i % 2 ? 58 : 64, i * 360 / 26 + 5))), "#8ccf5a") + at(0, 0, 20, `<rect x="-47" y="-47" width="94" height="94" rx="5" fill="#ffb61f"/>`) + circle(0, 1, 55, "#a85a18") + circle(0, 0, 54, "url(#art-bun)") +
        spread(34, 42, 8, 5).map(([x, y, t]) => at(x, y, t, ellipse(.8, 1.4, 4.2, 2.5, 0, "#7a3c0c", 'opacity=".6"') + ellipse(0, 0, 4, 2.3, 0, "#fff3d6"))).join("") + shine(-22, -26, 13, 5, -42, .4)) + at(54, -52, 0, circle(1, 3, 17, "#5a2a0a", 'opacity=".3"') + circle(0, 0, 17, "#fffdf6") + circle(0, 0, 13, "#d2281a") + shine(-4, -4, 4.4, 2)) },
    falafel: { ground: "#ff9fb8", garnish: "herb", draw: () =>
      plate("#fff8e2", "#1f7a6d") + leaf(-54, -32, 40, 2.3) + leaf(-30, -58, 10, 2.2) + leaf(48, -46, 140, 2.2) + leaf(-60, 8, 80, 2) +
      [[-34, -26], [2, -40], [34, -16], [-46, 12], [-8, -2], [-24, 40]].map(([x, y], i) => at(x, y, i * 60, circle(2, 6, 21, "#3a1c08", 'opacity=".38"') + path(blob(21, 20, i + 4, .07, 12), "#7a4216") + path(blob(18, 17, i + 4, .07, 12), "#a9642a", 'transform="translate(-1.5 -2)"') + spread(14, 16, i + 11, 3).map(([a, b, t, k]) => ellipse(a, b, 2.8, 1.9, t, k > .6 ? "#6d9a35" : k > .3 ? "#d99a52" : "#6b3610", 'opacity=".9"')).join(""))).join("") +
      at(36, 38, 0, circle(1, 5, 29, "#3a2a10", 'opacity=".28"') + circle(0, 0, 29, "#1f7a6d") + circle(0, 0, 24.5, "#e8dcc0") + circle(0, 1, 23, "#fff9ea") + line("M-12 4C-10 -12 12 -12 12 2C12 12 -4 12 -4 3", "#e6d6b2", 4) + leaf(3, 2, 30, .7)) + circle(-52, 36, 10, "#7e1709", 'opacity=".4"') + circle(-53, 34, 10, "#e8432c") + shine(-56, 30, 3, 1.8) },
    hummus: { ground: "#a9d66b", garnish: "herb", draw: () => {
      const pita = (a) => at(0, 0, a, path("M58 -24C76 -26 93 -10 94 0C93 12 76 26 58 24C64 8 64 -8 58 -24Z", "#6b3610", 'transform="translate(1 4)" opacity=".35"') + path("M54 -25C76 -28 94 -12 95 0C94 14 76 28 54 25C60 8 60 -8 54 -25Z", "#e3ac62") + path("M58 -19C74 -21 88 -9 89 0C88 10 74 21 58 19C63 6 63 -6 58 -19Z", "#f7d394") + ellipse(76, -5, 6, 4, 30, "#b8701f", 'opacity=".6"') + ellipse(72, 9, 5, 3, -20, "#b8701f", 'opacity=".55"'));
      return plate("#fffdf6", "#2b4c9b") + [18, 72, 126, 180, 234, 288, 342].map(pita).join("") + circle(1, 5, 57, "#3a2a10", 'opacity=".3"') + circle(0, 0, 57, "#2b4c9b") + circle(0, 0, 53, "#fffdf6") + circle(0, 0, 48, "#cda566") + circle(0, 1, 46, "#f0d5a0") +
        line("M-34 2C-34 -36 34 -36 34 2C34 32 -20 32 -20 4C-20 -16 18 -16 18 4", "#d9b678", 6) + line("M-30 -4C-28 -30 28 -30 30 -2", "#fff0cd", 3) + path(blob(16, 13, 5, .16), "#c98a10") + path(blob(14, 11, 5, .16), "#eab52c") + shine(-4, -4, 5, 2) +
        [[-6, 0], [6, 3], [1, -6]].map(([x, y]) => circle(x, y + 1.5, 5, "#7a4a12", 'opacity=".4"') + circle(x, y, 5, "#f9dfa6") + circle(x - 1, y - 1, 2, "#fff4d8")).join("") + spread(22, 38, 7, 6).map(([x, y]) => circle(x, y, 1.6, "#c2342a")).join("") + leaf(-26, 20, 40, .8) + leaf(26, 22, 130, .8);
    } },

    /* Treats */
    cheesecake: { ground: "#8fcde8", garnish: "berry", draw: () =>
      plate("#fffdf6", "#e8628a") + at(-6, 6, -24, path("M-62 4L46 -46C58 -28 58 30 46 48Z", "#5a2a0a", 'transform="translate(3 10)" opacity=".3"') + path("M-62 4L46 -46C58 -28 58 30 46 48Z", "#a8652d", 'transform="translate(0 6)"') + path("M-62 4L46 -46C58 -28 58 30 46 48Z", "#fff0c9") + path("M46 -46C58 -28 58 30 46 48L38 44C48 26 48 -24 38 -42Z", "#c98343") +
        path("M-52 3L30 -36C36 -22 28 -16 34 -4C40 8 30 14 34 28C36 40 24 36 18 28C10 20 6 28 -4 22C-14 14 -20 18 -28 12C-36 8 -44 8 -52 3Z", "#a3152f") + path("M-46 2L28 -33C32 -20 25 -15 31 -4C36 7 27 13 30 25C20 28 14 16 2 18C-10 12 -20 12 -46 2Z", "#dc3350") + shine(6, -14, 12, 3, -25, .5)) +
      berry(12, -10, 10, 1.2) + berry(30, 8, 70, 1.05) + mint(-4, 6, 30, .8) + [[54, 48], [40, 58], [-50, 46]].map(([x, y]) => circle(x + 1, y + 2, 7.5, "#1b2350", 'opacity=".4"') + circle(x, y, 7.5, "#40549c") + circle(x - 1, y - 1, 3, "#1f2b62")).join("") },
    brownie: { ground: "#ff9fb8", draw: () => {
      const block = (x, y, t, seed) => at(x, y, t, `<rect x="-29" y="-20" width="60" height="58" rx="7" fill="#1a0803" opacity=".3"/><rect x="-30" y="-24" width="60" height="58" rx="7" fill="#33140a"/><rect x="-30" y="-29" width="60" height="55" rx="7" fill="#5e2b17"/>` + path(blob(24, 21, seed, .12, 11), "#7a3d22", 'transform="translate(0 -2)"') + line("M-22 -12L-8 -4L-12 10M-8 -4L12 -14M4 14L16 4L24 8", "#3f1b0e", 2) + spread(6, 20, seed, 5).map(([a, b, r]) => at(a, b - 2, r, ellipse(1, 2, 6.4, 4.6, 0, "#2a0f06", 'opacity=".6"') + ellipse(0, 0, 6, 4.2, 0, "#d9a05b") + line("M-3 0H3", "#a86c2c", 1.4))).join(""));
      return plate("#fffdf6", "#2a9d92") + block(-26, -24, -12, 3) + block(34, -12, 10, 8) + block(0, 36, -4, 14) + line("M-62 -40C-40 -10 -20 -60 0 -24S30 -30 40 4S-10 20 10 40S40 50 46 34", "#2a0f06", 4.6) + line("M-61 -41C-40 -12 -20 -61 0 -25", "#a9673f", 1.6);
    } },
    donuts: { ground: "#a9d66b", draw: () => {
      const donut = (x, y, r, [dark, body, light], seed, sprinkles) => at(x, y, 0, `<g fill-rule="evenodd">` + circle(2, 6, r, "#3a2a10", 'opacity=".25"') + ring(r * .67, "#b8701f", r * .66) + ring(r * .67, "#eeb060", r * .56) + ring(r * .67, dark, r * .46, 'transform="translate(0 1.5)"') + ring(r * .67, body, r * .44) + `</g>` + line(`M${-r * .72} ${-r * .3}A${r * .78} ${r * .78} 0 0 1 ${-r * .2} ${-r * .74}`, light, 4, 'opacity=".8"') +
        (sprinkles ? spread(40, r * .86, seed, 2).filter(([a, b]) => Math.hypot(a, b) > r * .5).map(([a, b, t, k]) => at(a, b, t, `<rect x="-4" y="-1.5" width="8" height="3" rx="1.5" fill="${sprinkles[Math.floor(k * sprinkles.length)]}"/>`)).join("") : line(many(5, (i) => `${i ? "L" : "M"}${f(-r * .8 + i * r * .4)} ${i % 2 ? f(r * .62) : f(-r * .62)}`), "#fff6df", 3.4)));
      return board() + donut(-30, -30, 43, ["#c94c6b", "#ff8fb0", "#ffe0e8"], 4, ["#fffdf6", "#2a8f86", "#ffd23c", "#40549c"]) + donut(38, -6, 41, ["#3b170a", "#6b3218", "#c98a5a"], 9, ["#ffd23c", "#ff8fb0", "#8fdccf", "#fffdf6"]) + donut(-16, 47, 40, ["#c9930f", "#ffe08a", "#fff8da"], 15, ["#e0563f", "#ff8fb0", "#8a4a2a"]);
    } },

    /* Drinks */
    coffee: { ground: "#ffd23f", garnish: "bean", draw: () => cup("#fffdf6", "#d8cdb8", "#3a180a", "#5a2a14", ring(50, "#a8652d", 5, 'opacity=".8"') + line("M-34 -14C-26 -34 6 -42 24 -30", "#c98a52", 3, 'opacity=".7"') + spread(12, 44, 3, 5).map(([x, y, , k]) => circle(x, y, 1.6 + k * 2.4, "#b87a44", 'opacity=".75"')).join("")) + bean(-66, 50, 30) + bean(-52, 66, 100) + bean(-70, 32, 150) },
    decaf: { ground: "#ff9fb8", garnish: "bean", draw: () => cup("#2b6f8f", "#1f5873", "#8a4a20", "#c98a4c", path("M0 38C-10 28 -34 14 -30 -4C-28 -14 -14 -14 -10 -6C-22 -18 -18 -32 0 -40C18 -32 22 -18 10 -6C14 -14 28 -14 30 -4C34 14 10 28 0 38Z", "#fff0d6") + line("M0 34V-30M0 20C-8 14 -18 8 -22 0M0 20C8 14 18 8 22 0M0 4C-6 0 -10 -6 -12 -10M0 4C6 0 10 -6 12 -10", "#c98a4c", 3)) + at(-54, 58, -30, `<rect x="-12" y="-8" width="24" height="19" rx="7" fill="#1f5873" opacity=".5"/>` + ellipse(0, 0, 13, 10, 0, "#a5602a") + ellipse(-1, -1.5, 10, 7, 0, "#d99a52")) },
    milo: { ground: "#8fcde8", garnish: "bean", draw: () => cup("#2f8a45", "#1d6330", "#6d3514", "#a8622f", path(blob(40, 36, 6, .16, 11), "#c98a58", 'opacity=".7"') + line("M-26 6C-24 -20 24 -20 24 6C24 26 -10 24 -10 8", "#e9bd8c", 5, 'opacity=".8"') + spread(46, 30, 12, 6).map(([x, y, , k]) => circle(x, y, 1.6 + k * 2, "#5a2810")).join("") + spread(9, 46, 7, 4).map(([x, y, , k]) => circle(x, y, 2 + k * 2, "#f1d0a8", 'opacity=".8"')).join("")) },
    hotchocolate: { ground: "#a9d66b", garnish: "bean", draw: () => cup("#e0392b", "#a3231c", "#3a1408", "#6b3218", line("M-36 10C-34 -24 34 -26 36 6", "#8f4d2a", 5) + [[-18, -14, 10], [12, -20, 40], [-4, 10, 70], [24, 8, 20], [-26, 14, 50]].map(([x, y, t], i) => at(x, y, t, `<rect x="-11" y="-7" width="23" height="21" rx="7" fill="#2a0f06" opacity=".5"/><rect x="-12" y="-12" width="23" height="22" rx="7" fill="${i % 2 ? "#ffc2d0" : "#efe6d2"}"/><rect x="-12" y="-13" width="23" height="17" rx="7" fill="${i % 2 ? "#ffdde5" : "#fffdf6"}"/>`)).join("") + spread(16, 40, 5, 6).map(([x, y]) => circle(x, y, 1.6, "#4a1f0e")).join("")) },
    milktea: { ground: "#ffd23f", garnish: "bean", draw: () => glass("#e8628a", "#b98250", "#dcae7c", line("M-40 -8C-20 -34 18 -34 34 -14C48 8 24 36 -4 30", "#f7dcb8", 7, 'opacity=".9"') + ice(-20, -18, 20) + ice(16, 20, 60) + [[-34, 22], [-18, 36], [2, 44], [-6, 24], [22, 40], [38, 22], [-44, 4], [12, 2], [34, -4]].map(([x, y]) => circle(x + 1, y + 2, 9, "#5a2a0a", 'opacity=".4"') + circle(x, y, 9, "#2a0f0a") + shine(x - 3, y - 4, 3, 1.6)).join("") + straw(26, -30, -44, "#e8628a", "#ffc2d0", 9)) },
    icedtea: { ground: "#8fcde8", garnish: "citrus", draw: () => glass("#2a9d92", "#a8480c", "#dd7a1e", ice(-26, 14, 20) + ice(6, 34, 70) + ice(30, 4, 40) + citrus(-14, -22, 25, "#f2c21a", "#ffe98c") + mint(26, -28, 30, 1.15) + shine(-40, 0, 14, 3.4, -80)) },
    icedcoffee: { ground: "#ff9fb8", garnish: "bean", draw: () => glass("#2b4c9b", "#4a200e", "#7a3f1f", line("M-46 -14C-20 -40 -6 6 18 -18S52 -6 40 16S-6 14 -20 34", "#fff0d6", 8, 'opacity=".9"') + line("M-40 18C-26 4 -16 26 0 12", "#e3b98a", 6) + ice(-24, -20, 15) + ice(18, 24, 55) + ice(-14, 26, 80) + ice(24, -14, 30) + straw(4, -34, -70, "#2b4c9b", "#9dbff2")) },
    coke: { ground: "#a9d66b", garnish: "citrus", draw: () => glass("#e0392b", "#1c0804", "#3d1509", ice(-24, -18, 20) + ice(14, -26, 55) + ice(-10, 18, 75) + ice(28, 12, 35) + spread(34, 50, 8, 5).map(([x, y, , k]) => circle(x, y, 1.4 + k * 2.2, "none", 'stroke="#d99a72" stroke-width="1.3"')).join("") + ring(53, "#a8653f", 4, 'opacity=".7"') + citrus(-32, 34, 17, "#7fb83f", "#d3ee9a") + straw(22, -20, -40, "#e0392b", "#fffdf6")) },
    tang: { ground: "#8fcde8", garnish: "citrus", draw: () => glass("#2a9d92", "#e0700c", "#ff9d1f", ice(22, 20, 25) + ice(-10, 32, 70) + ice(-34, 6, 10) + citrus(8, -20, 30, "#f07a10", "#ffb84a") + spread(18, 50, 5, 5).map(([x, y, , k]) => circle(x, y, 1.4 + k * 1.8, "#ffd98a", 'opacity=".9"')).join("")) },
    lemonade: { ground: "#ff9fb8", garnish: "citrus", draw: () => glass("#4f9a3f", "#dcc95a", "#f8efa4", ice(-6, 32, 70) + ice(-36, 2, 15) + ice(34, 14, 40) + citrus(-14, -24, 23, "#f2c21a", "#ffe98c") + citrus(22, -16, 18, "#7fb83f", "#d3ee9a") + mint(10, 12, 40, 1.15) + spread(16, 50, 9, 5).map(([x, y, , k]) => circle(x, y, 1.6 + k * 2, "#fff", 'opacity=".7"')).join("")) },
    mangoshake: { ground: "#8fcde8", garnish: "berry", draw: () => glass("#e0563f", "#e08a0c", "#ffbe2e", line("M-38 10C-40 -36 40 -38 40 4C40 40 -22 38 -22 6C-22 -16 20 -16 20 6C20 16 0 16 0 6", "#ffe08a", 7) + cubes(5, 20, 6, ["#ff9d1f", "#ffb02e"], 15) + mint(-2, -26, 20, 1) + straw(28, -28, -45, "#e0563f", "#ffd9c9", 7)) },

    // For any dish without a drawing: a steel pot with the lid still on.
    covered: { ground: "#a9d66b", draw: (name) => {
      const [dark, body, light] = [["#a3231c", "#e0392b", "#ff8d78"], ["#157a73", "#2a9d92", "#8fdccf"], ["#1d3f82", "#2f62bd", "#9dbff2"], ["#b56d10", "#f2a51c", "#ffdc85"], ["#a8325a", "#e8628a", "#ffb9cd"]][hash(name) % 5];
      return [0, 180].map((a) => at(0, 0, a, line("M86 -18C104 -16 104 16 86 18", dark, 9))).join("") + circle(0, 0, 91, dark) + circle(0, 0, 87, "url(#art-steel)") + circle(0, 0, 80, dark) + circle(0, -1, 78, body) +
        ring(62, dark, 2, 'opacity=".5"') + ring(60, light, 1.6, 'opacity=".6"') + ring(42, dark, 2, 'opacity=".5"') + ring(40, light, 1.6, 'opacity=".6"') +
        line("M-58 -34A67 67 0 0 1 -30 -60", "#fff", 7, 'opacity=".55"') + line("M-18 -67A70 70 0 0 1 -11 -69", "#fff", 7, 'opacity=".55"') +
        circle(2, 6, 20, "#000", 'opacity=".25"') + circle(0, 0, 19, "#2c3038") + circle(0, -1.5, 16, "#565d6b") + shine(-5, -7, 6, 3, -30, .6);
    } },
  };

  // Only used by the questions.
  const EXTRAS = {
    chillies: () => bowl("#8f1a12", "#6d100b", "#d23a28") + circle(0, 2, 79, "#7d120c") + spread(15, 56, 3, 5).map(([x, y, t, k], i) => chilli(x + 1, y + 4, t, 1.15, "#5e0a08") + chilli(x, y, t, 1.15, ["#ef3f27", "#d92a1a", "#f5582f"][i % 3])).join(""),
    yoghurt: () => bowl("#2b6f8f", "#1f5873", "#8fc7dc") + circle(0, 1, 79, "#e9e6d6") + circle(0, 3, 76, "#fffdf4") + line("M0 0C10 -8 20 6 8 16C-10 28 -34 12 -30 -10C-26 -38 14 -46 36 -26C60 -2 50 36 22 50", "#e6e1cc", 6) + [[-44, 26, 20], [-28, 42, -20], [-48, 44, 70]].map(([x, y, t]) => at(x, y, t, circle(1, 3, 15, "#5b7a3a", 'opacity=".3"') + circle(0, 0, 15, "#4f9a3f") + circle(0, 0, 12.6, "#d9f0b0") + many(6, (i) => ellipse(...polar(6, i * 60), 2.6, 1.1, i * 60, "#fffbe0")))).join("") + mint(34, -34, 20, 1.2),
    little: () => plate("#fffdf6", "#2b6f8f") + ellipse(1, 5, 27, 26, 0, "#5a2a0a", 'opacity=".25"') + path(blob(27, 26, 3, .05, 12), "#b96a1c") + path(blob(25, 24, 3, .05, 12), "#e2a04a", 'transform="translate(-1 -2)"') + spread(8, 18, 9, 3).map(([x, y, , k]) => circle(x, y, 3 + k * 2, "#5b2a16") + circle(x - 1, y - 1, 1, "#a8754f")).join(""),
  };

  /* ---------- Loose bits that scatter around the result ---------- */
  const BITS = {
    herb: [() => leaf(0, 0, 0, 1.2), () => mint(0, 0, 0, 1), () => chilliRing(0, 0, 1.3), () => curryLeaf(0, 0, 0, 1.1)],
    chilli: [() => chilli(0, 0, 0, .85), () => curryLeaf(0, 0, 0, 1.2), () => chilliRing(0, 0, 1.4), () => chilli(0, 0, 0, .7, "#3f9a3f")],
    sesame: [() => at(0, 0, 0, ring(7, "#3f9a45", 4.4) + ring(7, "#c5ef9f", 1.4)), () => chilliRing(0, 0, 1.4), () => at(0, 0, 20, ellipse(-6, 0, 4.4, 2.7, 20, "#fff3d6") + ellipse(6, 5, 4.4, 2.7, -40, "#fff3d6") + ellipse(3, -7, 4.4, 2.7, 80, "#fff3d6"))],
    berry: [() => circle(0, 0, 9, "#40549c") + circle(-1, -1, 3.6, "#1f2b62") + shine(-4, -4, 2.8, 1.5), () => at(0, 0, 0, circle(0, 0, 10, "#cf1f36") + shine(-3.5, -4, 3.4, 2)), () => mint(0, 0, 0, .8)],
    bean: [() => bean(0, 0, 0, 1.2), () => bean(0, 0, 40, .95), () => circle(0, 0, 4, "#8a4a2a")],
    citrus: [() => citrus(0, 0, 15, "#f2c21a", "#ffe98c"), () => mint(0, 0, 0, .95), () => leaf(0, 0, 0, 1.1)],
    crumb: [() => chunk(0, 0, 8, 6, 0, ["#a14d0e", "#df8a26", "#f7bd5b"], 3), () => leaf(0, 0, 0, 1), () => chunk(0, 0, 5, 4, 0, ["#a14d0e", "#df8a26", "#f7bd5b"], 8)],
  };

  /* ---------- Matching dishes to drawings ---------- */
  const GUESSES = [
    [/parotta|paratha|roti|naan|chapati/i, "parotta"], [/biryani|pulao/i, "biryani"], [/dosa|crepe/i, "dosa"], [/nasi/i, "nasigoreng"], [/mie|mee|mi goreng|chow ?mein|hakka/i, "miegoreng"], [/pad thai/i, "padthai"], [/ramen|udon|pho|noodle/i, "ramen"], [/pasta|spaghetti|carbonara/i, "pasta"],
    [/sushi|sashimi|maki/i, "sushi"], [/momo|dumpling|gyoza|dim ?sum|siomai/i, "momos"], [/spring roll|lumpia/i, "springrolls"], [/teriyaki/i, "teriyaki"], [/chicken rice/i, "chickenrice"], [/burger/i, "burger"],
    [/iced? (coffee|latte)|frapp|cold brew/i, "icedcoffee"], [/iced? tea/i, "icedtea"], [/milk tea|bubble tea|boba/i, "milktea"], [/hot choc|cocoa/i, "hotchocolate"], [/milo/i, "milo"], [/decaf|latte|cappuccino/i, "decaf"], [/coffee|espresso|americano/i, "coffee"],
    [/coke|cola|pepsi/i, "coke"], [/tang|orange juice/i, "tang"], [/lemonade|lime juice/i, "lemonade"], [/mango/i, "mangoshake"],
    [/bacon/i, "bacon"], [/oat|porridge/i, "oats"], [/toast$|bread/i, "toast"], [/pancake/i, "pancakes"], [/^egg|omelet/i, "eggs"], [/falafel/i, "falafel"], [/hummus/i, "hummus"], [/cheesecake/i, "cheesecake"], [/brownie/i, "brownie"], [/don|doughnut/i, "donuts"],
    [/garlic.*rice/i, "garlicrice"], [/rice/i, "friedrice"],
    [/thai|green curry|laksa/i, "thaicurry"], [/fried chicken|wings/i, "friedchicken"], [/fish|prawn/i, "fish65"], [/bulgogi|teriyaki/i, "bulgogi"], [/mutton|lamb/i, "mutton"], [/beef/i, "beef"],
    [/gravy|curry|masala/i, "chickengravy"], [/pizza/i, "pizza"], [/sandwich|toastie/i, "sandwich"], [/english/i, "english"], [/continental|croissant/i, "continental"],
    [/shawarma|wrap|burrito|kebab roll/i, "shawarma"], [/waffle/i, "waffles"], [/ice cream|gelato|sundae/i, "icecream"],
  ];
  const keyFor = (dish) => (Object.hasOwn(DISHES, dish.art || "") ? dish.art : (GUESSES.find(([word]) => word.test(dish.name)) || [])[1] || "covered");
  const wrap = (inside, box = 100) => `<svg viewBox="${-box} ${-box} ${box * 2} ${box * 2}" aria-hidden="true" focusable="false">${inside}</svg>`;

  return {
    names: Object.keys(DISHES),
    draw: (dish) => wrap(DISHES[keyFor(dish)].draw(dish.name)),
    extra: (name) => wrap(EXTRAS[name] ? EXTRAS[name]() : DISHES[name].draw("")),
    ground: (dish) => dish.color || DISHES[keyFor(dish)].ground,
    bits: (dish) => BITS[DISHES[keyFor(dish)].garnish || "crumb"].map((draw) => wrap(draw(), 24)),
    // Shared gradients. Goes into the page once.
    defs: `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <linearGradient id="art-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f9fa"/><stop offset=".45" stop-color="#c3ccd2"/><stop offset=".6" stop-color="#eef2f4"/><stop offset="1" stop-color="#a7b2ba"/></linearGradient>
      <linearGradient id="art-steel-in" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#eef2f4"/><stop offset="1" stop-color="#c9d1d6"/></linearGradient>
      <linearGradient id="art-copper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc79a"/><stop offset=".5" stop-color="#cf7434"/><stop offset=".65" stop-color="#eda066"/><stop offset="1" stop-color="#a9521c"/></linearGradient>
      <radialGradient id="art-bun" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffd38a"/><stop offset=".5" stop-color="#e59a3c"/><stop offset="1" stop-color="#bd6c1f"/></radialGradient>
      <clipPath id="art-basket"><circle r="82"/></clipPath><clipPath id="art-waffle"><circle cy="-1" r="64"/></clipPath>
    </defs></svg>`,
  };
})();
