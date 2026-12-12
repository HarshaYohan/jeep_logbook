# Jeep Logbook

A personal repair expense tracker built with React, Vite, and Supabase. Vercel serves the static frontend. Supabase provides email/password authentication, PostgreSQL with row-level security, and a private receipt bucket. Amounts and reporting use LKR and Sri Lankan calendar dates.

## Set up Supabase

1. Open the project in Supabase and choose **Connect → Framework**. Copy the Project URL and Publishable key (`sb_publishable_…`) from the environment variable example. You can also find the key in **Project Settings → API Keys**. The frontend needs these two public values.
2. In **SQL Editor → New query**, paste and run all of `supabase/schema.sql`. This creates the expenses table, bucket, and owner-only policies. Use an empty project or check for an existing `expenses` table before running it.
3. In **Authentication → Users**, choose **Add user → Create new user**. Enter your email and a strong password. Enable **Auto Confirm User** if offered. Disable public sign-ups in your project's Auth settings if this project is only for your logbook.
4. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Keep the database password and secret or service-role keys out of the frontend.

## Run locally

```powershell
npm install
npm run dev
```

Open the address printed by Vite. Without the environment variables, the app shows a sample dashboard in demo mode. Demo changes reset on refresh.

## Deploy to Vercel

1. Push this project to a GitHub repository, then import it into Vercel.
2. Choose the **Vite** framework preset. Use `npm run build` and output directory `dist` if Vercel requests build settings.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as project environment variables and deploy. Redeploy after changes to these values.
4. Sign in at the deployed URL. Add a test expense and open its receipt to verify the production setup.

## Usage

Add a date, reason, amount, category, and optional notes. Attach multiple PDFs, JPEGs, PNGs, or WebP images, up to 10 MB per file. Open any expense to edit it or view its receipts. The dashboard shows total and current-month spending, the six-month trend, and category totals. The Expenses page supports keyword, category, and month filters. Keyword search includes attached receipt filenames.


## Project structure

- `src/main.jsx` mounts React and loads the global styles.
- `src/App.jsx` routes signed-in users to the logbook and shows sign-in when needed.
- `src/pages/` contains the sign-in and logbook views.
- `src/components/` contains the dashboard, expense editor, and project branding.
- `src/lib/` contains Supabase setup and expense and receipt operations.
- `src/utils/` contains category definitions and display helpers.
- `supabase/schema.sql` creates the database and storage policies.

## Publish on GitHub

Open a terminal in this folder. Run `npm install` first to generate `package-lock.json`, then commit the lockfile along with the source. Create an empty GitHub repository named `jeep-logbook`, then run the commands below with your own GitHub username.

```powershell
git init -b main
git add .
git commit -m "Initial Jeep Logbook"
git remote add origin https://github.com/YOUR_USERNAME/jeep-logbook.git
git push -u origin main
```

`.env.local` is ignored by Git. Keep `.env.example` in the repository so the required variables are documented.

## Repair to-dos

Run `supabase/repair-tasks.sql` once in the Supabase SQL Editor for both existing and new deployments. Open **Repair to-dos** in the sidebar to add a repair, mark it complete, reopen it, or remove it. Repair tasks are private to your account.
