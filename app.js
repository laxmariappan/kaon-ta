{
const $ = (id) => document.getElementById(id);
const MAX_SLICES = 8;
const RESPINS = 2;
const SPIN_MS = 3600;
const DAY = 86400000;

/* ---------- Saved on this phone only ---------- */
const saved = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem("kaon." + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem("kaon." + key, JSON.stringify(value)); } catch { /* private mode */ } },
};

let menu, meal, cuisine = "", slices = [], angle = 0, busy = false, respins = RESPINS, seen = [], again = null;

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

/* ---------- Wheel ---------- */
const PAINT = [["#f7b718", "#10261a"], ["#f8faf0", "#10261a"], ["#cf2f24", "#ffffff"], ["#b9d766", "#10261a"]];
const svg = (tag, attrs, text) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text) el.textContent = text;
  return el;
};
function twoLines(name) {
  if (name.length < 12 || !name.includes(" ")) return [name];
  const words = name.split(" ");
  let best = [name], size = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = Math.max(pair[0].length, pair[1].length);
    if (longest < size) { size = longest; best = pair; }
  }
  return best;
}
function drawWheel() {
  const picks = sample(available(), MAX_SLICES);
  slices = picks.length && picks.length < 4 ? [...picks, ...picks] : picks;
  const n = slices.length, step = 360 / n, R = 150;
  const at = (deg) => { const t = (deg - 90) * Math.PI / 180; return `${R * Math.cos(t)} ${R * Math.sin(t)}`; };
  $("disc").replaceChildren(...slices.flatMap((dish, i) => {
    let c = i % PAINT.length;
    if (i === n - 1 && c === 0) c = 2;
    const mid = i * step, lines = twoLines(dish.name);
    const g = svg("g", { transform: `rotate(${mid}) translate(0 -94) rotate(90)`, fill: PAINT[c][1] });
    lines.forEach((line, j) => g.append(svg("text", { y: 5 + (j - (lines.length - 1) / 2) * 15 }, line)));
    return [svg("path", { d: `M0 0L${at(mid - step / 2)}A${R} ${R} 0 0 1 ${at(mid + step / 2)}Z`, fill: PAINT[c][0] }), g];
  }));
  $("disc").style.cssText = "";
  angle = 0;
}
function spin() {
  if (busy || !slices.length) return;
  const dish = choose(fresh(slices));
  const spots = slices.flatMap((d, i) => (d === dish ? [i] : []));
  const spot = spots[Math.floor(Math.random() * spots.length)];
  const step = 360 / slices.length;
  const target = -spot * step + (Math.random() - 0.5) * step * 0.7;
  angle += 5 * 360 + (((target - angle) % 360) + 360) % 360;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  busy = true;
  $("disc").style.transition = still ? "none" : `transform ${SPIN_MS}ms cubic-bezier(.12, .75, .12, 1)`;
  $("disc").style.transform = `rotate(${angle}deg)`;
  again = spin;
  setTimeout(() => { busy = false; showDish(dish); }, still ? 0 : SPIN_MS + 250);
}

/* ---------- Pick and questions ---------- */
function pickFrom(getList) {
  again = () => pickFrom(getList);
  const list = getList();
  if (list.length) showDish(choose(fresh(list)));
}
const QUESTIONS = [
  { ask: "Spicy or mild?", key: "spicy", yes: "Spicy", no: "Mild" },
  { ask: "Saucy or dry?", key: "saucy", yes: "Saucy", no: "Dry" },
  { ask: "How hungry?", key: "filling", yes: "Very hungry", no: "Just a little" },
];
function askQuestion(i = 0, answers = {}) {
  if (i === QUESTIONS.length) {
    // Rank by answers matched, so there is always a result.
    const score = (d) => Object.keys(answers).filter((k) => Boolean(d[k]) === answers[k]).length;
    return pickFrom(() => {
      const list = available(), unseen = fresh(list);
      const top = Math.max(...unseen.map(score));
      return unseen.filter((d) => score(d) === top);
    });
  }
  const q = QUESTIONS[i];
  const next = (value) => () => askQuestion(i + 1, value === undefined ? answers : { ...answers, [q.key]: value });
  openSheet([
    el("p", `Question ${i + 1} of ${QUESTIONS.length}`),
    title(q.ask, "question"),
    stack(btn(q.yes, next(true)), btn(q.no, next(false)), btn("Don't mind", next(), "link")),
  ]);
}

