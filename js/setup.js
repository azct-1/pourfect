/**
 * setup.js: the Setup tab.
 * Choose which standard drinks to study, add or edit house recipes with the
 * form, scan a menu into draft recipes (Claude app only), and write house rules.
 * Form input is checked (name, at least one ingredient, every amount filled)
 * before it is saved; scanned drafts are cleaned by cleanDraft() first.
 */
/* ================= setup (manager) ================= */
(function () {
  const root = document.getElementById("v-setup");
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  let sub = "drinks";
  try {
    sub = localStorage.getItem("bts-sub") || "drinks";
  } catch (e) {}
  function showSub(k) {
    sub = k;
    try {
      localStorage.setItem("bts-sub", k);
    } catch (e) {}
    $$(".subtab").forEach((b) => b.setAttribute("aria-selected", b.dataset.sub === k));
    $$(".pane").forEach((p) => (p.hidden = p.dataset.pane !== k));
  }
  $$(".subtab").forEach(
    (b) =>
      (b.onclick = () => {
        if (b.dataset.sub === "add" && !editing.id && !editing.draft) resetForm();
        showSub(b.dataset.sub);
      }),
  );

  /* ---------- summary + mode ---------- */
  function renderSummary() {
    const nStd = LIB.all.filter((c) => !c.custom).length,
      nH = LIB.recipes.length;
    $("#setupSummary").textContent = PERSONAL
      ? `${LIB.all.length} drink${LIB.all.length === 1 ? "" : "s"} to study: ${nStd} standard, ${nH} of your own.`
      : `${LIB.all.length} drink${LIB.all.length === 1 ? "" : "s"} in training: ${nStd} standard, ${nH} house recipe${nH === 1 ? "" : "s"}.`;
    $("#modeNote").textContent =
      LIB.mode === "personal"
        ? "Saved to your account. Only you can see these."
        : LIB.mode === "local"
          ? PERSONAL
            ? "Saved in this browser only."
            : "Demo mode: changes save in this browser only."
          : "Changes save for everyone you share this page with.";
    const n = LIB.drafts.length;
    const b = $("#draftBadge");
    b.hidden = !n;
    b.textContent = n;
    $("#draftCount").textContent = n ? `(${n})` : "";
  }

  /* ---------- standard list ---------- */
  function stdSelected() {
    return LIB.config.selected || DEFAULTS.map((d) => d.id);
  }
  function renderStd() {
    const q = $("#stdSearch").value.trim().toLowerCase();
    const sel = new Set(stdSelected());
    const ph = LIB.config.photos || {};
    const groups = FAMILIES.filter((f) => f[0] !== "house")
      .map(([k, l]) => [
        k,
        l,
        DEFAULTS.filter((d) => d.family === k && (!q || d.name.toLowerCase().includes(q))),
      ])
      .filter((g) => g[2].length);
    $("#stdList").innerHTML = groups.length
      ? groups
          .map(([k, l, ds]) => {
            const on = ds.filter((d) => sel.has(d.id)).length;
            return `<div class="sgroup"><div class="sgroup-head"><label class="chk"><input type="checkbox" data-fam="${k}" ${on === ds.length ? "checked" : ""}><b>${l}</b></label><small>${on}/${ds.length}</small></div>
  ${ds
    .map(
      (
        d,
      ) => `<div class="srow" style="--sc:var(--${d.sp})"><label class="chk"><input type="checkbox" data-id="${d.id}" ${sel.has(d.id) ? "checked" : ""}><span class="sdot"></span>${esc(d.name)}</label>
   <span class="srow-act">${ph[d.id] ? `<img class="thumb" src="${esc(photoSrc(ph[d.id]))}" alt="Photo of ${esc(d.name)}"><button class="lnk" data-rmphoto="${d.id}">Remove photo</button>` : `<label class="lnk filelnk">Add photo<input type="file" accept="image/*" data-photo="${d.id}"></label>`}</span></div>`,
    )
    .join("")}</div>`;
          })
          .join("")
      : `<p class="empty-s">No standard drinks match “${esc(q)}”.</p>`;
    const elsAll = $$("#stdList [data-fam]");
    elsAll.forEach((cb) => {
      const ds = DEFAULTS.filter((d) => d.family === cb.dataset.fam);
      const on = ds.filter((d) => sel.has(d.id)).length;
      cb.indeterminate = on > 0 && on < ds.length;
    });
  }
  function setSel(ids) {
    LIB.config.selected = DEFAULTS.map((d) => d.id).filter((id) => ids.has(id));
    Store.saveConfig();
  }
  $("#stdList").addEventListener("change", async (e) => {
    const t = e.target;
    const sel = new Set(stdSelected());
    if (t.dataset.id) {
      t.checked ? sel.add(t.dataset.id) : sel.delete(t.dataset.id);
      setSel(sel);
      renderStd();
    } else if (t.dataset.fam) {
      DEFAULTS.filter((d) => d.family === t.dataset.fam).forEach((d) =>
        t.checked ? sel.add(d.id) : sel.delete(d.id),
      );
      setSel(sel);
      renderStd();
    } else if (t.dataset.photo) {
      const f = t.files[0];
      if (!f) return;
      toast("Uploading photo…");
      try {
        const p = await storePhoto(f);
        LIB.config.photos = { ...(LIB.config.photos || {}), [t.dataset.photo]: p };
        Store.saveConfig(true);
        renderStd();
        toast("Photo added.", "good");
      } catch (err) {
        toast(err.message, "bad");
      }
    }
  });
  $("#stdList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rmphoto]");
    if (!b) return;
    const ph = { ...(LIB.config.photos || {}) };
    delete ph[b.dataset.rmphoto];
    LIB.config.photos = ph;
    Store.saveConfig(true);
    renderStd();
  });
  $("#stdSearch").oninput = renderStd;
  $("#selAll").onclick = () => {
    setSel(new Set(DEFAULTS.map((d) => d.id)));
    renderStd();
  };
  let clearArm = false;
  $("#selNone").onclick = () => {
    const b = $("#selNone");
    if (!clearArm) {
      clearArm = true;
      b.textContent = "Tap again to clear";
      setTimeout(() => {
        clearArm = false;
        b.textContent = "Clear all";
      }, 3000);
      return;
    }
    clearArm = false;
    b.textContent = "Clear all";
    setSel(new Set());
    renderStd();
  };

  /* ---------- house list ---------- */
  function renderHouse() {
    const rs = LIB.recipes;
    $("#houseList").innerHTML = rs.length
      ? rs
          .map((r) => {
            const c = toCard(r);
            return `<div class="hrow" style="--sc:var(--${c.sp})">
  ${c.photo ? `<img class="thumb lg" src="${esc(photoSrc(c.photo))}" alt="">` : `<span class="thumb lg ph">${esc(c.name.slice(0, 1))}</span>`}
  <div class="hmeta"><b>${c.name}</b><small>${esc(FAM_LABEL[c.family])} · ${esc(GL[c.glass].label)} · ${c.ing.length} ingredient${c.ing.length === 1 ? "" : "s"}</small></div>
  <div class="btnrow"><button class="sbtn" data-edit="${esc(r.id)}">Edit</button><button class="sbtn danger" data-del="${esc(r.id)}">Delete</button></div></div>`;
          })
          .join("")
      : `<div class="empty-s"><p>No house recipes yet.</p><p>Add one by hand, or scan your menu to draft them.</p></div>`;
  }
  const delArm = {};
  $("#houseList").addEventListener("click", async (e) => {
    const ed = e.target.closest("[data-edit]"),
      dl = e.target.closest("[data-del]");
    if (ed) {
      const r = LIB.recipes.find((x) => x.id === ed.dataset.edit);
      if (r) {
        loadForm(r, { id: r.id });
        showSub("add");
      }
    }
    if (dl) {
      const id = dl.dataset.del;
      if (!delArm[id]) {
        delArm[id] = 1;
        dl.textContent = "Tap to confirm";
        setTimeout(() => {
          delete delArm[id];
          dl.textContent = "Delete";
        }, 3000);
        return;
      }
      try {
        await Store.deleteRecipe(id);
        toast("Recipe deleted.");
      } catch (err) {
        toast(saveErr(err), "bad");
      }
    }
  });
  $("#newRecipe").onclick = () => {
    resetForm();
    showSub("add");
  };

  /* ---------- recipe form ---------- */
  let editing = { id: null, draft: null, sug: null };
  let formPhoto = "";
  const opt = (v, l, sel) =>
    `<option value="${esc(v)}"${sel ? " selected" : ""}>${esc(l)}</option>`;
  $("#fSp").innerHTML = Object.keys(SP)
    .map((k) => opt(k, SP[k]))
    .join("");
  $("#fFam").innerHTML = FAMILIES.map((f) => opt(f[0], f[1], f[0] === "house")).join("");
  $("#fGlass").innerHTML = Object.keys(GL)
    .map((k) => opt(k, GL[k].label))
    .join("");
  $("#fMethod").innerHTML = Object.keys(METHOD)
    .map((k) => opt(k, METHOD[k].replace(/^\S+\s/, "")))
    .join("");
  $("#fServe").innerHTML = SERVES.map((s) =>
    opt(s, { Rocks: "On the rocks", Up: "Up (no ice)", Frozen: "Frozen", Shot: "As a shot" }[s]),
  ).join("");
  $("#amtList").innerHTML = AMOUNTS.map((a) => `<option value="${esc(a)}">`).join("");
  function fillIngList() {
    const names = [
      ...new Set([...DEFAULTS, ...LIB.all].flatMap((c) => c.ing.map((x) => x[1]))),
    ].sort();
    $("#ingList").innerHTML = names.map((n) => `<option value="${esc(n)}">`).join("");
  }
  $("#garBox").innerHTML = Object.keys(GARNISH)
    .map(
      (k) =>
        `<label class="chip-chk"><input type="checkbox" value="${k}"><span>${esc(GARNISH[k])}</span></label>`,
    )
    .join("");
  $("#fKind").onchange = () => {
    if ($("#fKind").value === "Shot") {
      $("#fServe").value = "Shot";
      $("#fGlass").value = "shot";
      $("#fFam").value = "shots";
    }
  };
  function guessTier(n) {
    n = n.toLowerCase();
    if (
      /vodka|gin\b|rum|tequila|mezcal|whisk|bourbon|rye|scotch|brandy|cognac|jack|crown|jäger|jager/.test(
        n,
      ) &&
      !/schnapps|liqueur|cream of/.test(n)
    )
      return 3;
    if (
      /liqueur|triple sec|curaçao|curacao|cointreau|vermouth|aperol|campari|schnapps|amaretto|kahl|coffee liq|prosecco|champagne|wine|st-germain|elderflower|chartreuse|midori|baileys|frangelico|chambord/.test(
        n,
      )
    )
      return 2;
    return 1;
  }
  function ingRow(x) {
    x = x || ["", "", 1, ""];
    const d = document.createElement("div");
    d.className = "ing-row";
    d.innerHTML = `<input class="sinput" list="amtList" aria-label="Amount" placeholder="1 oz" value="${esc(x[0])}">
 <input class="sinput" list="ingList" aria-label="Ingredient" placeholder="Fresh lime juice" value="${esc(x[1])}">
 <select class="sinput" aria-label="Cost tier">${[1, 2, 3].map((t) => opt(t, ["$ mixer/juice", "$$ liqueur/wine", "$$$ spirit"][t - 1], +x[2] === t)).join("")}</select>
 <select class="sinput" aria-label="Note">${NOTE_OPTS.map((n) => opt(n, n || "—", x[3] === n)).join("")}</select>
 <span class="ing-act"><button type="button" class="ib" data-mv="-1" aria-label="Move up">↑</button><button type="button" class="ib" data-mv="1" aria-label="Move down">↓</button><button type="button" class="ib rm" data-rm aria-label="Remove ingredient">✕</button></span>`;
    const nameIn = d.children[1],
      tierSel = d.children[2];
    nameIn.addEventListener("change", () => {
      if (!tierSel.dataset.touched) tierSel.value = guessTier(nameIn.value);
    });
    tierSel.addEventListener("change", () => (tierSel.dataset.touched = 1));
    return d;
  }
  $("#addIng").onclick = () => {
    $("#ingRows").append(ingRow());
    $("#ingRows").lastChild.children[0].focus();
  };
  $("#ingRows").addEventListener("click", (e) => {
    const row = e.target.closest(".ing-row");
    if (!row) return;
    if (e.target.closest("[data-rm]")) {
      row.remove();
      if (!$("#ingRows").children.length) $("#ingRows").append(ingRow());
    }
    const mv = e.target.closest("[data-mv]");
    if (mv) {
      if (mv.dataset.mv === "-1" && row.previousElementSibling)
        row.parentNode.insertBefore(row, row.previousElementSibling);
      else if (mv.dataset.mv === "1" && row.nextElementSibling)
        row.parentNode.insertBefore(row.nextElementSibling, row);
    }
  });
  function setPhotoPrev() {
    const p = $("#fPhotoPrev");
    p.innerHTML = formPhoto
      ? `<img src="${esc(photoSrc(formPhoto))}" alt="Drink photo">`
      : "No photo";
    $("#fPhotoRm").hidden = !formPhoto;
  }
  $("#fPhoto").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    $("#fPhotoPrev").textContent = "Uploading…";
    try {
      formPhoto = await storePhoto(f);
    } catch (err) {
      toast(err.message, "bad");
    }
    setPhotoPrev();
    e.target.value = "";
  };
  $("#fPhotoRm").onclick = () => {
    formPhoto = "";
    setPhotoPrev();
  };
  function resetForm() {
    editing = { id: null, draft: null, sug: null };
    loadForm(
      {
        kind: "Cocktail",
        sp: "vodka",
        family: "house",
        glass: "rocks",
        method: "Shake",
        serve: "Rocks",
        ing: [
          ["", "", 1, ""],
          ["", "", 1, ""],
          ["", "", 3, ""],
        ],
        gar: [],
      },
      {},
    );
  }
  function loadForm(r, ctx) {
    editing = { id: ctx.id || null, draft: ctx.draft || null, sug: ctx.sug || null };
    fillIngList();
    $("#formTitle").textContent = ctx.id
      ? `Edit ${r.name}`
      : ctx.draft
        ? `Review ${r.name}`
        : "Add a recipe";
    $("#formHint").textContent = ctx.draft
      ? "Drafted from your menu. Check every measurement against your house spec, then save to add it for staff."
      : "List ingredients in the order you pour them, cheapest first. The trainer checks that order.";
    $("#fSave").textContent = ctx.draft
      ? "Approve and add"
      : ctx.id
        ? "Save changes"
        : "Save recipe";
    $("#fName").value = r.name || "";
    $("#fKind").value = r.kind === "Shot" ? "Shot" : "Cocktail";
    $("#fSp").value = SP[r.sp] ? r.sp : "mixed";
    $("#fFam").value = FAM_LABEL[r.family] ? r.family : "house";
    $("#fGlass").value = GL[r.glass] ? r.glass : "rocks";
    $("#fMethod").value = METHOD[r.method] ? r.method : "Shake";
    $("#fServe").value = SERVES.includes(r.serve) ? r.serve : "Rocks";
    const rows = $("#ingRows");
    rows.innerHTML = "";
    (r.ing && r.ing.length ? r.ing : [["", "", 1, ""]]).forEach((x) => {
      const el = ingRow(x);
      if (x[1]) el.children[2].dataset.touched = 1;
      rows.append(el);
    });
    $$("#garBox input").forEach((cb) => (cb.checked = (r.gar || []).includes(cb.value)));
    $("#fSteps").value = (r.steps || []).map((s) => String(s).replace(/\*\*/g, "")).join("\n");
    $("#fHook").value = r.hook || "";
    $("#fNote").value = r.note || "";
    formPhoto = r.photo || "";
    setPhotoPrev();
    $("#fErr").hidden = true;
  }
  function readForm() {
    const ing = $$("#ingRows .ing-row")
      .map((row) => {
        const [a, n, t, no] = row.querySelectorAll("input,select");
        return [a.value.trim(), n.value.trim(), +t.value, no.value];
      })
      .filter((x) => x[1]);
    return {
      name: $("#fName").value.trim(),
      kind: $("#fKind").value,
      sp: $("#fSp").value,
      family: $("#fFam").value,
      glass: $("#fGlass").value,
      method: $("#fMethod").value,
      serve: $("#fServe").value,
      ing,
      gar: $$("#garBox input:checked").map((c) => c.value),
      steps: $("#fSteps")
        .value.split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      hook: $("#fHook").value.trim(),
      note: $("#fNote").value.trim(),
      photo: formPhoto,
    };
  }
  $("#rForm").onsubmit = async (e) => {
    e.preventDefault();
    const r = readForm();
    const err = $("#fErr");
    const miss = !r.name
      ? "Give the drink a name."
      : !r.ing.length
        ? "Add at least one ingredient."
        : r.ing.some((x) => !x[0])
          ? "Every ingredient needs an amount, like “1 oz” or “splash”."
          : "";
    if (miss) {
      err.textContent = miss;
      err.hidden = false;
      return;
    }
    err.hidden = true;
    const btn = $("#fSave");
    btn.disabled = true;
    try {
      if (editing.id) r.id = editing.id;
      await Store.saveRecipe(r);
      if (editing.draft) await Store.deleteDraft(editing.draft);
      toast(
        editing.draft
          ? `${r.name} approved and added.`
          : editing.id
            ? "Changes saved."
            : `${r.name} added.`,
        "good",
      );
      const back = editing.draft ? "scan" : editing.sug ? "sugs" : "drinks";
      resetForm();
      showSub(back);
    } catch (ex) {
      err.textContent = saveErr(ex);
      err.hidden = false;
    } finally {
      btn.disabled = false;
    }
  };
  $("#fCancel").onclick = () => {
    const back = editing.draft ? "scan" : editing.sug ? "sugs" : "drinks";
    resetForm();
    showSub(back);
  };

  /* ---------- menu scan ---------- */
  const cleanDraft = (d) => ({
    name: String(d.name).slice(0, 80),
    kind: d.kind === "Shot" ? "Shot" : "Cocktail",
    matchId: DEFAULTS.some((x) => x.id === d.matchId) ? d.matchId : null,
    sp: SP[d.sp] ? d.sp : "mixed",
    family: FAM_LABEL[d.family] ? d.family : "house",
    glass: GL[d.glass] ? d.glass : "rocks",
    method: METHOD[d.method] ? d.method : "Shake",
    serve: SERVES.includes(d.serve) ? d.serve : "Rocks",
    ing: (Array.isArray(d.ing) ? d.ing : [])
      .slice(0, 12)
      .map((x) =>
        Array.isArray(x)
          ? [
              String(x[0] || ""),
              String(x[1] || ""),
              [1, 2, 3].includes(+x[2]) ? +x[2] : 1,
              NOTE_OPTS.includes(x[3]) ? x[3] : "",
            ]
          : null,
      )
      .filter((x) => x && x[1]),
    gar: (Array.isArray(d.gar) ? d.gar : []).filter((k) => GARNISH[k]),
    hook: String(d.hook || "").slice(0, 140),
    menuText: String(d.menuText || "").slice(0, 200),
  });
  let menuFiles = [];
  let scanning = false;
  async function renderScanAvail() {
    const off = $("#scanOff"),
      on = $("#scanOn");
    if (!LIB.sample) {
      off.hidden = false;
      on.hidden = true;
      off.textContent =
        LIB.mode !== "shared"
          ? "Menu scanning needs Claude, so it only works when this page runs inside the Claude app. In this standalone version, add recipes by hand on the Add a recipe tab."
          : "Menu scanning isn’t available for your account on this page. You can still add recipes by hand.";
      return;
    }
    off.hidden = true;
    on.hidden = false;
    const lim = await LIB.sample.limits().catch(() => null);
    $("#menuPhotoRow").hidden = !lim || !lim.images;
    if (lim && lim.images) $("#menuFiles").accept = lim.images.mediaTypes.join(",");
    LIB._imgMax = lim && lim.images ? lim.images.maxCount : 0;
  }
  $("#menuFiles").onchange = (e) => {
    menuFiles = [...e.target.files].slice(0, LIB._imgMax || 4);
    $("#menuFileNote").textContent = menuFiles.length
      ? `${menuFiles.length} photo${menuFiles.length === 1 ? "" : "s"} ready`
      : "No photos chosen";
  };
  function scanPrompt(text) {
    const lib = DEFAULTS.map((d) => `${d.id}: ${d.name}`).join("\n");
    return `You are helping a bar manager turn their drink menu into training recipes.
${menuFiles.length ? "The attached image(s) are photos of the bar's drink menu." : ""}
${text ? "Menu text (between the markers):\n<<<MENU\n" + text + "\nMENU>>>" : ""}
For every drink (cocktails and shots; skip beer, wine by the glass, food and non-alcoholic sodas) return a recipe.
Menus rarely list measurements, so use standard bartending specs and the ingredients the menu names.
List ingredients in POUR ORDER, cheapest first: juices/syrups/mixers (tier 1), then liqueurs/vermouth/wine (tier 2), then base spirits (tier 3). Toppers (soda, sparkling wine, cola) and floats/sinks go last with note "top", "float last" or "sink".
If a drink is essentially one of these standard drinks, set matchId to its id, otherwise null:
${lib}
Reply with ONLY a JSON array. Each item:
{"name":"Paloma","kind":"Cocktail"|"Shot","matchId":null,"sp":"vodka|tequila|whiskey|rum|gin|bubbly|liqueur|mixed","family":"sours|margaritas|highballs|mules|stirred|bubbles|island|tiki|coffee|shots|house","glass":"${Object.keys(GL).join("|")}","method":"Shake|Stir|Build|Muddle|Blend|Drop","serve":"Rocks|Up|Frozen|Shot","ing":[["½ oz","Fresh lime juice",1,""],["2 oz","Blanco tequila",3,""],["4 oz","Grapefruit soda",1,"top"]],"gar":[garnish keys from: ${Object.keys(GARNISH).join(", ")}],"hook":"one short memory tip","menuText":"the line as written on the menu"}
Amounts use oz with fractions like ¼ ½ ¾ 1½, or "splash", "2 dashes". Use [] for gar if none fits.`;
  }
  $("#scanBtn").onclick = async () => {
    if (scanning || !LIB.sample) return;
    const text = $("#menuText").value.trim();
    const st = $("#scanStatus");
    if (!text && !menuFiles.length) {
      st.textContent = "Add a menu photo or paste the menu text first.";
      return;
    }
    scanning = true;
    $("#scanBtn").disabled = true;
    st.textContent = "Reading your menu… this can take up to a minute.";
    try {
      const opts = { modelTier: "default", cache: false };
      if (menuFiles.length) opts.images = menuFiles;
      const out = await LIB.sample.json(scanPrompt(text), opts);
      const arr = (
        Array.isArray(out) ? out : out && Array.isArray(out.drinks) ? out.drinks : []
      ).filter((d) => d && d.name);
      if (!arr.length) {
        st.textContent = "No drinks found. Try a clearer photo or paste the text.";
        return;
      }
      const clean = arr.slice(0, 60).map(cleanDraft);
      await Store.addDrafts(clean);
      st.textContent = `Drafted ${clean.length} drink${clean.length === 1 ? "" : "s"}. Review them on the right.`;
      $("#menuText").value = "";
      menuFiles = [];
      $("#menuFiles").value = "";
      $("#menuFileNote").textContent = "No photos chosen";
    } catch (e) {
      const c = e && e.code;
      st.textContent =
        c === "not_granted" || c === "sampling_disabled"
          ? "Claude access was declined for this page, so menu scanning is off. You can still add recipes by hand."
          : c === "rate_limited"
            ? "Too many scans in a row. Wait a minute and try again."
            : c === "invalid_json"
              ? "Claude’s reply couldn’t be read. Try again, or scan fewer drinks at once."
              : c === "prompt_too_large"
                ? "That menu is too long. Paste one section at a time."
                : c === "image_rejected"
                  ? "One of the photos couldn’t be used. Try a JPEG or PNG."
                  : "Scanning didn’t work this time. Try again in a moment.";
    } finally {
      scanning = false;
      $("#scanBtn").disabled = false;
    }
  };
  function renderDrafts() {
    const ds = LIB.drafts;
    $("#draftList").innerHTML = ds.length
      ? ds
          .map((d) => {
            const m = d.matchId && DEFAULTS.find((x) => x.id === d.matchId);
            return `<div class="drow">
  <div class="hmeta"><b>${esc(d.name)}</b><small>${d.menuText ? `“${esc(d.menuText)}”` : esc((d.ing || []).map((x) => x[1]).join(", "))}</small>
  ${m ? `<small class="match">Matches our standard ${esc(m.name)}</small>` : ""}</div>
  <div class="btnrow">${m ? `<button class="sbtn" data-usestd="${esc(d.id)}">Use standard ${esc(m.name)}</button>` : ""}<button class="sbtn primary" data-review="${esc(d.id)}">Review</button><button class="sbtn danger" data-discard="${esc(d.id)}">Discard</button></div></div>`;
          })
          .join("")
      : `<div class="empty-s"><p>Nothing waiting for review.</p></div>`;
    renderSummary();
  }
  $("#draftList").addEventListener("click", async (e) => {
    const rv = e.target.closest("[data-review]"),
      us = e.target.closest("[data-usestd]"),
      dc = e.target.closest("[data-discard]");
    try {
      if (rv) {
        const d = LIB.drafts.find((x) => x.id === rv.dataset.review);
        if (d) {
          loadForm(d, { draft: d.id });
          showSub("add");
        }
      }
      if (us) {
        const d = LIB.drafts.find((x) => x.id === us.dataset.usestd);
        const sel = new Set(stdSelected());
        sel.add(d.matchId);
        setSel(sel);
        await Store.deleteDraft(d.id);
        toast(`Added the standard ${DEFAULTS.find((x) => x.id === d.matchId).name}.`, "good");
      }
      if (dc) {
        await Store.deleteDraft(dc.dataset.discard);
      }
    } catch (err) {
      toast(saveErr(err), "bad");
    }
  });

  /* ---------- house rules ---------- */
  let ruleEdit = -1;
  function renderRules() {
    const rs = LIB.config.rules || [];
    $("#showStd").checked = LIB.config.showStd !== false;
    $("#ruleList").innerHTML = rs.length
      ? rs
          .map(
            (
              r,
              i,
            ) => `<div class="rrow"><div class="hmeta"><b>${esc(r.title)}</b><small>${esc(r.text)}</small></div>
  <div class="btnrow"><button class="ib" data-rmv="${i}" data-d="-1" aria-label="Move up">↑</button><button class="ib" data-rmv="${i}" data-d="1" aria-label="Move down">↓</button><button class="sbtn" data-redit="${i}">Edit</button><button class="sbtn danger" data-rdel="${i}">Delete</button></div></div>`,
          )
          .join("")
      : `<div class="empty-s"><p>No house rules yet.</p><p>Add rules like “Card everyone under 40” or “Pour well vodka unless they call a brand.”</p></div>`;
  }
  $("#ruleForm").onsubmit = (e) => {
    e.preventDefault();
    const t = $("#rTitle").value.trim(),
      x = $("#rText").value.trim();
    if (!t) {
      $("#rErr").textContent = "Give the rule a short title.";
      $("#rErr").hidden = false;
      return;
    }
    $("#rErr").hidden = true;
    const rs = [...(LIB.config.rules || [])];
    if (ruleEdit >= 0) rs[ruleEdit] = { title: t, text: x };
    else rs.push({ title: t, text: x });
    LIB.config.rules = rs;
    Store.saveConfig(true);
    toast(ruleEdit >= 0 ? "Rule updated." : "Rule added.", "good");
    endRuleEdit();
  };
  function endRuleEdit() {
    ruleEdit = -1;
    $("#rTitle").value = "";
    $("#rText").value = "";
    $("#rSave").textContent = "Add rule";
    $("#rCancel").hidden = true;
    $("#ruleFormTitle").textContent = "Add a house rule";
    renderRules();
  }
  $("#rCancel").onclick = endRuleEdit;
  const rdelArm = {};
  $("#ruleList").addEventListener("click", (e) => {
    const rs = [...(LIB.config.rules || [])];
    const ed = e.target.closest("[data-redit]"),
      dl = e.target.closest("[data-rdel]"),
      mv = e.target.closest("[data-rmv]");
    if (ed) {
      ruleEdit = +ed.dataset.redit;
      $("#rTitle").value = rs[ruleEdit].title;
      $("#rText").value = rs[ruleEdit].text;
      $("#rSave").textContent = "Save rule";
      $("#rCancel").hidden = false;
      $("#ruleFormTitle").textContent = "Edit house rule";
      $("#rTitle").focus();
    }
    if (dl) {
      const i = +dl.dataset.rdel;
      if (!rdelArm[i]) {
        rdelArm[i] = 1;
        dl.textContent = "Tap to confirm";
        setTimeout(() => {
          delete rdelArm[i];
          dl.textContent = "Delete";
        }, 3000);
        return;
      }
      rs.splice(i, 1);
      LIB.config.rules = rs;
      Store.saveConfig(true);
      endRuleEdit();
    }
    if (mv) {
      const i = +mv.dataset.rmv,
        j = i + +mv.dataset.d;
      if (j < 0 || j >= rs.length) return;
      [rs[i], rs[j]] = [rs[j], rs[i]];
      LIB.config.rules = rs;
      Store.saveConfig(true);
      renderRules();
    }
  });
  $("#showStd").onchange = (e) => {
    LIB.config.showStd = e.target.checked;
    Store.saveConfig(true);
  };

  /* ---------- wiring ---------- */
  function refresh() {
    renderSummary();
    renderStd();
    renderHouse();
    renderDrafts();
    renderRules();
  }
  LIB.listeners.push(refresh);
  window.addEventListener("bts-mode", renderScanAvail);
  resetForm();
  showSub(sub);
  refresh();
  renderScanAvail();
})();
