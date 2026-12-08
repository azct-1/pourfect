/**
 * library.js: the shared data layer every screen reads from.
 *
 * - FAMILIES / GARNISH / SERVES: the allowed values for a recipe.
 * - toCard(): turns a saved house recipe into a card. Every piece of user text
 *   is HTML-escaped here, once, so later screens can show it safely.
 * - CARDS: the drinks currently in play (library minus hidden drinks).
 * - Store: saves recipes, drafts and settings. Standalone it uses the
 *   browser's localStorage; inside the Claude app it can use Claude's storage.
 * - LIB.listeners: screens register here and redraw when the library changes.
 */
/* ================= shared library layer ================= */
const CARDS = [];
const FAMILIES = [
  [
    "sours",
    "Sours",
    "Spirit 2 · citrus ¾–1 · sweet ¾. Whiskey Sour & Mojito = 2 · ¾ · ¾. Daiquiri = 2 · 1 · ¾. Cosmo, Kamikaze & Lemon Drop use triple sec as the sweet.",
  ],
  [
    "margaritas",
    "Margaritas",
    "2 tequila · 1 lime · ¾ triple sec. Blue = blue curaçao instead of triple sec. Skinny = agave, no triple sec.",
  ],
  [
    "highballs",
    "Highballs",
    "1½ oz spirit, a little citrus if any, then fill to the top with juice or soda (3–4 oz).",
  ],
  [
    "mules",
    "Mules",
    "2 oz spirit · ½ oz lime · top with ginger beer, in a copper mug. Vodka = Moscow, bourbon = Kentucky, tequila = Mexican.",
  ],
  [
    "stirred",
    "Stirred Classics",
    "All spirit, no juice, so stir. Manhattan = 2 : 1. Negroni = 1 · 1 · 1. Old Fashioned = 2 oz + sugar + bitters.",
  ],
  [
    "bubbles",
    "Wine & Bubbles",
    "Spritzes are 3 · 2 · 1 (bubbly · liqueur · soda). Bellini & Mimosa = 1 juice : 2 bubbly. Wine spritzer = 2 wine : 1 soda. Bubbles never go in the shaker.",
  ],
  [
    "island",
    "Long Island Family",
    "½ oz of each spirit, about 1–2 oz sour, top with soda. Long Island = triple sec + cola. AMF = blue curaçao + Sprite.",
  ],
  [
    "tiki",
    "Tiki & Tropical",
    "1½ oz rum, ¾ oz liqueur, juice to fill out. Mai Tai adds orgeat and a ½ oz dark rum float.",
  ],
  [
    "coffee",
    "Coffee & Cream",
    "Espresso Martini = 2 vodka · 1 espresso · ½ Kahlúa. White Russian = 2 vodka · 1 Kahlúa · 1 cream.",
  ],
  [
    "savory",
    "Savory & Brunch",
    "Tomato or beer base, built tall over ice. Bloody Mary = 1½ vodka + 4 tomato, rolled. Michelada = 1 lime + dashes of spice, topped with beer.",
  ],
  [
    "beer",
    "Beer",
    "Stout pours at 45° to ¾, settles, then gets topped off. Beer is never served over ice.",
  ],
  [
    "shots",
    "Shots",
    "About 1½ oz total, split between the ingredients. Tea shots = ½ · ½ · ½ + Sprite.",
  ],
  ["house", "House Specials", "Your bar’s own recipes. Check each spec card for its measurements."],
];
const FAM_LABEL = Object.fromEntries(FAMILIES.map((f) => [f[0], f[1]]));
const DEFAULT_FAM = {};
[
  [
    "sours",
    [
      "whiskey-sour",
      "amaretto-sour",
      "lemon-drop-martini",
      "daiquiri",
      "mojito",
      "kamikaze",
      "cosmopolitan",
      "appletini",
      "gimlet",
    ],
  ],
  [
    "margaritas",
    ["margarita", "blue-margarita", "skinny-margarita", "spicy-margarita", "cadillac-margarita"],
  ],
  ["mules", ["moscow-mule"]],
  [
    "highballs",
    [
      "tequila-sunrise",
      "transfusion",
      "ranch-water",
      "jack-and-coke",
      "vodka-cranberry",
      "sex-on-the-beach",
      "lynchburg-lemonade",
      "bay-breeze",
      "sea-breeze",
      "tom-collins",
      "whiskey-ginger",
      "cuba-libre",
      "greyhound",
      "paloma",
      "screwdriver",
      "vodka-red-bull",
      "vodka-soda",
    ],
  ],
  ["beer", ["guinness-perfect-pour-"]],
  ["stirred", ["manhattan", "old-fashioned", "dirty-martini", "negroni", "gibson-martini"]],
  [
    "bubbles",
    [
      "aperol-spritz",
      "hugo-spritz",
      "peach-bellini",
      "french-75",
      "kir-royale",
      "mimosa",
      "red-sangria",
      "white-wine-spritzer",
      "limoncello-spritz",
    ],
  ],
  ["island", ["long-island-iced-tea", "blue-amf-adios-mf-"]],
  ["tiki", ["mai-tai", "blue-hawaiian", "rum-punch", "hurricane", "painkiller", "pi-a-colada"]],
  ["coffee", ["espresso-martini", "white-russian", "mudslide"]],
  ["savory", ["bloody-mary", "michelada"]],
].forEach(([k, ids]) => ids.forEach((id) => (DEFAULT_FAM[id] = k)));
DEFAULTS.forEach((c) => {
  c.family = DEFAULT_FAM[c.id] || (c.kind === "Shot" ? "shots" : "house");
});