/* ---------- Bottom sheet ---------- */
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const title = (text, cls) => { const h = el("h2", text, cls); h.id = "sheet-title"; h.tabIndex = -1; return h; };
const btn = (text, fn, cls = "btn") => { const b = el("button", text, cls); b.type = "button"; b.onclick = fn; return b; };
const stack = (...kids) => { const d = el("div", "", "stack"); d.append(...kids); return d; };
function openSheet(kids) {
  $("sheet-body").replaceChildren(...kids);
  if (!$("sheet").open) $("sheet").showModal();
  $("sheet-title").focus();
}
function showDish(dish) {
  seen.push(dish.name);
  const final = respins === 0;
  const copy = btn("Copy the name", async () => {
    const ok = await copyText(dish.name);
    if (ok) saved.set("ordered", { ...saved.get("ordered", {}), [dish.name]: Date.now() });
    copy.textContent = ok ? "Copied. Now paste it in your food app" : "Couldn't copy. Please type it in";
  }, "btn main");
  const hide = btn("Not today", () => {
    saved.set("hidden", { day: foodDay(), names: [...hiddenToday(), dish.name] });
    refresh();
    if (available().length) again === spin ? close() : again();
    else close();
  });
  const more = btn(`Again (${respins} left)`, () => {
    respins--;
    if (again === spin) { $("sheet").close("keep"); spin(); } else again();
  });
  const row = el("div", "", final ? "stack" : "pair");
  if (final) row.style.marginTop = 0;
  row.append(...(final ? [hide] : [more, hide]));
  openSheet([
    el("p", final ? "Third time lucky. This is the one." : "How about"),
    title(dish.name),
    ...(dish.goesWith ? [el("p", `Good with ${dish.goesWith}`)] : []),
    ...(dish.note ? [el("p", dish.note)] : []),
    stack(copy, row, btn("Close", close, "link")),
  ]);
}
const close = () => $("sheet").close();
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the old way */ }
  const t = el("textarea"); t.value = text; $("sheet").append(t); t.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { /* not supported */ }
  t.remove();
  return ok;
}

/* ---------- Page ---------- */
function newRound() { respins = RESPINS; seen = []; }
function chip(label, on, fn, disabled) {
  const b = btn(label, () => { if (!busy) { fn(); newRound(); refresh(); } }, "");
  b.setAttribute("aria-pressed", on);
  b.disabled = Boolean(disabled);
  return b;
}
function refresh() {
  const cuisines = [...new Set(menu.dishes.map((d) => d.cuisine))];
  if (cuisine && !matches().length) cuisine = "";
  $("title").textContent = meal === "treat" ? "What's the treat?" : `What's for ${menu.meals.find((m) => m.id === meal).label.toLowerCase()}?`;
  $("meals").replaceChildren(...menu.meals.map((m) => chip(m.label, m.id === meal, () => { meal = m.id; })));
  $("cuisines").replaceChildren(
    chip("Any", !cuisine, () => { cuisine = ""; }),
    ...cuisines.map((c) => chip(c, c === cuisine, () => { cuisine = c; }, !matches(c).length)));
  const left = available().length, hidden = matches().length - left;
  $("restore").hidden = !hidden;
  $("restore").textContent = left ? `Bring back ${hidden} hidden today` : "All hidden for today. Bring them back";
  for (const id of ["wheel", "pick", "ask"]) $(id).disabled = !left;
  drawWheel();
}
function start(data) {
  menu = data;
  meal = mealNow();
  refresh();
  $("wheel").onclick = () => { if (!busy) { newRound(); spin(); } };
  $("pick").onclick = () => { if (!busy) { newRound(); pickFrom(() => available()); } };
  $("ask").onclick = () => { if (!busy) { newRound(); askQuestion(); } };
  $("restore").onclick = () => { if (!busy) { saved.set("hidden", {}); newRound(); refresh(); } };
  $("sheet").onclick = (e) => { if (e.target === $("sheet")) close(); };
  // Reopened later from the Home Screen: move to the right meal.
  let last = mealNow();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || busy || $("sheet").open || mealNow() === last) return;
    meal = last = mealNow(); newRound(); refresh();
  });
}

fetch("menu.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(`menu.json: ${r.status}`); return r.json(); })
  .then(start)
  .catch((err) => {
    console.error(err);
    $("problem").textContent = "The menu didn't load. Check your connection, or look for a typo in menu.json.";
    $("problem").hidden = false;
  });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
}
