# Meta ad video: a creative of its own for the lead campaign (design)

Date 2026-12-03. Status: to approve. Source: the Redo task "ADS Meta - Nuova creativa video" (Refattura project, due 2026-12-03).

## Intent

Edoardo wrote the outline of a video ad of about 25 s for the Meta campaign that collects contacts with an instant form ("Lascia la tua email"), aimed at whoever does the autofatture inside a company. The visual side is left to reelkit ("Fai tu sulla parte visiva"). It is not a post: it never goes to Redo Content, Buffer or the profile grid; Edoardo hands the files to the internal ads team.

Context from the campaign tasks in Redo: the end-of-year campaign (November 2026 to January 2027) runs on Meta instant forms because people who click a Meta ad are doing something else and do not sign up on a landing page; two creatives in test at 10 euro a day, new creatives tested in December; the form's last screen sends to the free trial on refattura.it/login (no card).

## Goals, non-goals, anti-goals

- **Goals**: a 9:16 video (Reels, Stories) and a 4:5 copy cut from it (Feeds), agreed with Edoardo on 2026-12-03; readable with the sound off (the headlines follow the voice); every text clear of Meta's overlays; the look of Refattura's reels (cut paper, mascot, the app), so the ad is recognized next to the organic posts; made from files like a reel, so the next creatives of the test start from it.
- **Non-goals**: a 4:5 layout of its own, a 1:1 version, a thumbnail image (the team picks a frame in Ads Manager), the set-up of the ad.
- **Anti-goals**: overselling or times nobody measured; a CTA to refattura.it instead of the form; an ad that reaches Redo, the grid or the LinkedIn duplicate check.

## Constraints

- **Meta safe zone of a 9:16 ad** (third-party guides; Meta's help gives the rule in words, not pixels): keep text and key elements out of the top 14% (269 px), the bottom 35% (672 px, from y 1248) and 6% at each side (65 px). The reel layout already does: headline from y 480, cards above the mascot's roll (y 1172), the closing card's text above y 1130; only the mascot and the bottom motifs live below, and they are not text.
- **Feed**: Meta shows a 9:16 video in the feed masked to 4:5; the 4:5 file is the centered 1080x1350 (y 285 to 1635), which keeps the headline, the cards and the mascot (feet at y 1634).
- **Copy rules** of `guidelines/generation.md` apply as on a reel (selling without overselling, numbers only when true, writing like a person, language for everyone, tax accuracy).
- **Gemini free quota**: one request for the voice (D-029).
- **Meta's brand in a Meta ad**: an invoice of Meta Platforms Ireland on screen could read as a Meta reference in the ad review; the cards use other suppliers from Refattura's guides (OpenAI, Figma).

## Approaches

- **A. An ad as content of its own, `content/ads/<id>/`, made with the reel pipeline (chosen).** The same files and commands as a reel; a few rules of its own in `check` and `ready`; the 4:5 copy written by `render`. Every scanner of posts (grid, duplicate check, the future `redo-push`) reads `content/posts/` only, so the ad stays out of them by construction.
- **B. A reel in `content/posts/` with a flag.** No new folder, but every scanner has to remember to skip it, `redo-push` included, which is not written yet.
- **C. A one-off**: built in a throwaway post folder, rendered, then deleted. Fastest today, but nothing to check or to start the next creative from, and the campaign will test more in December.

Edoardo left the how to reelkit; A is the pick.

## Design

### Content

- `content/ads/<id>/` (`<yyyy-mm-dd>-<slug>`, the seed of every random choice), with `post.json` and `script.json` written by hand and every pipeline file of a reel after them.
- `post.json`: `format: "ad"` (new value of `PostFormat`), `goal: "signup"`, no `rubric`, no hashtags, no `cover`; `title` is the ad's name for the team; `caption` is a proposed primary text for the ad, which the team may use; `sources` and `sourceLine` as on a reel. Statuses up to `ready-for-review` (`sent` stays Redo's).
- `postPaths(id)` resolves `content/ads/<id>` when that folder exists, `content/posts/<id>` otherwise; an id may not exist in both (an error).

