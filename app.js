{
const $ = (id) => document.getElementById(id);
const MAX_SLICES = 8;
const RESPINS = 2;
const DAY = 86400000;
const HOME_COLORS = ["#ffc04a", "#ffd84f", "#f7a8b8", "#c4e6b0", "#b9dceb"];
const RESULT_COLORS = ["#ffd23f", "#8fcde8", "#ff9fb8", "#a9d66b"];

/* ---------- Saved on this phone only ---------- */
const saved = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem("kaon." + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("kaon." + key, JSON.stringify(value)); } catch { /* private mode */ } },
};

let menu, meal, cuisine = "", slices = [], angle = 0, busy = false, respins = RESPINS, seen = [], again = null, settled = false;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Same condition as in style.css: the name sits left of the wheel and the pointer is at 9 o'clock.
const wide = matchMedia("(min-width: 900px) and (min-height: 560px), (min-width: 560px) and (max-height: 559px)");
const short = () => innerHeight < 560;
const pointerAt = () => (wide.matches ? -90 : 0);
const OUT = "cubic-bezier(.16, 1, .3, 1)", SPRING = "cubic-bezier(.3, 1.5, .5, 1)";
const animate = (node, frames, options) => (calm() ? null : node.animate(frames, { fill: "backwards", easing: OUT, ...options }));

const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const box = (cls, ...kids) => { const d = el("div", "", cls); d.append(...kids); return d; };
const drawing = (cls, svg) => { const d = el("div", "", cls); d.innerHTML = svg; return d; };
const btn = (text, fn, cls = "btn") => { const b = el("button", text, cls); b.type = "button"; b.onclick = fn; return b; };

/* ---------- Time ---------- */
// The food day starts at newDayAt, so 2 AM still counts as last night.
const foodDay = () => new Date(Date.now() - menu.newDayAt * 3600000).toDateString();
function mealNow() {
  const timed = menu.meals.filter((m) => m.from !== undefined).sort((a, b) => a.from - b.from);
  const hour = new Date().getHours();
  return (timed.filter((m) => m.from <= hour).pop() || timed[timed.length - 1]).id;
}

/* ---------- Choosing ---------- */
function hiddenToday() {
  const h = saved.get("hidden", {});
  return h.day === foodDay() ? h.names : [];
}
const matches = (c = cuisine) => menu.dishes.filter((d) => d.meals.includes(meal) && (!c || d.cuisine === c));
const available = (c) => matches(c).filter((d) => !hiddenToday().includes(d.name));

// Dishes ordered in the last three days are four times less likely.
function weight(dish) {
  const last = saved.get("ordered", {})[dish.name];
  return last && Date.now() - last < 3 * DAY ? 0.25 : 1;
}
function choose(list) {
  let r = Math.random() * list.reduce((sum, d) => sum + weight(d), 0);
  for (const d of list) if ((r -= weight(d)) < 0) return d;
  return list[list.length - 1];
}
function sample(list, n) {
  const rest = [...list], out = [];
  while (rest.length && out.length < n) out.push(...rest.splice(rest.indexOf(choose(rest)), 1));
  return out;
}
// Prefer dishes not shown yet this round.
function fresh(list) {
  const unseen = list.filter((d) => !seen.includes(d.name));
  return unseen.length ? unseen : list;
}

/* ---------- Posters: big names, stretched to fill the line ---------- */
const ruler = el("span", "", "poster");
ruler.style.cssText = "position:absolute;visibility:hidden;font-size:100px;left:0;top:0";
ruler.setAttribute("aria-hidden", "true");
const measured = new Map();
function widthAt(text, stretch) {
  const key = stretch + text;
  if (!measured.has(key)) {
    ruler.textContent = text;
    ruler.style.fontStretch = stretch + "%";
    document.body.append(ruler);
    measured.set(key, ruler.getBoundingClientRect().width / 100);
    ruler.remove();
  }
  return measured.get(key);
}
const measure = (text) => [widthAt(text, 75), widthAt(text, 125)];
// Short words go wide, long ones go narrow, and only then does the size drop.
function fitLine(text, width, height) {
  const [narrow, broad] = measure(text), want = width * .97 / height;
  const stretch = Math.round(Math.max(75, Math.min(125, 75 + 50 * (want - narrow) / (broad - narrow))));
  return { text, stretch, size: Math.min(height, width * .97 / widthAt(text, stretch)) };
}
function splitLines(text, most) {
  const words = text.split(" ");
  if (most < 2 || words.length < 2) return [text];
  const options = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(" "), words.slice(i + 1).join(" ")]);
  const longest = (o) => Math.max(...o.map((l) => l.length));
  return options.sort((a, b) => longest(a) - longest(b))[0];
}
function setPoster(node, text, { width, line, total = Infinity, lines = 1 }) {
  let rows, height = line;
  do { rows = splitLines(text, lines).map((t) => fitLine(t, width, height)); height *= .95; }
  while (rows.reduce((sum, r) => sum + r.size * .84, 0) > total && height > 20);
  node.replaceChildren(...rows.map((r) => {
    const span = el("span", r.text + " ", "line");
    span.style.cssText = `font-size:${r.size.toFixed(1)}px;font-stretch:${r.stretch.toFixed(1)}%`;
    return span;
  }));
}
function setSign(node, text) {
  const { width } = $("sign").getBoundingClientRect();
  setPoster(node, text, wide.matches ? { width, line: 190, total: innerHeight * (short() ? .32 : .42), lines: 2 } : { width, line: innerHeight < 700 ? 60 : 72 });
}

