export const PARTICIPANTS = [
  { name: "Mai salah", gender: "female" },
  { name: "Merna Mohamed", gender: "female" },
  { name: "menna", gender: "female" },
  { name: "Ahmed abo elsoud", gender: "male" },
  { name: "Mai elkashef", gender: "female" },
  { name: "Yomna", gender: "female" },
  { name: "sara", gender: "female" },
  { name: "Shaza", gender: "female" },
  { name: "Salma Shahin", gender: "female" },
  { name: "Mariam", gender: "female" },
  { name: "Mariam Mahmoud", gender: "female" },
  { name: "Jana tarek", gender: "female" },
  { name: "Marwa Kahlawy", gender: "female" },
  { name: "Malak Hossam", gender: "female" },
  { name: "Mohamed Ibrahem", gender: "male" },
  { name: "Habiba Esmail", gender: "female" },
  { name: "Anas ashraf", gender: "male" },
  { name: "ali nagy", gender: "male" },
  { name: "Habiba yasser", gender: "female" },
  { name: "Salma yasser", gender: "female" },
  { name: "Habeba galal", gender: "female" },
  { name: "mohamed osama", gender: "male" },
  { name: "Judy medhat", gender: "female" },
  { name: "salma sameh", gender: "female" },
  { name: "jana taher", gender: "female" },
];

export const ORGANIZER_NAME = "Salma";

function parseJsonEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be configured on the server.`);
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${name} must contain valid JSON.`);
  }
}

export function getParticipantPinHashes() {
  const hashes = parseJsonEnv("PARTICIPANT_PIN_HASHES_JSON");
  const names = new Set(PARTICIPANTS.map(({ name }) => name));
  if (!hashes || typeof hashes !== "object" || Array.isArray(hashes) || Object.keys(hashes).length !== PARTICIPANTS.length) {
    throw new Error("PARTICIPANT_PIN_HASHES_JSON must define all participants.");
  }
  for (const [name, hash] of Object.entries(hashes)) {
    if (!names.has(name) || typeof hash !== "string" || !/^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(hash)) {
      throw new Error("PARTICIPANT_PIN_HASHES_JSON contains an invalid entry.");
    }
  }
  return hashes;
}

export function getOrganizerPinHash() {
  const hash = process.env.ORGANIZER_PIN_HASH;
  if (typeof hash !== "string" || !/^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(hash)) {
    throw new Error("ORGANIZER_PIN_HASH must contain a salted scrypt hash.");
  }
  return hash;
}

export function getAssignments() {
  const mapping = parseJsonEnv("ASSIGNMENTS_JSON");
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping)) {
    throw new Error("ASSIGNMENTS_JSON must contain the fixed draw.");
  }
  return mapping;
}