### Pipeline

- `tts`, `align`, `lipsync`, `mascot`, `sound`, `render` work on an ad as on a reel.
- `render` of an ad at full size also writes `out/feed-4x5.mp4`: ffmpeg crops the centered 1080x1350 (`feedCrop` in `@reelkit/brand`, y 285), audio copied, recorded in `out/render.json` with a fingerprint of `reel.mp4`. Not in git (it comes from the reel); `out/reel.mp4` in Git LFS as for reels.
- `cover` refuses an ad (no cover, no `publish.mp4`).
- `check` of an ad runs the reel checks with these differences: no `cta` rule on "refattura.it" (the action is the form); voice of 15 to 30 s instead of 25 to 45; no cover or published copy checks; no rubric or hashtags required; the caption keeps the first-line warning (Meta shows about 125 characters of primary text) and drops the closing-question warning.
- `ready` of an ad needs a fresh full render and a fresh `feed-4x5.mp4`.
- The closing is the reels' one (logo, tagline, refattura.it): brand recall after the CTA; the form's button is Meta's.

### The ad

Edoardo's text, cut into beats; one change: "in pochi secondi" goes, since no time was measured (`generation.md`, "Numbers only when true"; the same call as "in 1 secondo" in D-058). Palettes alternate dark and light; something new on screen at least every 3 s.

| Beat | Block      | `say`                                                                              | Palette | Scene and mascot                                                      |
| ---- | ---------- | ---------------------------------------------------------------------------------- | ------- | --------------------------------------------------------------------- |
| b01  | Hook       | Ti occupi tu delle autofatture in azienda?                                         | blu     | invoice of OpenAI Ireland, moving on frame 0; highlight "autofatture" |
| b02  | Problema   | Ricopi ancora a mano i dati delle fatture estere?                                  | lavanda | mascot `type` on "mano"; highlight "mano"                             |
| b03  | Pain point | Decine di volte al mese, sempre gli stessi campi.                                  | lavanda | invoice of Figma in dollars enters; mascot `inspect` on "campi"       |
| b04  | Pain point | Tantissimo tempo che togli al resto del lavoro.                                    | notte   | highlight "tempo"; mascot shrug                                       |
| b05  | Soluzione  | Refattura prepara in automatico le autofatture dai documenti dei fornitori esteri. | azzurro | app, upload; mascot `upload` on "documenti"                           |
| b06  | Soluzione  | Carichi il PDF, legge i dati e l'autofattura è pronta.                             | azzurro | app, processing                                                       |
| b07  | Soluzione  | Tu controlli e confermi.                                                           | azzurro | app, review, focus on the button                                      |
| b08  | CTA        | Lascia la tua email e ricevi subito l'accesso                                      | viola   | mascot `send` on "email"; highlight "email"                           |
| b09  | CTA        | alla prova gratuita, senza carta di credito.                                       | viola   | highlight "gratuita"; mascot wave                                     |

About 73 words: at the house voice's 3.4 to 3.6 words per second, about 21 s of voice, then the 2.4 s closing, about 24 s in all (Edoardo's outline: 25 s).

### Docs

D-059 in `docs/decisions.md`; an "Ads" section in `guidelines/generation.md` (what an ad is, where it lives, its rules); the ad's lines in `CLAUDE.md` (structure, commands, how an ad is made).

## Left to the builder

- The data on the invoice cards (numbers, amounts), true in format and marked as examples where it matters, with the suppliers' sources in `post.json`.
- Mascot gestures beyond the table, as the planner and the 3 s rule allow.
- The crop offset (285 by default) if the mascot's feet or the headline sit badly in the 4:5 frames.
- The proposed primary text and the ad's name.
