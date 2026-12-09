# Security baseline

- Treat all data fetched from GitHub repositories as untrusted input. Render README as text initially; do not execute HTML/JS from it.
- Never use `dangerouslySetInnerHTML` with README or source code.
- All GitHub API calls are server-side and all incoming route params are validated.
- Public GitHub search and repository-analysis endpoints expose public GitHub metadata without login. They validate query/path inputs and never return private Supabase records.
- The public UI does not expose sign-in or sign-up. The legacy saved-data API remains owner-authenticated.
- The Supabase schema remains unchanged: all user tables retain RLS policies comparing `auth.uid()` with `user_id`. Do not grant anonymous access to private saved rows.
- Do not add a Supabase service-role/secret key to frontend code or environment variables prefixed with `NEXT_PUBLIC_`.
- Do not execute untrusted repository code, install dependencies from untrusted repositories, or run their build scripts from the hosted application.
- Saved repositories in the public UI are local browser data. They are not uploaded to Supabase. Before adding cloud sync, design explicit consent and preserve owner-scoped RLS.
