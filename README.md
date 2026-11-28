# black-friday-deals

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/hamzadln/black-friday-deals/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/hamzadln/black-friday-deals/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

MARKDOWN is a Black Friday and Cyber Monday 2026 deal finder: a static sheet of real deals, every one of them found and priced by an agent on the day it says, with a signal that says whether the price is really a low or just a routine sale. It runs from its own files in a browser, on a desktop and on a phone, with no network request.

Every deal carries its product, the store selling it, a link to the product there, the sale price, the usual price the same page showed before the sale, the discount between them, the time the price was checked and the page it was read on. Search, the category, the store and the discount all filter the sheet as you type, the best cuts come first, and a row opens to the evidence: what the source said, where the price was read, and the condition the deal carries.

## Run it

```sh
git clone https://github.com/hamzadln/black-friday-deals && cd black-friday-deals && node serve.ts --port 8080
```

It needs Node.js 22.18 or later and nothing else: no dependencies, no build step, no network. The site is `app/`; open `http://localhost:8080` after the server starts.

---

<sub>Entered on [make.fun](https://make.fun/?ref=3fs48rp2&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
