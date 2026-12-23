import crypto from "node:crypto";
import { getAssignments, PARTICIPANTS } from "./data";

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production.");
  }
  return "local-development-only-jokerz-secret";
}

export function verifyPin(pin, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const actual = crypto.scryptSync(pin, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

export function verifyDashboardPassword(password) {
  const expected = process.env.DASHBOARD_PASSWORD;
  if (!expected || expected.length < 16) {
    throw new Error("DASHBOARD_PASSWORD must be configured with at least 16 characters.");
  }
  if (typeof password !== "string") return false;
  const actualHash = crypto.createHash("sha256").update(password).digest();
  const expectedHash = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(actualHash, expectedHash);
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

export function validateMapping(mapping) {
  const expectedNames = PARTICIPANTS.map(({ name }) => name);
  const givers = Object.keys(mapping);
  const recipients = Object.values(mapping);
  const expectedSet = new Set(expectedNames);
  const recipientSet = new Set(recipients);
  const errors = [];

  if (givers.length !== expectedNames.length || expectedNames.some((name) => !Object.hasOwn(mapping, name))) {
    errors.push("Every participant must have exactly one assignment.");
  }
  if (recipients.length !== expectedNames.length || recipientSet.size !== expectedNames.length || expectedNames.some((name) => !recipientSet.has(name))) {
    errors.push("Every participant must receive exactly one gift.");
  }
  if (givers.some((giver) => mapping[giver] === giver)) errors.push("A participant cannot draw themselves.");
  if (mapping["Salma yasser"] !== "Yomna") errors.push("Salma yasser must draw Yomna.");
  if (mapping["Sara Anwar"] !== "Habiba Galal") errors.push("Sara Anwar must draw Habiba Galal.");
  const byName = Object.fromEntries(PARTICIPANTS.map((participant) => [participant.name, participant]));
  const salmaRecipient = byName[mapping["Salma yasser"]];
  if (salmaRecipient?.gender !== "female") errors.push("Salma yasser must draw a female.");
  const salmaDrawers = givers.filter((giver) => mapping[giver] === "Salma yasser");
  if (salmaDrawers.length !== 1 || byName[salmaDrawers[0]]?.gender !== "female") {
    errors.push("Exactly one female participant must draw Salma yasser.");
  }

  const habibaRecipient = byName[mapping["Habiba Galal"]];
  if (habibaRecipient?.gender !== "female") errors.push("Habiba Galal must draw a female.");
  const habibaDrawers = givers.filter((giver) => mapping[giver] === "Habiba Galal");
  if (habibaDrawers.length !== 1 || byName[habibaDrawers[0]]?.gender !== "female") {
    errors.push("Exactly one female participant must draw Habiba Galal.");
  }

  return { valid: errors.length === 0, errors };
}

export function getValidatedAssignments() {
  const mapping = getAssignments();
  const validation = validateMapping(mapping);
  if (!validation.valid) {
    throw new Error(`The fixed draw is invalid: ${validation.errors.join(" ")}`);
  }
  return mapping;
}
