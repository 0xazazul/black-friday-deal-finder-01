// Friday Verdict — HTML for every page, built from the deal data.
// Every value is escaped before it goes into the page. Prices, discounts
// and savings are always computed from the deal's own price and was-price,
// so the numbers on screen always add up.

import { CATEGORIES, STORES, deals } from "./data.js";

export const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const usd = (n) =>
  `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => Math.round((d.was - d.price) * 100) / 100;

export const day = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }) + " UTC";

export const signalLabel = (signal) =>
  signal === "NEW LOW"
    ? "New low — lowest price ever"
    : signal === "STRONG"
      ? "Strong deal"
      : "Routine sale — weak cut";

export const signalClass = (signal) =>
  signal === "NEW LOW" ? "sig-new" : signal === "STRONG" ? "sig-strong" : "sig-routine";

// One deal card on the list. The monogram tile is drawn from the deal's
// own initials — no copied logos, no hotlinked images.
export function card(d) {
  const initials = d.title
    .replace(/^Apple |^Amazon |^LEGO /, "")
    .split(" ")
    .filter((w) => /[A-Za-z0-9]/.test(w[0]))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return `<li class="card">
  <a class="card-link" href="#/deal/${encodeURIComponent(d.id)}">
    <span class="tile" aria-hidden="true">${escape(initials)}</span>
    <span class="card-body">
      <span class="card-title">${escape(d.title)}</span>
      <span class="card-meta">${escape(d.store)} · ${escape(d.category)}</span>
      <span class="card-prices"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s>
        <em class="off">${percentOff(d)}% off</em></span>
      <span class="card-save">You save ${usd(saved(d))}</span>
    </span>
    <span class="badge ${signalClass(d.signal)}">${escape(d.signal)}</span>
  </a>
</li>`;
}

export function rows(list) {
  if (list.length === 0) {
    return `<li class="empty">No deal matches those filters.
      <a href="#/">Clear the filters</a> to see all 40 deals.</li>`;
  }
  return list.map(card).join("");
}

// The stats bar above the list: totals computed from the data.
export function statsBar() {
  const lows = deals.filter((d) => d.signal === "NEW LOW").length;
  const avg = Math.round(
    deals.reduce((sum, d) => sum + percentOff(d), 0) / deals.length,
  );
  const totalSaved = deals.reduce((sum, d) => sum + saved(d), 0);
  return `<section class="stats" aria-label="Board totals">
  <div><strong>${deals.length}</strong><span>verified deals</span></div>
  <div><strong>${lows}</strong><span>new lows</span></div>
  <div><strong>${avg}%</strong><span>average discount</span></div>
  <div><strong>${usd(totalSaved)}</strong><span>total savings</span></div>
  <div><strong>3</strong><span>stores checked</span></div>
</section>`;
}

// The list page: search, category chips, store + discount selects,
// sort, and the "real deals only" toggle that hides ROUTINE sales.
export function listPage(state) {
  const chips = ["All", ...CATEGORIES]
    .map(
      (c) =>
        `<button type="button" class="chip${state.category === c ? " on" : ""}" data-category="${escape(c)}">${escape(c)}</button>`,
    )
    .join("");
  const storeOptions = ["All stores", ...STORES]
    .map(
      (s) =>
        `<option value="${escape(s)}"${state.store === s ? " selected" : ""}>${escape(s)}</option>`,
    )
    .join("");
  const discountOptions = [
    ["0", "Any discount"],
    ["20", "20% off or more"],
    ["30", "30% off or more"],
    ["40", "40% off or more"],
    ["50", "50% off or more"],
  ]
    .map(
      ([v, label]) =>
        `<option value="${v}"${state.minDiscount === v ? " selected" : ""}>${label}</option>`,
    )
    .join("");
  const sortOptions = [
    ["off", "Biggest % off first"],
    ["saved", "Biggest $ saved first"],
    ["price", "Lowest price first"],
    ["new", "New lows first"],
  ]
    .map(
      ([v, label]) =>
        `<option value="${v}"${state.sort === v ? " selected" : ""}>${label}</option>`,
    )
    .join("");
  return `<h1>Black Friday, <span>verdict first.</span></h1>
<p class="lede">40 real deals, each checked live on 27 Nov 2026 at its store
or in a deals source that names the store. Every deal carries its verdict:
a new low, a strong price, or a routine sale we call out as weak.</p>
${statsBar()}
<section class="controls" aria-label="Search and filters">
  <label class="search">Search deals
    <input id="q" type="search" placeholder="Try “dyson”, “airpods”, “lego”…"
      value="${escape(state.q)}" autocomplete="off"></label>
  <div class="chips" role="group" aria-label="Category">${chips}</div>
  <div class="selects">
    <label>Store <select id="store">${storeOptions}</select></label>
    <label>Discount <select id="mind">${discountOptions}</select></label>
    <label>Sort by <select id="sort">${sortOptions}</select></label>
    <label class="toggle"><input id="real" type="checkbox"${state.realOnly ? " checked" : ""}>
      Real deals only <small>(hides routine sales)</small></label>
  </div>
