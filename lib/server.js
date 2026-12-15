import crypto from "node:crypto";
import { sql } from "@vercel/postgres";
import { getOrganizerPin, getParticipantPins, ORGANIZER_NAME, PARTICIPANTS } from "./data";

export function hasDatabase() {
  return Boolean(
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NO_SSL ||
    process.env.POSTGRES_URL_NON_POOLING
  );
}

export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pin, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPin(pin, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const actual = crypto.scryptSync(pin, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production.");
  }
  return "local-development-only-jokerz-secret";
}

export function signSession(payload) {
  const secret = getSessionSecret();
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifySession(token) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  let secret;
  try {
    secret = getSessionSecret();
  } catch {
    return null;
  }
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (payload.exp && payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getSession(req) {
  const raw = req.headers.cookie || "";
  const pair = raw.split(";").map((item) => item.trim()).find((item) => item.startsWith("jokerz_session="));
  return pair ? verifySession(decodeURIComponent(pair.slice(pair.indexOf("=") + 1))) : null;
}

export function setSessionCookie(res, payload) {
  const value = signSession(payload);
  const secure = process.env.NODE_ENV === "production" ? "Secure; " : "";
  res.setHeader("Set-Cookie", `jokerz_session=${encodeURIComponent(value)}; HttpOnly; ${secure}SameSite=Lax; Path=/; Max-Age=43200`);
}

export function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === "production" ? "Secure; " : "";
  res.setHeader("Set-Cookie", `jokerz_session=; HttpOnly; ${secure}SameSite=Lax; Path=/; Max-Age=0`);
}

export async function ensureSchema() {
  if (!hasDatabase()) return;
  await sql`
    CREATE TABLE IF NOT EXISTS participants (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT UNIQUE NOT NULL,
      pin_hash TEXT NOT NULL,
      gender TEXT NOT NULL CHECK (gender IN ('male','female')),
      last_login TIMESTAMPTZ,
      login_count INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS organizer (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT UNIQUE NOT NULL,
      pin_hash TEXT NOT NULL
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS assignments (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      giver_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      recipient_id UUID NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
      UNIQUE(giver_id),
      UNIQUE(recipient_id),
      CHECK (giver_id <> recipient_id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS draw_settings (
      id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      status TEXT NOT NULL DEFAULT 'not_generated' CHECK (status IN ('not_generated','draft','published')),
      generated_at TIMESTAMPTZ,
      published_at TIMESTAMPTZ
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS login_attempts (
      id BIGSERIAL PRIMARY KEY,
      identity TEXT NOT NULL,
      attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`INSERT INTO draw_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING`;
  await sql`
    CREATE OR REPLACE FUNCTION protect_published_assignments()
    RETURNS TRIGGER AS $$
    BEGIN
      IF (SELECT status FROM draw_settings WHERE id = 1) = 'published' THEN
        RAISE EXCEPTION 'Published assignments are permanently locked';
      END IF;
      RETURN COALESCE(NEW, OLD);
    END;
    $$ LANGUAGE plpgsql
  `;
  await sql`
    DROP TRIGGER IF EXISTS protect_published_assignments_trigger ON assignments
  `;
  await sql`
    CREATE TRIGGER protect_published_assignments_trigger
    BEFORE INSERT OR UPDATE OR DELETE ON assignments
    FOR EACH ROW EXECUTE FUNCTION protect_published_assignments()
  `;
}

export async function setupDatabase() {
  if (!hasDatabase()) return;
  await ensureSchema();
  const participantPins = getParticipantPins();
  for (const { name, gender } of PARTICIPANTS) {
    await sql`
      INSERT INTO participants (name, pin_hash, gender)
      VALUES (${name}, ${hashPin(participantPins[name])}, ${gender})
      ON CONFLICT (name) DO UPDATE SET gender = EXCLUDED.gender
    `;
  }
  const organizerPin = getOrganizerPin();
  await sql`
    INSERT INTO organizer (name, pin_hash)
    VALUES (${ORGANIZER_NAME}, ${hashPin(organizerPin)})
    ON CONFLICT (name) DO UPDATE SET pin_hash = EXCLUDED.pin_hash
  `;
}

export function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export async function generateDraw() {
  const result = await sql`SELECT id, name, gender FROM participants`;
  const participants = result.rows;
  if (participants.length !== 25) throw new Error("Participant data is invalid: exactly 25 participants are required.");

  const byName = Object.fromEntries(participants.map((p) => [p.name, p]));
  const names = Object.keys(byName);
  const fixed = [
    ["Salma yasser", "Yomna"],
    ["Habeba galal", "ali nagy"],
    ["ali nagy", "Habeba galal"],
  ];
  for (const [giver, recipient] of fixed) {
    if (!byName[giver] || !byName[recipient]) throw new Error(`Missing fixed participant: ${giver} or ${recipient}.`);
  }

  const femaleGivers = participants
    .filter((participant) => participant.gender === "female" && participant.name !== "Salma yasser")
    .map((participant) => participant.name);

  const eligible = shuffle(femaleGivers).filter((name) =>
    name !== "Salma yasser" &&
    name !== "Habeba galal" &&
    name !== "ali nagy"
  );
  if (!eligible.length) throw new Error("No eligible female giver could be selected for Salma yasser.");

  let finalMapping = null;
  for (const selectedGiver of eligible) {
    const mapping = new Map([
      ["Salma yasser", "Yomna"],
      ["Habeba galal", "ali nagy"],
      ["ali nagy", "Habeba galal"],
      [selectedGiver, "Salma yasser"],
    ]);
    const fixedGivers = new Set(mapping.keys());
    const fixedRecipients = new Set(mapping.values());
    const remainingGivers = shuffle(names.filter((name) => !fixedGivers.has(name)));
    const remainingRecipients = shuffle(names.filter((name) => !fixedRecipients.has(name)));

    const solve = (index, used) => {
      if (index === remainingGivers.length) return true;
      const giver = remainingGivers[index];
      for (const recipient of remainingRecipients) {
        if (used.has(recipient) || recipient === giver) continue;
        if (giver === "Salma yasser" || recipient === "Salma yasser") continue;
        mapping.set(giver, recipient);
        used.add(recipient);
        if (solve(index + 1, used)) return true;
        used.delete(recipient);
        mapping.delete(giver);
      }
      return false;
    };

    if (solve(0, new Set(fixedRecipients))) {
      finalMapping = mapping;
      break;
    }
  }
  if (!finalMapping) throw new Error("Could not generate a valid randomized draw with all fixed constraints.");

  const mapping = Object.fromEntries(finalMapping);
  const validation = validateMapping(mapping, byName);
  if (!validation.valid) throw new Error(validation.errors.join(" "));
  return mapping;
}

export function validateMapping(mapping, byName = {}) {
  const errors = [];
  const givers = Object.keys(mapping);
  const recipients = Object.values(mapping);
  if (givers.length !== 25) errors.push("All 25 participants must have assignments.");
  if (new Set(recipients).size !== 25) errors.push("Recipient assignments must be unique.");
  if (givers.some((giver) => mapping[giver] === giver)) errors.push("A participant cannot draw themselves.");
  if (mapping["Salma yasser"] !== "Yomna") errors.push("Salma yasser must draw Yomna.");
  if (mapping["Habeba galal"] !== "ali nagy" || mapping["ali nagy"] !== "Habeba galal") {
    errors.push("Habeba galal and ali nagy must choose each other.");
  }

  const femaleGivers = new Set(
    Object.values(byName)
      .filter((participant) => participant.gender === "female" && participant.name !== "Salma yasser")
      .map((participant) => participant.name)
  );
  const recipientsOfSalma = givers.filter((giver) => mapping[giver] === "Salma yasser");
  if (recipientsOfSalma.length !== 1 || !femaleGivers.has(recipientsOfSalma[0])) {
    errors.push("Exactly one eligible female participant must draw Salma yasser.");
  }
  if (byName[mapping["Salma yasser"]]?.gender !== "female") errors.push("Salma yasser must draw a female.");

  return { valid: errors.length === 0, errors };
}