/* ---------- Colour ---------- */
// A circle of colour that grows from a point until it covers its box.
function spill(host, color, x, y, ms = 750) {
  const { width: w, height: h } = host.getBoundingClientRect();
  const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 4;
  const drop = el("div", "", "spill");
  drop.style.cssText = `background:${color};width:${2 * r}px;height:${2 * r}px;left:${x - r}px;top:${y - r}px`;
  host.append(drop);
  return { drop, done: animate(drop, [{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: ms, easing: "cubic-bezier(.5, 0, .1, 1)" }) };
}
const barColor = (color) => { document.querySelector('meta[name="theme-color"]').content = color; };
const homeColor = () => { const i = menu.meals.findIndex((m) => m.id === meal); return menu.meals[i].color || HOME_COLORS[i % HOME_COLORS.length]; };
function paintHome(from) {
  const color = homeColor(), settle = () => { document.documentElement.style.setProperty("--ground", color); $("ground").replaceChildren(); };
  barColor(color);
  if (!from) return settle();
  const { drop, done } = spill($("ground"), color, from.x, from.y);
  if (done) done.onfinish = () => { if (drop.isConnected && homeColor() === color) settle(); }; else settle();
}
const centre = (node) => { const r = node.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, size: r.width }; };

/* ---------- Wheel: drawing ---------- */
// Drawn on a 600 x 600 board with 0,0 in the middle.
const pegsPerSlice = 3;
function drawWheel() {
  const picks = sample(available(), MAX_SLICES);
  slices = picks.length > 1 && picks.length < 4 ? [...picks, ...picks] : picks;
  const n = slices.length || 1, step = 360 / n, sin = Math.sin(Math.PI / n);
  const r = n < 2 ? 78 : Math.min(78, (252 - 252 / (1 + sin)) - 3), orbit = 251 - r;
  const spokes = (radius, count, offset, draw) => Array.from({ length: count }, (_, i) => `<g transform="rotate(${(i * 360 / count + offset).toFixed(2)}) translate(0 ${-radius})">${draw}</g>`).join("");
  const [ax, ay] = [262 * Math.sin(step * Math.PI / 360 * .98), -262 * Math.cos(step * Math.PI / 360 * .98)];
  const room = 2 * Math.PI * 262 / n - 16;
  $("tray").innerHTML = `<svg viewBox="-300 -300 600 600" aria-hidden="true">
    <defs><radialGradient id="tray-fill"><stop offset="0" stop-color="#7f45ad"/><stop offset=".6" stop-color="#612d8c"/><stop offset="1" stop-color="#4a1f70"/></radialGradient>
    <linearGradient id="tray-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6e0"/><stop offset=".5" stop-color="#d9b77a"/><stop offset="1" stop-color="#f6dfb0"/></linearGradient>
    <path id="rim" d="M${-ax} ${ay}A262 262 0 ${step > 180 ? 1 : 0} 1 ${ax} ${ay}"/></defs>
    <circle r="300" fill="#2b0f45"/><circle r="297" fill="url(#tray-brass)"/><circle r="280" fill="#2b0f45"/><circle r="278" fill="url(#tray-fill)"/>
    ${[246, 222, 160, 118, 96].map((c) => `<circle r="${c}" fill="none" stroke="#ffb9a0" stroke-width="1.2" opacity=".13"/>`).join("")}
    <path id="hub-line" d="M0 77A77 77 0 1 1 .1 77" fill="none"/><text font-size="14.5" font-weight="700" fill="#f6dfb0" textLength="474" style="font-stretch:112%"><textPath href="#hub-line">Kaon Ta • Let’s eat • Kaon Ta • Let’s eat •</textPath></text>
    ${spokes(orbit, slices.length, 0, `<circle r="${r + 2}" fill="#240b3b" opacity=".55"/>`)}
    ${spokes(288.5, n * pegsPerSlice, step / 2, '<circle cy="1.4" r="5.4" fill="#7a4d0c"/><circle r="5" fill="#fff3c9"/>')}
    ${slices.map((dish, i) => {
      const [narrow, broad] = measure(dish.name), size = Math.min(20, room / narrow);
      return `<g transform="rotate(${i * step})"><text font-size="${size.toFixed(1)}" style="font-stretch:${Math.max(75, Math.min(104, 75 + 50 * (room / size - narrow) / (broad - narrow))).toFixed(0)}%" text-anchor="middle" font-weight="700" fill="#f3e2ff"><textPath href="#rim" startOffset="50%">${dish.name.replace(/[&<]/g, (c) => ({ "&": "&amp;", "<": "&lt;" }[c]))}</textPath></text></g>`;
    }).join("")}
  </svg>`;
  $("shadows").innerHTML = `<svg viewBox="-300 -300 600 600" aria-hidden="true">${spokes(orbit, slices.length, 0, `<circle r="${r + 1}" fill="#170627" opacity=".55"/>`)}</svg>`;

  // The old dishes are cleared, the new ones are served.
  const old = $("dishes").querySelector(".set:not(.leaving)");
  if (old) {
    old.classList.add("leaving");
    const gone = animate(old, [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.86)" }], { duration: 170, easing: "ease-in", fill: "both" });
    if (gone) gone.onfinish = () => old.remove(); else old.remove();
  }
  const set = box("set", ...slices.map((dish, i) => {
    const d = box("dish", drawing("", ART.draw(dish)));
    d.dataset.name = dish.name;
    const size = 2 * r / 6;
    d.style.cssText = `width:${size}%;height:${size}%;transform:translate(-50%,-50%) rotate(${i * step}deg) translateY(${-orbit / (2 * r) * 100}%) rotate(${-pointerAt()}deg)`;
    animate(d.firstChild, [{ transform: "scale(0) rotate(-50deg)" }, { transform: "none" }], { duration: 520, delay: 90 + Math.min(i, n - i) * 55, easing: SPRING });
    return d;
  }));
  $("dishes").append(set);
  animate($("shadows").firstChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 330 });
  turnTo(pointerAt());
}

