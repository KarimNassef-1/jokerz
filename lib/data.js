function parseJsonEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be configured on the server.`);
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${name} must contain valid JSON.`);
  }
}

export function getParticipants() {
  const participants = parseJsonEnv("PARTICIPANTS_JSON");
  if (!Array.isArray(participants) || participants.length !== 25) {
    throw new Error("PARTICIPANTS_JSON must define exactly 25 participants.");
  }
  const names = new Set();
  for (const participant of participants) {
    if (
      !participant ||
      typeof participant.name !== "string" ||
      !participant.name.trim() ||
      typeof participant.pin !== "string" ||
      !/^\d{4}$/.test(participant.pin) ||
      !["male", "female"].includes(participant.gender) ||
      names.has(participant.name)
    ) {
      throw new Error("PARTICIPANTS_JSON contains invalid or duplicate participant data.");
    }
    names.add(participant.name);
  }
  return participants;
}

export function getOrganizer() {
  const organizer = parseJsonEnv("ORGANIZER_JSON");
  if (
    !organizer ||
    typeof organizer.name !== "string" ||
    !organizer.name.trim() ||
    typeof organizer.pin !== "string" ||
    !/^\d{4}$/.test(organizer.pin)
  ) {
    throw new Error("ORGANIZER_JSON must define an organizer name and 4-digit PIN.");
  }
  return organizer;
}
