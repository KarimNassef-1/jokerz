# Jokerz Secret Santa

The app uses a fixed, no-database draw for the Jokerz team at KidZania. Names and genders are included in the app. PIN hashes and assignments are kept in server-side environment variables and are never returned to participants.

## Vercel setup

Add these variables under **Project Settings → Environment Variables**, then redeploy:

- `SESSION_SECRET`: a long random signing key for participant and organizer sessions.
- `PARTICIPANT_PIN_HASHES_JSON`: JSON object mapping every exact participant name to its salted scrypt PIN hash.
- `ORGANIZER_PIN_HASH`: the organizer's salted scrypt PIN hash.
- `ASSIGNMENTS_JSON`: JSON object mapping every giver's exact name to one recipient's exact name.

The assignment map is validated against all draw restrictions. Participants can retrieve only their own recipient. The organizer can inspect the complete map and validation, but cannot generate or reset the fixed draw in the app. Login activity is not persisted.

Do not commit these values or expose them through `NEXT_PUBLIC_` variables. For local development, create `.env.local` from `.env.example`. Wrap JSON values in single quotes in `.env.local`; in Vercel settings, enter the JSON without those outer quotes.
