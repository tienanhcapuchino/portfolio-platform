# Fonts of the public site

Self-hosted so a build needs no network and the policy keeps `font-src 'self'` (U15, ADR-0044). The woff2 files are copied unchanged from the Fontsource packages (`@fontsource/barlow`, `@fontsource/barlow-semi-condensed`, `@fontsource/ibm-plex-mono`), subsets `latin`, `latin-ext` and `vietnamese`. `../fonts.css` declares them.

| Family                | Use                   | Weights                        | Licence                                                                   |
| --------------------- | --------------------- | ------------------------------ | ------------------------------------------------------------------------- |
| Barlow                | body text             | 400, 500, 600, 700, 400 italic | SIL Open Font License 1.1 (The Barlow Project Authors), text in `OFL.txt` |
| Barlow Semi Condensed | headings              | 500, 600, 700                  | SIL Open Font License 1.1 (The Barlow Project Authors)                    |
| IBM Plex Mono         | dates, figures, logs  | 400, 500, 600                  | SIL Open Font License 1.1 (IBM Corp.)                                     |
| Barlow Condensed      | big headings (`--fx`) | 600, 700                       | SIL Open Font License 1.1 (The Barlow Project Authors)                    |

The files of Barlow Condensed, Barlow Semi Condensed 500 and IBM Plex Mono 600 are copied by `scripts/fetch-fonts.ps1` (prototype v7, U15).
