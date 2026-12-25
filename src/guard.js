// A guard that sits between a contact list and the WhatsApp Cloud API.
//
// The expensive mistake in bulk messaging is sending twice. A timeout does not
// tell you whether the message left, so "retry on error" is the wrong default.
// Here every person is reserved in the ledger before the API is called, and an
// unclear answer is parked for a human instead of being sent again.

export const STATUS = {
  RESERVED: "reserved", // written before the API call
  SENT: "sent", // the API accepted it
  DELIVERED: "delivered",
  READ: "read",
  FAILED: "failed", // the API clearly refused it
  UNKNOWN: "unknown", // no clear answer: a person decides, never the code
};

const RANK = { reserved: 0, unknown: 0, sent: 1, delivered: 2, read: 3 };
const DAY = 24 * 60 * 60 * 1000;

const OPT_OUT = [/^\s*stop\b/i, /\bunsubscribe\b/i, /\bopt[\s-]?out\b/i, /do not (message|contact)/i, /\bband karo\b/i, /मैसेज मत/];
const NOT_NOW = [/^\s*not now\b/i, /^\s*later\b/i, /\bbaad mein\b/i];

export function createGuard({ api, now = () => Date.now(), settings = {} }) {
  const rules = { dailyLimit: 100, quietDays: 7, allowedQuality: ["GREEN"], ...settings };
  const ledger = []; // one row per person per campaign, plus every status change
  const optedOut = new Set();

  const rowFor = (campaign, phone) => ledger.find((r) => r.campaign === campaign && r.phone === phone);
  const move = (row, status, note) => {
    row.status = status;
    row.history.push({ status, at: now(), ...(note && { note }) });
  };

  /** Decides who may be messaged, and says why everyone else was left out. */
  function select(audience, campaign, limit) {
    const picked = [];
    const skipped = [];
    const seen = new Set();
    const sentToday = ledger.filter((r) => r.reservedAt > now() - DAY).length;
    const room = Math.min(limit, rules.dailyLimit - sentToday);

    for (const person of audience) {
      const phone = normalise(person.phone);
      const last = Math.max(0, ...ledger.filter((r) => r.phone === phone).map((r) => r.reservedAt));
      let why = null;
      if (!phone) why = "bad number";
      else if (seen.has(phone)) why = "listed twice";
      else if (optedOut.has(phone)) why = "opted out";
      else if (!person.consent) why = "no consent on record";
      else if (rowFor(campaign, phone)) why = "already in this campaign";
      else if (last > now() - rules.quietDays * DAY) why = "messaged recently";
      else if (picked.length >= room) why = "over the limit";
      if (phone) seen.add(phone);
      if (why) skipped.push({ ...person, why });
      else picked.push({ ...person, phone });
    }
    return { picked, skipped };
  }

  /**
   * A dry run is the default. A live run needs the name of the person who approved
   * it, and stops if the number's quality rating has dropped.
   */
  async function run({ audience, campaign, template, limit = 25, live = false, approvedBy, onPerson = () => {} }) {
    const { picked, skipped } = select(audience, campaign, limit);
    if (!live) return { live: false, picked, skipped, results: [] };

    if (!approvedBy) throw new Error("A live run needs the name of the person who approved it.");
    const { quality } = await api.health();
    if (!rules.allowedQuality.includes(quality)) throw new Error(`Number quality is ${quality}. Sending is paused.`);

    const results = [];
    for (const person of picked) {
      const row = { campaign, phone: person.phone, status: null, messageId: null, reservedAt: now(), approvedBy, history: [] };
      move(row, STATUS.RESERVED);
      ledger.push(row); // written first, so a crash after this line cannot cause a second send
      try {
        const { messageId } = await api.send({ to: person.phone, template });
        row.messageId = messageId;
        move(row, STATUS.SENT);
      } catch (error) {
        // A refusal is a clear "no". Anything else means we do not know.
        move(row, error.refused ? STATUS.FAILED : STATUS.UNKNOWN, error.message);
      }
      results.push(row);
      onPerson(row);
    }
    return { live: true, picked, skipped, results };
  }

  /** Receipts can arrive late, twice or out of order. Status only ever moves forward. */
  function receipt({ messageId, status, error }) {
    const row = ledger.find((r) => r.messageId === messageId);
    if (!row) return false;
    if (status === STATUS.FAILED) {
      if (RANK[row.status] >= RANK.delivered) return false;
      move(row, STATUS.FAILED, error);
      return true;
    }
    if (!(status in RANK) || (RANK[row.status] ?? 99) >= RANK[status]) return false;
    move(row, status);
    return true;
  }

  /** Reads an incoming message. "Not now" is a pause, "stop" is final. */
  function incoming({ phone, text }) {
    const from = normalise(phone);
    if (OPT_OUT.some((p) => p.test(text))) {
      optedOut.add(from);
      return { action: "opted_out", reply: "Done. You will not get any more messages from us." };
    }
    if (NOT_NOW.some((p) => p.test(text))) return { action: "not_now", reply: "No problem. Message us whenever it suits you." };
    return { action: "call_first", reply: "Thank you. Someone from the team will call you." };
  }

  const review = () => ledger.filter((r) => r.status === STATUS.UNKNOWN);
  return { run, receipt, incoming, review, ledger: () => ledger.map((r) => ({ ...r, history: [...r.history] })) };
}

/** Indian mobile numbers in any common format become 91XXXXXXXXXX. Anything else is refused. */
export function normalise(phone) {
  const digits = String(phone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return null;
}
