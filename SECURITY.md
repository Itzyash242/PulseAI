# Security

## Implemented
- Passwords hashed with bcrypt (`password_hash`); plain passwords are never stored or logged.
- HMAC-signed session tokens (7 days).
- File-based rate limiting on login, signup and password routes.
- Input validation and size limits on every endpoint.
- `data/` is blocked from the browser by `.htaccess`.
- AI output is HTML-escaped; generated SVG is sanitised (no scripts, links or event handlers).
- API key stays on the server. Security headers via `.htaccess`.

## Known limits
- Changing a password does not revoke already issued tokens (planned: token versioning).
- The JSON file database suits a single server; planned: MySQL.

## Reporting a vulnerability
Please email you@example.com instead of opening a public issue. Expect a reply within 72 hours.