const GARNISH = {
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
const SERVES = ["Rocks", "Up", "Frozen", "Shot"];
const NOTE_OPTS = ["", "top", "float last", "sink", "optional", "chaser"];
const AMOUNTS = [
  "¼ oz",
  "½ oz",
  "¾ oz",
  "1 oz",
  "1¼ oz",
  "1½ oz",
  "1¾ oz",
  "2 oz",
  "2½ oz",
  "3 oz",
  "4 oz",
  "splash",
  "2 dashes",
  "2–3 dashes",
  "1 cube",
  "6–8",
  "1 cup",
];
const esc = (t) =>
  String(t ?? "").replace(
    /[&<>"]/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch],
  );
const photoSrc = (p) => (!p ? "" : p.startsWith("asset:") ? "/_blob/" + p.slice(6) : p);
function liqColor(n) {
  n = n.toLowerCase();
  const m = [
    ["tomato", "#b8291e"],
    ["lager", "#e2ae3e"],
    ["beer", "#e2ae3e"],
    ["cassis", "#5a0f2e"],
    ["irish cream", "#e6d2b0"],
    ["blue cura", "#1e7be0"],
    ["grenadine", "#b0102a"],
    ["cranberry", "#c2163a"],
    ["orange juice", "#f7a21b"],
    ["grapefruit", "#f4a6a0"],
    ["pineapple", "#f5d76e"],
    ["cream", "#f3ece0"],
    ["espresso", "#2b160b"],
    ["coffee", "#2b160b"],
    ["cola", "#3a1a0c"],
    ["coke", "#3a1a0c"],
    ["aperol", "#f45a12"],
    ["campari", "#c8102e"],
    ["vermouth", "#7a1e10"],
    ["amaretto", "#c9741f"],
    ["peach", "#f6c9a3"],
    ["strawberr", "#e0234a"],
    ["raspberr", "#d0204a"],
    ["melon", "#7ed957"],
    ["watermelon", "#ff6b8b"],
    ["mango", "#ffb347"],
    ["passion", "#f2b33d"],
    ["elderflower", "#f3efcf"],
    ["dark rum", "#4a1f0c"],
    ["spiced rum", "#b46a1f"],
    ["lime", "#cfe58a"],
    ["lemon", "#f6e27a"],
    ["sour", "#e9e27a"],
    ["ginger", "#e7d49a"],
    ["prosecco", "#f2ecc0"],
    ["champagne", "#f2ecc0"],
    ["wine", "#8a1c2c"],
    ["bourbon", "#c9781f"],
    ["rye", "#c9781f"],
    ["whiskey", "#c9781f"],
    ["whisky", "#c9781f"],
    ["tequila", "#eef2e6"],
    ["mezcal", "#eef2e6"],
    ["vodka", "#eef2f6"],
    ["gin", "#eef2f6"],
    ["rum", "#f1efe6"],
  ];
  for (const [k, v] of m) if (n.includes(k)) return v;
  return "#e9eef3";
}

/* turn a stored recipe into a card the deck + trainer understand */
function toCard(r) {
  const ing = (r.ing || [])
    .filter((x) => x && x[1])
    .map((x) => [
      esc(String(x[0] || "").trim() || "1 oz"),
      esc(String(x[1]).trim()),
      [1, 2, 3].includes(+x[2]) ? +x[2] : 1,
      NOTE_OPTS.includes(x[3]) ? x[3] : "",
    ]);
  const gar = (r.gar || []).filter((k) => GARNISH[k]);
  const serve = SERVES.includes(r.serve) ? r.serve : "Rocks";
  const glass = GL[r.glass]
    ? r.glass
    : serve === "Shot"
      ? "shot"
      : serve === "Up"
        ? "coupe"
        : "rocks";
  const method = METHOD[r.method] ? r.method : "Shake";
  const liqCols = ing
    .filter((x) => !/mint|leaves|sugar cube|bitters|ice\b/i.test(x[1]))
    .map((x) => liqColor(x[1]));
  const garL = gar.length ? gar.map((k) => GARNISH[k]).join(" + ") : "No garnish";
  let steps = (r.steps || []).filter(Boolean).map((s) => esc(s));
  if (!steps.length) {
    const gl = GL[glass].label.toLowerCase();
    const ice = serve === "Rocks";
    steps =
      method === "Shake"
        ? [
            `**Pour** the ingredients into the tin in the order listed.`,
            `**Add ice** and **shake hard** 10 seconds.`,
            `**Strain** into the ${gl}${ice ? " over fresh ice" : ""}.`,
          ]
        : method === "Stir"
          ? [
              `**Pour** the ingredients into a mixing glass in order.`,
              `**Add ice** and **stir** 20–30 seconds.`,
              `**Strain** into the ${gl}${ice ? " over fresh ice" : ""}.`,
            ]
          : method === "Blend"
            ? [
                `**Add** the ingredients to the blender, ice last.`,
                `**Blend** until smooth.`,
                `**Pour** into the ${gl}.`,
              ]
            : method === "Muddle"
              ? [
                  `**Muddle** the fresh ingredients gently in the ${gl}.`,
                  `**Add** the rest in order, then ice.`,
                  `**Stir** to mix.`,
                ]
              : [
                  `${ice ? "**Fill** the " + gl + " with ice, then p" : "**P"}our the ingredients in the order listed.`,
                  `**Top** anything marked “top” last.`,
                ];
    if (gar.length) steps.push(`**Garnish** with ${garL.toLowerCase()}.`);
  }
  return {
    id: r.id,
    name: esc(String(r.name || "Untitled drink").trim()),
    kind: r.kind === "Shot" ? "Shot" : "Cocktail",
    sp: SP[r.sp] ? r.sp : "mixed",
    glass,
    method,
    serve,
    liq: liqCols.length ? liqCols.slice(0, 4) : ["#e9eef3"],
    ice: serve === "Rocks" ? 1 : 0,
    straw: ["highball", "hurricane", "mason"].includes(glass) ? 1 : 0,
    gar,
    garL,
    ing,
    steps,
    notes: r.note ? [["tip", "House note", esc(r.note)]] : [],
    hook: esc(String(r.hook || "").trim()),
    family: FAM_LABEL[r.family] ? r.family : "house",
    photo: r.photo || "",
    custom: true,
  };
}

/* ---------- state + store ---------- */
const PERSONAL = !!window.BTS_PERSONAL;
const LIB = {
  paths: { config: "library/config", recipes: "recipes", drafts: "drafts" },
  config: { selected: null, photos: {}, rules: [], showStd: true },
  recipes: [],
  drafts: [],
  mode: "local",
  canEdit: true,
  db: null,
  assets: null,
  sample: null,
  listeners: [],
  all: [],
  user: null,
  uid: null,
  canSuggest: false,
  mySug: [],
  allSug: [],
};
const emit = () =>
  LIB.listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  });
