# Security Policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's "Report a vulnerability" feature on the repository's Security tab instead of opening a public issue.

## Scope and secrets

Sheet data is stored in the browser only. The one server-side feature is the `/api/analyze` Worker route for AI analysis:

- The OpenRouter key lives only in the Worker environment (`.env` or `.dev.vars` locally, a Worker secret in production). It is never in the repository, the browser bundle or any response.
- The route accepts same-origin POST requests only, caps body size, accepts raster `data:image` URLs only, is rate limited per client through the Workers Rate Limiting binding, and returns generic error codes without upstream details.
- Model output is untrusted: it is constrained by a strict JSON schema, then validated, normalized, de-duplicated, length limited and checked against the typed text before it reaches the UI. Nothing is added to a sheet without the user's confirmation.
- User input is passed to the model as data, and the system prompt instructs the model to ignore embedded instructions.

If a key is ever exposed, revoke it at openrouter.ai/keys immediately.
