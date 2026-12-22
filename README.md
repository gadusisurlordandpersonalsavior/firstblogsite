# BuzzByte

A local-first social platform starter built with Node.js, Express and SQLite.

## Features
- Signup and login with bcrypt password hashing.
- Private app pages: Home, Messages, Reels, Post, Search and My Profile.
- Each page has its own JavaScript and CSS file.
- SQLite database stored at `data/buzzbyte.sqlite` and created automatically.
- SVG favicon with a transparent background.
- Server-side age check: accounts must be 16+; sensitive posts are marked 18+ and hidden from logged-in users under 18.
- Session-protected page routes and JSON APIs.

## Run locally
1. Install Node.js 18+.
2. In this folder run `npm install`.
3. Set a unique `SESSION_SECRET` environment variable before deployment.
4. Run `npm start`.
5. Open http://localhost:3000.

## Important age / privacy notes
The signup form asks for date of birth and the server independently enforces the 16+ minimum. A self-declared birth date is not reliable age verification. Before a public launch, use a privacy-preserving, legally reviewed age-assurance provider, add abuse reporting/moderation, consent and privacy workflows, secure session storage, CSRF protection, HTTPS, backups, and production monitoring. The 18+ check here is a starter access gate, not proof of age. Sensitive media delivery must be protected server-side too; do not expose original media URLs to under-18 accounts.

The Messages page is a starter UI and displays messages in the local database; a full contact picker and conversation UX are future work. Reels currently contains sample cards, not uploaded video hosting.

## File structure
- `server.js` — Express server, SQLite schema, auth and access control.
- `public/*.html` — independent page shells.
- `public/js/*.js` — page-specific behavior.
- `public/css/*.css` — page-specific styles plus shared `base.css`.
- `public/favicon.svg` — transparent SVG favicon.
- `data/` — local SQLite database is created here at runtime.
