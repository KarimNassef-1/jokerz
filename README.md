# Jokerz Secret Santa

A Secret Santa app for the Jokerz team at KidZania. Participants sign in with their name and PIN, then reveal only their own recipient.

The organizer-only dashboard at `/dashboard` shows live reveal status. It records a giver-recipient pair only when the participant opens their gift; unrevealed assignments are never shown there. Status refreshes every five seconds and is stored in Firestore.

## Vercel setup

Add these variables under **Project Settings → Environment Variables** for Production, then redeploy:

- `SESSION_SECRET`: a long, random signing key for sessions.
- `PARTICIPANT_PIN_HASHES_JSON`: JSON object mapping every exact participant name to their salted scrypt PIN hash.
- `ASSIGNMENTS_JSON`: JSON object mapping every giver's exact name to one recipient's exact name.
- `DASHBOARD_PASSWORD`: an organizer password of at least 16 characters.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: the Firebase service-account JSON for a project with Cloud Firestore enabled. Grant the account Firestore read/write access.

The Firebase web-app configuration (`apiKey` and `appId`) is not a service-account credential. Create or download a service-account key for the same Firebase project and set it only in `.env.local` or the deployment environment; never commit it or expose it in browser code.

The app validates all assignment rules. Participants can retrieve only their own recipient. The fixed draw cannot be regenerated in the app, and participant login activity is not stored.

## Local development

Create `.env.local` from `.env.example` and fill in the private values. Wrap JSON values in single quotes in `.env.local`; in Vercel's settings, enter JSON without those outer quotes. Never commit `.env.local` or use `NEXT_PUBLIC_` variables for secrets.

Open `/dashboard` and sign in with `DASHBOARD_PASSWORD` to view revealed pairs and pending statuses. Configure Firebase credentials before using the participant reveal flow; a reveal is not shown to participants unless it has also been saved successfully.
