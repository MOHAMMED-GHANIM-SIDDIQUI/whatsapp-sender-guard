// Stands in for the WhatsApp Cloud API so the guard can be run and tested offline.
// `timeouts` is the share of sends that get no clear answer, `refusals` the share
// that are clearly turned down. Some timeouts still deliver, as they do in real life.

export function createFakeApi({ quality = "GREEN", timeouts = 0, refusals = 0, seed = 5 } = {}) {
  let s = seed;
  const random = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const delivered = [];
  let n = 0;
  return {
    delivered,
    /** How many times each person really received the message. */
    timesReceived: () => delivered.reduce((m, to) => m.set(to, (m.get(to) ?? 0) + 1), new Map()),
    setRates: (rates) => ({ timeouts, refusals } = { timeouts, refusals, ...rates }),
    setQuality: (value) => (quality = value),
    health: async () => ({ quality }),
    send: async ({ to }) => {
      const luck = random();
      if (luck < refusals) throw Object.assign(new Error("131049: held back by the platform"), { refused: true });
      if (luck < refusals + timeouts) {
        if (random() < 0.5) delivered.push(to);
        throw new Error("No answer after 30 seconds");
      }
      delivered.push(to);
      return { messageId: `demo.${++n}` };
    },
  };
}
