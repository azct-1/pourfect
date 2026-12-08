/**
 * drink-builder.js: the Drink Builder tab (step-by-step trainer).
 *
 * Six steps: Glass -> Pour -> Mix -> Ice -> Garnish -> Serve.
 * Pour step: the drink's real ingredients are mixed with decoys, and in strict
 * mode they must be poured in the recipe's order (allowedNow / groupsOf).
 * Each finished build earns 1-3 stars; 3 stars marks the drink as mastered,
 * and the mastered count unlocks ranks (TIERS). Progress lives in localStorage.
 */
(function () {
  const ALTS = {
    daiquiri: ["martini"],
    "espresso-martini": ["martini"],
    manhattan: ["martini"],
    kamikaze: ["rocks"],
    margarita: ["rocks"],
    "jack-and-coke": ["rocks"],
    "lynchburg-lemonade": ["highball"],
    "blue-amf-adios-mf-": ["highball"],
    "lemon-drop-martini": ["coupe"],
    cosmopolitan: ["coupe"],
    "dirty-martini": ["coupe"],
    "skinny-margarita": ["margarita"],
    "blue-margarita": ["rocks"],
  };
  const GLASS_ORDER = [
    "martini",
    "coupe",
    "margarita",
    "flute",
    "wine",
    "rocks",
    "highball",
    "hurricane",
    "mason",
    "mug",
    "pint",
    "shot",
    "bomb",
  ];
  const METHODS = [
    ["Shake", "≋ Shake", "Tin + ice, shake hard"],
    ["Stir", "↻ Stir", "Mixing glass, bar spoon"],
    ["Build", "▥ Build in glass", "Pour straight into the glass"],
    ["Muddle", "▼ Muddle + build", "Press herbs/fruit, then build"],
    ["Blend", "✺ Blend", "Blender with ice"],
    ["Drop", "↓ Drop", "Shot dropped into a glass"],
  ];
  const BOT = {
    martini: 88,
    coupe: 86,
    rocks: 138,
    highball: 139,
    hurricane: 130,
    wine: 94,
    flute: 90,
    shot: 139,
    margarita: 82,
    mason: 146,
    mug: 146,
    pint: 146,
    bomb: 138,
  };
  const OZ = ["¼ oz", "½ oz", "¾ oz", "1 oz", "1½ oz", "2 oz", "2½ oz", "3 oz", "4 oz"];
  const OTHER = [
    "2 dashes",
    "2–3 dashes",
    "1 cube",
    "splash",
    "6–8",
    "8",
    "5",
    "2",
    "1 cup",
    "1–2 oz",
    "¼–½ oz",
    "1 dash",
    "2 slices",
    "¾ glass",
    "top off",
    "½ glass",
    "1 slice",
    "3 slices",
  ];
  const GROUPS = [
    [1, "Juices, syrups & mixers", "$"],
    [2, "Liqueurs, vermouth & wine", "$$"],
    [3, "Spirits", "$$$"],
  ];

  function colorOf(n) {
    n = n.toLowerCase();
    const m = [
      ["tomato", "#b8291e"],
      ["worcestershire", "#3a1a0c"],
      ["hot sauce", "#c0301f"],
      ["lager", "#e2ae3e"],
      ["beer", "#e2ae3e"],
      ["pineapple", "#f5d76e"],
      ["sour apple", "#b8e04a"],
      ["grapefruit", "#f4a6a0"],
      ["passion", "#f2b33d"],
      ["cassis", "#5a0f2e"],
      ["irish cream", "#e6d2b0"],
      ["light rum", "#f1efe6"],
      ["jäger", "#3a1a08"],
      ["red bull", "#e8b52a"],
      ["blue cura", "#1e7be0"],
      ["grenadine", "#b0102a"],
      ["cranberry", "#c2163a"],
      ["orange juice", "#f7a21b"],
      ["grape", "#5c2152"],
      ["pineapple", "#f5d76e"],
      ["cream of coconut", "#f6f2ea"],
      ["heavy cream", "#f3ece0"],
      ["espresso", "#2b160b"],
      ["coffee", "#2b160b"],
      ["cola", "#3a1a0c"],
      ["coca", "#3a1a0c"],
      ["aperol", "#f45a12"],
      ["campari", "#c8102e"],
      ["sweet vermouth", "#7a1e10"],
      ["dry vermouth", "#efe8c0"],
      ["brine", "#d6d2a8"],
      ["amaretto", "#c9741f"],
      ["egg", "#f6f0e2"],
      ["peach pur", "#f7a676"],
      ["peach schnapps", "#f6c9a3"],
      ["strawberr", "#e0234a"],
      ["mint", "#8fcf6a"],
      ["melon", "#7ed957"],
      ["watermelon", "#ff6b8b"],
      ["butterscotch", "#d18a2a"],
      ["elderflower", "#f3efcf"],
      ["orgeat", "#efe2c6"],
      ["dark rum", "#4a1f0c"],
      ["spiced rum", "#b46a1f"],
      ["coconut rum", "#f1efe6"],
      ["bitters", "#6b1a0c"],
      ["orange cura", "#f0a040"],
      ["lime", "#cfe58a"],
      ["lemon-lime", "#eef3dc"],
      ["lemon", "#f6e27a"],
      ["sweet & sour", "#e9e27a"],
      ["simple", "#f4f1e4"],
      ["agave", "#f0d98a"],
      ["sugar", "#fbf7ee"],
      ["water", "#e4f0f7"],
      ["ginger", "#e7d49a"],
      ["soda", "#eef5f2"],
      ["topo", "#eef5f2"],
      ["prosecco", "#f2ecc0"],
      ["champagne", "#f2ecc0"],
      ["jack", "#b8681c"],
      ["bourbon", "#c9781f"],
      ["rye", "#c9781f"],
      ["whiskey", "#c9781f"],
      ["aged", "#d08a3a"],
      ["ice", "#e8f4fb"],
    ];
    for (const [k, v] of m) if (n.includes(k)) return v;
    return "#e9eef3";
  }
  function vol(a) {
    a = a.toLowerCase();
    if (a.includes("dash")) return 0.1;
    if (a.includes("splash")) return 0.3;
    if (a.includes("cube")) return 0.1;
    if (a.includes("cup")) return 1.6;
    const p = a.split("–")[0];
    const fr = { "¼": 0.25, "½": 0.5, "¾": 0.75 };
    let w = parseInt(p) || 0;
    for (const k in fr) if (p.includes(k)) w += fr[k];
    if (!a.includes("oz")) return 0.45;
    return w || 0.3;
  }
  function cnt(a) {
    if (!a.includes("oz")) return "";
    const fr = { "¼": 0.25, "½": 0.5, "¾": 0.75 };
    const one = (p) => {
      let w = parseInt(p) || 0;
      for (const k in fr) if (p.includes(k)) w += fr[k];
      return w * 4;
    };
    const parts = a.replace("oz", "").split("–").map(one);
    return parts.length > 1 ? `${parts[0]}–${parts[1]} count` : `${parts[0]} count`;
  }
  const isOpt = (x) => (x[3] || "").includes("optional");
  const special = (x) => /top|float|last|chaser|sink|poured/.test(x[3] || "");

  /* ---------- state ---------- */
  const root = document.getElementById("v-trainer");
  const $ = (s) => root.querySelector(s);
  let best = {};
  try {
    best = JSON.parse(localStorage.getItem("dbt-best") || "{}");
  } catch (e) {}
  let streak = 0;
  let latest = {};
  try {
    latest = JSON.parse(localStorage.getItem("dbt-latest") || "null") || { ...best };
  } catch (e) {
    latest = { ...best };
  }
  let workMode = false;
  try {
    workMode = localStorage.getItem("dbt-mode") === "1";
  } catch (e) {}
  const saveBest = () => {
    try {
      localStorage.setItem("dbt-best", JSON.stringify(best));
      localStorage.setItem("dbt-latest", JSON.stringify(latest));
    } catch (e) {}
  };
  const mastered = (i) => latest[CARDS[i].id] === 3;
  const needs = () => CARDS.map((c, i) => i).filter((i) => !mastered(i));
  let S;
  function newRun(ci) {
    const c = CARDS[ci];
    const allNames = [...new Map(CARDS.flatMap((k) => k.ing).map((x) => [x[1], x])).values()];
    const own = new Set(c.ing.map((x) => x[1]));
    const pool = allNames.filter((x) => !own.has(x[1]) && x[2] > 0).sort(() => Math.random() - 0.5);
    const dis = [];
    [1, 2, 3].forEach((t) => dis.push(...pool.filter((x) => x[2] === t).slice(0, 2)));
    const tiles = [
      ...c.ing.map((x, i) => ({ name: x[1], tier: x[2] || 1, idx: i })),
      ...dis.map((x) => ({ name: x[1], tier: x[2], idx: -1 })),
    ].sort(() => Math.random() - 0.5);
    S = {
      ci,
      c,
      step: 0,
      glass: null,
      added: [],
      pending: null,
      amtOpts: null,
      mixed: false,
      iced: false,
      anim: "",
      mistakes: [],
      hints: 0,
      fb: null,
      wrong: new Set(),
      tiles,
      hinted: null,
      newest: -1,
      done: false,
      garn: [],
    };
    render();
  }

  /* ---------- pour order logic ---------- */
  function groupsOf(c) {
    const gs = [];
    c.ing.forEach((x, i) => {
      const last = gs[gs.length - 1];
      if (last && !special(x) && !special(c.ing[last[0]]) && c.ing[last[0]][2] === x[2])
        last.push(i);
      else gs.push([i]);
    });
    return gs;
  }
  function allowedNow() {
    const c = S.c,
      gs = groupsOf(c);
    const set = new Set();
    for (const g of gs) {
      const rem = g.filter((i) => !S.added.includes(i));
      if (!rem.length) continue;
      rem.forEach((i) => set.add(i));
      if (rem.every((i) => isOpt(c.ing[i]))) continue;
      break;
    }
    return set;
  }
  const required = () => S.c.ing.map((x, i) => i).filter((i) => !isOpt(S.c.ing[i]));
  const pourDone = () => required().every((i) => S.added.includes(i));

  /* ---------- glass rendering ---------- */
  function buildSVG(gk, big) {
    const c = S.c,
      g = GL[gk],
      uid = "b";
    const B = BOT[gk],
      T = g.top;
    const tot =
      c.ing.filter((x, i) => !isOpt(x) || S.added.includes(i)).reduce((a, x) => a + vol(x[0]), 0) ||
      1;
    const jIdx = g.bomb ? c.ing.findIndex((x) => /jäger/i.test(x[1])) : -1;
    const body = c.ing.reduce((a, x, i) => (i === jIdx ? a : a + vol(x[0])), 0) || 1;
    let defs = `<defs>${grad("lg" + uid, c.liq, c.layer)}<clipPath id="cp${uid}"><path d="${g.bowl}"/></clipPath>`;
    if (g.mug)
      defs += `<linearGradient id="cu${uid}" x1="0" x2="1"><stop offset="0" stop-color="#9a4a1c"/><stop offset=".35" stop-color="#e08a4a"/><stop offset=".55" stop-color="#f6b07a"/><stop offset="1" stop-color="#a5521f"/></linearGradient>`;
    if (g.bomb)
      defs += `<clipPath id="sc${uid}"><path d="M46 14 L74 14 L72 54 L48 54 Z"/></clipPath>`;
    defs += "</defs>";
    let s = `<svg viewBox="0 0 120 160" role="img" aria-label="Your ${c.name} in progress">${defs}<g class="glassg">`;
    if (g.mug)
      s += `<path d="M90 72 C114 72 114 122 89 122" fill="none" stroke="url(#cu${uid})" stroke-width="8" stroke-linecap="round"/>`;
    if (S.done && c.straw && !g.mug)
      s += `<line x1="${g.rim[1] - 10}" y1="${g.rim[2] - 18}" x2="${g.cx - 2}" y2="${g.top + 60}" stroke="var(--straw)" stroke-width="4" stroke-linecap="round"/>`;
    s += `<path d="${g.bowl}" fill="var(--glass-fill)"/><g clip-path="url(#cp${uid})">`;
    const span = B - T;
    if (S.mixed) {
      const lvl =
        T +
        span *
          (1 -
            Math.min(
              1,
              S.added.filter((i) => i !== jIdx).reduce((a, i) => a + vol(c.ing[i][0]), 0) /
                (g.bomb ? body : tot),
            ));
      s += `<rect x="0" y="${lvl}" width="120" height="${160 - lvl}" fill="url(#lg${uid})"/><rect x="0" y="${lvl}" width="120" height="1.6" fill="#fff" opacity=".45"/>`;
    } else {
      let y = B;
      S.added.forEach((i) => {
        if (i === jIdx) return;
        const h = (span * vol(c.ing[i][0])) / (g.bomb ? body : tot);
        y -= h;
        s += `<rect class="${i === S.newest ? "newlayer" : ""}" x="0" y="${y.toFixed(2)}" width="120" height="${(h + 0.3).toFixed(2)}" fill="${colorOf(c.ing[i][1])}"/>`;
        if (/mint/i.test(c.ing[i][1]))
          for (let k = 0; k < 5; k++)
            s += `<ellipse cx="${g.cx - 18 + k * 9}" cy="${(y + h / 2 + (k % 2 ? 2 : -2)).toFixed(1)}" rx="3" ry="5" transform="rotate(${k * 35} ${g.cx - 18 + k * 9} ${(y + h / 2).toFixed(1)})" fill="#3c9c38"/>`;
      });
    }
    if (S.iced)
      s += `<g class="icedrop">${ice(g, c.big, ["highball", "hurricane", "mason", "wine"].includes(gk) ? 6 : gk === "margarita" ? 3 : 4)}</g>`;
    if (g.base)
      s += `<rect x="0" y="${g.base}" width="120" height="${146 - g.base}" fill="var(--glass-base)"/>`;
    s += `<path d="M${g.rim[0] + 7} ${g.rim[2] + 8} L${g.rim[0] + 9} ${g.rim[2] + 40}" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/></g>`;
    if (g.mug)
      s += `<path d="${g.bowl}" fill="url(#cu${uid})" fill-opacity=".55"/><path d="M28 54 L92 54" stroke="#7a3812" stroke-width="2"/>`;
    else
      s += `<path d="${g.bowl}" fill="none" stroke="var(--glass-stroke)" stroke-width="2.2" stroke-linejoin="round"/>`;
    if (g.jar)
      s += `<path d="M33 40 L87 40 M33 45 L87 45" stroke="var(--glass-stroke)" stroke-width="1.4" opacity=".7"/>`;
    if (g.stem)
      s += `<line x1="60" y1="${g.stem[0]}" x2="60" y2="${g.stem[1]}" stroke="var(--glass-stroke)" stroke-width="2.6"/><ellipse cx="60" cy="${g.stem[1] + 2}" rx="22" ry="4" fill="var(--glass-fill)" stroke="var(--glass-stroke)" stroke-width="2"/>`;
    if (g.bomb) {
      if (jIdx >= 0 && S.added.includes(jIdx))
        s += `<g clip-path="url(#sc${uid})"><rect class="${jIdx === S.newest ? "newlayer" : ""}" x="0" y="22" width="120" height="40" fill="#3a1a08"/></g>`;
      s += `<path d="M46 14 L74 14 L72 54 L48 54 Z" fill="var(--glass-fill)" stroke="var(--glass-stroke)" stroke-width="2"/><path d="M60 58 L60 68 M55 63 L60 69 L65 63" stroke="var(--ink-soft)" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    if (S.garn && S.garn.length) {
      const gc = { gar: S.garn };
      s += rimDots(gc, g) + garnish(gc, g);
    }
    return s + "</g></svg>";
  }
  function thumb(gk) {
    const g = GL[gk];
    let s = `<svg viewBox="0 0 120 160" aria-hidden="true"><path d="${g.bowl}" fill="var(--glass-fill)" stroke="var(--glass-stroke)" stroke-width="3" stroke-linejoin="round"/>`;
    if (g.mug)
      s = `<svg viewBox="0 0 120 160" aria-hidden="true"><path d="M90 72 C114 72 114 122 89 122" fill="none" stroke="#c4703a" stroke-width="8" stroke-linecap="round"/><path d="${g.bowl}" fill="#d9844a"/>`;
    if (g.jar)
      s += `<path d="M33 40 L87 40 M33 45 L87 45" stroke="var(--glass-stroke)" stroke-width="2"/>`;
    if (g.stem)
      s += `<line x1="60" y1="${g.stem[0]}" x2="60" y2="${g.stem[1]}" stroke="var(--glass-stroke)" stroke-width="3"/><ellipse cx="60" cy="${g.stem[1] + 2}" rx="22" ry="4" fill="none" stroke="var(--glass-stroke)" stroke-width="3"/>`;
    if (g.bomb)
      s += `<path d="M46 14 L74 14 L72 54 L48 54 Z" fill="var(--glass-fill)" stroke="var(--glass-stroke)" stroke-width="3"/>`;
    return s + "</svg>";
  }

  /* ---------- feedback ---------- */
  function flag(key, msg, log) {
    S.wrong.add(key);
    S.fb = { t: "bad", m: msg };
    S.mistakes.push(log || msg);
    S.hinted = null;
    streak = 0;
    render();
  }
  function ok(msg) {
    S.fb = { t: "good", m: msg };
    S.wrong = new Set();
    S.hinted = null;
  }

  /* ---------- actions ---------- */
  function pickGlass(gk) {
    const c = S.c;
    if (gk === c.glass || (ALTS[c.id] || []).includes(gk)) {
      S.glass = gk;
      ok(
        gk === c.glass
          ? `Yes: ${c.gnote || GL[gk].label}.`
          : `That works. The standard pick is a ${GL[c.glass].label.toLowerCase()}, but a ${GL[gk].label.toLowerCase()} is a common alternative.`,
      );
      S.step = 1;
      render();
    } else
      flag(
        "g" + gk,
        `Not a ${GL[gk].label.toLowerCase()}. Think about how it’s served: ${c.serve === "Up" ? "up, in a stemmed glass" : c.serve === "Shot" ? "as a shot" : c.serve === "Frozen" ? "frozen, in a tall curvy glass" : "on the rocks"}.`,
        `Glass: picked ${GL[gk].label}`,
      );
  }
  function pickIng(t) {
    const c = S.c;
    if (S.pending !== null) return;
    if (t.idx < 0)
      return flag(
        "i" + S.tiles.indexOf(t),
        `${t.name} isn’t in a ${c.name}.`,
        `Ingredient: ${t.name} isn’t in it`,
      );
    if (S.added.includes(t.idx)) return;
    if ($("#strict").checked && !allowedNow().has(t.idx)) {
      const x = c.ing[t.idx];
      const nxt = [...allowedNow()].map((i) => c.ing[i]);
      const why = special(x)
        ? `${x[1]} is right, but it goes in at the end (${x[3]}).`
        : nxt.some((n) => n[2] < x[2])
          ? `${x[1]} is right, but pour the cheaper ingredients first.`
          : `${x[1]} is right, but something else goes in before it.`;
      return flag("i" + S.tiles.indexOf(t), why, `Order: ${x[1]} too early`);
    }
    S.pending = t.idx;
    S.fb = null;
    S.wrong = new Set([...S.wrong].filter((k) => !k.startsWith("a")));
    const cor = c.ing[t.idx][0];
    let pool = OZ.includes(cor) ? OZ : cor.includes("oz") ? OZ : OTHER;
    let others = pool.filter((a) => a !== cor);
    if (OZ.includes(cor)) {
      const ci = OZ.indexOf(cor);
      others.sort((a, b) => Math.abs(OZ.indexOf(a) - ci) - Math.abs(OZ.indexOf(b) - ci));
    }
    others = others
      .slice(0, 5)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    S.amtOpts = [cor, ...others].sort((a, b) => {
      const ia = OZ.indexOf(a),
        ib = OZ.indexOf(b);
      return ia >= 0 && ib >= 0 ? ia - ib : Math.random() - 0.5;
    });
    render();
  }
  function pickAmt(a) {
    const c = S.c,
      x = c.ing[S.pending];
    if (a !== x[0])
      return flag(
        "a" + a,
        `Not ${a} of ${x[1].toLowerCase()}. Try again.`,
        `Measure: ${a} of ${x[1]} (correct: ${x[0]})`,
      );
    S.added.push(S.pending);
    S.newest = S.pending;
    S.pending = null;
    S.amtOpts = null;
    ok(`${x[0]} ${x[1]} poured.`);
    if (pourDone()) {
      const leftOpt = c.ing.map((y, i) => i).filter((i) => isOpt(c.ing[i]) && !S.added.includes(i));
      if (!leftOpt.length) {
        S.step = 2;
        S.fb = { t: "good", m: `${x[0]} ${x[1]} poured. All ingredients in. Now mix it.` };
      }
    }
    render();
  }
  function skipOptional() {
    S.step = 2;
    S.fb = { t: "info", m: "Optional ingredient skipped. Now mix it." };
    render();
  }
  function pickMethod(m) {
    const c = S.c;
    if (m !== c.method) {
      const tip =
        m === "Shake" && c.method === "Stir"
          ? "All-spirit drinks get stirred so they stay clear and silky."
          : m === "Stir" && c.method === "Shake"
            ? "Citrus, juice, cream or egg means shake."
            : m === "Shake" && c.method === "Build"
              ? "This one has bubbles or is built in the glass. Don’t shake it."
              : "";
      return flag(
        "m" + m,
        `Not ${METHODS.find((z) => z[0] === m)[1]
          .slice(2)
          .toLowerCase()}. ${tip}`,
        `Method: picked ${m} (correct: ${c.method})`,
      );
    }
    S.mixed = true;
    S.anim = m;
    S.newest = -1;
    ok(`Right: ${METHODS.find((z) => z[0] === m)[1].slice(2)}.`);
    S.step = 3;
    render();
    setTimeout(() => {
      S.anim = "";
    }, 1000);
  }
  function pickIce(v) {
    const c = S.c;
    const need = !!c.ice && c.serve !== "Frozen";
    if (v !== need)
      return flag(
        "ice" + v,
        need
          ? `This one is served on the rocks. It needs ice.`
          : c.serve === "Up"
            ? `It’s served up: strained into a chilled glass with no ice.`
            : c.serve === "Frozen"
              ? `It’s blended with ice already. No extra ice.`
              : c.serve === "Draft"
                ? `Beer on tap is never served over ice.`
                : `Shots don’t get ice in the glass.`,
        `Ice: ${v ? "added ice" : "no ice"} (correct: ${need ? "ice" : "no ice"})`,
      );
    S.iced = need;
    S.newest = -1;
    S.step = 4;
    S.fb = {
      t: "good",
      m:
        need && (c.method === "Build" || c.method === "Muddle")
          ? "Iced. Behind a real bar, built drinks get their ice first, before you pour."
          : need
            ? "Fresh ice in. Never reuse the shaking ice."
            : "No ice. Correct.",
    };
    render();
  }
  const GLAB = {
    appleSlice: "Apple slice",
    celery: "Celery stalk",
    onions: "Cocktail onions",
    nutmeg: "Grated nutmeg",
    chocolate: "Chocolate drizzle",
    saltRim: "Salt rim",
    sugarRim: "Sugar rim",
    limeWheel: "Lime wheel",
    limeWedge: "Lime wedge",
    lemonWheel: "Lemon wheel",
    lemonWedge: "Lemon wedge",
    lemonTwist: "Lemon twist",
    orangeWheel: "Orange slice",
    orangeTwist: "Orange twist",
    orangePeel: "Orange peel",
    cherry: "Cherry",
    olives: "Olives on a pick",
    mint: "Mint sprig",
    pineapple: "Pineapple wedge",
    strawberry: "Strawberry",
    peachSlice: "Peach slice",
    coffeeBeans: "3 coffee beans",
  };
  const OPTG = {
    "moscow-mule": ["mint"],
    "jack-and-coke": ["limeWedge"],
    "skinny-margarita": ["saltRim"],
  };
  const reqG = () => S.c.gar.filter((k) => !(OPTG[S.c.id] || []).includes(k));
  const gDone = () => reqG().every((k) => S.garn.includes(k));
  const IG = { rim: [8, 48, 34], top: 34, cx: 28 };
  function gicon(k) {
    return `<svg viewBox="0 0 60 54" aria-hidden="true">${k.endsWith("Rim") ? `<path d="M8 34 L48 34 L44 54 L12 54 Z" fill="var(--glass-fill)" stroke="var(--glass-stroke)" stroke-width="2"/>` + rimDots({ gar: [k] }, IG) : garnish({ gar: [k] }, IG)}</svg>`;
  }
  function finish() {
    const c = S.c;
    S.done = true;
    S.step = 5;
    const stars =
      S.mistakes.length === 0 && S.hints === 0 ? 3 : S.mistakes.length + S.hints <= 2 ? 2 : 1;
    S.stars = stars;
    const was = latest[c.id];
    if (stars === 3) streak++;
    best[c.id] = Math.max(best[c.id] || 0, stars);
    latest[c.id] = stars;
    saveBest();
    const left = needs().length;
    S.mastery =
      stars === 3
        ? was === 3
          ? `Still mastered. ${left} drink${left === 1 ? "" : "s"} need work.`
          : `Mastered! Off your Needs-work list. ${left} to go.`
        : was === 3
          ? "Back on your Needs-work list. Get 3 stars to clear it again."
          : "On your Needs-work list until you get 3 stars.";

    {
      const ti = tierOf(mCount());
      if (ti > topTier) {
        topTier = ti;
        saveTier();
        S.levelUp = ti;
      }
    }
    fillSelect();
    renderFams();
    S.fb = { t: "good", m: "Served! Here’s how you did." };
    S.wrong = new Set();
    S.hinted = null;
    render();
  }
  function pickG(k) {
    const c = S.c;
    if (S.garn.includes(k)) return;
    if (c.gar.includes(k)) {
      S.garn.push(k);
      ok(
        `${GLAB[k]} on.${k.endsWith("Rim") ? " Behind the bar, rim the glass before you pour." : ""}`,
      );
      if (c.gar.every((x) => S.garn.includes(x))) return finish();
      return render();
    }
    const fruit = (GLAB[k].match(/Lime|Lemon|Orange/) || [])[0];
    const same = fruit && c.gar.some((x) => GLAB[x].includes(fruit));
    flag(
      "gn" + k,
      same
        ? `Right fruit, wrong cut. A ${GLAB[k].toLowerCase()} isn’t it.`
        : `A ${c.name} doesn’t get a ${GLAB[k].toLowerCase()}.`,
      `Garnish: picked ${GLAB[k]} (correct: ${c.garL})`,
    );
  }
  function noGarnish() {
    const c = S.c;
    if (gDone()) return finish();
    flag(
      "nog",
      S.garn.length
        ? "Not done yet. This drink gets another garnish."
        : `This one gets a garnish. Think about what ${c.name.endsWith("s") ? "they’re" : "it’s"} usually served with.`,
      `Garnish: skipped (correct: ${c.garL})`,
    );
  }
  function hint() {
    S.hints++;
    const c = S.c;
    if (S.step === 0) S.hinted = "g" + c.glass;
    else if (S.step === 1) {
      if (S.pending !== null) S.hinted = "a" + c.ing[S.pending][0];
      else {
        const i = [...allowedNow()][0];
        // Point at the button for this exact recipe line, not just its name.
        S.hinted = "i" + S.tiles.findIndex((t) => t.idx === i);
      }
    } else if (S.step === 2) S.hinted = "m" + c.method;
    else if (S.step === 3) S.hinted = "ice" + (!!c.ice && c.serve !== "Frozen");
    else if (S.step === 4) {
      const m = reqG().find((k) => !S.garn.includes(k));
      S.hinted = m ? "gn" + m : "nog";
    }
    render();
  }

  /* ---------- render ---------- */
  const esc = (t) =>
    String(t)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  function optCls(key, extra = "") {
    return `opt ${extra}${S.wrong.has(key) ? " wrong" : ""}${S.hinted === key ? " hinted" : ""}`;
  }
  function render() {
    const c = S.c;
    const st = $("#station");
    st.style.setProperty("--sc", `var(--${c.sp})`);
    $("#perfect").textContent = CARDS.filter((c, i) => mastered(i)).length;
    $("#needCount").textContent = needs().length;
    $("#streak").textContent = streak;
    renderBadge();
    const steps = ["Glass", "Pour", "Mix", "Ice", "Garnish", "Serve"];
    const stepper = steps
      .map(
        (n, i) =>
          `<div class="${i < S.step || (S.done && i === 5) ? "ok" : i === S.step ? "on" : ""}">${i + 1}. ${n}</div>`,
      )
      .join("");
    const fb = S.fb
      ? `<div class="feedback ${S.fb.t}" role="status"><span class="ic">${S.fb.t === "bad" ? "✕" : S.fb.t === "good" ? "✓" : "!"}</span><span>${S.fb.m}</span></div>`
      : "";
    let panel = "";
    if (S.step === 0)
      panel = `<h3>Which glass?</h3><p class="ask">Pick the glass a ${c.name} is served in.</p>${fb}<div class="grid glasses">${GLASS_ORDER.map((gk) => `<button class="${optCls("g" + gk, "g")}" data-g="${gk}">${thumb(gk)}<span>${GL[gk].label}</span></button>`).join("")}</div>`;
    else if (S.step === 1) {
      const strict = $("#strict").checked;
      const groups = GROUPS.map(([t, l, sym]) => {
        const ts = S.tiles.filter((x) => x.tier === t || (t === 1 && x.tier === 0));
        if (!ts.length) return "";
        return `<div class="group"><h4><span class="tier t${t}">${sym}</span>${l}</h4><div class="grid ings">${ts
          .map((x) => {
            const used = x.idx >= 0 && S.added.includes(x.idx);
            const sel = S.pending !== null && x.idx === S.pending;
            return `<button class="${optCls("i" + S.tiles.indexOf(x), used ? "used" : sel ? "sel" : "")}" data-i="${S.tiles.indexOf(x)}" ${used ? "disabled" : ""}><span class="nm">${used ? "✓ " : ""}${x.name}</span></button>`;
          })
          .join("")}</div></div>`;
      }).join("");
      const amt =
        S.pending !== null
          ? `<div class="amount-box"><p>How much ${c.ing[S.pending][1].toLowerCase()}? <span style="color:var(--ink-soft);font-weight:400">Free pour: each count = ¼ oz</span></p><div class="grid amounts">${S.amtOpts.map((a) => `<button class="${optCls("a" + a)}" data-a="${esc(a)}">${a}${cnt(a) ? `<small>${cnt(a)}</small>` : ""}</button>`).join("")}</div></div>`
          : "";
      const optLeft = pourDone()
        ? `<div class="row"><span>Optional ingredient left.</span><button class="btn" id="skipOpt">Skip it and mix</button></div>`
        : "";
      panel = `<h3>Pour the ingredients</h3><p class="ask">${strict ? "Tap ingredients in pour order (cheapest first), then pick the measure." : "Tap each ingredient, then pick the measure."} ${S.added.length}/${required().length} required poured.</p>${fb}${amt}${groups}${optLeft}`;
    } else if (S.step === 2)
      panel = `<h3>How do you mix it?</h3><p class="ask">Everything’s in. Choose the technique.</p>${fb}<div class="grid methods">${METHODS.map(([k, l, d]) => `<button class="${optCls("m" + k)}" data-m="${k}"><b>${l}</b><small>${d}</small></button>`).join("")}</div>`;
    else if (S.step === 3)
      panel = `<h3>Ice in the glass?</h3><p class="ask">How does it go out to the guest?</p>${fb}<div class="grid ices"><button class="${optCls("icetrue")}" data-ice="1"><b>Fill with fresh ice</b><small>Served on the rocks</small></button><button class="${optCls("icefalse")}" data-ice="0"><b>No ice</b><small>Up, frozen, or a shot</small></button></div>`;
    else if (S.step === 4) {
      const dn = gDone();
      panel = `<h3>Garnish it</h3><p class="ask">Tap every garnish a ${c.name} gets. Pick “No garnish” if it doesn’t get one.</p>${fb}<div class="grid garns">${Object.keys(
        GLAB,
      )
        .map((k) => {
          const on = S.garn.includes(k);
          return `<button class="${optCls("gn" + k, "gn" + (on ? " right" : ""))}" data-gn="${k}" ${on ? "disabled" : ""}>${gicon(k)}<span class="nm">${on ? "✓ " : ""}${GLAB[k]}</span></button>`;
        })
        .join("")}</div>
  <div class="row"><button class="${optCls("nog", "")}" id="noG" style="flex:0 0 auto">No garnish</button>${S.garn.length && dn ? `<button class="btn primary" id="finishG">Serve it →</button>` : ""}</div>`;
    } else {
      const st3 = S.stars;
      panel = `<div class="result"><h3>${st3 === 3 ? "Perfect build!" : st3 === 2 ? "Nice build" : "Built. Run it again"}</h3>
  <div class="stars" aria-label="${st3} of 3 stars">${"★".repeat(st3)}<span class="off">${"★".repeat(3 - st3)}</span></div>${fb}
  <div><b>Garnish:</b> ${c.garL}</div>${c.photo ? `<img class="resphoto" src="${photoSrc(c.photo)}" alt="Your bar’s ${c.name}">` : ""}
  ${S.mistakes.length || S.hints ? `<div><b>Review</b>${S.hints ? ` · ${S.hints} hint${S.hints > 1 ? "s" : ""} used` : ""}<ul class="mlist">${S.mistakes.map((m) => `<li>${m}</li>`).join("")}</ul></div>` : ""}
  ${S.levelUp != null ? `<div class="unlock" style="--tc:${TIERS[S.levelUp][2]}">${medal(S.levelUp)}<div><span class="eyebrow" style="font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;font-weight:700">New rank unlocked</span><b>${TIERS[S.levelUp][1]}</b><span>${TIERS[S.levelUp][3]}</span></div></div>` : ""}
  ${S.mastery ? `<div class="feedback ${st3 === 3 ? "good" : "info"}"><span class="ic">${st3 === 3 ? "★" : "!"}</span><span>${S.mastery}</span></div>` : ""}
  ${c.hook ? `${c.hook ? `<div class="hook">${c.hook}</div>` : ""}` : ""}
  <div class="row"><button class="btn" id="again">Build it again</button><button class="btn primary" id="nextBtn">Next drink →</button></div></div>`;
    }
    const showHint = S.step < 5;
    st.innerHTML = `<div class="left">
   <div class="order-card"><div class="eyebrow">Order up · ${SP[c.sp]} · ${c.kindLabel || c.kind}</div><h2>${c.name}</h2>${latest[c.id] ? `<div class="k">Last score: ${"★".repeat(latest[c.id])}${"☆".repeat(3 - latest[c.id])}${latest[c.id] === 3 ? " · Mastered" : " · Needs work"}</div>` : `<div class="k">Not built yet · Needs work</div>`}</div>
   <div class="glass-stage ${S.anim ? "anim-" + S.anim : ""}">${S.glass ? buildSVG(S.glass) : `<div class="empty">Pick a glass to start</div>`}</div>
   <div class="poured"><h3>In the glass</h3>${S.added.length ? `<ol>${S.added.map((i) => `<li><b>${c.ing[i][0]}</b> ${c.ing[i][1]}</li>`).join("")}</ol>` : `<div class="none">Nothing poured yet.</div>`}</div>
  </div>
  <div class="right"><div class="stepper">${stepper}</div><div class="panel">${panel}</div>
   ${showHint ? `<div class="row"><div class="legend"><span><b class="tier t1">$</b> cheapest</span><span><b class="tier t2">$$</b></span><span><b class="tier t3">$$$</b> priciest</span></div><button class="hintbtn" id="hintBtn">Show me a hint</button></div>` : ""}</div>`;
    bind();
  }
  function bind() {
    const st = $("#station");
    st.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => pickGlass(b.dataset.g)));
    // Each ingredient button carries its position in S.tiles. Matching by name broke
    // recipes that list the same ingredient twice (both buttons hit the first line).
    st.querySelectorAll("[data-i]").forEach(
      (b) => (b.onclick = () => pickIng(S.tiles[+b.dataset.i])),
    );
    st.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => pickAmt(b.dataset.a)));
    st.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => pickMethod(b.dataset.m)));
    st.querySelectorAll("[data-ice]").forEach(
      (b) => (b.onclick = () => pickIce(b.dataset.ice === "1")),
    );
    st.querySelectorAll("[data-gn]").forEach((b) => (b.onclick = () => pickG(b.dataset.gn)));
    const ng = $("#noG");
    if (ng) ng.onclick = noGarnish;
    const fg = $("#finishG");
    if (fg) fg.onclick = finish;
    const h = $("#hintBtn");
    if (h) h.onclick = hint;
    const so = $("#skipOpt");
    if (so) so.onclick = skipOptional;
    const ag = $("#again");
    if (ag) ag.onclick = () => newRun(S.ci);
    const nx = $("#nextBtn");
    if (nx) nx.onclick = goNext;
    const pa = $("#practiceAll");
    if (pa) pa.onclick = () => setMode(false);
  }

  let FAMS = [];
  const buildFams = () => {
    FAMS = FAMILIES.map((f) => [
      f[0],
      f[1],
      f[2],
      CARDS.filter((c) => c.family === f[0]).map((c) => c.id),
    ]).filter((f) => f[3].length);
  };
  let fam = "all";
  try {
    fam = localStorage.getItem("dbt-fam") || "all";
  } catch (e) {}
  const famIds = () => (fam === "all" ? null : FAMS.find((f) => f[0] === fam)[3]);
  const inPlay = () => {
    const ids = famIds();
    return CARDS.map((c, i) => i).filter(
      (i) => (!ids || ids.includes(CARDS[i].id)) && (!workMode || !mastered(i)),
    );
  };
  function renderFams() {
    $("#famSel").innerHTML = [["all", "All drinks", null, CARDS.map((c) => c.id)], ...FAMS]
      .map(([k, l, , ids]) => {
        const left = ids.filter((id) => latest[id] !== 3).length;
        return `<option value="${k}">${l} (${workMode ? left + " left" : ids.length})</option>`;
      })
      .join("");
    $("#famSel").value = fam;
    const f = FAMS.find((x) => x[0] === fam);
    const n = $("#famNote");
    n.hidden = !f || !$("#showPattern").checked;
    if (f) n.innerHTML = `<b>${f[1]} pattern:</b> ${f[2]}`;
  }
  function setFam(k) {
    fam = k;
    try {
      localStorage.setItem("dbt-fam", k);
    } catch (e) {}
    renderFams();
    fillSelect();
    const P = inPlay();
    if (!P.length) return allDone();
    if (!S || !P.includes(S.ci)) start(P[0]);
  }
  const TIERS = [
    [0, "Barback", "#9a8fbf", "Learning the bar. Master 10 drinks to earn your first rank."],
    [10, "Beginner Bartender", "#ff6b5b", "Your first 10 drinks down."],
    [20, "Rookie Bartender", "#ff9f1c", "You can hold your own on a slow night."],
    [30, "Bartender", "#ffd93d", "Solid on the core menu."],
    [40, "Lead Bartender", "#3ddc84", "Trusted with the rush."],
    [50, "Head Bartender", "#22c7e8", "Running the well and training others."],
    [60, "Mixologist", "#6b8cff", "Specs live in your hands."],
    [70, "Master Mixologist", "#d17bff", "Every drink, three stars."],
  ];
  const TIER_F = TIERS.map((t) => t[0] / 70);
  const syncTiers = () =>
    TIERS.forEach(
      (t, i) => (t[0] = i === 0 ? 0 : Math.max(1, Math.ceil(TIER_F[i] * CARDS.length - 1e-9))),
    );
  const mCount = () => CARDS.filter((c, i) => mastered(i)).length;
  const tierOf = (n) => TIERS.reduce((a, t, i) => (n >= t[0] ? i : a), 0);
  let topTier = 0;
  try {
    topTier = +(localStorage.getItem("dbt-tier") || 0);
  } catch (e) {}
  // A damaged saved value (text, a negative or a too-high number) would point past the
  // end of TIERS and crash the rank badge, so fall back to the first rank.
  if (!Number.isInteger(topTier) || topTier < 0 || topTier >= TIERS.length) topTier = 0;
  topTier = Math.max(topTier, tierOf(mCount()));
  const saveTier = () => {
    try {
      localStorage.setItem("dbt-tier", topTier);
    } catch (e) {}
  };
  function medal(i, id) {
    const [, , col] = TIERS[i];
    const stars = Array.from({ length: i }, (_, k) => {
      const a = Math.PI * (1.15 + (0.7 * k) / Math.max(1, TIERS.length - 2));
      return `<circle cx="${(32 + 22 * Math.cos(a)).toFixed(1)}" cy="${(32 + 22 * Math.sin(a)).toFixed(1)}" r="2.2" fill="#1a1200"/>`;
    }).join("");
    return `<svg class="medal" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 2 L28 20 L36 20 L28 2 Z M44 2 L36 20 L28 20 L36 2 Z" fill="${col}" opacity=".55"/><circle cx="32" cy="38" r="25" fill="${col}"/><circle cx="32" cy="38" r="19" fill="var(--bg)"/><g transform="translate(0 6)">${stars}</g><path d="M22 30 L42 30 L32 41 Z" fill="${col}"/><line x1="32" y1="41" x2="32" y2="50" stroke="${col}" stroke-width="2.4"/><line x1="26" y1="51" x2="38" y2="51" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>${i === TIERS.length - 1 ? `<path d="M24 22 L27 26 L32 20 L37 26 L40 22 L39 29 L25 29 Z" fill="${col}"/>` : ""}</svg>`;
  }
  function renderBadge() {
    const n = mCount();
    const t = TIERS[topTier];
    const nx = TIERS[topTier + 1];
    const r = $("#rank");
    r.style.setProperty("--tc", t[2]);
    const prev = t[0],
      goal = nx ? nx[0] : CARDS.length;
    const pct = nx ? Math.min(100, Math.max(0, ((n - prev) / (goal - prev)) * 100)) : 100;
    $("#rankSum").innerHTML =
      `${medal(topTier)}<div><div class="tname">${t[1]}</div><div class="rstats"><b>${n}</b>/${CARDS.length} mastered · <b>${needs().length}</b> need work · streak <b>${streak}</b> · ${nx ? (n >= goal ? `ready for ${nx[1]}` : `${goal - n} more to unlock ${nx[1]}`) : "top rank"}</div><div class="rbar"><i style="width:${pct}%"></i></div></div><span class="open">All ranks</span>`;
    $("#ladder").innerHTML = TIERS.map(
      (x, i) =>
        `<div class="rung ${i > topTier ? "locked" : ""} ${i === topTier ? "cur" : ""}" style="--tc:${x[2]}">${medal(i)}<div><b>${x[1]}</b><small>${i > topTier ? "🔒 " : ""}${x[0]} mastered · ${x[3]}</small></div></div>`,
    ).join("");
  }
  function fillSelect() {
    const v = $("#drinkSel").value;
    $("#drinkSel").innerHTML = ["Cocktail", "Shot"]
      .map(
        (k) =>
          `<optgroup label="${k}s">${CARDS.map((c, i) => (c.kind === k && (inPlay().includes(i) || (S && i === S.ci)) ? `<option value="${i}">${mastered(i) ? "★ " : ""}${c.name}</option>` : "")).join("")}</optgroup>`,
      )
      .join("");
    if (v !== "") $("#drinkSel").value = v;
  }
  function start(n) {
    $("#drinkSel").value = n;
    newRun(n);
  }
  function allDone() {
    const st = $("#station");
    st.style.setProperty("--sc", "var(--good)");
    $("#perfect").textContent = CARDS.filter((c, i) => mastered(i)).length;
    $("#needCount").textContent = needs().length;
    const fl = fam === "all" ? "" : FAMS.find((f) => f[0] === fam)[1];
    st.innerHTML = `<div class="panel" style="grid-column:1/-1;text-align:center;align-items:center;padding:36px 18px"><div class="stars">★★★</div><h3 style="font-size:1.6rem">${fl ? `Every ${fl} drink mastered` : "Every drink mastered"}</h3><p class="ask" style="margin:0;max-width:44ch">Your Needs-work list is empty. Keep practicing all drinks; anything under 3 stars goes back on the list.</p><div class="row" style="justify-content:center"><button class="btn primary" id="practiceAll">Keep practicing these</button>${fl ? `<button class="btn" id="allFams">Go to all drinks</button>` : ""}</div></div>`;
    const af = $("#allFams");
    if (af) af.onclick = () => setFam("all");
    $("#practiceAll").onclick = () => setMode(false);
  }
  function goNext() {
    const P = inPlay();
    const L = P.filter((i) => i !== S.ci);
    if (!L.length) {
      if (!P.length) return allDone();
      return start(S.ci);
    }
    start(L.find((i) => i > S.ci) ?? L[0]);
  }
  function setMode(on) {
    workMode = on;
    try {
      localStorage.setItem("dbt-mode", on ? "1" : "0");
    } catch (e) {}
    $("#modeBtn").setAttribute("aria-pressed", on);
    $("#modeBtn").textContent = on ? "Needs work only: ON" : "Needs work only";
    fillSelect();
    renderFams();
    const L = inPlay();
    if (on && !L.length) return allDone();
    if (S && !S.done && !L.includes(S.ci) && L.length) start(L[0]);
    else if (S) render();
  }
  fillSelect();
  $("#drinkSel").onchange = (e) => newRun(+e.target.value);
  $("#randomBtn").onclick = () => {
    const pool = inPlay();
    if (!pool.length) return allDone();
    const p = pool.length > 1 && S ? pool.filter((i) => i !== S.ci) : pool;
    start(p[Math.floor(Math.random() * p.length)]);
  };
  $("#modeBtn").onclick = () => setMode(!workMode);
  let resetArm = false;
  $("#resetBtn").onclick = () => {
    const b = $("#resetBtn");
    if (!resetArm) {
      resetArm = true;
      b.textContent = "Tap again to clear scores";
      setTimeout(() => {
        resetArm = false;
        b.textContent = "Reset scores";
      }, 3000);
      return;
    }
    resetArm = false;
    b.textContent = "Reset scores";
    best = {};
    latest = {};
    streak = 0;
    topTier = 0;
    saveTier();
    saveBest();
    fillSelect();
    renderFams();
    newRun(S ? S.ci : 0);
  };
  $("#restartBtn").onclick = () => newRun(S.ci);
  $("#strict").onchange = () => render();
  $("#famSel").onchange = (e) => setFam(e.target.value);
  try {
    $("#showPattern").checked = localStorage.getItem("dbt-pattern") !== "0";
  } catch (e) {}
  $("#showPattern").onchange = (e) => {
    try {
      localStorage.setItem("dbt-pattern", e.target.checked ? "1" : "0");
    } catch (_) {}
    renderFams();
  };
  document.addEventListener("click", (e) => {
    const m = $("#more");
    if (m.open && !m.contains(e.target)) m.open = false;
  });
  $("#restartBtn").addEventListener("click", () => {
    $("#more").open = false;
  });
  if (workMode) {
    $("#modeBtn").setAttribute("aria-pressed", "true");
    $("#modeBtn").textContent = "Needs work only: ON";
  }
  function refresh() {
    syncTiers();
    buildFams();
    if (fam !== "all" && !FAMS.some((f) => f[0] === fam)) fam = "all";
    topTier = Math.max(topTier, tierOf(mCount()));
    fillSelect();
    renderFams();
    if (!CARDS.length) {
      S = null;
      $("#station").innerHTML =
        `<div class="panel" style="grid-column:1/-1;text-align:center;padding:36px 18px">${emptyMsg().replace("<h2>", "<h3>").replace("</h2>", "</h3>").replace("<p>", "<p class='ask' style='margin:0'>")}</div>`;
      renderBadge();
      return;
    }
    const keep = S && S.c ? CARDS.findIndex((c) => c.id === S.c.id) : -1;
    if (keep >= 0) {
      S.ci = keep;
      S.c = CARDS[keep];
      $("#drinkSel").value = keep;
      render();
      return;
    }
    const L = inPlay();
    if (!L.length) {
      newRun(0);
      allDone();
    } else start(L[0]);
  }
  LIB.listeners.push(refresh);
  refresh();
})();
