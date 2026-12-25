// npm run demo
import { createGuard } from "./guard.js";
import { createFakeApi } from "./fake-api.js";

const api = createFakeApi({ timeouts: 0.15, refusals: 0.15 });
const guard = createGuard({ api });
const audience = Array.from({ length: 30 }, (_, i) => ({ phone: `90000000${String(i).padStart(2, "0")}`, consent: i % 10 !== 9 }));
guard.incoming({ phone: audience[3].phone, text: "Stop messages" });

const job = { audience, campaign: "spring", template: "opener", limit: 30 };
const count = (rows, key) => Object.entries(Object.groupBy(rows, (r) => r[key])).map(([k, v]) => `${v.length} ${k}`).join(", ");

const dry = await guard.run(job);
console.log(`Dry run: ${dry.picked.length} would go out. Left out: ${count(dry.skipped, "why")}`);
const live = await guard.run({ ...job, live: true, approvedBy: "Demo" });
console.log(`Live run: ${count(live.results, "status")}`);
const again = await guard.run({ ...job, live: true, approvedBy: "Demo" });
console.log(`Same run again: ${again.results.length} sent`);
console.log(`For a person to check: ${guard.review().length} sends with no clear answer`);
