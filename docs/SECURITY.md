# Security baseline

- Treat all data fetched from GitHub repositories as untrusted input. Render README as text initially; do not execute HTML/JS from it.
- Never use `dangerouslySetInnerHTML` with README or source code.
- All GitHub API calls are server-side and all incoming route params are validated.
- The app checks both Supabase Auth identity and the configured owner email.
- Disable public sign-ups in Supabase Auth; provision the single owner account manually in the dedicated project.
- The database schema has row-level security on each public table. Policies compare `auth.uid()` with `user_id` for reads and writes.
- Do not add a Supabase service-role/secret key to frontend code or environment variables prefixed with `NEXT_PUBLIC_`.
- Do not execute untrusted repository code, install dependencies from untrusted repositories, or run their build scripts from the hosted application.
- Before production deployment, verify the Supabase Auth redirect URLs and owner account, run Supabase security advisors, confirm RLS behavior, and review Vercel project access protection.
