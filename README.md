<a href="https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/header-dark.svg"><img src="images/header-light.svg" width="100%" alt="WhatsApp Sender Guard. Prevents duplicate messages when a request times out."></picture></a>

A small JavaScript module that sits in front of the WhatsApp Cloud API and prevents the same person from being messaged twice. The live page runs it next to a simple retry sender on the same unreliable network.

**[Live demo](https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/)** &nbsp; [![Tests](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/whatsapp-sender-guard/actions/workflows/tests.yml/badge.svg)](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/whatsapp-sender-guard/actions/workflows/tests.yml)

<a href="https://mohammed-ghanim-siddiqui.github.io/whatsapp-sender-guard/"><picture><source media="(prefers-color-scheme: dark)" srcset="images/demo-dark.gif"><img src="images/demo.gif" width="100%" alt="Two senders on the same network. With automatic retry several people receive the message twice, and with the guard no one does"></picture></a>

## Background

```js
try { await send(person); }
catch { await send(person); }   // "it failed, so try again"
```

This is a common pattern, but a timeout does not mean the message failed. In many cases it was delivered and only the response was lost, so the retry sends it a second time.

## How it works

```mermaid
flowchart LR
    A[Contact list] --> B{Allowed?}
    B -- no --> C[Excluded with a reason]
    B -- yes --> D[Mark as reserved]
    D --> E[Call the API]
    E -- accepted --> F[Sent]
    E -- refused --> G[Failed]
    E -- silence --> H[Manual review]
```

Each contact is marked as reserved **before** the API is called. If the process stops halfway, the next run skips that contact.

## Before a live run

- Campaigns run in dry-run mode by default and list who will be messaged and who is excluded.
- A live run requires the name of the person who approved it.
- Sending stops if the number's quality rating is not green.
- Contacts without consent, contacts who opted out and contacts messaged in the last week are excluded.

## After sending

- Delivery receipts can arrive late, twice or out of order, so a status is only allowed to move forward.
- Opt-out messages are recognised in English, Hindi and Hinglish. "Not now" is treated as a pause.

```js
const guard = createGuard({ api, settings: { dailyLimit: 100, quietDays: 7 } });

const plan = await guard.run({ audience, campaign: "spring", template: "opener" });
plan.skipped;    // [{ phone, why: "opted out" }, ...]

await guard.run({ audience, campaign: "spring", template: "opener", live: true, approvedBy: "Asha" });
guard.review();  // sends with no clear answer
```

## Running it

Requires Node 20 or later. There are no packages to install.

```bash
npm test        # 12 tests
npm run demo    # dry run, live run, and the same run again
```

One test runs the same campaign four times with 40% of requests timing out and confirms that nobody is messaged twice. Another shows that simple retrying does create duplicates on the same network.

## Related work

The WhatsApp system I run for Birkan uses n8n and the WhatsApp Cloud API with two business numbers. It has sent 4,400+ messages, with 2,300+ delivered. This repository is a smaller, separate version that uses a mock API.

## Limitations

`src/fake-api.js` stands in for the WhatsApp API. The ledger is kept in memory, so production use would need a database. The opt-out detection covers common phrases only.

## Other projects

I am the only engineer on the Birkan Engineering project, for a glass and solar manufacturer. The company's code is private, so I have rebuilt some of the main ideas as small public projects with sample data. They were developed with AI coding agents.

| Project | Description | Demo |
| --- | --- | --- |
| [Glass Cut Planner](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/glass-cut-planner) | Cutting plans for glass orders | [Open](https://mohammed-ghanim-siddiqui.github.io/glass-cut-planner/) |
| [Gate Ledger](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/gate-ledger) | Offline attendance tracking | [Open](https://mohammed-ghanim-siddiqui.github.io/gate-ledger/) |
| [Order Intake AI](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/order-intake-ai) | Order extraction with source checking | [Open](https://mohammed-ghanim-siddiqui.github.io/order-intake-ai/) |
| [Solar Gap Finder](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/solar-gap-finder) | Separates plant faults from missing readings | [Open](https://mohammed-ghanim-siddiqui.github.io/solar-gap-finder/) |
| [Resume Evidence Match](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/resume-evidence-match) | Resume matching with evidence | [Open](https://mohammed-ghanim-siddiqui.github.io/resume-evidence-match/) |
| [Lead Audit Desk](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/lead-audit-desk) | Follow-up audit for sales leads | [Open](https://mohammed-ghanim-siddiqui.github.io/lead-audit-desk/) |
| [Safe Publish](https://github.com/MOHAMMED-GHANIM-SIDDIQUI/safe-publish) | Website publishing with rollback | [Open](https://mohammed-ghanim-siddiqui.github.io/safe-publish/) |

[Mohammed Ghanim Siddiqui](https://github.com/MOHAMMED-GHANIM-SIDDIQUI) | [Portfolio](https://mohammed-ghanim-siddiqui.github.io/) | [MIT licence](LICENSE)
