# Jokerz Secret Santa

A Vercel-hosted Secret Santa app for the Jokerz team at KidZania.

## Setup

1. Create a Vercel Postgres database and connect it to this project.
2. Set `SESSION_SECRET` to a long random string.
3. Set `SETUP_TOKEN` to a secret setup key.
4. Configure `PARTICIPANT_PINS_JSON` as a private JSON object mapping every participant name to their 4-digit PIN, and set `ORGANIZER_PIN`. Names and genders are included in the app; only the PINs remain private.
5. Deploy the app.
6. Initialize the database:

```bash
curl -X POST "https://YOUR-DOMAIN/api/setup" \
  -H "x-setup-token: YOUR_SETUP_TOKEN"
```

The setup endpoint creates the tables and imports the 25 participant records and organizer. PINs are stored as salted scrypt hashes. Never commit your `.env.local` or share these environment values publicly.

For local development, create `.env.local` from `.env.example` and fill in the private PIN values. For Vercel, add those values in the project's Environment Variables settings, deploy, and then call the protected `/api/setup` endpoint as shown above to seed the database. `.env.local`, participant PINs, and organizer credentials are intentionally excluded from Git.
