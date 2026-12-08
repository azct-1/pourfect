/**
 * study-cards.js: the Study Cards tab (flash cards).
 * Filter by family or spirit, flip a card to see the recipe, mark it
 * "Got it" or "Study again". Known cards are saved in localStorage ("cfd-known").
 */
(function () {
  /* ---------- state ---------- */
  const root = document.getElementById("v-deck");
  const $ = (s) => root.querySelector(s);
  let known = new Set();
  try {
    known = new Set(JSON.parse(localStorage.getItem("cfd-known") || "[]"));
  } catch (e) {}
  function save() {
    try {
      localStorage.setItem("cfd-known", JSON.stringify([...known]));
    } catch (e) {}
  }
  let order = CARDS.map((_, i) => i),
    filter = "all",
    hideKnown = false,
    pos = 0,
    flipped = false,
    shuffled = false;
  let FAMS = [];
  const buildFams = () => {
    FAMS = FAMILIES.map((f) => [
      f[0],
      f[1],
      CARDS.filter((c) => c.family === f[0]).map((c) => c.id),
    ]).filter((f) => f[2].length);
  };
  function matches(c) {
    if (filter === "all") return true;
    if (filter.startsWith("fam:")) {
      const f = FAMS.find((x) => x[0] === filter.slice(4));
      return !!f && f[2].includes(c.id);
    }
    return c.kind === filter || c.sp === filter;
  }
  function deck() {
    return order.filter((i) => matches(CARDS[i]) && !(hideKnown && known.has(CARDS[i].id)));
  }
  const md = (t) => t.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const TIER = { 0: ["—", "t1"], 1: ["$", "t1"], 2: ["$$", "t2"], 3: ["$$$", "t3"] };

  function renderFilters() {
    const cnt = (f) => {
      const o = filter;
      filter = f;
      const n = CARDS.filter(matches).length;
      filter = o;
      return n;
    };
    const opt = (v, l) => `<option value="${v}">${l} (${cnt(v)})</option>`;
    $("#showSel").innerHTML =
      opt("all", "All cards") +
      `<optgroup label="Type">${opt("Cocktail", "Cocktails")}${opt("Shot", "Shots")}</optgroup>` +
      `<optgroup label="Drink family">${FAMS.map((f) => opt("fam:" + f[0], f[1])).join("")}</optgroup>` +
      `<optgroup label="Base spirit">${Object.keys(SP)
        .filter((k) => cnt(k))
        .map((k) => opt(k, SP[k]))
        .join("")}</optgroup>`;
    $("#showSel").value = filter;
  }

  function cardHTML(c, uid) {
    const sc = `var(--${c.sp})`;
    const g = GL[c.glass];
    const ings = c.ing
      .map((x, i) => {
        const [t, cls] = TIER[x[2]];
        return `<li class="ing"><span class="n">${i + 1}</span><span class="amt">${x[0]}</span><span class="what">${x[1]}${x[3] ? ` <em>· ${x[3]}</em>` : ""}</span><span class="tier ${cls}">${t}</span></li>`;
      })
      .join("");
    const steps = c.steps.map((s) => `<li><span>${md(s)}</span></li>`).join("");
    const nc = {
      shot: "var(--n-shot)",
      rule: "var(--n-rule)",
      smoke: "var(--n-smoke)",
      tip: "var(--n-tip)",
    };
    const notes = c.notes
      .map(
        ([k, l, b]) =>
          `<div class="note ${k}" style="--nc:${nc[k]}"><span class="lab">${l}</span>${b}</div>`,
      )
      .join("");
    return `<div class="stage"><div class="card${flipped ? " flipped" : ""}" id="card" role="button" tabindex="0" aria-label="${c.name}. ${flipped ? "Showing recipe. Press to see name." : "Press to flip and see the recipe."}" style="--sc:${sc}">
 <div class="inner" id="inner">
  <div class="face front" id="front" aria-hidden="${flipped}">
   <div class="front-top"><span class="tag">${SP[c.sp]} · ${c.kindLabel || c.kind}</span><span class="tag" id="cnt"></span></div>
   <h2><span class="hl">${c.name}</span></h2>
   <div class="front-foot">Tap to flip ↻</div>
  </div>
  <div class="face back" id="back" aria-hidden="${!flipped}">
   <div class="back-head"><div><div class="eyebrow">${c.name} · served in</div><h3>${c.gnote || g.label}</h3></div>
    <div class="pills"><span class="pill">${METHOD[c.method]}</span><span class="pill">${c.serve}</span></div></div>
   <div class="back-body">
    <div class="art"><div class="art-bg${c.photo ? " has-photo" : ""}">${c.photo ? `<img src="${esc(photoSrc(c.photo))}" alt="${c.name}">` : glassSVG(c, uid)}</div><div class="cap">Garnish: <b>${c.garL}</b></div></div>
    <div class="recipe">
     <div><div class="sec-title">Recipe <small>in pour order</small></div><ul class="ings">${ings}</ul></div>
     <div><div class="sec-title">Build &amp; serve</div><ol class="steps">${steps}</ol></div>
    </div>
    ${notes ? `<div class="notes">${notes}</div>` : ""}
    ${c.hook ? `${c.hook ? `<div class="hook"><span class="bulb">!</span><span>${c.hook}</span></div>` : ""}` : ""}
   </div>
  </div>
 </div></div></div>`;
  }

  function render() {
    const d = deck();
    const area = $("#deckArea");
    const kn = CARDS.filter((c) => known.has(c.id)).length;
    $("#knownCount").textContent = `${kn} / ${CARDS.length}`;
    $("#knownBar").style.width = (CARDS.length ? (kn / CARDS.length) * 100 : 0) + "%";
    if (!CARDS.length) {
      area.innerHTML = `<div class="empty">${emptyMsg()}</div>`;
      $("#jumpSel").innerHTML = "";
      return;
    }
    if (!d.length) {
      area.innerHTML = `<div class="empty"><h2>You know every card here</h2><p>Turn off “Hide cards I know” or pick another filter to keep practicing.</p></div>`;
      return;
    }
    if (pos >= d.length) pos = d.length - 1;
    if (pos < 0) pos = 0;
    const idx = d[pos],
      c = CARDS[idx];
    area.innerHTML =
      cardHTML(c, idx) +
      `
 <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">
  <div class="controls"><button class="ctl" id="prev">← Prev</button><button class="ctl flip" id="flip">Flip</button><button class="ctl" id="next">Next →</button></div>
  <div class="grade"><button class="again" id="again">↺ Study again</button><button class="got" id="got">✓ Got it</button></div>
  <div class="counter">Card ${pos + 1} of ${d.length}</div>
 </div>`;
    $("#jumpSel").innerHTML = d
      .map(
        (i, n) =>
          `<option value="${n}">${known.has(CARDS[i].id) ? "✓ " : ""}${CARDS[i].name}</option>`,
      )
      .join("");
    $("#jumpSel").value = pos;
    $("#cnt").textContent = `${pos + 1} / ${d.length}`;
    bind();
    size();
  }

  let ro;
  function size() {
    const inner = $("#inner");
    if (!inner) return;
    const f = flipped ? $("#back") : $("#front");
    inner.style.height = f.offsetHeight + "px";
  }
  function flip() {
    flipped = !flipped;
    const card = $("#card");
    if (!card) return;
    card.classList.toggle("flipped", flipped);
    $("#front").setAttribute("aria-hidden", flipped);
    $("#back").setAttribute("aria-hidden", !flipped);
    size();
  }
  function go(n) {
    const d = deck();
    if (!d.length) return;
    pos = (pos + n + d.length) % d.length;
    flipped = false;
    render();
  }
  function grade(ok) {
    const d = deck();
    if (!d.length) return;
    const c = CARDS[d[pos]];
    ok ? known.add(c.id) : known.delete(c.id);
    save();
    if (hideKnown && ok) {
      flipped = false;
      render();
    } else go(1);
  }
  function bind() {
    const card = $("#card");
    card.onclick = flip;
    card.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        flip();
      }
    };
    $("#prev").onclick = () => go(-1);
    $("#next").onclick = () => go(1);
    $("#flip").onclick = flip;
    $("#again").onclick = () => grade(false);
    $("#got").onclick = () => grade(true);

    let sx = null;
    card.addEventListener(
      "touchstart",
      (e) => {
        sx = e.touches[0].clientX;
      },
      { passive: true },
    );
    card.addEventListener("touchend", (e) => {
      if (sx == null) return;
      const dx = e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) > 60) {
        e.preventDefault();
        go(dx < 0 ? 1 : -1);
      }
    });
    if (ro) ro.disconnect();
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(size);
      ro.observe($("#front"));
      ro.observe($("#back"));
    }
  }

  $("#jumpSel").onchange = (e) => {
    pos = +e.target.value;
    flipped = false;
    render();
  };
  $("#showSel").onchange = (e) => {
    filter = e.target.value;
    pos = 0;
    flipped = false;
    render();
  };
  document.addEventListener("click", (e) => {
    const m = $("#more");
    if (m.open && !m.contains(e.target)) m.open = false;
  });
  $("#shuffle").onclick = () => {
    shuffled = !shuffled;
    $("#shuffle").setAttribute("aria-pressed", shuffled);
    $("#shuffle").textContent = shuffled ? "Shuffled (tap for in order)" : "Shuffle";
    order = CARDS.map((_, i) => i);
    if (shuffled)
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    pos = 0;
    flipped = false;
    render();
  };
  $("#hideKnown").onclick = () => {
    hideKnown = !hideKnown;
    $("#hideKnown").setAttribute("aria-pressed", hideKnown);
    pos = 0;
    flipped = false;
    render();
  };
  let resetArm = false;
  $("#reset").onclick = () => {
    const b = $("#reset");
    if (!resetArm) {
      resetArm = true;
      b.textContent = "Tap again to clear";
      setTimeout(() => {
        resetArm = false;
        b.textContent = "Reset progress";
      }, 3000);
      return;
    }
    known.clear();
    save();
    resetArm = false;
    b.textContent = "Reset progress";
    render();
  };
  document.addEventListener("keydown", (e) => {
    if (root.hidden) return;
    if (e.target.closest("button,input,textarea")) return;
    const k = e.key.toLowerCase();
    if (k === " " || k === "enter") {
      if (e.target.id === "card") return;
      e.preventDefault();
      flip();
    } else if (k === "arrowright") go(1);
    else if (k === "arrowleft") go(-1);
    else if (k === "g") grade(true);
    else if (k === "a") grade(false);
  });
  function renderHouseRules() {
    const rs = LIB.config.rules || [];
    const box = $("#houseRules");
    box.hidden = !rs.length;
    box.innerHTML = rs
      .map(
        (r) =>
          `<div class="rule house"><span class="hl">House rule</span><b>${esc(r.title)}</b>${esc(r.text)}</div>`,
      )
      .join("");
    $("#stdRules").hidden = LIB.config.showStd === false;
    $("#rulesSum").textContent = rs.length
      ? `Bar rules · ${rs.length} house rule${rs.length === 1 ? "" : "s"}`
      : "Bar rules";
    root.querySelector("details:not(.more)").hidden = !rs.length && LIB.config.showStd === false;
  }
  function refresh() {
    buildFams();
    const ok =
      filter === "all" ||
      ((filter === "Cocktail" || filter === "Shot") && CARDS.some((c) => c.kind === filter)) ||
      (SP[filter] && CARDS.some((c) => c.sp === filter)) ||
      (filter.startsWith("fam:") && FAMS.some((f) => "fam:" + f[0] === filter));
    if (!ok) filter = "all";
    order = CARDS.map((_, i) => i);
    if (shuffled)
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    renderFilters();
    renderHouseRules();
    render();
  }
  LIB.listeners.push(refresh);
  window.DECK = {
    show: () => {
      if (CARDS.length) render();
    },
  };
  refresh();
})();
