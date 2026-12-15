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

export function getParticipantPins() {
  const pins = parseJsonEnv("PARTICIPANT_PINS_JSON");
  const names = new Set(PARTICIPANTS.map(({ name }) => name));
  if (!pins || typeof pins !== "object" || Array.isArray(pins) || Object.keys(pins).length !== PARTICIPANTS.length) {
    throw new Error("PARTICIPANT_PINS_JSON must define a PIN for each of the 25 participants.");
  }
  for (const [name, pin] of Object.entries(pins)) {
    if (!names.has(name) || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
      throw new Error("PARTICIPANT_PINS_JSON contains an invalid participant or PIN.");
    }
  }
  return pins;
}

export function getOrganizerPin() {
  const pin = process.env.ORGANIZER_PIN;
  if (typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
    throw new Error("ORGANIZER_PIN must be configured as a 4-digit PIN.");
  }
  return pin;
}
