# Rokio

Rokio is a community-built fan project: a functional recreation of the classic Roblox website look and feel, running on Next.js (App Router) with a local JSON database. Rokio is not affiliated with or endorsed by Roblox Corporation.

## Features

- **Accounts** – Sign up / log in with your own Rokio account (usernames, display names, passwords hashed with bcrypt via NextAuth Credentials).
- **Avatar editor** – 3D-only avatar customisation rendered with the community [RoAvatar](https://github.com/steinann/RoAvatar-Renderer) renderer (bundled in `public/roavatar`). Supports skin tone, scaling, animations and item removal; outfits are saved to your account.
- **Daily Robux** – Free Robux once per UTC day: Day 1 pays 30, Day 2 pays 50, +20 for every consecutive UTC day. Missing a day resets the streak. All claims are listed under My Transactions.
- **Messages** – Real inbox with the official verified **Rokio** account, which sends every new player a welcome message. Players can message each other by username.
- **Profiles** – Public profiles with About/Creations tabs and a live 3D avatar preview.
- **Account settings** – Change display name, bio and password.
- **Empty by design** – Marketplace, Charts, Groups, Trades, Friends, Experiences and the item catalog start empty since no content has been published yet.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Logged-out visitors are sent to `/login` and can create an account from `/signup`.

### Configuration

`.env.local`:

```
AUTH_SECRET=<random secret>
NEXTAUTH_URL=http://localhost:3000
AUTH_TRUST_HOST=true
```

### Data

Accounts, messages, transactions and saved avatars are stored in `data/db.json`, which is created automatically on first use (ignored by git). Delete the file to reset the site.

The 3D avatar renderer fetches public Roblox asset data through the same-origin `/api/rbx` proxy, which requires a signed-in Rokio session.
