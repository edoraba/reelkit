# Reels that keep people watching: design

Date: 2026-11-23. Status: approved by Edoardo on 2026-11-23; built the same day (see the execution log `docs/superpowers/plans/2026-11-23-retention-reels-log.md`). Section 4 framing changed after the first build (Edoardo). Brings forward parts of Phase 1 (scripts, self-review) and Phase 3 (scenes).

## Intent

The reels exist to bring people to Refattura: the viewer should try it and sign up on refattura.it. Some reels can be purely informative on what Refattura deals with (TD17, TD18, TD19, reverse charge, deadlines), but every reel must keep the viewer on screen until the end, and today it does not: "per tenere un utente incollato allo schermo serve qualcosa di più" (Edoardo, 2026-11-23). He asked for an opening hook, a more pressing and faster pace, and cheerful music (done in D-036).

What the first reel (`2026-11-24-td17-servizi-esteri`) shows, measured on 2026-11-23:

- 25 s, every beat with the same composition: paper scene, headline, mascot. Nothing else ever enters the frame.
- The first frame is the mascot waving; the hook ("Paghi Google Ads o Canva con la partita IVA?") is honest but puts nothing at stake.
- 3.0 spoken words per second, 4.2 s of silence in all (17%), pauses up to 0.48 s.
- Refattura appears as one sentence; the product is never seen working.
- Accuracy: Refattura's own supplier guides (`refattura/src/content/suppliers/index.ts`) say Google Ads "dipende" (Irish or Italian entity) and do not cover Canva. The hook names two suppliers we cannot vouch for.

## Goals

1. A hook that works in the first 1.5 s, in words and in picture.
2. A faster, pressing pace: tighter voice, shorter pauses, no static stretch.
3. Something new on screen every few seconds that explains the point: a kit of animated explainer scenes.
4. A product scene with the real Refattura interface, rebuilt with realistic placeholder data, for the reels that aim at sign-ups.
5. Automatic self-review checks that measure all of the above (and the copy rules of D-035) before a post can be `ready-for-review`.
6. The TD17 reel rewritten on the new rules as the test bench.

## Non-goals

- Fixed formats per rubric (approach C below): later, once there are first retention numbers.
- Covers and carousels (Phase 4), even though the scene kit will serve them.
- Publishing, analytics, A/B tests (Phase 6).
- New alternative mascot scenes.
- Live data from Refattura: the interface is rebuilt, never captured from the running app.

## Anti-goals (failure even if it works)

- Hype or clickbait that breaks "Selling without overselling" (D-035): invented statistics ("il 90% sbaglia"), fake urgency, promises not measured on the product.
- A product scene that does not look like the app people find after signing up: the reel must not sell a different product.
- Real people's data on screen, or a tax statement that is wrong for the supplier named.
- Clutter: more than two things moving for attention at once, or a card over the headline or the mascot.
- Text too small to read on a phone.
- The mascot reduced to decoration: it stays the guide and interacts with the new scenes.

## Constraints

- Cut-paper direction (D-020 to D-028, D-037 digits), colors only from `@reelkit/brand` tokens, motion on twos, determinism through `seededRandom(postId, ...)`.
- Safe zone 1080x1920: top 250, bottom 480, left 64, right 150 (`safeZone`). Headline area from y 480; kicker at y 418; mascot feet at y 1634, roll top at about y 1172.
- Files as the source of truth; the planner and the video read and write JSON in the post folder.
- Free services only: one Gemini TTS request per reel (D-029), whisper.cpp local, Freesound CC0.
- The Refattura repository is read-only from here; the interface is rebuilt from `DESIGN.md` and its components.
- Tax accuracy rules of `guidelines/generation.md` stay in force.
- Remotion 4.0.544; render on the GPU (about 40 s per reel).

## Approaches considered