const normName = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/&amp;/g, "&")
    .replace(/[^a-z0-9]/g, "");
let HIDDEN = new Set();
try {
  HIDDEN = new Set(JSON.parse(localStorage.getItem("bts-hidden") || "[]"));
} catch (e) {}
function setHidden(set) {
  HIDDEN = set;
  try {
    localStorage.setItem("bts-hidden", JSON.stringify([...set]));
  } catch (e) {}
  applyLib();
}
const emptyMsg = () =>
  LIB.all.length
    ? `<h2>No drinks picked</h2><p>Open <b>My drinks</b> at the top to choose what you want to study.</p>`
    : PERSONAL
      ? `<h2>No drinks yet</h2><p>Open <b>Setup</b> to choose drinks or add your own.</p>`
      : `<h2>No drinks yet</h2><p>A manager can choose drinks in Setup.</p>`;
function applyLib() {
  const sel = LIB.config.selected;
  const ph = LIB.config.photos || {};
  const all = [];
  DEFAULTS.forEach((d) => {
    if (!sel || sel.includes(d.id)) all.push(ph[d.id] ? { ...d, photo: ph[d.id] } : d);
  });
  LIB.recipes.forEach((r) => all.push(toCard(r)));
  all.sort((a, b) => (a.kind === "Shot") - (b.kind === "Shot"));
  LIB.all = all;
  CARDS.length = 0;
  all.forEach((c) => {
    if (!HIDDEN.has(c.id)) CARDS.push(c);
  });
  LIB.listeners.forEach((fn) => {
    try {
      fn();
    } catch (e) {
      console.error(e);
    }
  });
}
const LOCAL_KEY = "bts-local";
/* Saved data can be damaged (an old app version, an extension, hand edits).
   Keep only real recipe objects so one bad entry can't stop the whole app from loading. */
