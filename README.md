# VibeStream

VibeStream is a full-stack music streaming application built for a web development portfolio. It is not a Spotify-branded clone; it is an original streaming product with similar core product workflows.

## Features

- Email/password authentication with JWT sessions
- PostgreSQL schema for users, artists, albums, tracks, playlists, playlist tracks, likes, and follows
- Home feed powered by backend APIs
- Search across tracks, artists, albums, and public playlists
- User library with liked songs and private/public playlists
- Playlist creation and playlist detail pages
- Audio playback from stored track URLs
- Queue, next/previous controls, progress, and volume
- Responsive frontend served by the backend
- Dockerfile and deployment blueprint included

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js, Express
- Database: PostgreSQL
- Auth: bcrypt password hashing and JWT
- Deployment: Node server with PostgreSQL, Docker-ready

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example` and set `DATABASE_URL` to a PostgreSQL database.

For local development, you can start PostgreSQL with Docker:

```bash
docker compose up -d
```

Then use this database URL:

```text
postgres://postgres:postgres@localhost:5432/vibestream
```

3. Initialize and seed the database:

```bash
npm run db:init
npm run db:seed
```

4. Start the app:

```bash
npm run dev
```

5. Open:

```text
http://localhost:3000
```

Demo account after seeding:

```text
demo@vibestream.dev
Password123!
```

## Deployment

This app can be hosted as a Node web service with a managed PostgreSQL database.

Good deployment shape:

- Web service: Render, Railway, Fly.io, or a VPS
- Database: Render PostgreSQL, Neon, Supabase, Railway PostgreSQL, or any managed PostgreSQL provider
- Required environment variables:
  - `DATABASE_URL`
  - `JWT_SECRET`
  - `JWT_EXPIRES_IN`
  - `PORT`

The included `render.yaml` gives a one-service plus one-database deployment blueprint.

## Resume Description

Built VibeStream, a full-stack music streaming platform using Node.js, Express, PostgreSQL, and vanilla JavaScript. Implemented JWT authentication, relational database modeling, searchable music catalog APIs, playlist CRUD, liked songs, audio playback, queue controls, responsive UI, seed scripts, and deploy-ready configuration.

## Next Strong Upgrades

- Add cloud audio upload using S3 or Cloudflare R2
- Add OAuth login
- Add admin dashboard for uploading artists, albums, and tracks
- Add collaborative playlists
- Add Redis caching for search and home feed
- Add Playwright or Cypress end-to-end tests
