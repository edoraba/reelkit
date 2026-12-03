# Meta ad video: execution log

Plan `docs/superpowers/plans/2026-12-03-meta-ad-video.md`, spec `docs/superpowers/specs/2026-12-03-meta-ad-video-design.md`. Every call taken on Edoardo's behalf while building, with what it costs if wrong.

## Code

- **No worktree, no unit tests**: the branch lives in the main checkout and every step is verified with `pnpm typecheck`, real commands, renders and frames (CLAUDE.md: no worktrees, no TDD scaffolding).
- **The feed copy is made by the CLI `render` case**, not inside `renderPost`: `post/feed.ts` imports `postPaths` from `post/post.ts`, and the other way round would be an import cycle. `writeFeedVideo` adds `feed` (its fingerprint) to `out/render.json` next to the render's inputs. Same behavior.
- **`ready` of an ad** treats a missing or stale `feed-4x5.mp4` as a stale render. Tried: with the crop changed (the fingerprint includes it) and with the file deleted, both "not ready: status stays rendered". After the final review the fix it names is `pipeline render <id> --only feed`, which cuts the copy again from the fresh reel without rendering it or changing the status (tried: file deleted, same reel hash before and after, status unchanged, then `ready`); a full `render` would have rewritten the approved reel.
- **Format and folder agree** (after the final review): `loadPostJson` stops an ad outside `content/ads/` and a post inside it, naming where it belongs; carousel and LinkedIn loaders go through it too, and `grid` also filters `ad`. Tried with two probe folders, removed after: before, `grid` drew the probe ad as a tile; after, every command stops with the message.
- **Ad checks**: `hashtags-ad` (error) for any hashtag; no `rubric-missing`, `cta`, `caption-question`, cover or published-copy findings; voice 15 to 30 s. The TD17 reel's check gives the same findings as in git, except `publish-missing`, which comes from `publish.mp4` never being in git (absent on this PC), not from this change.

## The ad

- **Folder** `content/ads/2026-12-03-meta-autofatture-in-azienda` (the date is the creation date; the id seeds the choreography, never rename it).
- **Edoardo's text, unchanged but for "in pochi secondi"**, removed as the spec says: Refattura's docs give no time for one autofattura ("Tempo totale: un paio di minuti" for the whole first flow, "pochi secondi per documento" for the review checklist). His CTA sentence is split in two beats at "l'accesso" (15 words, over the 14 of a beat), so b09 starts lowercase ("alla prova gratuita...").
- **"Tu controlli e confermi."** stays as it is in b07 although the style check warns `style-punch`: it is Edoardo's line and it carries information (the person checks before creating). In the caption it became "...che controlli tu prima di confermarle."
- **Cards**: b01 OpenAI Ireland Ltd (Irlanda, 60,00 euro, "Reverse charge"), b03 Figma, Inc. (Stati Uniti, $45.00, "Not charged"), numbers invented in real formats; the sources line says the invoices are an example. Meta stays off the cards (spec).
- **The product scene of an ad has a month of its own** (after the final review): the first render kept the shared month of every reel, where Meta Platforms Ireland showed in the upload and processing lists and as the invoice on the review card, against the spec's "no Meta invoice on screen". Now `adMonth` (the same month without Meta's invoices, Adobe's 72,59 euro under review) reaches the five screens through a React context, set by the `ad` flag of the timeline; reels keep the shared month, and the XML screen derives its lines from the invoice (the same values for Meta's).
- **Mascot**: point on "autofatture" (b01), typing on "mano" (b02), magnifier on "campi" (b03), shrug (b04), the PDF tossed on "documenti" (b05), the letter sent on "email" (b08), point on "gratuita" (b09, so the last 3 s are not static).
- **Voice**: first take 22.2 s tight at 3.3987 words per second, under the 3.4 of the pace rule by 9 ms; a second take (one more Gemini request, as for Lo risolve in D-052) came out 21.3 s, 3.57 words per second, every word heard, "Refattura" heard right. The first take is not kept. No `--tempo` (only with Edoardo's ear).
- **4:5 crop at y 320, not the centered 285**: at 285 the sticker border of the mascot's feet (down to y 1644) was cut by about 9 px; at 320 the feet keep 26 px and the headline (from y 480) 160 px. The top office object is cut a little more. If the team uploads the 9:16 file in a feed placement, Meta's own centered mask cuts the feet as at 285.
- **Caption**: a proposed primary text for the ads team (first line 63 characters), no hashtags; `title` is the ad's name for the team.
- **Sources**: Refattura's docs and pricing read in the `refattura` repository at 4761d7b6 (2026-11-25) on 2026-12-03; OpenAI and Figma sources reused from `2026-12-09-autofattura-si-o-no` with their check date (2026-11-27, within the 120 days of the rule), not fetched again.

## Result

- Voice 21.3 s, video 23.6 s (with the 2.4 s closing), 1080x1920 and 1080x1350, H.264 BT.709, AAC 48 kHz; `pipeline check` without errors (loudness and the return transcription passed), nine warnings: `style-punch` (b07), `style-uniform`, `headline-fast` on b01, b02, b04, b08 (the hook reads at 26.8 characters per second, as hooks do: its words lead the voice), `headline-long` on b02, b03, b04 (47 to 49 characters, Edoardo's sentences).
- Text inside y 269 to 1248 on every sampled frame (Meta's 14% top and 35% bottom), the hook card moving on frame 0; `pnpm pipeline grid` shows the same 10 posts, no ad.
- Not checked by Claude Code: the voice and the mix by ear.