</section>
<p class="count" id="count"></p>
<ul class="deals" id="deals">${rows(state.shown)}</ul>
<p class="fine">Prices checked 27 Nov 2026 ~07:00 UTC. Prices move — the store
link is the price that counts. <a href="#/how-we-check">How we check</a>.</p>`;
}

// One deal's page: the verdict box, the evidence, the check time and
// source, the store link, and the same product at another store, if any.
export function dealPage(d) {
  const same = deals.filter((o) => o.title === d.title && o.id !== d.id);
  const compare = same.length
    ? `<section class="compare"><h2>Same product, other store</h2>
      <ul>${same
        .map(
          (o) =>
            `<li><a href="#/deal/${encodeURIComponent(o.id)}">${escape(o.store)} — ${usd(o.price)}</a>
              <span>${o.price < d.price ? "cheaper than here" : o.price > d.price ? "more than here" : "same price"}</span></li>`,
        )
        .join("")}</ul>
      <p>We show both so you can compare instead of trusting one price.</p></section>`
    : "";
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <p class="detail-meta">${escape(d.store)} · ${escape(d.category)}</p>
  <h1>${escape(d.title)}</h1>
  <p class="detail-prices"><strong>${usd(d.price)}</strong> <s>usually ${usd(d.was)}</s>
    <em class="off">${percentOff(d)}% off</em> <span>— you save ${usd(saved(d))}</span></p>
  <section class="verdict ${signalClass(d.signal)}" aria-label="Verdict">
    <h2>Verdict: ${escape(d.signal)}</h2>
    <p>${escape(signalLabel(d.signal))}. ${escape(d.evidence)}.</p>
  </section>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="cta" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)} &rarr;</a></p>
  <p class="fine">The link goes to the product at the store. If the store's
  price has moved since we checked, the store's price is the real one.</p>
  ${compare}
</article>`;
}

export function missingPage() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all 40 deals</a>.</p>`;
}

// The methodology page: what counts as a deal, the benchmarks, and
// what we left out — and why.
export function howPage() {
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="how">
<h1>How we check</h1>
<p>Every deal on this board was found and checked by the agent on
27 Nov 2026, read live between 06:43 and 07:10 UTC, at the store or in a
deals source that names the store. Nothing is listed unless a store page
or a source showed the product, the store and the price when we checked.</p>
<h2>The verdict</h2>
<ul>
<li><strong>NEW LOW</strong> — a source calls it the lowest price ever for that product.</li>
<li><strong>STRONG</strong> — a real cut of 20% or more on a current model, against a credible usual price.</li>
<li><strong>ROUTINE</strong> — a small cut, or a better alternative exists. We keep these on the board
and say so, because a finder that only shows wins is not honest.</li>
</ul>
<h2>The benchmarks</h2>
<p>Adobe's 2026 forecast sets the bar: electronics peak near 30% off on
Cyber Monday, TVs near 23% on Black Friday, computers near 23%. A deal
beats the bar or it does not — the verdict says which.</p>
<h2>What we left out, and why</h2>
<ul>
<li><strong>Apple's own Nov 27–30 event</strong> is a gift card (up to $300), not a price cut.
Cash discounts at Amazon and Best Buy usually beat it, so it is not listed as a deal.</li>
<li><strong>No PS5 or Xbox console cut</strong> was announced. Only the Switch 2 bundle is
discounted, so no console deal is invented.</li>
<li><strong>Costco items</strong> (Hisense 100-inch QD7, TCL QM6K Pro, Sony BRAVIA 6) were
excluded: the source page showed no usual price, and every deal here needs one.</li>
<li><strong>JBL PartyBox Stage 320</strong> was excluded: its own source says the Nov 20 price
could not be re-confirmed.</li>
<li><strong>Best Buy “was” prices</strong> are the sale price plus the stated saving, and are
flagged as such in each deal's source line.</li>
</ul>
<h2>When a price disagrees</h2>
<p>Two sources disagreed on the Apple Watch Series 12 ($329 from 9to5Toys
Nov 15 plus neeshu, against $299 in one BeeBulletin table) — we took $329,
two sources against one. The AirTag 2 is listed as the 1-pack at $23: the
4-pack's price rose from $70 to $80, so the 1-pack is the clean deal.</p>
<p class="fine">All prices checked 27 Nov 2026 ~07:00 UTC. Prices move daily;
re-check at the store before you buy.</p>
</article>`;
}
