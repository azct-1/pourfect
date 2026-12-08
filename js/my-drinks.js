/**
 * my-drinks.js: the "My drinks" picker dialog.
 * Hides or shows drinks for this viewer only (saved as "bts-hidden").
 */
/* ================= viewer: choose my drinks ================= */
(function () {
  const dlg = document.getElementById("pickDlg"),
    btn = document.getElementById("pickBtn");
  if (!dlg || !btn) return;
  const $ = (s) => dlg.querySelector(s);
  const strip = (s) =>
    String(s)
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"');
  function typeOpts() {
    const all = LIB.all;
    const o = (v, l, n) => (n ? `<option value="${v}">${l} (${n})</option>` : "");
    return (
      o("all", "All drinks", all.length) +
      `<optgroup label="Type">${o("Cocktail", "Cocktails", all.filter((c) => c.kind === "Cocktail").length)}${o("Shot", "Shots", all.filter((c) => c.kind === "Shot").length)}</optgroup>` +
      `<optgroup label="Drink family">${FAMILIES.map((f) => o("fam:" + f[0], f[1], all.filter((c) => c.family === f[0]).length)).join("")}</optgroup>` +
      `<optgroup label="Base spirit">${Object.keys(SP)
        .map((k) => o("sp:" + k, SP[k], all.filter((c) => c.sp === k).length))
        .join("")}</optgroup>`
    );
  }
  function shown() {
    const q = $("#pkSearch").value.trim().toLowerCase(),
      t = $("#pkType").value || "all";
    return LIB.all.filter(
      (c) =>
        (t === "all" ||
          c.kind === t ||
          (t.startsWith("fam:") && c.family === t.slice(4)) ||
          (t.startsWith("sp:") && c.sp === t.slice(3))) &&
        (!q ||
          strip(c.name).toLowerCase().includes(q) ||
          c.ing.some((x) => strip(x[1]).toLowerCase().includes(q))),
    );
  }
  function label() {
    const n = CARDS.length,
      t = LIB.all.length;
    btn.querySelector("#pickCount").textContent = n === t ? "All" : `${n}/${t}`;
  }
  function render() {
    const list = shown();
    const q = $("#pkSearch").value.trim().toLowerCase();
    $("#pkCount").textContent =
      `${CARDS.length} of ${LIB.all.length} picked · ${list.length} shown`;
    const groups = FAMILIES.map((f) => [f, list.filter((c) => c.family === f[0])]).filter(
      (g) => g[1].length,
    );
    $("#pkList").innerHTML = groups.length
      ? groups
          .map(([f, cs]) => {
            const on = cs.filter((c) => !HIDDEN.has(c.id)).length;
            return `<div class="sgroup"><div class="sgroup-head"><label class="chk"><input type="checkbox" data-pfam="${f[0]}" ${on === cs.length ? "checked" : ""}><b>${f[1]}</b></label><small>${on}/${cs.length}</small></div>
   ${cs
     .map((c) => {
       const hit =
         q && !strip(c.name).toLowerCase().includes(q)
           ? c.ing.find((x) => strip(x[1]).toLowerCase().includes(q))
           : null;
       return `<div class="srow" style="--sc:var(--${c.sp})"><label class="chk"><input type="checkbox" data-pid="${esc(c.id)}" ${HIDDEN.has(c.id) ? "" : "checked"}><span class="sdot"></span>${c.name}${c.custom ? ' <span class="tagh">House</span>' : ""}</label>${hit ? `<small class="pkhit">has ${hit[1]}</small>` : `<small class="pkhit">${c.kind === "Shot" ? "Shot" : SP[c.sp]}</small>`}</div>`;
     })
     .join("")}</div>`;
          })
          .join("")
      : `<p class="empty-s">No drinks match “${esc(q)}”.</p>`;
    $$fam(list);
  }
  function $$fam(list) {
    dlg.querySelectorAll("[data-pfam]").forEach((cb) => {
      const cs = list.filter((c) => c.family === cb.dataset.pfam);
      const on = cs.filter((c) => !HIDDEN.has(c.id)).length;
      cb.indeterminate = on > 0 && on < cs.length;
    });
  }
  $("#pkList").addEventListener("change", (e) => {
    const t = e.target;
    const h = new Set(HIDDEN);
    if (t.dataset.pid) t.checked ? h.delete(t.dataset.pid) : h.add(t.dataset.pid);
    else if (t.dataset.pfam)
      shown()
        .filter((c) => c.family === t.dataset.pfam)
        .forEach((c) => (t.checked ? h.delete(c.id) : h.add(c.id)));
    else return;
    setHidden(h);
  });
  $("#pkAll").onclick = () => {
    const h = new Set(HIDDEN);
    shown().forEach((c) => h.delete(c.id));
    setHidden(h);
  };
  $("#pkNone").onclick = () => {
    const h = new Set(HIDDEN);
    shown().forEach((c) => h.add(c.id));
    setHidden(h);
  };
  $("#pkSearch").oninput = render;
  $("#pkType").onchange = render;
  btn.onclick = () => {
    const v = $("#pkType").value;
    $("#pkType").innerHTML = typeOpts();
    $("#pkType").value = v && [...$("#pkType").options].some((o) => o.value === v) ? v : "all";
    render();
    dlg.showModal();
    $("#pkSearch").focus();
  };
  $("#pkDone").onclick = $("#pkX").onclick = () => dlg.close();
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) dlg.close();
  });
  LIB.listeners.push(() => {
    label();
    if (dlg.open) render();
  });
  label();
})();
