import { PARTICIPANTS } from "./data.js";

export function buildRevealStatus(reveals) {
  const recipientsByGiver = new Map();
  const giversByRecipient = new Map();

  for (const { giver, recipient } of reveals) {
    recipientsByGiver.set(giver, recipient);
    const givers = giversByRecipient.get(recipient) || [];
    givers.push(giver);
    giversByRecipient.set(recipient, givers);
  }

  return PARTICIPANTS.map(({ name }) => ({
    name,
    drew: recipientsByGiver.get(name) || null,
    drawnBy: giversByRecipient.get(name) || [],
  }));
}