const objectsOnly = (list) =>
  Array.isArray(list) ? list.filter((x) => x && typeof x === "object" && !Array.isArray(x)) : [];
function loadLocal() {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
    if (v) {
      LIB.config = { ...LIB.config, ...v.config };
      LIB.recipes = objectsOnly(v.recipes);
      LIB.drafts = objectsOnly(v.drafts);
      LIB.mySug = Array.isArray(v.sug) ? v.sug : [];
    }
  } catch (e) {}
}
function saveLocal() {
  try {
    localStorage.setItem(
      LOCAL_KEY,
      JSON.stringify({
        config: LIB.config,
        recipes: LIB.recipes,
        drafts: LIB.drafts,
        sug: LIB.mySug,
      }),
    );
    return true;
  } catch (e) {
    toast("This browser is out of storage space. Try smaller photos or remove some.", "bad");
    return false;
  }
}
let cfgChain = Promise.resolve(),
  cfgTimer = null,
  sugChain = Promise.resolve();
const Store = {
  saveConfig(now) {
    applyLib();
    if (LIB.mode === "local") return saveLocal();
    clearTimeout(cfgTimer);
    const go = () => {
      const body = JSON.parse(JSON.stringify(LIB.config));
      cfgChain = cfgChain
        .then(() => LIB.db.doc(LIB.paths.config).set(body))
        .catch((e) => toast(saveErr(e), "bad"));
    };
    if (now) go();
    else cfgTimer = setTimeout(go, 600);
  },
  async saveRecipe(r) {
    const id = r.id || "house-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const body = { ...r, id };
    if (LIB.mode === "local") {
      const i = LIB.recipes.findIndex((x) => x.id === id);
      if (i >= 0) LIB.recipes[i] = body;
      else LIB.recipes.push(body);
      saveLocal();
      applyLib();
      return id;
    }
    await LIB.db.collection(LIB.paths.recipes).doc(id).set(body);
    return id;
  },
  async deleteRecipe(id) {
    if (LIB.mode === "local") {
      LIB.recipes = LIB.recipes.filter((x) => x.id !== id);
      saveLocal();
      applyLib();
      return;
    }
    await LIB.db.collection(LIB.paths.recipes).doc(id).delete();
  },
  async addDrafts(arr) {
    if (LIB.mode === "local") {
      arr.forEach((d, i) => LIB.drafts.push({ ...d, id: "draft-" + Date.now().toString(36) + i }));
      saveLocal();
      LIB.listeners.forEach((f) => f());
      return;
    }
    for (const d of arr) {
      const ref = LIB.db.collection(LIB.paths.drafts).doc();
      await ref.set({ ...d, id: ref.id, addedAt: Date.now() });
    }
  },
  async addSuggestion(item) {
    const items = [...(LIB.mySug || []), item].slice(-50);
    LIB.mySug = items;
    if (LIB.mode === "local") {
      LIB.allSug = [{ uid: "demo", items }];
      saveLocal();
      emit();
      return;
    }
    emit();
    sugChain = sugChain.then(() =>
      LIB.db.doc("suggestions/" + LIB.uid).set({ items, updatedAt: Date.now() }),
    );
    return sugChain;
  },
  async setSugStatus(keys, status) {
    /* keys: [{uid,id}] */ const byUid = {};
    keys.forEach((k) => (byUid[k.uid] = byUid[k.uid] || new Set()).add(k.id));
    for (const [uid, ids] of Object.entries(byUid)) {
      const doc = LIB.allSug.find((d) => d.uid === uid);
      if (!doc) continue;
      const items = doc.items.map((it) => (ids.has(it.id) ? { ...it, status } : it));
      if (LIB.mode === "local") {
        LIB.mySug = items;
        LIB.allSug = [{ uid, items }];
        saveLocal();
        emit();
        continue;
      }
      await LIB.db.doc("suggestions/" + uid).update({ items });
    }
  },
  async deleteDraft(id) {
    if (LIB.mode === "local") {
      LIB.drafts = LIB.drafts.filter((x) => x.id !== id);
      saveLocal();
      LIB.listeners.forEach((f) => f());
      return;
    }
    await LIB.db.collection(LIB.paths.drafts).doc(id).delete();
  },
};
function saveErr(e) {
  const c = e && e.code;
  return c === "quota_exceeded"
    ? "Storage is full. Remove some drinks or photos, then try again."
    : c === "invalid_argument"
      ? "You don’t have permission to change this bar’s drinks."
      : "Couldn’t save just now. Check your connection and try again.";
}

