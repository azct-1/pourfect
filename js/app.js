/**
 * app.js: the app shell. Switches between the three tabs, remembers the
 * last tab, and tucks the top bar away while scrolling down.
 */
/* ================= app shell ================= */
document.body.dataset.look = "neon";
(function () {
  const views = ["deck", "trainer", "setup"];
  let cur = "deck";
  try {
    cur = localStorage.getItem("bts-view") || "deck";
  } catch (e) {}
  const h = (location.hash || "").slice(1);
  if (views.includes(h)) cur = h;
  function show(v) {
    if (v === "setup" && !LIB.canEdit) v = "deck";
    cur = v;
    try {
      localStorage.setItem("bts-view", v);
    } catch (e) {}
    views.forEach((k) => {
      document.getElementById("v-" + k).hidden = k !== v;
      const t = document.querySelector(`.tab[data-view="${k}"]`);
      t.setAttribute("aria-selected", k === v);
    });
    if (v === "deck") window.DECK.show();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tab").forEach((t) => (t.onclick = () => show(t.dataset.view)));
  window.addEventListener("bts-mode", () => show(cur));
  show(cur);
  connectStore();
})();
/* hide the top bar while scrolling down */
(function () {
  const bar = document.querySelector(".appbar");
  let last = window.scrollY,
    acc = 0;
  window.addEventListener(
    "scroll",
    () => {
      const y = window.scrollY,
        d = y - last;
      last = y;
      if (y < 8) {
        bar.classList.remove("tuck");
        acc = 0;
        return;
      }
      acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
      if (acc > 12 && y > bar.offsetHeight) bar.classList.add("tuck");
      else if (acc < -12) bar.classList.remove("tuck");
    },
    { passive: true },
  );
  bar.addEventListener("focusin", () => bar.classList.remove("tuck"));
  /* phones: after each tap in the Drink Builder, line the build area up with the top of the screen */
  let quiet = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (Date.now() < quiet) bar.classList.add("tuck");
    },
    { passive: true },
  );
  const st = document.querySelector("#v-trainer #station");
  if (st)
    st.addEventListener("click", (e) => {
      if (!e.target.closest("button") || !matchMedia("(max-width:600px)").matches) return;
      const next = !!e.target.closest("#nextBtn,#again");
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const t = st.getBoundingClientRect().top;
          if (!next && Math.abs(t - 6) < 4) return;
          quiet = Date.now() + 700;
          bar.classList.add("tuck");
          st.style.scrollMarginTop = "6px";
          st.scrollIntoView({
            block: "start",
            behavior:
              next || matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth",
          });
        }),
      );
    });
})();

/* How-to note for first-time visitors (for example, recruiters opening the live demo).
 * It shows until someone clicks "Got it", then stays hidden on that browser.
 * If saved data can't be read or written (private mode), it simply shows each visit. */
(function () {
  const note = document.getElementById("howto");
  if (!note) return;
  let seen = false;
  try {
    seen = localStorage.getItem("pf-howto-seen") === "1";
  } catch (e) {}
  note.hidden = seen;
  document.getElementById("howtoX").onclick = () => {
    note.hidden = true;
    try {
      localStorage.setItem("pf-howto-seen", "1");
    } catch (e) {}
  };
})();
