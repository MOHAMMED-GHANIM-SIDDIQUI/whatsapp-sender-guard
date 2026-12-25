// The way most bulk senders start out: if a send fails, try again. It looks
// careful, and it is what causes the double messages. Kept here for comparison.

export function createRetrySender({ api, tries = 3 }) {
  const done = new Set();

  async function run({ audience, template, onPerson = () => {} }) {
    for (const person of audience) {
      if (done.has(person.phone)) continue;
      for (let i = 0; i < tries; i++) {
        try {
          await api.send({ to: person.phone, template });
          done.add(person.phone);
          break;
        } catch {
          // "It failed, so send it again." But a timeout is not a failure.
        }
      }
      onPerson(person);
    }
  }

  return { run };
}
