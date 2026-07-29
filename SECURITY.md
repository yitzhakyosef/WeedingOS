# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| `0.2.x` | Yes |
| `0.1.x` | Yes |
| Older or unpublished prototypes | No |

Security fixes are applied to the current and immediately previous MVP lines.
This policy will be updated when additional release branches exist.

## Reporting a vulnerability

Do not open a public issue containing exploit details, secrets, or user data.

Preferred reporting process:

1. Use the repository's private security-advisory feature when available.
2. Include the affected version and browser.
3. Describe the impact and reproduction steps.
4. Include a minimal proof of concept when it can be shared safely.
5. Remove access tokens, personal information, and unrelated browsing data.

The maintainer should acknowledge a complete report, assess severity, and
coordinate disclosure before public remediation details are published.

## Current security model

AmazeING is intentionally a low-data, client-focused application:

- No user account
- No application database
- No analytics
- No advertising or tracking SDK
- No payments
- No user-generated content
- No cross-user data
- No gameplay API

The application stores settings and aggregate gameplay statistics in
`localStorage`. This data is not sensitive and is not sent to the application
server.

## Trust boundaries

### Browser storage

Local storage can be changed by the user, browser extensions, or any script
executing on the same origin. Stored statistics must therefore be treated as
untrusted preferences, never as proof of identity, entitlement, or rank.

### Deployment headers

The hosting platform may add identity headers, but the MVP does not read or rely
on them. Future authenticated features must validate identity server-side and
must not trust client-supplied copies of hosting headers.

### Dependencies and build chain

Third-party packages execute during development or production builds. Keep the
dependency set minimal, keep the lockfile committed, and review dependency
changes before merging.

### Canvas and input

Pointer and keyboard events are used only for local game controls. The app does
not request camera, microphone, location, clipboard, notification, or file
permissions.

## Security requirements for future features

### Daily challenges and share links

- Validate all seed and configuration input.
- Enforce bounded maze sizes and numeric ranges.
- Never evaluate shared data as code.
- Use authenticated signatures if a score must be independently verifiable.

### Leaderboards

- Calculate or verify authoritative scores server-side.
- Apply rate limits and replay protection.
- Do not trust client time, steps, difficulty, or score values.
- Establish moderation and deletion processes before collecting display names.

### Accounts and cloud save

- Use a maintained identity provider.
- Apply authorization on every server-side record access.
- Minimize personal data and document retention.
- Provide export and deletion controls.
- Add CSRF, session, and abuse protections appropriate to the chosen platform.

### Custom maze creator

- Validate dimensions and structure.
- Limit payload size and generation cost.
- Escape all titles and descriptions.
- Review shared content for abuse and unsafe links.

### Analytics and monetization

- Require a separate privacy review.
- Document every collected field, purpose, retention period, and processor.
- Avoid collecting precise location, contact data, or cross-site identifiers.
- Do not add third-party scripts without reviewing their network behavior.

## Secrets

- Never commit API keys, repository tokens, deployment credentials, or `.env`
  files.
- Use platform-managed environment variables for future server-side secrets.
- Rotate any credential immediately if it is exposed.
- Do not place secrets in client bundles; anything sent to the browser is
  public.

## Dependency hygiene

For dependency changes:

1. Confirm the package is necessary.
2. Prefer maintained packages with a narrow purpose.
3. Review install scripts and transitive dependency impact.
4. Regenerate and commit the lockfile.
5. Run the production build and test suite.
6. Address high-impact advisories or document why they are not reachable.

## Known limitations

- Local statistics can be edited by the device owner.
- The MVP has no anti-cheat system because it has no competitive or shared
  scores.
- Clearing browser data removes progress.
- Availability, TLS, and access control for the deployed build depend on the
  hosting platform.

These are acceptable for a device-local MVP and must be revisited before adding
competitive, social, or account-based features.
