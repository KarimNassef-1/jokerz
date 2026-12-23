import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { PARTICIPANTS } from "./data.js";

const REVEALS_COLLECTION = "secretSantaReveals";

export function normalizePrivateKey(privateKey) {
  return privateKey.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n");
}

function getFirestoreDatabase() {
  const rawCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawCredentials) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must be configured.");
  }

  let credentials;
  try {
    credentials = JSON.parse(rawCredentials);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
  }

  if (
    !credentials ||
    typeof credentials.project_id !== "string" ||
    typeof credentials.client_email !== "string" ||
    typeof credentials.private_key !== "string"
  ) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is missing required service account fields.");
  }

  const appName = "jokerz-secret-santa";
  const app = getApps().find((existingApp) => existingApp.name === appName)
    || initializeApp({
      credential: cert({
        projectId: credentials.project_id,
        clientEmail: credentials.client_email,
        privateKey: normalizePrivateKey(credentials.private_key),
      }),
    }, appName);

  return getFirestore(app);
}

function getRevealDocumentId(giver) {
  return Buffer.from(giver).toString("base64url");
}

export async function recordReveal(giver, recipient) {
  const db = getFirestoreDatabase();
  const revealRef = db.collection(REVEALS_COLLECTION).doc(getRevealDocumentId(giver));

  try {
    await revealRef.create({ giver, recipient });
  } catch (error) {
    if (error.code !== 6 && error.code !== "already-exists") throw error;

    const existing = (await revealRef.get()).data();
    if (existing?.giver !== giver || existing?.recipient !== recipient) {
      throw new Error("A previously recorded reveal conflicts with the current draw.");
    }
  }
}

export async function getRecordedReveals() {
  const db = getFirestoreDatabase();
  const snapshot = await db.collection(REVEALS_COLLECTION).get();
  const participantNames = new Set(PARTICIPANTS.map(({ name }) => name));
  const givers = new Set();

  return snapshot.docs.map((document) => {
    const { giver, recipient } = document.data();
    if (
      typeof giver !== "string" ||
      typeof recipient !== "string" ||
      !participantNames.has(giver) ||
      !participantNames.has(recipient) ||
      givers.has(giver)
    ) {
      throw new Error("Firestore contains an invalid or duplicate reveal record.");
    }

    givers.add(giver);
    return { giver, recipient };
  });
}
