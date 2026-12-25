import { createGuard, normalise } from "../src/guard.js";
import { createFakeApi } from "../src/fake-api.js";
import { createRetrySender } from "../src/retry-sender.js";

const $ = (id) => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const wait = (ms) => (still ? null : new Promise((r) => setTimeout(r, ms)));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ---------- the race ---------- */
const AUDIENCE = Array.from({ length: 120 }, (_, i) => ({ phone: `9000000${String(i).padStart(3, "0")}`, consent: true }));
let race;
function setUp() {
  const rates = { timeouts: +$("timeouts").value / 100, refusals: 0.04 };
  const seed = Math.floor(Math.random() * 1e6) + 7;
  const apis = { usual: createFakeApi({ ...rates, seed }), guarded: createFakeApi({ ...rates, seed }) };
  race = { apis, usual: createRetrySender({ api: apis.usual }), guard: createGuard({ api: apis.guarded, settings: { dailyLimit: 1000 } }), runs: 0 };
  for (const lane of ["usual", "guarded"]) $(lane).replaceChildren(...AUDIENCE.map(() => document.createElement("i")));
  score();
}
function paint(lane, i) {
  const box = $(lane).children[i];
  const phone = AUDIENCE[i].phone;
  const key = lane === "usual" ? phone : normalise(phone);
  const times = race.apis[lane].timesReceived().get(key) ?? 0;
  const row = lane === "guarded" ? race.guard.ledger().find((r) => r.phone === key) : null;
  // The guarded sender does not know if an unclear send arrived, so it says so.
  const kind = row?.status === "unknown" ? "ask" : times > 1 ? "twice" : times === 1 ? "once" : "none";
  if (box.className !== kind || box.textContent !== (times > 1 ? String(times) : "")) {
    box.className = kind;
    box.textContent = times > 1 ? times : "";
  }
}
function score() {
  const doubles = (lane) => [...race.apis[lane].timesReceived().values()].filter((n) => n > 1).length;
  const extra = [...race.apis.usual.timesReceived().values()].reduce((n, t) => n + Math.max(0, t - 1), 0);
  const started = race.runs > 0;
  $("s-usual").innerHTML = started ? `<span class="big">${plural(doubles("usual"), "person", "people")} got it twice</span>${plural(extra, "extra message", "extra messages")} sent. Its own log says all is well.` : `<span class="big">Ready</span>If a send fails, it tries up to three times.`;
  const unclear = race.guard.review().length;
  $("s-guard").innerHTML = started ? `<span class="big">${plural(doubles("guarded"), "person", "people")} got it twice</span>${plural(unclear, "send", "sends")} had no clear answer. ${unclear === 1 ? "It waits" : "They wait"} for a person to check.` : `<span class="big">Ready</span>If a send is unclear, it stops and asks a person.`;
}
async function run() {
  $("send").disabled = $("again").disabled = $("timeouts").disabled = true;
  race.runs += 1;
  let shown = { usual: 0, guarded: 0 };
  const step = 26;
  const lanes = [
    (async () => {
      for (let i = 0; i < AUDIENCE.length; i++) { await race.usual.run({ audience: [AUDIENCE[i]], template: "opener" }); paint("usual", i); if (i % 6 === 0) score(); await wait(step); }
    })(),
    (async () => {
      for (let i = 0; i < AUDIENCE.length; i++) { await race.guard.run({ audience: [AUDIENCE[i]], campaign: "spring", template: "opener", live: true, approvedBy: "Demo" }); paint("guarded", i); await wait(step); }
    })(),
  ];
  await Promise.all(lanes);
  score();
  $("send").disabled = $("again").disabled = $("timeouts").disabled = false;
  $("send").textContent = "Start over and send";
}
$("send").onclick = () => { setUp(); run(); };
$("again").onclick = run;
$("timeouts").oninput = () => { $("tv").textContent = $("timeouts").value; };
setUp();
if (!still) new IntersectionObserver((seen, o) => { if (seen[0].isIntersecting) { o.disconnect(); setTimeout(() => race.runs || run(), 700); } }, { threshold: 0.3 }).observe($("race"));

/* ---------- replies ---------- */
const inbox = createGuard({ api: createFakeApi() });
const NOTES = { opted_out: "Blocked for every later campaign", not_now: "Paused, not blocked", call_first: "Moved to the top of the call list" };
const say = (who, text) => {
  const p = document.createElement("p");
  p.className = who;
  p.textContent = text;
  $("thread").append(p);
  $("thread").scrollTop = $("thread").scrollHeight;
};
async function reply(text) {
  if (!text.trim()) return;
  say("them", text);
  const { action, reply: answer } = inbox.incoming({ phone: "9000000001", text });
  await wait(420);
  say("us", answer);
  say("note", NOTES[action]);
}
say("us", "Hello! Planning rooftop solar for your site this year?");
for (const text of ["Stop messages", "Not now", "Please send the price list", "band karo", "One stop shop?"]) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.onclick = () => reply(text);
  $("chips").append(button);
}
$("reply").onsubmit = (e) => { e.preventDefault(); reply($("text").value); $("text").value = ""; };

/* ---------- the dry run ---------- */
const LIST = [
  { name: "Asha", phone: "+91 90000 10001", consent: true }, { name: "Imran", phone: "090000-10002", consent: true },
  { name: "Joseph", phone: "9000010003", consent: false }, { name: "Asha (again)", phone: "90000 10001", consent: true },
  { name: "Meena", phone: "9000010004", consent: true }, { name: "Ravi", phone: "12345", consent: true },
  { name: "Sunil", phone: "9000010005", consent: true }, { name: "Kavita", phone: "9000010006", consent: true },
];
const listApi = createFakeApi();
const listGuard = createGuard({ api: listApi });
listGuard.incoming({ phone: "9000010004", text: "STOP" });
await listGuard.run({ audience: [LIST[6]], campaign: "last week", template: "hello", live: true, approvedBy: "Demo" });
async function showList(live) {
  listApi.setQuality(document.querySelector("input[name=q]:checked").value);
  const job = { audience: LIST, campaign: "new range", template: "opener" };
  const plan = await listGuard.run(job);
  const text = (p) => plan.skipped.find((s) => s.name === p.name)?.why;
  $("list").innerHTML = LIST.map((p) => { const why = text(p); return `<tr class="${why ? "skip" : ""}"><td>${p.name}</td><td>${p.phone}</td><td>${why ? `Left out: ${why}` : "Will get the message"}</td></tr>`; }).join("");
  if (!live) return;
  try {
    const out = await listGuard.run({ ...job, live: true, approvedBy: $("who").value.trim() });
    $("livemsg").textContent = out.results.length ? `Sent to ${plural(out.results.length, "person", "people")}, approved by ${out.results[0].approvedBy}. Try going live again.` : "Nobody is left. Everyone on the list is already handled.";
    if (out.results.length) for (const row of $("list").rows) if (!row.className) row.cells[2].textContent = "Sent";
  } catch (error) {
    $("livemsg").textContent = error.message;
  }
}
$("live").onclick = () => showList(true);
document.querySelectorAll("input[name=q]").forEach((r) => (r.onchange = () => { $("livemsg").textContent = ""; showList(false); }));
showList(false);
