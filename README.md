# Friday Verdict

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/0xazazul/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/0xazazul/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Friday Verdict — a real Black Friday deal finder. 40 deals, each checked live on 27 Nov 2026 at its store or in a deals source that names the store, with an honest verdict on each: a new low, a strong deal, or a routine sale called out as weak. Search, filters by category, store and discount, sorting, and a same-product-across-stores comparison.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. The site is plain static files under `app/` — no build step, no network requests at run time. Deal links go out to the stores.

## How we check

Every deal names its store, sale price, usual price, discount, store link, check time and the source the price was read in. The method, the benchmarks and what was left out (and why) are on the site at `#/how-we-check`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=azazul&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
