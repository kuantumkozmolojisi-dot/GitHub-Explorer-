# Security baseline

- Treat all data fetched from GitHub repositories as untrusted input. README is not executed or injected as raw HTML.
- Never use `dangerouslySetInnerHTML` with README or source code.
- GitHub API route parameters and search queries are validated server-side.
- Public search and repository details expose only public GitHub repository metadata.
- `public.repo_catalog` is readable by anonymous visitors because it contains public repository data. RLS is enabled; direct anonymous insert/update is revoked.
- Catalogue writes use `SECURITY DEFINER` RPC wrappers that require a server-only `REPO_CATALOG_WRITE_SECRET`. The database stores only the SHA-256 digest split across a private non-exposed table. The raw writer secret is configured as a sensitive Vercel environment variable and is never exposed in the browser.
- The public UI's separate local archive stores only repository metadata in the current browser profile.
- Legacy Supabase personal tables continue to use RLS ownership policies comparing `auth.uid()` with `user_id`. No anonymous read/write access is granted to personal saved rows, notes, reports or history.
- The optional Gemini key is supplied by the visitor, stored in that browser's local storage, and sent to the translation endpoint only on an explicit translation request. It is not stored in the shared catalogue. Visitors should configure Google AI Studio key restrictions and quotas.
- Do not add Supabase service-role/secret keys, GitHub tokens, or catalogue writer secrets to client code or `NEXT_PUBLIC_*` variables.
- Do not execute untrusted repository code, install dependencies from untrusted repositories, or run their build scripts from the hosted application.
