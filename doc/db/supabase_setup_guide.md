# oU1TS Central Database Setup Guide (UITS Course Mastery)

UITS Course Mastery (`/course`) connects to the **shared oU1TS Central Supabase Project** used by `ou1ts.github.io` and all child initiatives (`portal`, `archive`, `scheduler`, `events`, `course`, etc.).

---

## 1. Central Database Concept

- **Single Identity (`auth.users` + `public.profiles`)**: A student signs up once on `ou1ts.github.io` or any connected initiative and can sign in across all portals with the same email/password or Google account.
- **Automatic Initiative Tagging (`project_tags`)**: When an authenticated user signs in on UITS Course Mastery, the client calls `supabaseClient.rpc('add_project_tag', { tag: 'course' })` so `'course'` is automatically added to `public.profiles.project_tags`. This unlocks the **Courses Mastery** telemetry card on `ou1ts.github.io`.
- **Child Initiative Tables (`public.course_progress`, `public.watch_party_rooms`)**: Course-specific bookmarks, per-video watch progress (`watched_seconds`, `duration_seconds`), and completed-session tracking live in `public.course_progress` (isolated by `auth.uid() = user_id`), while Watch Party Rooms (`public.watch_party_rooms`) store active shared viewing rooms with Realtime updates.

---

## 2. Database Setup (Supabase SQL Editor)

1. If setting up a fresh Supabase project, run [`doc/db/user_profile_schema.sql`](user_profile_schema.sql) first (skip if you are connecting to the existing `oU1TS-Central` Supabase project that already has `public.profiles` and `public.add_project_tag`).
2. Run [`doc/db/course_schema.sql`](course_schema.sql) to create `public.course_progress` and its RLS policies.

---

## 3. Environment Variables & Deployment

UITS Course Mastery reads `window.__ENV.SUPABASE_URL` and `window.__ENV.SUPABASE_ANON_KEY` from `env-config.js` (gitignored).

### Local Development
Create `env-config.js` in the repository root (do **not** commit it):

```js
window.__ENV = {
  SUPABASE_URL: "https://your-project-ref.supabase.co",
  SUPABASE_ANON_KEY: "your-supabase-anon-key"
};
```

### GitHub Actions & Netlify
Set these repository secrets / environment variables in GitHub Actions (**Settings -> Secrets and variables -> Actions**) or Netlify:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`

Both `.github/workflows/deploy.yml` and `netlify.toml` execute `node scripts/build-env.js` during deployment to generate `env-config.js`.

### Google OAuth & Password Recovery Redirect URLs
In **Supabase Dashboard -> Authentication -> URL Configuration**, add your site URLs to **Redirect URLs**:
- `https://ou1ts.github.io/course/`
- `https://ou1ts.github.io/course/index.html`
- `http://localhost:5500/` (or your local dev server URL)
