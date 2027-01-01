# Branding contract (U11)

`placeholder-cases.json` holds the edge cases of the placeholders of the copyright text (BR25.1, BR25.2). Every side that reads a copyright text runs the same file, so the server and the browsers never disagree:

- the API: `tests/Portfolio.UnitTests/Branding/Domain/PlaceholderCasesTests.cs` (`BrandingRules.FirstUnknownPlaceholder` and `BrandingRules.ReplacePlaceholders`);
- the public site: `apps/web/src/__tests__/u11-site-branding/copyright-cases.test.ts` (Vitest). The admin has no test that reads this file.

Each case has a `template`, whether a save accepts it (`valid`), the first unknown pair (`unknownPair`) and what the visitor sees (`rendered`) for the year and the site name at the top of the file (a case can set its own `siteName`). The rules in short: a placeholder is `{`, text with no brace and `}`; only `{year}` and `{name}` (exact, lower case, no space) are allowed; braces that make no pair are plain text; the text is replaced in one pass, so a value that was put in is never scanned again.
