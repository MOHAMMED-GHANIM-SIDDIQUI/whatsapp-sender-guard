<a href="https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/header-dark.svg"><img src="images/header-light.svg" width="100%" alt="WhatsApp sender guard: never message anyone twice"></picture></a>

A guard that sits in front of the WhatsApp Cloud API. The live page runs two senders on the same bad network, so you can watch one of them message people twice.

**[Open the live page](https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/)** &nbsp; [![Tests](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/whatsapp-sender-guard/actions/workflows/tests.yml/badge.svg)](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/whatsapp-sender-guard/actions/workflows/tests.yml)

<a href="https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/demo-dark.gif"><img src="images/demo.gif" width="100%" alt="Two senders on the same network: one messages 19 people twice, the guarded one messages nobody twice"></picture></a>

## The mistake almost everyone makes

```js
try { await send(person); }
catch { await send(person); }   // "it failed, so try again"
```

A timeout is not a failure. It means you do not know. Often the message arrived and only the answer got lost, so this code sends it twice, and its own log looks perfect.

## What the guard does instead

```mermaid
flowchart LR
    A[Contact list] --> B{Allowed?}
    B -- no --> C[Left out, with the reason]
    B -- yes --> D[Write 'reserved']
    D --> E[Call the API]
    E -- accepted --> F[Sent]
    E -- refused --> G[Failed]
    E -- silence --> H[A person checks]
```

"Reserved" is written **before** the API is called. Whatever goes wrong next, the following run skips that person.

## Before a live run

- A dry run is the default. It shows who gets the message and why the others do not.
- A live run needs the name of the person who approved it.
- It stops if the number's quality rating is not green.
- People without consent, people who opted out and people messaged this week are left out.

## After sending

- Receipts can arrive late, twice or out of order. A status only moves forward.
- "Stop" is final, in English, Hindi and Hinglish. "Not now" is a pause. "One stop shop?" is neither.

```js
const guard = createGuard({ api, settings: { dailyLimit: 100, quietDays: 7 } });

const plan = await guard.run({ audience, campaign: "spring", template: "opener" });
plan.skipped;    // [{ phone, why: "opted out" }, ...]

await guard.run({ audience, campaign: "spring", template: "opener", live: true, approvedBy: "Asha" });
guard.review();  // sends with no clear answer
```

## Run it

You need Node 20 or later. There is nothing to install.

```bash
npm test        # 12 tests
npm run demo    # dry run, live run, and the same run again
```

One test runs the same campaign four times with 40% timeouts. Nobody is ever messaged twice. Another proves that plain retrying does double up on the same network.

## Where it came from

The system I run for a manufacturer uses n8n and the WhatsApp Cloud API across two business numbers. It has sent 4,200+ messages with 2,200+ delivered. This is a fresh, smaller version with a stand-in API.

## Limits

`src/fake-api.js` plays the part of WhatsApp. The ledger lives in memory, so a real one needs a database. The opt-out words cover common phrases, not every way of saying no.

## More from this series

I am the only engineer on a glass and solar manufacturer's AI and automation work. Their code is private, so I rebuilt the ideas that mattered most as small public projects, with AI coding agents and made-up data.

| Project | What it shows | Live |
| --- | --- | --- |
| [Glass cut planner](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/glass-cut-planner) | Cut an order with less waste | [Open](https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/) |
| [Gate ledger](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/gate-ledger) | Attendance on a broken network | [Open](https://mohammed-ghanim-siddiqui.github.io/gate-ledger/) |
| [Order intake AI](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/order-intake-ai) | Every value traced to its source | [Open](https://mohammed-ghanim-siddiqui.github.io/order-intake-ai/) |
| [Solar gap finder](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/solar-gap-finder) | A missing reading is not zero | [Open](https://mohammed-ghanim-siddiqui.github.io/solar-gap-finder/) |
| [Resume evidence match](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/resume-evidence-match) | Every score shows its proof | [Open](https://mohammed-ghanim-siddiqui.github.io/resume-evidence-match/) |
| [Lead audit desk](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/lead-audit-desk) | 60,000 leads, checked in seconds | [Open](https://mohammed-ghanim-siddiqui.github.io/lead-audit-desk/) |
| [Safe publish](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/safe-publish) | No half-finished releases | [Open](https://mohammed-ghanim-siddiqui.github.io/safe-publish/) |

[Mohammed Ghanim Siddiqui](https://github.com/MOHAMMED-GHANIM-SIDDIQUI), forward deployed AI engineer. [MIT licence](LICENSE).