/* shrink a photo before storing it */
function shrinkImage(file, max = 900, q = 0.84) {
  return new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * k);
      cv.height = Math.round(img.height * k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      cv.toBlob(
        (b) =>
          b
            ? res({
                blob: b,
                dataUrl: () => cv.toDataURL("image/jpeg", LIB.mode !== "shared" ? 0.72 : q),
              })
            : rej(new Error("encode")),
        "image/jpeg",
        q,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error("That file isn’t an image this browser can read."));
    };
    img.src = url;
  });
}
async function storePhoto(file) {
  const small = LIB.mode !== "shared";
  const s = await shrinkImage(file, small ? 520 : 900);
  if (LIB.assets) {
    try {
      const r = await LIB.assets.upload(s.blob, { type: "image/jpeg" });
      return "asset:" + r.id;
    } catch (e) {
      throw new Error(
        e && e.code === "quota_or_state"
          ? "Photo storage is full."
          : e && e.code === "too_large"
            ? "That photo is too large."
            : "The photo didn’t upload. Try again.",
      );
    }
  }
  if (LIB.mode === "shared") throw new Error("Photo uploads need editor access to this page.");
  return s.dataUrl();
}

function toast(msg, kind) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "toast show " + (kind || "");
  clearTimeout(t._t);
  t._t = setTimeout(() => (t.className = "toast"), 3200);
}

