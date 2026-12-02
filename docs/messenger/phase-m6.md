# Phase M6 — Bloom post styling

**Status:** 🔨 Built — awaiting review

## Goal
Bloom's posts read as composed notes rather than chat. Their text matches the rest of the board, and light markdown gives them structure.

## Pieces
- **Font:** the body is now the same UI font and size as bro messages, instead of the display serif. The serif appears only in a post's `##` headline.
- **`BloomMarkdown`:** a small parser that only Bloom posts use. Bro messages stay plain text.
  - **Headings:** `#` / `##` is the headline (display serif, 20px). `###` is a mono-caps label.
  - **Lists:** lines starting `-`, `—` or `•` become a list with a hanging brass dash.
  - **Inline:** `**bold**`, and `*italic*` or `_italic_` (muted).
  - **Paragraphs:** a blank line starts a new one.
  - @mentions and links still work inside all of it.
- **Plain text:** `plainBloom()` turns a post back into plain text for the long-press quote. `notify` does the same for the push, so the notification never shows `##` or `**`.
- **The welcome note** in `PLAN.md` is rewritten in markdown, with a format table beside it.

## You provide
- Redeploy notify: `npx supabase functions deploy notify --no-verify-jwt --project-ref <ref>`.

## Verification
- `npm run build` and `npm run check` pass.
- Post the welcome note with `mention_all = false`.
  - It shows the serif headline, the mono label, the brass-dash list, bold and muted italic.
  - `@everyone` is brass inside the bold.
- **Long-press:** the quote in the sheet is plain text.
- **Push:** with `mention_all = true`, the push reads "Bloom has a group chat now. Try to act normal. …", with no markdown marks.
