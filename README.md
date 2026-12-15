# Jokerz Secret Santa

A Vercel-hosted Secret Santa app for the Jokerz team at KidZania.

## Setup

1. Create a Vercel Postgres database and connect it to this project.
2. Set `SESSION_SECRET` to a long random string.
3. Set `SETUP_TOKEN` to a secret setup key.
4. Configure `PARTICIPANTS_JSON` and `ORGANIZER_JSON` as private environment variables using the format shown in `.env.example`. `PARTICIPANTS_JSON` must be a JSON array with exactly 25 entries, each containing a `name`, 4-digit `pin`, and `gender` (`male` or `female`). `ORGANIZER_JSON` must contain the organizer's `name` and 4-digit `pin`.
5. Deploy the app.
6. Initialize the database:

```bash
curl -X POST "https://YOUR-DOMAIN/api/setup" \
  -H "x-setup-token: YOUR_SETUP_TOKEN"
```

The setup endpoint creates the tables and imports the configured participants and organizer. PINs are stored as salted scrypt hashes. Never commit your `.env.local` or share these environment values publicly.

For local development, create `.env.local` from `.env.example` and fill in the private event data. For Vercel, add those values in the project's Environment Variables settings. `.env.local`, participant PINs, and organizer credentials are intentionally excluded from Git.