async function connectStore() {
  loadLocal();
  LIB.canSuggest = true;
  LIB.allSug = LIB.mySug.length ? [{ uid: "demo", items: LIB.mySug }] : [];
  applyLib();
  const cl = window.claude;
  if (!cl || !cl.use) {
    setMode();
    return;
  }
  const [db, user] = await Promise.all([
    cl.use("db").catch(() => null),
    cl.use("user").catch(() => null),
  ]);
  if (!db) {
    LIB.sample = await cl.use("sample").catch(() => null);
    setMode();
    return;
  }
  if (PERSONAL) {
    const uid = user ? await user.id().catch(() => null) : null;
    LIB.sample = await cl.use("sample").catch(() => null);
    if (!uid) {
      setMode();
      return;
    }
    const b = "data/users/" + uid;
    LIB.paths = { config: b + "/config", recipes: b + "/lib/recipes", drafts: b + "/lib/drafts" };
    LIB.db = db;
    LIB.mode = "personal";
    LIB.canEdit = true;
    LIB.user = user;
    LIB.uid = uid;
    const local = { config: LIB.config, recipes: LIB.recipes };
    let first = true;
    LIB.config = { selected: null, photos: {}, rules: [], showStd: true };
    LIB.recipes = [];
    LIB.drafts = [];
    db.doc(LIB.paths.config).onSnapshot(
      (s) => {
        LIB.config = s.exists
          ? {
              selected: null,
              photos: {},
              rules: [],
              showStd: true,
              ...JSON.parse(JSON.stringify(s.data())),
            }
          : { selected: null, photos: {}, rules: [], showStd: true };
        applyLib();
      },
      (e) => console.warn("config", e),
    );
    db.collection(LIB.paths.recipes).onSnapshot(
      (s) => {
        LIB.recipes = s.docs.map((d) => ({ ...d.data(), id: d.id }));
        applyLib();
      },
      (e) => console.warn("recipes", e),
    );
    db.collection(LIB.paths.drafts).onSnapshot(
      (s) => {
        LIB.drafts = s.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
        LIB.listeners.forEach((f) => f());
      },
      (e) => console.warn("drafts", e),
    );
    setMode();
    return;
  }
  LIB.db = db;
  LIB.mode = "shared";
  LIB.canEdit = user ? await user.canEdit().catch(() => false) : false;
  LIB.user = user;
  LIB.uid = user ? await user.id().catch(() => null) : null;
  const cw = user ? await user.can("data.write").catch(() => null) : null;
  LIB.canSuggest = !!LIB.uid && cw !== false;
  LIB.mySug = [];
  LIB.allSug = [];
  if (LIB.canEdit) {
    LIB.assets = await cl.use("assets").catch(() => null);
    LIB.sample = await cl.use("sample").catch(() => null);
  }
  LIB.config = { selected: null, photos: {}, rules: [], showStd: true };
  LIB.recipes = [];
  LIB.drafts = [];
  db.doc(LIB.paths.config).onSnapshot(
    (s) => {
      LIB.config = s.exists
        ? {
            selected: null,
            photos: {},
            rules: [],
            showStd: true,
            ...JSON.parse(JSON.stringify(s.data())),
          }
        : { selected: null, photos: {}, rules: [], showStd: true };
      applyLib();
    },
    (e) => console.warn("config", e),
  );
  db.collection(LIB.paths.recipes).onSnapshot(
    (s) => {
      LIB.recipes = s.docs.map((d) => ({ ...d.data(), id: d.id }));
      applyLib();
    },
    (e) => console.warn("recipes", e),
  );
  if (LIB.canEdit)
    db.collection(LIB.paths.drafts).onSnapshot(
      (s) => {
        LIB.drafts = s.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
        LIB.listeners.forEach((f) => f());
      },
      (e) => console.warn("drafts", e),
    );
  setMode();
}
function setMode() {
  document.body.dataset.mode = LIB.mode;
  document.body.dataset.edit = LIB.canEdit ? "1" : "0";
  LIB.listeners.forEach((f) => f());
  window.dispatchEvent(new Event("bts-mode"));
}
