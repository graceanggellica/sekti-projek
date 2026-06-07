Progress and Quiz Attempts Tables

Steps to apply in Supabase:

1) Run migration SQL
- Open Supabase SQL Editor.
- Paste and run the contents of `sql/migrations/20250915_progress_and_quiz_attempts.sql`.
- This will create:
  - `public.user_material_progress` (per-user per-material last slide)
  - `public.user_quiz_attempts` (per-user quiz attempts)
- RLS is enabled with owner-only policies (auth.uid() = user_id).

2) No Prisma schema provided for these tables (client-side writes via Supabase JS). Add to Prisma later if needed.

3) Redeploy/restart app
- The client now writes progress and quiz attempts using RLS from the browser.

Notes
- You can add additional policies for lecturers to read student data later (e.g., allow DOSEN to select across users). For now only owners can read their own rows.

