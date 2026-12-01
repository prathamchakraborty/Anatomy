# AnatomyCBT

A small CBT-style practice site: sign in, pick a test, take it against the clock, review your answers, and track your averages on a profile page.

Stack: Next.js (hosted on Vercel) + Supabase (login and database). Both have free tiers that are plenty for a group of friends.

## 1. Create the database (Supabase)

1. Sign up at supabase.com and create a new project.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it.
3. Paste and run `supabase/seed.sql`. This adds a 7-question sample test so you can try everything.
4. (Optional, easier for friends) **Authentication > Providers > Email**: turn off "Confirm email" so people can sign up and start straight away.
5. **Project Settings > API**: copy the Project URL and the `anon` public key.

## 2. Run it locally

```bash
cp .env.example .env.local     # paste the two Supabase values in
npm install
npm run dev
```

Open http://localhost:3000, create an account, and take the sample test.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repository.
2. On vercel.com choose **Add New > Project**, import the repo.
3. Add the two environment variables from `.env.example`.
4. Deploy. Then in Supabase go to **Authentication > URL Configuration** and set the Site URL to your Vercel address.

## How scoring works

- Correct answers are stored in `question_keys`, which the browser cannot read. They are only revealed in the review screen after you submit.
- Scoring happens inside the database (`submit_attempt`). A question counts as correct only if your selected options exactly match the correct set.
- If you refresh mid-test, your answers and the running timer are restored. When time runs out the test submits automatically.

## Adding your own tests

Tests are rows in `tests`, `questions` and `question_keys` (see `supabase/seed.sql` for the exact shape). New tests stay hidden until `published = true`. An importer for your PDF questions comes next.