- **A. Only pace and writing.** Hook rules, open loop and payoff, faster voice, tighter pauses, checks. Quick; the reel stays visually the same from start to end, which is the main reason it bores.
- **B. A plus animated explainer scenes and a product scene (chosen by Edoardo, 2026-11-23).** The scene kit the guidelines already list but never built (counter, notification, A/B cards, calendar, stamp, struck text), plus the foreign invoice and the Refattura interface. A visual change every couple of seconds and a real product moment. More work; the pieces serve every reel and later the carousels.
- **C. Fixed formats per rubric on top of B.** "Errori da evitare" opens on the penalty, "A o B?" leaves a second to answer, "Lo risolve Refattura" is a demo. Useful once B exists and the first numbers show what works; fixing formats now risks fixing the wrong ones.

Product scene: **the real interface, filled with many realistic placeholder records** (Edoardo), not a paper version.

## Design

### 1. The goal of a post

`post.json` gets `goal: "signup" | "inform"`. A `signup` reel must contain the product scene and end on the CTA "refattura.it"; an `inform` reel explains a topic and still closes on the logo card with refattura.it (D-033), without a product scene required.

### 2. Arc, hook and pace (rules in `guidelines/generation.md`)

Arc: hook, stake or problem, explanation with scenes, concrete example, product moment (signup) or practical takeaway (inform), payoff of the hook, CTA, closing.

Hook (beat 1):

- The first word is spoken by 0.3 s; the first frame is already in motion (a scene card entering or the mascot mid-action). No greeting, no wave, no logo intro.
- At most 12 words; the whole hook headline is on screen by 1.5 s.
- It puts something at stake that the viewer recognizes: money, a penalty (with its rule and source), a mistake, a situation from their week ("Ti arriva la fattura di Meta Ads senza IVA?"). Always true, never an invented number.
- Optional open loop: a promise in the first two beats that the reel pays off before the CTA. The script marks it with `payoff` (script level: the id of the beat that pays it off, before the CTA); the check only verifies that this beat exists and comes before the last one, the fit of the payoff is Edoardo's to judge.

Pace:

