# Markdown contract (U6)

Both the Content API (.NET, Markdig) and the public site (Next.js, react-markdown) read `allowlist.json` and run every file in `samples/`:

- `NAME.md` is the input.
- `NAME.expected.html` is the normalised HTML both sides must produce.
- `NAME.errors.json` (only for a rejected sample) lists the errors the .NET validator must return as `{ code, line, column, component }`.

## Syntax of the three components

```
:::note
Text with **Markdown**.
:::

:::warning
Text.
:::

:::figure{src="/media/<uuid>" alt="Optional alt"}
Caption (inline Markdown).
:::
```

A component is a fence line `:::name` (optionally with `{key="value"}` attributes), its content, and a closing `:::` line. Components do not nest. A name outside `components`, an unclosed fence, a missing or wrong attribute, or a nested fence is an error with the line and column of the fence.

## Images

An image is accepted only as `/media/<uuid>` (Markdown image syntax or the `src` of a figure). Any other address is an error (`external_image`).

## Normalisation used by the sample tests

Whitespace is collapsed (and removed between tags and around block tags), attributes are sorted, tags are written without a closing slash, `&quot;` is read as `"`, and these are dropped before the comparison: the attributes `tabindex`, `loading`, `decoding`, `rel` and `style`, the attribute `class` (kept only on `code`, for `language-*`), every `div` and `span` tag (layout wrappers of the web, and the unwrapped link without an address), and the `span.code-language` label with its text. The web renders with `headingOffset = 0`. Samples avoid what the two parsers treat differently on purpose: bare URLs (autolinks), loose lists, table alignment and block-level raw HTML.

An `NAME.errors.json` has `{ "compareHtml": true|false, "errors": [{ "code", "line", "column", "component"? }] }`; the web ignores the errors and compares HTML only when `compareHtml` is true.
