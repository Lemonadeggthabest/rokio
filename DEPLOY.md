# Publish Rokio for free (no card, no device left on)

The site's database and uploaded files live in a free Neon Postgres database.
The site itself runs on Render's free web service. After this setup, Rokio
opens from anywhere without your phone or PC staying on.

Render's free service sleeps when nobody visits. The first visit after a quiet
time takes about 1 minute to wake up. Data is safe because it lives in Neon,
not on Render's disk.

## 1. Make the free cloud database (Neon)

1. Sign up at https://neon.tech. No card is needed.
2. Create a project (any name and region near you).
3. Copy the **connection string** (it looks like `postgresql://...`).

Put it in `.env.local` in the project folder:

```
DATABASE_URL="postgresql://...your connection string..."
```

## 2. Copy your current Rokio data to the cloud

From the project folder, run:

```
"$FREEBUFF_BUN" scripts/import-local-data.mjs
```

(If `node` is on your PATH, `node scripts/import-local-data.mjs` also works.)

This copies `data/db.json` (accounts, items, communities, messages) and all
files in `data/uploads` to Neon. It is safe to run again later; it overwrites
the cloud copy with your local copy.

## 3. Put the code on GitHub

Render deploys from a GitHub repository. In the project folder:

```
git init
git add .
git commit -m "Rokio"
```

Create an empty repository on https://github.com, then follow GitHub's
"push an existing repository" lines, for example:

```
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

`.env.local`, `data/` and `node_modules/` are ignored by git, so secrets and
local data are not uploaded.

## 4. Deploy on Render

1. Sign up at https://render.com with GitHub. The free plan needs no card.
2. Click **New → Blueprint**, pick the repository, and apply. Render reads
   `render.yaml` from the project.
3. Fill these environment values when Render asks:
   - `DATABASE_URL`: the Neon connection string from step 1.
   - `NEXTAUTH_URL`: `https://<your-service>.onrender.com`
   - `AUTH_URL`: `https://<your-service>.onrender.com`
   - `AUTH_SECRET`: Render generates one automatically.
4. Deploy. When it finishes, open the `onrender.com` link. Log in with your
   existing @Owner account.

When you later add a custom domain, change `NEXTAUTH_URL` and `AUTH_URL` to
that domain.

## Local development

Without `DATABASE_URL`, Rokio still uses `data/db.json` and `data/uploads` as
before. With `DATABASE_URL` set, local runs use the cloud database too.
