# Security policy

## Supported code

Security fixes go to the `main` branch. The `demo` tag is an untested prototype kept for reference and gets no fixes.

## Reporting a vulnerability

Please don’t open a public issue. Report it privately through [GitHub security advisories](https://github.com/Ssajaia/freeFlow/security/advisories/new).

Include what you found, how to reproduce it, the browser and operating system, and what an attacker could do with it. Remove personal data from any export you attach.

## What to expect from freeFlow

- freeFlow runs locally, with no account, server or telemetry.
- Data is stored **unencrypted** in the browser’s local storage. Anyone with access to your browser profile can read it.
- Exported files are plain, unencrypted JSON. Store and share them with care.
- Only import files you trust.

## In scope

Examples include script injection through task content or imported files, unexpected network requests, and data loss caused by a crafted import.