/* ---------- Wheel: movement ---------- */
let flap = 0, frame = 0;
const mod = (a, b) => ((a % b) + b) % b;
function turnTo(next) {
  // Each brass peg pushes the chilli aside, then lets it spring back.
  const gap = 360 / Math.max(1, slices.length) / pegsPerSlice, moved = next - angle, dir = Math.sign(moved);
  const phase = mod(next - pointerAt() - gap / 2, gap) / gap, near = dir > 0 ? phase : 1 - phase;
  const push = dir && near > .6 ? (near - .6) / .4 * 24 : 0;
  flap = Math.abs(moved) > gap ? 12 + Math.random() * 14 : Math.max(push, flap * .72);
  if (flap < .2) flap = 0;
  angle = next;
  for (const id of ["tray", "shadows", "dishes"]) $(id).style.transform = `rotate(${angle.toFixed(3)}deg)`;
  $("pointer").style.transform = `rotate(${(-(dir || 1) * flap).toFixed(2)}deg)`;
}
// Runs steps one after another: [milliseconds, (0..1) => angle].
function play(steps, onTurn, onEnd) {
  cancelAnimationFrame(frame);
  let start;
  const tick = (now) => {
    start ??= now;
    let t = now - start, i = 0;
    while (i < steps.length - 1 && t > steps[i][0]) t -= steps[i++][0];
    turnTo(steps[i][1](Math.min(1, t / steps[i][0])));
    onTurn?.();
    if (i === steps.length - 1 && t >= steps[i][0]) onEnd?.(); else frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}
const easeOut = (u) => 1 - (1 - u) ** 3;
// Quick push, long slowdown. Speed rises over the first tenth, then friction takes over.
function glide(u) {
  const k = .1, p = 2.3, top = 1 / (k / 2 + (1 - k) / (p + 1));
  return u < k ? top * u * u / k / 2 : 1 - top * (1 - k) / (p + 1) * ((1 - u) / (1 - k)) ** (p + 1);
}
// The name on the sign follows whatever dish is passing the pointer.
function tickNames() {
  let last = -1, lastTime = 0;
  return (force) => {
    const n = slices.length, i = mod(Math.round((pointerAt() - angle) / (360 / n)), n), now = performance.now();
    if (i === last || (!force && now - lastTime < 95)) return;
    last = i; lastTime = now;
    setSign($("ticker"), slices[i].name);
    $("sign").classList.add("ticking");
    animate($("ticker"), [{ transform: "translateY(-14%) scaleY(1.12)" }, { transform: "none" }], { duration: 130 });
  };
}
function spin(dir = 1, flicked = 0) {
  if (busy || !slices.length) return;
  const dish = choose(fresh(slices));
  const spots = slices.flatMap((d, i) => (d === dish ? [i] : []));
  const spot = spots[Math.floor(Math.random() * spots.length)];
  const step = 360 / slices.length, still = calm();
  busy = true;
  again = () => spin();
  const land = () => { busy = false; document.body.classList.remove("spinning"); showDish(dish, $("dishes").querySelectorAll(".set:not(.leaving) .dish")[spot]); };
  const rest = pointerAt() - spot * step;
  if (still) { turnTo(rest); flap = 0; $("pointer").style.transform = ""; return land(); }

  document.body.classList.add("spinning");
  const from = angle, back = flicked ? from : from - dir * 15;
  const turns = flicked || (respins < RESPINS ? 3 : 4); // retries are quicker
  const target = back + dir * (Math.round(turns) * 360 + mod(dir * (rest - back), 360));
  // It creeps a little past the middle, fails to climb the next peg, and rolls back.
  const creep = dir * Math.min(5, step / 9), name = tickNames();
  play([
    ...(flicked ? [] : [[300, (u) => from + (back - from) * easeOut(u)]]),
    [respins < RESPINS ? 2000 : 2950, (u) => back + (target + creep - back) * glide(u)],
    [520, (u) => target + creep * Math.exp(-5 * u) * Math.cos(u * 11) * (1 - u)],
  ], name, () => { turnTo(target); flap = 0; $("pointer").style.transform = ""; name(true); setTimeout(land, 160); });
}
// The tray can also be dragged and flicked, in either direction.
function setUpFlick() {
  const susan = $("susan");
  let grab = null;
  const angleOf = (e) => { const c = centre($("tray").parentNode); return Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI; };
  susan.addEventListener("pointerdown", (e) => {
    if (busy || !slices.length || e.button) return;
    grab = { id: e.pointerId, last: angleOf(e), x: e.clientX, y: e.clientY, moved: false, trail: [], hub: Boolean(e.target.closest("#wheel")) };
  });
  susan.addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id || busy) return;
    if (!grab.moved) {
      if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7) return;
      grab.moved = true; grab.last = angleOf(e);
      cancelAnimationFrame(frame);
      susan.setPointerCapture(grab.id); susan.classList.add("held");
    }
    const now = angleOf(e), delta = mod(now - grab.last + 180, 360) - 180;
    // Close to the middle a tiny move is a huge angle, so hold it back.
    const safe = Math.max(-25, Math.min(25, delta));
    grab.last = now;
    grab.trail.push([e.timeStamp, safe]);
    turnTo(angle + safe);
  });
  const release = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const { moved, trail, hub } = grab;
    grab = null;
    susan.classList.remove("held");
    if (!moved) { if (!hub && e.type === "pointerup") start(); return; }
    susan.dataset.dragged = "1"; setTimeout(() => delete susan.dataset.dragged, 60);
    const recent = trail.filter(([t]) => e.timeStamp - t < 90);
    const speed = recent.reduce((sum, [, d]) => sum + d, 0) / 90;
    if (e.type === "pointerup" && Math.abs(speed) > .12) return start(Math.sign(speed), Math.min(5, 2 + Math.abs(speed) * 2.5));
    const step = 360 / slices.length, from = angle, to = pointerAt() + Math.round((angle - pointerAt()) / step) * step;
    if (calm()) turnTo(to); else play([[380, (u) => from + (to - from) * easeOut(u)]]);
  };
  const start = (dir, power) => { newRound(); spin(dir, power); };
  susan.addEventListener("pointerup", release);
  susan.addEventListener("pointercancel", release);
  $("wheel").onclick = () => { if (!busy && !susan.dataset.dragged) start(); };
}

