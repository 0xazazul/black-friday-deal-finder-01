// Friday Verdict — the deal finder itself: hash routes, search and
// filters that work, sorting, and the "real deals only" toggle.
//
//   #/              the board: search + filters + sort
//   #/deal/<id>     one deal, with its verdict and evidence
//   #/how-we-check  how every price was checked
//
// window.__shotReady is false while a page renders and true once it is
// on screen, so a screenshot script knows when to capture.

import { CHECKED_AT, deals } from "./data.js";
import {
  dealPage,
  howPage,
  listPage,
  missingPage,
  percentOff,
  rows,
  saved,
} from "./views.js";

const app = document.getElementById("app");

const state = {
  q: "",
  category: "All",
  store: "All stores",
  minDiscount: "0",
  sort: "off",
  realOnly: false,
  shown: deals,
};

function applyFilters() {
  const q = state.q.trim().toLowerCase();
  let shown = deals.filter((d) => {
    if (state.realOnly && d.signal === "ROUTINE") return false;
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All stores" && d.store !== state.store) return false;
    if (percentOff(d) < Number(state.minDiscount)) return false;
    if (
      q !== "" &&
      !`${d.title} ${d.store} ${d.category} ${d.signal}`.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
  const by = {
    off: (a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a),
    saved: (a, b) => saved(b) - saved(a) || percentOff(b) - percentOff(a),
    price: (a, b) => a.price - b.price || percentOff(b) - percentOff(a),
    new: (a, b) =>
      (a.signal === "NEW LOW" ? 0 : a.signal === "STRONG" ? 1 : 2) -
        (b.signal === "NEW LOW" ? 0 : b.signal === "STRONG" ? 1 : 2) ||
      percentOff(b) - percentOff(a),
  };
  shown = [...shown].sort(by[state.sort] || by.off);
  state.shown = shown;
  return shown;
}

function renderList() {
  applyFilters();
  app.innerHTML = listPage(state);
  const count = document.getElementById("count");
  const updateCount = () => {
    count.textContent =
      state.shown.length === deals.length
        ? `Showing all ${deals.length} deals — checked ${new Date(CHECKED_AT).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}.`
        : `Showing ${state.shown.length} of ${deals.length} deals.`;
  };
  updateCount();

  const rerender = () => {
    applyFilters();
    const list = document.getElementById("deals");
    if (list) list.innerHTML = rows(state.shown);
    updateCount();
  };

  document.getElementById("q").addEventListener("input", (e) => {
    state.q = e.target.value;
    rerender();
  });
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.category = chip.dataset.category;
      document
        .querySelectorAll(".chip")
        .forEach((c) => c.classList.toggle("on", c === chip));
      rerender();
    });
  });
  document.getElementById("store").addEventListener("change", (e) => {
    state.store = e.target.value;
    rerender();
  });
  document.getElementById("mind").addEventListener("change", (e) => {
    state.minDiscount = e.target.value;
    rerender();
  });
  document.getElementById("sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    rerender();
  });
  document.getElementById("real").addEventListener("change", (e) => {
    state.realOnly = e.target.checked;
    rerender();
  });
}

function render() {
  window.__shotReady = false;
  const dealMatch = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (dealMatch) {
    const found = deals.find((d) => d.id === decodeURIComponent(dealMatch[1]));
    document.title = `${found ? found.title : "Not found"} | Friday Verdict`;
    app.innerHTML = found ? dealPage(found) : missingPage();
  } else if (location.hash === "#/how-we-check") {
    document.title = "How we check | Friday Verdict";
    app.innerHTML = howPage();
  } else {
    document.title = "Friday Verdict — real Black Friday deals, checked";
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
