# Thank you cards, 2026

Private cards at https://calvaryhephzibah.co.uk/2026/thanks/ . This repository is public, so no names, letters, photos or codes are kept here in readable form.

- Each link ends with a private code (`#name-code`). The page uses it to find and unlock one file in `c/`. Without a right code the page says to use your own link.
- `c/*.bin` are AES-GCM (first 12 bytes are the IV). Key: SHA-256 of `key:` + code. File name: first 24 hex characters of SHA-256 of `name:` + code.
- The cards share fonts, pictures and the film with `../` (the main 2026 card).
