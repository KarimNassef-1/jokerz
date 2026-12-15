# Jokerz Secret Santa

A simple, participant-only Secret Santa app for the Jokerz team at KidZania. Participants sign in with their name and PIN, then reveal only their own recipient.

The app has no organizer dashboard and uses no database. The fixed assignment map and salted participant PIN hashes are read from server-side environment variables and are not exposed through the participant interface.

## Vercel setup

Add these variables under **Project Settings → Environment Variables** for Production, then redeploy:

- `SESSION_SECRET`: a long, random signing key for sessions.
- `PARTICIPANT_PIN_HASHES_JSON`: JSON object mapping every exact participant name to their salted scrypt PIN hash.
- `ASSIGNMENTS_JSON`: JSON object mapping every giver's exact name to one recipient's exact name.

The app validates all assignment rules. Participants can retrieve only their own recipient. The fixed draw cannot be regenerated in the app, and login activity is not stored.

## Local development

Create `.env.local` from `.env.example` and fill in the private values. Wrap JSON values in single quotes in `.env.local`; in Vercel's settings, enter JSON without those outer quotes. Never commit `.env.local` or use `NEXT_PUBLIC_` variables for secrets.
