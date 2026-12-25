import test from "node:test";
import assert from "node:assert/strict";
import { createGuard, normalise, STATUS } from "./guard.js";
import { createFakeApi } from "./fake-api.js";
import { createRetrySender } from "./retry-sender.js";

const DAY = 24 * 60 * 60 * 1000;
const people = (n, extra = {}) =>
  Array.from({ length: n }, (_, i) => ({ name: `Person ${i + 1}`, phone: `90000${String(i).padStart(5, "0")}`, consent: true, ...extra }));
const live = { campaign: "c1", template: "opener", live: true, approvedBy: "Ghanim" };

test("a run is a dry run unless someone asks for a live one", async () => {
  const api = createFakeApi();
  const guard = createGuard({ api });
  const out = await guard.run({ audience: people(5), campaign: "c1", template: "opener" });
  assert.equal(out.picked.length, 5);
  assert.equal(api.delivered.length, 0);
  assert.equal(guard.ledger().length, 0);
});

test("a live run needs the approver's name", async () => {
  const guard = createGuard({ api: createFakeApi() });
  await assert.rejects(guard.run({ ...live, audience: people(1), approvedBy: undefined }), /approved/);
});

test("sending stops when the number's quality drops", async () => {
  const api = createFakeApi({ quality: "RED" });
  const guard = createGuard({ api });
  await assert.rejects(guard.run({ ...live, audience: people(3) }), /paused/);
  assert.equal(api.delivered.length, 0);
});

test("running the same campaign again never messages anyone twice, even after timeouts", async () => {
  const api = createFakeApi({ timeouts: 0.4, refusals: 0.1 });
  const guard = createGuard({ api, settings: { dailyLimit: 500 } });
  for (let i = 0; i < 4; i++) await guard.run({ ...live, audience: people(60), limit: 60 });
  assert.equal(new Set(api.delivered).size, api.delivered.length);
  assert.ok(guard.review().length > 0, "unclear sends are parked for a person");
  assert.ok(guard.review().every((r) => r.status === STATUS.UNKNOWN));
});

test("a crash straight after the reservation cannot cause a second send", async () => {
  let calls = 0;
  const api = { health: async () => ({ quality: "GREEN" }), send: async () => { calls++; throw new Error("process died"); } };
  const guard = createGuard({ api });
  await guard.run({ ...live, audience: people(1) });
  await guard.run({ ...live, audience: people(1) });
  assert.equal(calls, 1);
});

test("everyone who is left out gets a reason", async () => {
  const guard = createGuard({ api: createFakeApi() });
  guard.incoming({ phone: "9000000001", text: "STOP" });
  const audience = [...people(2), { phone: "9000000000", consent: true }, { phone: "12", consent: true }, { phone: "9111111111", consent: false }];
  const { picked, skipped } = await guard.run({ audience, campaign: "c1" });
  assert.equal(picked.length, 1);
  assert.deepEqual(skipped.map((s) => s.why), ["opted out", "listed twice", "bad number", "no consent on record"]);
});

test("the daily limit covers all campaigns together", async () => {
  const guard = createGuard({ api: createFakeApi(), settings: { dailyLimit: 10 } });
  await guard.run({ ...live, audience: people(8), limit: 8 });
  const next = await guard.run({ ...live, campaign: "c2", audience: people(20).slice(8), limit: 12 });
  assert.equal(next.picked.length, 2);
});

test("people messaged this week are left alone, then become available", async () => {
  let clock = 100 * DAY;
  const guard = createGuard({ api: createFakeApi(), now: () => clock });
  await guard.run({ ...live, audience: people(1) });
  assert.equal((await guard.run({ audience: people(1), campaign: "c2" })).skipped[0].why, "messaged recently");
  clock += 8 * DAY;
  assert.equal((await guard.run({ audience: people(1), campaign: "c2" })).picked.length, 1);
});

test("late and repeated receipts never move a status backwards", async () => {
  const guard = createGuard({ api: createFakeApi() });
  const { results } = await guard.run({ ...live, audience: people(1) });
  const { messageId } = results[0];
  assert.equal(guard.receipt({ messageId, status: "read" }), true);
  assert.equal(guard.receipt({ messageId, status: "delivered" }), false);
  assert.equal(guard.receipt({ messageId, status: "failed" }), false);
  assert.equal(guard.ledger()[0].status, "read");
});

test("stop is final, not now is not", () => {
  const guard = createGuard({ api: createFakeApi() });
  assert.equal(guard.incoming({ phone: "9000000001", text: "Stop messages" }).action, "opted_out");
  assert.equal(guard.incoming({ phone: "9000000002", text: "Not now" }).action, "not_now");
  assert.equal(guard.incoming({ phone: "9000000003", text: "Please send your price list" }).action, "call_first");
  assert.equal(guard.incoming({ phone: "9000000004", text: "One stop shop?" }).action, "call_first");
});

test("numbers are cleaned the same way everywhere", () => {
  assert.equal(normalise("+91 90000 00001"), "919000000001");
  assert.equal(normalise("090000-00001"), "919000000001");
  assert.equal(normalise("12345"), null);
});

test("on the same bad network, retry-on-error doubles messages and the guard does not", async () => {
  const audience = people(200);
  const badApi = createFakeApi({ timeouts: 0.3 });
  const usual = createRetrySender({ api: badApi });
  await usual.run({ audience, template: "opener" });
  const doubled = [...badApi.timesReceived().values()].filter((n) => n > 1).length;
  assert.ok(doubled > 10, `expected doubles, got ${doubled}`);

  const api = createFakeApi({ timeouts: 0.3 });
  const guard = createGuard({ api, settings: { dailyLimit: 500 } });
  await guard.run({ ...live, audience, limit: 200 });
  await guard.run({ ...live, audience, limit: 200 });
  assert.equal([...api.timesReceived().values()].filter((n) => n > 1).length, 0);
});
