Split profiles to mahasiswa/dosen tables

Steps to apply in production (Supabase):

1) Run migration SQL
- Open Supabase SQL Editor.
- Paste and run the contents of `sql/migrations/20250906_split_profiles.sql`.
- This will:
  - Create `public.mahasiswa` and `public.dosen` (if missing)
  - Backfill data from `public.profiles`
  - Enable RLS + self-access policies on the new tables
  - Drop `public.profiles`

2) Redeploy the app or restart dev server
- The code has been updated to read/write the new tables.

3) Optional: regenerate Prisma client
- Run: `npx prisma generate`

Notes
- We intentionally do not change RLS on `public.users` here. The app reads `users.role` client-side; adjust RLS for `users` if required by your security posture.