/* ---------- Pick and questions ---------- */
function pickFrom(getList, from) {
  again = () => pickFrom(getList);
  const list = getList();
  if (list.length) showDish(choose(fresh(list)), from);
}
const QUESTIONS = [
  { ask: "Spicy or mild?", key: "spicy", yes: ["Spicy", "chillies", "#ff8a6b"], no: ["Mild", "yoghurt", "#a5d8ee"] },
  { ask: "Saucy or dry?", key: "saucy", yes: ["Saucy", "thaicurry", "#ff9f73"], no: ["Dry", "friedchicken", "#c4e6b0"] },
  { ask: "How hungry?", key: "filling", yes: ["Very hungry", "english", "#a9d66b"], no: ["Just a little", "little", "#a5d8ee"] },
  { ask: "Hot or cold?", key: "hot", yes: ["Hot", "coffee", "#ff9f73"], no: ["Cold", "icedtea", "#8fe0d2"] },
  { ask: "Need a boost?", key: "boost", yes: ["Yes please", "icedcoffee", "#ffd23f"], no: ["No thanks", "milo", "#ffb3c5"] },
];
// Only ask what still makes a difference to the dishes that are left.
const fits = (answers) => available().filter((d) => Object.keys(answers).every((k) => Boolean(d[k]) === answers[k]));
const splits = (list, q) => list.some((d) => d[q.key]) && list.some((d) => !d[q.key]);
function askQuestion(i = 0, answers = {}, from, number = 1) {
  while (i < QUESTIONS.length && !splits(fits(answers), QUESTIONS[i])) i++;
  if (i === QUESTIONS.length) {
    // The first dish always matches. Retries may run out of full matches, so rank the rest.
    const score = (d) => Object.keys(answers).filter((k) => Boolean(d[k]) === answers[k]).length;
    return pickFrom(() => {
      const list = available(), unseen = fresh(list);
      const top = Math.max(...unseen.map(score));
      return unseen.filter((d) => score(d) === top);
    }, from);
  }
  const q = QUESTIONS[i], heading = title("poster");
  let answered = false;
  const next = (value, panel) => () => {
    if (answered) return;
    answered = true;
    const go = () => { if ($("sheet").open) askQuestion(i + 1, value === undefined ? answers : { ...answers, [q.key]: value }, panel?.querySelector(".art"), number + 1); };
    if (calm() || !panel) return go();
    // The answer you tapped takes over; the other one leaves.
    for (const other of [yes, no]) if (other !== panel) animate(other, [{ opacity: 1 }, { opacity: 0, transform: `scale(.94)` }], { duration: 200, fill: "both" });
    animate(panel.querySelector(".art"), [{ transform: "none" }, { transform: "rotate(-20deg) scale(1.18)" }], { duration: 240, fill: "both", easing: SPRING });
    setTimeout(go, 230);
  };
  const answer = ([text, art, color], value) => {
    const word = el("span", "", "word"), b = btn("", null, "answer");
    b.append(word, drawing("art", ART.extra(art)));
    b.style.background = color;
    b.setAttribute("aria-label", text);
    b.onclick = next(value, b);
    b.fit = () => setPoster(word, text, { width: wide.matches ? innerWidth * .37 : innerWidth * .46, line: wide.matches ? (short() ? 52 : 110) : 66, lines: wide.matches ? 1 : 2 });
    return b;
  };
  const yes = answer(q.yes, true), no = answer(q.no, false);
  const page = box("quiz", el("p", `Question ${number}`, "lead"), heading, yes, no, btn("Don't mind", next(), "btn plain skip"), closeButton());
  openSheet(page, homeColor(), number > 1 ? null : centre($("ask")), () => {
    const side = parseFloat(getComputedStyle(page.children[1]).marginLeft);
    setPoster(heading, q.ask, { width: Math.min(innerWidth - 2 * side, 900), line: wide.matches ? (short() ? 58 : 120) : 72 });
    yes.fit(); no.fit();
  });
  const [ya, na] = wide.matches ? ["translateY(100%)", "translateY(100%)"] : ["translateX(100%)", "translateX(-100%)"];
  const wait = number > 1 ? 0 : 200;
  animate(heading.firstChild, [{ opacity: 0, transform: "translateX(40px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: wait });
  [[yes, ya, 0], [no, na, 60]].forEach(([b, t, d]) => {
    animate(b, [{ transform: t }, { transform: "none" }], { duration: 480, delay: wait + d });
    animate(b.lastChild, [{ transform: "rotate(90deg)" }, { transform: "none" }], { duration: 800, delay: wait + d });
  });
}

/* ---------- Full-screen sheet ---------- */
let refit = null, closing = false;
const title = (cls) => { const h = el("h2", "", cls); h.id = "sheet-title"; h.tabIndex = -1; return h; };
const closeButton = () => btn("Close", () => close(), "close");
// Shows a page over a colour that spills from a point. Without a point the colour is just there.
function openSheet(page, color, from, fit) {
  closing = false;
  const sheet = $("sheet"), wasOpen = sheet.open;
  sheet.getAnimations().forEach((a) => a.cancel());
  const ground = box("ground");
  const under = wasOpen && $("sheet-body").querySelector(".spill:last-child")?.cloneNode();
  if (under) ground.append(under);
  $("sheet-body").replaceChildren(ground, page);
  if (!wasOpen) sheet.showModal();
  if (from) spill(ground, color, from.x, from.y); else { ground.replaceChildren(); ground.style.background = color; }
  barColor(color);
  refit = fit;
  fit();
  $("sheet-title").focus({ preventScroll: true });
}
function showDish(dish, source) {
  seen.push(dish.name);
  const others = available().filter((d) => !seen.includes(d.name)).length;
  const final = respins === 0 || !others;
  const lucky = respins === 0 && !settled; // said once per round
  if (lucky) settled = true;
  const start = source ? centre(source) : null;
  const heading = title("poster");
  const copy = btn("Copy the name", async () => {
    const ok = await copyText(dish.name);
    if (ok) saved.set("ordered", { ...saved.get("ordered", {}), [dish.name]: Date.now() });
    copy.textContent = ok ? "Copied. Now paste it in your food app" : "Couldn't copy. Please type it in";
    if (!ok) return;
    copy.insertAdjacentHTML("afterbegin", '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5.5 5.5L20 7"/></svg>');
    copy.classList.add("done");
    animate(copy, [{ transform: "scale(.96)" }, { transform: "scale(1.025)", offset: .4 }, { transform: "none" }], { duration: 380 });
    animate(plate, [{ transform: "none" }, { transform: "rotate(9deg) scale(1.035)", offset: .35 }, { transform: "none" }], { duration: 620, easing: "ease-in-out" });
  }, "btn main");
  copy.setAttribute("aria-live", "polite");
  const hide = btn("Not today", () => {
    saved.set("hidden", { day: foodDay(), names: [...hiddenToday(), dish.name] });
    const spun = $("sheet").dataset.from === "wheel";
    refresh();
    if (!available().length) close();
    else if (spun) pickFrom(() => available());
    else again();
  });
  const more = btn(`Again (${Math.min(respins, others)} left)`, () => {
    respins--;
    if ($("sheet").dataset.from === "wheel") close(spin); else again();
  });
  const choices = box(final ? "choices final" : "choices", copy, ...(final ? [hide] : [more, hide]));

  const plate = drawing("", ART.draw(dish));
  const served = box("served", box("shade"), plate);
  const stage = box("stage", served), about = box("about");
  if (dish.goesWith) about.append(el("b", `Good with ${dish.goesWith}`));
  if (dish.note) about.append(el("span", dish.note));
  const page = box("result", el("p", lucky ? "Third time lucky: this one." : "How about", "lead"), heading, stage, about, choices, closeButton());

  // The colour must clearly change, so skip any that is close to the one on screen.
  const current = [homeColor(), lastColor].filter(Boolean).map(rgb);
  const near = (c) => current.some((o) => Math.hypot(...rgb(c).map((v, i) => v - o[i])) < 90);
  const color = dish.color || [ART.ground(dish), ...RESULT_COLORS].find((c) => !near(c)) || ART.ground(dish);
  lastColor = color;
  const origin = start || { x: innerWidth / 2, y: innerHeight / 2 };
  const fromWheel = Boolean(source?.classList.contains("dish"));
  $("sheet").dataset.from = fromWheel ? "wheel" : "";
  openSheet(page, color, origin, () => {
    const width = wide.matches ? page.querySelector(".choices").parentNode.firstChild.getBoundingClientRect().width : innerWidth - 2 * parseFloat(getComputedStyle(page).paddingLeft);
    setPoster(heading, dish.name, wide.matches ? { width, line: 230, total: innerHeight * (short() ? .27 : .45), lines: 2 } : { width, line: 132, total: innerHeight * .24, lines: 2 });
  });
  page.style.color = inkOn(color);
  garnish(stage, served, ART.bits(dish));

  // The dish itself travels: off the wheel, or up from the middle.
  const end = centre(served), s = fromWheel ? start.size / end.size : .25;
  const path = `translate(${origin.x - end.x}px, ${origin.y - end.y}px) scale(${s})`;
  animate(plate, [{ transform: path }, { transform: `translate(${(origin.x - end.x) * .25}px, ${(origin.y - end.y) * .25 - 14}px) scale(${1.07}) rotate(${fromWheel ? 8 : 24}deg)`, offset: .55, easing: "ease-in-out" }, { transform: "none" }], { duration: 760, easing: "cubic-bezier(.4, 0, .2, 1)" });
  animate(served.querySelector(".shade"), [{ opacity: 0, transform: "translateY(16%) scale(.8)" }, { opacity: 1 }], { duration: 420, delay: 380 });
  if (fromWheel) source.classList.add("lifted");
  [...heading.children].forEach((row, i) => animate(row, [{ transform: "translateY(70%) scaleY(.3)", opacity: 0, transformOrigin: "0 100%" }, { transform: "none", opacity: 1, transformOrigin: "0 100%" }], { duration: 560, delay: 230 + i * 80, easing: "cubic-bezier(.2, 1.35, .4, 1)" }));
  for (const part of [page.children[0], about]) animate(part, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 330, easing: "linear" });
  animate(choices, [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 330 });
}
// A few leaves, chillies or crumbs tumble out and come to rest in the free corners around the plate.
function garnish(stage, served, bits) {
  const { width, height } = stage.getBoundingClientRect(), plate = served.offsetWidth / 2;
  const x = width / 2 + (wide.matches ? 20 : 2), y = height / 2 - 6, corner = Math.atan2(y, x) * 180 / Math.PI, spots = [];
  // On wide screens the top right corner belongs to Close.
  for (const base of [corner, 180 - corner, 180 + corner, ...(wide.matches ? [] : [-corner])]) for (const turn of [-9, 0, 9]) {
    const a = (base + turn + Math.random() * 4 - 2) * Math.PI / 180;
    const edge = Math.min(x / Math.abs(Math.cos(a)), y / Math.abs(Math.sin(a)));
    const far = edge - 16 - (turn ? Math.random() * 14 : 0);
    if (far > plate + (turn ? 24 : 12)) spots.push([Math.cos(a) * far, Math.sin(a) * far + (Math.sin(a) < 0 ? 10 : 0)]);
  }
  served.prepend(...spots.map(([bx, by], i) => {
    const bit = drawing("bit", bits[i % bits.length]);
    bit.style.transform = `translate(${bx.toFixed()}px, ${by.toFixed()}px) rotate(${(Math.random() * 360).toFixed()}deg) scale(${(.8 + Math.random() * .35).toFixed(2)})`;
    animate(bit, [{ transform: "translate(0, 0) rotate(0deg) scale(.4)" }, { transform: bit.style.transform }], { duration: 850, delay: 330 + i * 14 });
    return bit;
  }));
}
let lastColor = "";
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Dark or light text, whichever reads better on the colour.
function inkOn(hex) {
  const [r, g, b] = rgb(hex).map((v) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  return .2126 * r + .7152 * g + .0722 * b > .22 ? "" : "#fffdf6";
}
function close(then) {
  if (closing || !$("sheet").open) return;
  const finish = () => { $("sheet").close(); then?.(); };
  closing = true;
  const fade = animate($("sheet"), [{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: "linear", fill: "both" });
  if (fade) fade.onfinish = () => { if (closing) finish(); }; else finish();
}
// Runs however the sheet was closed, including the Escape key.
function sheetClosed() {
  closing = false;
  $("sheet").getAnimations().forEach((a) => a.cancel());
  $("sheet-body").replaceChildren();
  refit = null; lastColor = "";
  $("sign").classList.remove("ticking");
  for (const d of document.querySelectorAll(".dish.lifted")) {
    d.classList.remove("lifted");
    animate(d.firstChild, [{ transform: "scale(1.3)" }, { transform: "none" }], { duration: 300 });
  }
  barColor(homeColor());
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
  const t = el("textarea"); t.value = text; $("sheet").append(t); t.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { /* not supported */ }
  t.remove();
  return ok;
}

/* ---------- Page ---------- */
function newRound() { respins = RESPINS; seen = []; settled = false; }
// Buttons are made once, so the keyboard keeps its place when something changes.
function makeTabs(host, options, choosen) {
  host.replaceChildren(el("span", "", "thumb"), ...options.map(([id, label]) => {
    const b = btn(label, () => {
      if (busy || b.getAttribute("aria-pressed") === "true") return;
      choosen(id); newRound(); refresh(host.id === "meals" ? centre(b) : null);
    }, "");
    b.dataset.id = id;
    return b;
  }));
}
function setTabs(host, current, canUse = () => true) {
  for (const b of host.querySelectorAll("button")) {
    b.setAttribute("aria-pressed", b.dataset.id === current);
    b.hidden = !canUse(b.dataset.id);
  }
  host.classList.toggle("few", host.querySelectorAll("button:not([hidden])").length < 4);
  const on = host.querySelector('[aria-pressed="true"]'), thumb = host.querySelector(".thumb"), inset = host.id === "meals" ? 0 : 8;
  thumb.style.width = on.offsetWidth - 2 * inset + "px";
  thumb.style.transform = `translateX(${on.offsetLeft + inset}px)`;
}
function layout() {
  setTabs($("meals"), meal);
  setTabs($("cuisines"), cuisine, (c) => matches(c).length);
  const now = menu.meals.find((m) => m.id === meal);
  setSign($("title"), now.ask || `What’s for ${now.label.toLowerCase()}?`);
}
function refresh(from) {
  if (cuisine && !matches().length) cuisine = "";
  const before = $("title").textContent;
  layout();
  if (before && before !== $("title").textContent) animate($("title"), [{ transform: "translateY(18px) scaleY(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: SPRING });
  const left = available().length, hidden = matches().length - left;
  $("restore").hidden = !hidden;
  $("restore").textContent = left ? `Bring back ${hidden} hidden today` : "All hidden for today. Bring them back";
  for (const id of ["wheel", "pick", "ask"]) $(id).disabled = !left;
  if (!QUESTIONS.some((q) => splits(available(), q))) $("ask").disabled = true;
  paintHome(from);
  drawWheel();
  // Give the tray a push whenever the food on it changes.
  if (!calm()) { const rest = pointerAt(); play([[1100, (u) => rest - 55 * (1 - easeOut(u))]]); }
}
// The sign introduces the app while the dishes are being served, then asks the question.
function sayHello() {
  if (calm()) return;
  setSign($("ticker"), "Kaon Ta");
  $("sign").classList.add("ticking");
  animate($("ticker"), [{ transform: "translateY(40%) scaleY(.3)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 480, easing: SPRING });
  setTimeout(() => {
    if (busy || $("sheet").open) return;
    $("sign").classList.remove("ticking");
    animate($("title"), [{ transform: "translateY(18px) scaleY(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: SPRING });
  }, 1050);
}
function start(data) {
  menu = data;
  meal = mealNow();
  document.body.insertAdjacentHTML("afterbegin", ART.defs);
  makeTabs($("meals"), menu.meals.map((m) => [m.id, m.label]), (id) => { meal = id; });
  makeTabs($("cuisines"), [["", "Any"], ...[...new Set(menu.dishes.map((d) => d.cuisine))].map((c) => [c, c])], (id) => { cuisine = id; });
  document.body.classList.add("ready");
  refresh();
  sayHello();
  setUpFlick();
  $("pick").onclick = () => { if (!busy) { newRound(); pickFrom(() => available(), $("pick")); } };
  $("ask").onclick = () => { if (!busy) { newRound(); askQuestion(); } };
  $("restore").onclick = () => { if (!busy) { saved.set("hidden", {}); newRound(); refresh(); } };
  $("sheet").addEventListener("close", sheetClosed);
  addEventListener("resize", () => { layout(); refit?.(); });
  wide.addEventListener("change", () => { if (!busy && !$("sheet").open) drawWheel(); });
  // Reopened later from the Home Screen: move to the right meal.
  let last = mealNow();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || busy || $("sheet").open || mealNow() === last) return;
    meal = last = mealNow(); newRound(); refresh();
  });
}

// Wait for the font, because names are measured before they are drawn. Never wait long.
const fontReady = Promise.race([document.fonts.load('800 20px "Anek Latin"'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
fetch("menu.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(`menu.json: ${r.status}`); return r.json(); })
  .then(async (data) => { await fontReady; start(data); })
  .catch((err) => {
    console.error(err);
    $("problem").textContent = "The menu didn't load. Check your connection, or look for a typo in menu.json.";
    $("problem").hidden = false;
    document.body.classList.remove("ready");
  });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