- 25 to 45 s of voice. At least 3.4 spoken words per second over the speech (the TD17 has 3.0).
- Voice: the house style prompt (`VOICE_STYLE`) asks for a brisk, energetic creator pace; check the current Gemini TTS documentation for pace control before changing it.
- Pause tightening: after `pipeline tts` and before `align`, inner pauses are only ever shortened, by cutting silence in their middle (the reverse of the mascot stretch, same click-free cut): to 180 ms after a full stop, question or exclamation mark, to 120 ms after a comma, to 100 ms elsewhere; leading silence to 100 ms. The mascot planner may still add room for a trigger (D-032).
- If the tightened voice is still under 3.4 words per second (on the TD17 voice, cutting the pauses alone reaches about 3.3): first the script and the style prompt (a new script is a new request anyway, within D-029's budget); as a last step a speed-up of at most 1.10 with the pitch kept (ffmpeg `atempo`), applied before `align` so lip sync and fingerprints follow. Edoardo judges the result by ear.
- Visual rhythm: never more than 3 s of voice without a visual event. Events: a scene card entering or changing state, a palette change, an authored mascot action. A new headline alone does not count.

### 3. Explainer scene kit

A beat may carry one `scene` (new optional field in the script schema, with its own data), entering on a word of the beat (`at`, default its first word) and staying until the next scene, the next palette change or the end of the beat sequence it declares (`until`, a later beat id). Kinds, all in the cut-paper finish (sticker border, boiling edge, motion on twos), colors from the current palette:

| Kind                    | Data                                                                                                                         | What it does                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `counter`               | `from?`, `to`, `unit` (`€`, `%`, none), `label?`                                                                             | Digits roll to the value (headline digits, D-037); a stamp-like thump at the end |
|                         |
| otification`            | `sender`, `lines[]`, `app?` (mail, chat)                                                                                     | A phone notification or chat bubbles; each line pops on the word that names it   |
| `choice`                | `a`, `b`, `pick?`                                                                                                            | Two cards side by side; the voice's choice lifts, the other dims                 |
| `calendar`              | `month`, `day`, `label`                                                                                                      | A month page; the day gets circled by hand                                       |
| `stamp`                 | `word` (`SANZIONE`, `OK`, `SCADUTA`, `INVIATA`)                                                                              | A rubber stamp slams on the scene; can pair with the mascot `stamp` action       |
| `strike`                | `wrong`, `right`                                                                                                             | The wrong text is struck through, the right one written above                    |
| `invoice`               | `supplier`, `country`,                                                                                                       |
| umber`, `amount`, `vat` | The foreign supplier invoice as the viewer receives it (no Italian VAT), built like Refattura's `showcase/invoice-sheet.tsx` |
| `app`                   | see section 4                                                                                                                | The Refattura interface                                                          |

Placement: inline scenes live in the stage between the headline bottom and the mascot top, inside the safe zone; at most one scene card plus the headline plus the mascot at any time. The planner knows each card's box (section 5).

The headline stays the spoken text (`say`, revealed word by word), so the voice, the alignment and the word counts do not change. Today a beat takes 3 or 4 lines at 112 px and leaves under 100 px above the mascot, so while a beat has a scene the headline switches to a compact size (about 76 px, at most 3 lines, the highlight label kept), which leaves the card about y 760 to 1150. Beats with a scene should be short (4 to 9 words); the check warns above that.

Sound: each kind declares an SFX tag for `pipeline sound` (stamp `stamp`, notification `pop`, counter a short tick run, app success the existing `sting` or a new tag fetched with `audio-fetch`).

### 4. The product scene (`app`)

The Refattura web app rebuilt in React inside the video, faithful to `refattura/DESIGN.md` and `src/app/globals.css` (tokens copied into `@reelkit/brand` as a separate `refatturaApp` set, read-only source), shadcn-like components (button 36 px, badge 20 px with 15% tint, cards with 1 px border, radius 8/12), Inter, Bricolage Grotesque for page titles, DM Mono for codes, Lucide icons, the real `logotype.svg`.

States, each a screen of the real flow (labels exactly as in the app):

- `upload`: "Elabora le fatture", stepper "Carica" / "Elabora", dropzone "Trascina i PDF qui"; PDF rows arrive with a progress bar and a green check.
- `processing`: "Elaborazione in corso", "3 di 5 fatture", rows whose badges move from "Analisi AI in corso" to "Match trovato".
- `review`: "Revisione di …", rows with supplier, number, date, amount, the TD buttons ("TD17 Servizi", "TD18 Beni UE", "TD19 Beni in Italia"), chips "Pronta", the primary button "Crea 5 autofatture".
- `list`: "Fatture" table (File, Fornitore, Importo, Caricata il, Numero, Stato). The destination is **Fatture in Cloud** (Edoardo, 2026-11-23; the app's default): Refattura creates the autofattura in Fatture in Cloud, which sends it to the SdI, and the row shows the SdI result ("Inviata", "In consegna") with the link to Fatture in Cloud, as the real app does.
- `xml` (optional): "Anteprima XML" with the colored code block.

Delivery in the copy: Refattura never transmits to the SdI itself. Voice and screen say it as it is ("la crea su Fatture in Cloud, che la invia allo SdI"), never "Refattura la manda allo SdI"; the `INVIATA` stamp sits on the SdI result that Refattura shows. Fatture in Cloud is named where the app names it and, when needed, in the voice. This rule goes into `generation.md` (Tax accuracy).

A beat sets the state (`scene: { kind: "app", state: "upload", focus?: "dropzone" }`); consecutive `app` beats keep the window and move between states with the app's own motion (no paper transition inside the window).

Framing (**changed on 2026-11-23 after the first build, Edoardo**): the first build showed the desktop app (1440 px, with its sidebar) in a window with a camera zooming at 2x on the region the voice talked about; on the vertical frame it cut away most of every screen (rows, the amount column, the button alone in a corner). The scene is now **cards drawn for the vertical frame with the app's own look**: the same tokens, components, icons and labels, no sidebar and no camera. Each state is one composition laid out at the app's CSS sizes on a canvas of 433 x 300 px and drawn at 2x in the window area (about y 560 to 1160), so body text is 28 px on the frame:

- `upload`: the page title "Elabora le fatture", the dropzone "Trascina i PDF qui", three PDF rows that land one after the other (when the mascot's tossed PDF arrives) with their bar and green check;
- `processing`: the progress card "Elaborazione in corso", "3 di 5 fatture", rows whose badges move from "Caricata" and "Analisi AI in corso" to "Match trovato";
- `review`: "Revisione di …" with one invoice as its review card (chip "Pronta", supplier, amount, number and date, the TD buttons with TD17 chosen) and the primary button "Crea 5 autofatture", pressed;
- `list`: "Fatture" with three autofatture (supplier, amount, number, TD) whose badge moves from "In creazione" to the SdI result, the link icon to Fatture in Cloud and "Fatture in Cloud" under the card;
- `xml`: "Anteprima XML" with the invoice pills and the colored code.

Consecutive `app` beats share one sheet (sticker border); every state slides its card in over the previous one. `focus` is kept in the schema but only `upload` uses it (the PDF lands on the dropzone). Above the sheet the spoken text runs as a karaoke line of 2 to 4 words; the mascot steps to the right end of the lane. Not identical screenshots, but every element a user meets after signing up is there with its name, so the anti-goal "a different product" holds.
Placeholder data (`packages/video/src/app-ui/data.ts`): a month of a fictitious buyer (a small studio or agency with a made-up name and a made-up P.IVA that fails the checksum, never a real person or company), 8 to 15 invoices from suppliers that Refattura's supplier guides list as needing an autofattura: Meta Platforms Ireland, OpenAI, Adobe, Stripe, SumUp, LinkedIn Ireland, Figma, Notion, plus one fictitious EU goods supplier for a TD18 (as in Refattura's `showcase/review-rows.ts`). Suppliers keep their real names, and their VAT numbers only where Refattura's guides list them (otherwise the country alone); invoice numbers, dates and amounts are invented in their real formats ("42/AF", dd/mm/yyyy, "1.240,00 €", `IT{piva}_{base36}.xml`). Never AWS, Google Workspace or Microsoft (they bill with Italian VAT, no autofattura).

Upkeep: the scene mirrors today's app; `docs/decisions.md` records the Refattura commit it was rebuilt from, and the scene is rechecked when the app's flow or look changes.

### 5. The mascot with the scenes

- The planner reads each scene's box and treats it as an obstacle: the mascot, its props and hops never cover a card (same rule as the headline).
- New gaze target `card`; when a card enters, the mascot looks at it (automatic layer).
- New authored action `upload`: the mascot holds a PDF sheet and tosses it into the dropzone of an `app` scene in state `upload` (SFX `swish`). `point` aims at the card when the beat has one.
- During a tall `app` scene the mascot walks to a side spot (left or right lane end, whichever the window leaves free) and comes back after it.

### 6. Self-review checks

`pnpm pipeline check <id>` prints errors and warnings and writes `out/check.json`; `pnpm pipeline ready <id>` runs it and moves the post to `ready-for-review` only without errors (`approved` stays Edoardo's). Text and timing checks run without a render; render checks run when `out/reel.mp4` exists and is newer than every input.

Errors:

- em dash anywhere in `post.json` or `script.json`;
- formula contrasts, stock framing and intensifiers of D-035 in the voice text, screen text or caption (Italian rules ported from Redo's `ai-style.ts`, with the reel exceptions: the A or B question, informative short sentences, the CTA);
- hype words of D-035 ("rivoluzionario", "incredibile", "il migliore", "magia", "zero stress", "in un click", "100%");
- voice shorter than 25 s or longer than 45 s; fewer than 3.4 words per second; first word after 0.3 s; hook beat over 12 words;
- an inner pause longer than 300 ms that is not a planned stretch;
- more than 3 s of voice without a visual event;
- `goal: signup` without an `app` scene, or a last beat without "refattura.it";
- a scene card or headline box outside the safe zone, or overlapping the mascot or another card (from the planner geometry);
- stale `words.json`, `mouth.json`, `mascot.json` or `sound.json` (fingerprints), or a render older than its inputs;
- sources missing, or checked more than 120 days before the publication date;
- render: integrated loudness outside -14 ±1 LUFS or true peak above -1 dBTP (ffmpeg `ebur128`); the return transcription of the mix (whisper) hearing less than 90% of the spoken words.

Warnings:

- the other style signals of D-035 (model lexicon, colon one-liners, triads, questions answered at once, uniform sentence length), with the sentence;
- a supplier named in the copy that is not in the list of suppliers needing an autofattura (copied from Refattura's supplier guides into `@reelkit/schema` data with the date it was copied);
- a caption whose first line is over 125 characters or that does not end with a question.

`generation.md` "Self-review" is rewritten around this command; what it cannot measure (taste, the fit of a joke) stays with Edoardo.

### 7. The TD17 reel as the test bench

Rewritten as a `signup` reel on the new rules: a hook on a supplier that really needs a TD17 (Meta Ads, for instance), the foreign `invoice` scene, a `counter` for the VAT to integrate (a marked example), the `app` scene from upload to "Inviata" with the mascot's `upload` gag, an A or B question, CTA. New voice, lip sync, mascot plan, sound, render, `pipeline check` clean, then Edoardo's review.

### 8. How to verify

- Lab composition `render:scenes`: every scene kind and every `app` state on the six palettes, rendered as stills and one short reel.
- Fidelity of the product scene: Refattura run locally (Edoardo allows it, 2026-11-23) with its local database and test data, the five screens captured in the browser and compared side by side with the `render:scenes` stills. Running it must not change any tracked file of the Refattura repository; the local setup follows its own README, with test credentials from its seed or example files only.
- Extracted frames of the TD17 render at the hook, at each scene entry and in the app scene, read at phone size.
- `pipeline check` on the old TD17 must fail on pace, hook and visual rhythm; on the new one it must pass.
- Edoardo watches the new TD17 on a phone.

### 9. Work blocks

1. Rules and pace: `generation.md` (arc, hook, pace, rhythm), `post.goal`, voice style, pause tightening, `pipeline check` text and timing checks, `pipeline ready`.
2. Scene kit: schema `scene`, the inline kinds, Reel layer, planner obstacles and gaze, SFX tags, `render:scenes`.
3. Product scene: app tokens, the rebuilt screens, placeholder data, camera, the `upload` gag.
4. TD17 rewritten end to end, render checks (loudness, return transcription, freshness), review.

## Decided

- Approach B (Edoardo, 2026-11-23).
- Real Refattura interface, filled with many realistic placeholder records (Edoardo, 2026-11-23).
- Delivery through Fatture in Cloud, with the SdI result shown in Refattura (Edoardo, 2026-11-23).
- Refattura may be run locally to compare the rebuilt screens (Edoardo, 2026-11-23).
- Reels aim at sign-ups on refattura.it or inform on Refattura's topics; both must hold the viewer (Edoardo, 2026-11-23).
- Cheerful music only (D-036), headline digits from Shantell Sans (D-037), copy rules (D-035).

Calls made in this document, open to Edoardo's correction:

- `goal` field with `signup` and `inform`; product scene required only for `signup`.
- 25 to 45 s, at least 3.4 words per second, pauses shortened to 180 ms, 3 s maximum without a visual event, first word by 0.3 s, hook at most 12 words.
- Real supplier names and their public VAT numbers in the placeholder data; buyer, invoice numbers and amounts invented; suppliers limited to those Refattura's guides say need an autofattura.
- The checks that are errors and those that are warnings, as listed.
- The mascot's new `upload` gag and the side step during the app scene.
- (After the first build, Edoardo) the product scene as vertical app cards instead of the cropped desktop app.
- The headline stays the spoken text: compact size (about 76 px) while a beat has a scene, a karaoke line of 2 to 4 words above the app scene.
- Pauses cut to 180, 120 or 100 ms by punctuation; a speed-up of at most 1.10 only as a last resort, judged by ear.
- Fatture in Cloud named in the voice when the sentence needs it, not only on screen.

## Left to the builder

- Exact animations of each scene kind, their timing curves and SFX files.
- Pixel layout inside the stage and the app window, within the safe zone and the 28 px minimum.
- How the app screens are split into components, and the camera path between focus regions.
- How the style rules are ported (shared code or a copy of the Italian rules), as long as the results match Redo's on the same text.
- The algorithm of the pause tightening, as long as it is click-free and deterministic.
