# You Said Yes cards

Personal thank you cards at https://calvaryhephzibah.co.uk/yes/ . This repository is public, so no names, letters, codes or keys are kept here.

- Each person's link ends with a private code. The page asks `yes_card(p_code)` in the Calvary Connect Supabase project for that card. A missing or wrong code gives the general card, with no photo and no film.
- Letters and codes are in the `yes_cards` table. Edit a letter there and the card changes straight away.
- `f/*.bin` are the photos and film, scrambled with AES-GCM (first 12 bytes are the IV). The key is in `yes_film` and is only returned with a right code.
- Team cards (`team` = true) have a private code and a group photo, but no film.
- To switch a link off, change that person's `code`.
