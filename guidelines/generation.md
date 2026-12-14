# Generation rules

> **DRAFT, to be approved** (written 2026-11-17, brought in line with the reels on 2026-11-25). Re-read this file before every script. Every recurring feedback from Edoardo becomes a rule here, with the date.

## Goal, length and arc (Edoardo, 2026-11-23; D-038)

Every reel must keep the viewer on screen until the end. `post.json` says what it is for:

- `goal: "signup"`: bring people to try Refattura and sign up on refattura.it. It must show the product scene (the real interface) and end on the CTA.
- `goal: "inform"`: explain a topic Refattura deals with (TD17, TD18, TD19, reverse charge, deadlines). The product scene is optional; the closing card still carries refattura.it.

Arc: hook, stake or problem, explanation with scenes, concrete example, product moment (signup) or practical takeaway (inform), payoff of the hook, CTA, closing with tagline and logo.

- **Hook (beat 1)**: at most 12 words, the first word spoken by 0.3 s, the first frame already in motion (a scene card entering or the mascot mid-action). No greeting, no wave, no logo intro. It puts something at stake the viewer recognizes: money, a penalty (with its rule and source), a mistake, a situation from their week ("Ti arriva la fattura di Meta Ads senza IVA?"). Always true, never an invented number.
- **Open loop** (optional): a promise in the first two beats that the reel pays off before the CTA; `script.json` names the paying beat in `payoff`.
- **Length and pace**: 25 to 45 s of voice, at least 3.4 spoken words per second. The house voice speaks rapidly; `pipeline align` cuts every pause to 180 ms after a full stop, 120 ms after a comma, 100 ms elsewhere. A speed-up (`align --tempo`, at most 1.10) only with Edoardo's ear.
- **Time to read** (Edoardo, 2026-11-25: the sentence changed before he could finish reading it): headlines of at most 45 characters and at most 20 characters per second on screen; a sentence too long to read becomes two beats. Never put silence into the voice to make room for reading: in a single Gemini take it cuts into the words and breaks the delivery (D-042, rejected by ear). Every headline word appears 0.6 s before the voice says it, never before its headline starts, so the whole headline stays on screen longer before it changes (D-045, approved by Edoardo); `pipeline check` warns when a whole headline lasts under 0.5 s. Shorter headlines and a voice made of separate takes were tried and dropped (D-043, D-044).
- **Visual rhythm**: never more than 3 s of voice without a visual event: a scene card entering or changing state, a palette change, an authored mascot action. A new headline alone does not count. A beat of 10 or more spoken words lasts about 3 s: give it an authored action on a word in its middle (`mascot.at`), not only an event at its start (first rubric reels, 2026-11-25: every one failed this before the gestures moved there).
- The CTA points to the site: "refattura.it" on screen, spoken "refattura punto it" (the pronunciation pass does it). Never "link in bio" (Edoardo, 2026-11-18).
- No rubric label on screen (Edoardo, 2026-11-27, D-047): the rubric stays in `post.json` and in the caption.

## Beats

- One idea per beat, 4 to 14 spoken words.
- Every beat has a visual change: a scene card entering or changing state, a palette change, a mascot action or pose.
- No beat shorter than 0.8 s or longer than 5 s without a visual change.
- Something new on screen every 2 to 3 s (see "Visual rhythm"); the palette changes only when the concept changes.
- Time references (`at`) always point to spoken words, never to seconds.

## Writing for the voice

- Short sentences, at most one subordinate clause.
- `say` is the screen text only ("TD17", "500 euro", "refattura.it"): the pronunciation pass (`spoken()` in `packages/pipeline/src/tts/pronounce.ts`, D-030) writes what the voice reads ("ti di diciassette", "cinquecento euro", "refattura punto it"). A new acronym, brand or code goes in its lexicon before the `tts`, and `pipeline align` prints the words to check.
- No unexplained acronyms. First time: "il TD17, cioè l'autofattura per i servizi dall'estero" (TD17, i.e. the autofattura for services from abroad).
- Punctuation drives the pauses: full stop for a full pause, comma for a breath.
- Never the em dash, neither in the speech nor on screen.
- Use "tu" (informal you), direct tone, irony about bureaucracy and never about the reader.

## Selling without overselling (Edoardo, 2026-11-23)

The reels exist to bring people to Refattura, so the copy sells; it does it with facts from the viewer's week, never with hype. Applies to voice, on-screen text, captions, the sources line and covers.

- **Concrete over adjectives.** Say what happens ("carichi il PDF e l'autofattura è pronta"), not what the product is ("la piattaforma innovativa per le autofatture"). No "rivoluzionario", "incredibile", "il migliore", "magia", "zero stress", "in un click", "100%".
- **Numbers only when true.** A time or a saving ("in 30 secondi", "risparmi 2 ore") only if measured on Refattura and noted in `post.json`; tax amounts only as marked examples (see Tax accuracy).
- **The viewer's situation first.** The Canva invoice that arrives every month, the accountant asking for the data, the supplier who does not reply: things a freelancer recognizes. Details that only the Refattura team knows (real cases, what clients ask) are worth more than any phrasing.
- **One promise per reel**, checkable in the product, after the problem is clear. Refattura is named once.
- **Fear only with facts.** A penalty is cited with its rule and source, never "rischi grosso".
- **One plain CTA**: one action, one verb, "refattura.it". No invented urgency ("solo oggi", "affrettati", "non perdere").
- **No plan numbers** (Edoardo, 2026-12-03): never write how many autofatture are free, nor the prices of the plans; they change ("forse le alziamo"). Say what Refattura does, and send to refattura.it for the rest.

## Writing like a person

Models repeat a few phrasings far more often than people do, and readers notice them. These rules come from the style check of Redo Content (`redergo-hub`, `apps/api/src/modules/content/checks/ai-style.ts`, calibrated on Italian articles written by hand against published generated texts; recalibrated every six months: keep this list in step).

- **No formula contrasts**: "non è X: è Y", "non X, ma Y", "non solo... ma anche", "più che X, è Y".
- **No stock framing**: "vale la pena", "il punto è", "la verità è", "ecco perché", "ecco come", "in sintesi", "in poche parole", "fa la differenza", "la buona notizia", "il segreto", "la chiave", "il bello è", "il problema è", "due cose", "tre cose", "passo dopo passo", "senza dubbio".
- **No intensifiers**: "davvero", "veramente", "assolutamente", "decisamente", "incredibilmente".
- **Avoid the model lexicon**: "inoltre", "tuttavia", "fondamentale", "cruciale", "significativo", "garantire", "valorizzare", "panorama", "sfida", "approccio", "innovazione", "in continua evoluzione", "a 360 gradi", "ruolo chiave", "in un mondo in cui".
- **No question answered at once** ("Il risultato? ...", "Il TD17? Lo fai tu."). The A or B question to the audience is fine: nobody answers it in the reel.
- **No verdict closers**: a sentence of four words or fewer that judges what was just said ("Semplice.", "Tutto qui.", "Fatto."). Short sentences that carry information ("Esempio: 120 euro.") and the CTA are fine.
- **No colon one-liners** with a punchline after the colon; labels ("Esempio:") are fine.
- **No triads as rhythm** ("veloce, semplice e sicuro"); a real list of three things is fine once.
- **Vary the sentence length.** All sentences of the same length read as generated.
- Rewriting with a model "from scratch" brings the same habits back: fix the flagged sentences one by one, keeping facts, numbers and sources identical.

## Language for everyone (Edoardo, 2026-11-27)

Instagram and TikTok are seen by freelancers and small businesses who never studied VAT: they know the word "autofattura", not the codes and terms of the Agenzia delle Entrate. Every text (voice, screen, cards, covers, captions) uses the words they use; a technical word stays only when nobody can do without it, and then it is said what it is.

- **Autofattura first, the code after.** A TD code is never the subject of a hook, a cover or a giant word on its own: say "autofattura" and then, if the code matters, "il codice TD17" ("Paghi un software tedesco. Che codice metti nell'autofattura?", not "Software tedesco. TD17 o TD18?"). Inside a reel or a carousel that already said "autofattura", the code alone is fine.
- **Plain words** for the jargon of the forms, as `pipeline check` suggests (`jargon` warning): "aggiungi tu l'IVA" or "fai l'autofattura" for integrare; nothing or "l'IVA la paghi tu" for reverse charge; "all'Agenzia delle Entrate" for allo SdI; "merce" for beni; "importo" for imponibile; "recuperare" for detrarre; "azienda estera senza sede in Italia" for non stabilito; "fornitore" and "tu" for cedente, prestatore, cessionario, committente.
- **Shorter beats the exact term**, as long as the statement stays true: when the plain word would change the rule (a date, a condition), keep the precise word and explain it in a few words, or leave the detail to the caption and the source.
- `pipeline check` warns `td-code-alone` when a hook, a cover title, a carousel's first slide or the caption's first line has a TD code without "autofattura".

## Tax accuracy

- Every regulatory statement must be correct and up to date at the publication date.
- If you are not sure, check official sources (Agenzia delle Entrate: regulations, circulars, technical specifications of the electronic invoice) and note source and verification date in `post.json`.
- If you cannot verify, do not use the statement.
- Never promise savings or tax outcomes; numeric examples are clearly marked as examples.
- **Delivery** (Edoardo, 2026-11-23): Refattura creates the autofattura on Fatture in Cloud, which sends it to the SdI. Say it as it is, in plain words ("la crea su Fatture in Cloud, che la invia all'Agenzia delle Entrate"; the SdI is the Agenzia's system), never "Refattura la manda all'Agenzia".
- **Suppliers**: name only suppliers that Refattura's guides list as needing an autofattura (SUPPLIER_GUIDES in @reelkit/schema): Meta Ads, OpenAI, Stripe, Adobe, Figma, Notion, LinkedIn, SumUp. Google Ads depends on the invoicing entity; AWS, Google Workspace and Microsoft invoice with Italian VAT. A reel whose point is that a supplier needs no autofattura may name it, with the supplier's own page as source; the `supplier` warning of the check is then expected.
- **Topics from Refattura's blog**: a reel may start from an article of `refattura/src/content/posts/` (same facts as the site), but every regulatory statement is checked again on the primary source (Normattiva, Agenzia delle Entrate, the supplier's page), never on the article alone.

## On-screen text

- The headline of each beat is its `say`, appearing word by word just ahead of the voice (0.6 s, D-045; brand.md, Typography); smaller when a scene card sits under it, at most 3 lines (`pipeline check` refuses a fourth). The product scene shows a karaoke line of 2 to 4 spoken words instead.
- One highlighted word per beat (`highlight`), on the cut-paper label (D-028). The app beats have none.
- The highlighted word never wraps onto a line apart from the punctuation that follows it.

## Scenes (D-038)

A beat may carry one `scene` in `script.json`, entering on a word of the beat (`at`, default its first word) and staying until the beat ends, or until the end of the beat named in `until`, cut by the next scene or the next palette change. Covered beats get the compact headline and the card sits under it.

| `kind`         | Data                                                      | When                                                      |
| -------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| `invoice`      | `supplier`, `country`, `number`, `amount`, `vat`          | The foreign invoice as the viewer receives it             |
| `counter`      | `to`, `from?`, `unit` (`€`, `%`), `label?`                | An amount, a share, a count (examples marked as examples) |
| `notification` | `sender`, `lines` (1 to 3), `app` (mail, chat)            | A person writes, the accountant asks, a supplier replies  |
| `choice`       | `a`, `b`, `pick?`                                         | A comparison, the A or B question to the audience         |
| `calendar`     | `month`, `day`, `label`                                   | Deadlines and dates (with their source)                   |
| `stamp`        | `word`: SANZIONE, OK, SCADUTA, INVIATA                    | A clear outcome                                           |
| `strike`       | `wrong`, `right`                                          | A common mistake and the right version                    |
| `app`          | `state` (upload, processing, review, list, xml), `focus?` | The real Refattura interface, for signup reels            |

- One scene at a time; beats with a scene keep 4 to 9 words (the app beats show a karaoke line instead and have no limit).
- A `counter` needs about 2 s to roll to its value: let it enter on the first word of its beat (no `at`), or the card leaves before the number is reached.
- An `invoice` from a US supplier takes `currency: "USD"` and prints "$200.00"; the spoken text says "dollari".
- The product scene: consecutive `app` beats share one window; states in the order of the real flow (upload, processing, review, list); `focus` frames a region (`dropzone`, `files`, `button`, `row`, `badge`). The mascot steps aside and can `upload` the PDF on its word (state upload, focus dropzone).
- The first beat's card is already moving on frame 0, and the hook's words lead the voice so the whole hook is on screen by 1.5 s.
- Suppliers and data on cards follow "Tax accuracy": only suppliers that need an autofattura, invented numbers in real formats, examples marked.

## Mascot in the beat

The mascot is planned by `pnpm pipeline mascot <id>` (D-032): an automatic layer keeps it alive (weight shifts, hops, a look at the headline and the label, a reaction on the highlighted word, a foot tap in long stretches, a walk or a lean on a side motif now and then). The script adds only what the automatic layer cannot know:

- `mascot.pose`: `neutral`, `arms-up`, `wave`, `point`, `shrug`, `think`, `hold`, `lean`, `lean-r`, `hide`, `type`, `stamp`, `walk`, `push`, `pull`. Without one the beat goes back to idle.
- `mascot.action` (and optionally `mascot.at`, a word of the beat): `stamp` on an outcome, `type` on an amount, `send` when something goes to the SDI or to someone, `inspect` on a check, `point` at a key line, `water` and `hide` with a side motif of the scene (the planner refuses them when the scene has none). At most one action per beat, a few per reel.
- `transition.trigger` on the first beat of a scene: `scissors` (cut), `blow` (bloom), `pull` (the mascot runs across pulling the new sheet). At most 2 per reel, at most one `pull`, never on the first beat; without room the planner falls back to the plain transition and says so.
- `mascot.scene`: a rare alternative scene for one beat (`reading`); at most one per reel.
- The mouth follows the voice through the lip sync (`pnpm pipeline lipsync <id>`, `mouth.json`) and is closed when the voice is silent; the mascot, its props and its marks never touch the headline.

## SFX

Sound is planned by `pnpm pipeline sound <id>` (D-034) after the mascot plan, and never written by hand in the script or the video. Every file comes from the CC0 library, with source and author in the manifests: effects in `assets/sfx` (`pnpm pipeline audio-fetch`, Freesound), music in `assets/music`, only loops Edoardo kept by ear (`pnpm pipeline music-test <id>`, then `music-pick`; dropped loops are listed in `assets/music/rejected.json` and never proposed again).

- **Gestures of the script**: the SFX tag of each script gag (`stamp`, `typing`, `swish` on send, `whoosh-soft` on hide, `water`), on the gesture. Typing and pouring stop with the gesture.
- **Transitions**: bloom `paper-swoosh`, cut `snip` then `paper-tear` as the pieces fall, pull `paper-pull`; a blow trigger adds `puff` just before.
- **Automatic layer**: `hop` and `tap` on the automatic hops and foot taps, quieter than everything else.
- **Closing**: `pop` when the card lands, `sting` on the logo.

Mix rules (in the code, `packages/pipeline/src/audio/sound.ts`):

- the voice of the reel is the reference (every Gemini take has its own level, from about -17 to -22 LUFS): each effect gets its target peak, but its loudest 400 ms never goes over the voice's integrated loudness minus 3 LU (script gestures), 4 LU (transitions), 2 LU (closing) or 10 LU (automatic layer); a dense sound (a chime, a beep, a tear) is far louder to the ear than a click with the same peak (Edoardo, 2026-11-25: some effects too loud, a "digital typing" like an alarm clock). A quiet file is raised by 12 dB at most;
- files dropped by ear never come back (`REJECTED` in `packages/pipeline/src/audio/library.ts`), and searches skip names with beep or alarm;
- every file is placed on its first transient, not on its start;
- two SFX do not start less than 250 ms apart; on conflict the script gesture wins, then the transition, then the automatic layer;
- no SFX over the attack of a highlighted word, except the gesture the script anchors there;
- the same tag does not use the same file twice in a row; variants are seeded by the post id;
- the music is cheerful and lively: it keeps the viewer watching. No piano and no lofi, too slow and sad under a reel (Edoardo, 2026-11-23); the library keeps marimba, upbeat and funk loops;
- a single music loop per reel (seeded on its own, so it stays the same when the events change), 7 LU under the reel's voice before ducking, so about 7 LU under it in the pauses and about 13 LU under it while the voice speaks (ducking of about 6 dB), with fade in and fade out;
- integrated loudness of the mix -14 LUFS (±1), true peak -1.5 dBTP, with one linear gain for the whole reel (two-pass loudnorm), so the balance above is kept; a lookahead limiter at -2.5 dB after it catches the transients AAC lifts (two of the first rubric reels came out at -0.6 and -0.8 dBTP without it).

## Cover (D-051)

Every reel has a cover in the Scena direction (Edoardo, 2026-11-27, from a lab of three): the hook palette, a short title with its highlighted part on the cut-paper label, the reel's own scene card large and slightly turned, the mascot pointing at it, an optional rubber stamp. It is the image of the profile grid and of the Reels tab on Instagram; it is written in `post.json` and rendered with `pnpm pipeline cover <id>` after `render`.

```json
"cover": { "title": "Meta Ads senza IVA?", "highlight": "senza IVA", "stamp": { "word": "TD17", "tone": "ok" } }
```

- **Title**: at most 6 words (error) and about 30 characters (warning), at most 3 lines on the cover (error); the stake of the reel, true for it, often the hook shortened. The copy rules of this file apply (no hype, no verdict closer, no colon punchline, no em dash).
- **Highlight**: one part of the title, on the label (D-028).
- **Card**: always one of the reel's own scenes, the first beat's by default; `"beat": "b03"` picks another when the hook's card does not read as a cover. Never the product scene. A cover cannot show a supplier, amount or code the reel does not.
- **Stamp** (optional): at most 8 characters, `ok` green or `no` red, as on the carousels.
- **Mascot** (optional): `pose` and `eyes`, default `point` and `open`.
- No rubric label (D-047), no small line above the title (D-050).
- Everything that carries meaning inside y 240 to 1680, the 3:4 tile of the profile grid; it must read as a tile about 130 px wide on a phone.
- **The published copy** (D-053, D-055): Buffer Free cannot set a cover, and Instagram, TikTok and LinkedIn take the first frame of the video, so `pipeline cover` also writes `out/publish.mp4`, the reel with its first `COVER_FRAMES` frames (1, 33 ms; 3 if a platform does not show it) replaced by `out/cover.jpg`. The reel itself (`out/reel.mp4`) is never changed; the published copy is what goes to Redo. The TikTok frame of D-051 (`tiktokCoverMs` in `out/cover.json`) is no longer used.
- `pipeline check` refuses a reel without a `cover` block or with a title, highlight or card that breaks these rules, and with a missing or stale `out/publish.mp4` (`publish-missing`, `publish-stale`); it warns when `out/cover.jpg` is older than its inputs (the cover block, `script.json`, `words.json`, `mascot.json`). `pipeline ready` needs a fresh cover and published copy.

## Carousels (D-048)

A carousel is a different way to post, now and then between reels (strategy.md). It is written as `carousel.json` next to `post.json` (`format: "carousel"`), rendered with `pnpm pipeline carousel <id>` into Instagram (1080x1350) and TikTok (1080x1920) slides, then `pnpm pipeline check` and `ready` as for reels. Every slide is a poster in the Manifesto direction: one giant word or number cut from stacked paper, very little text around it.

- **Arc**: a cover with a question or a stake from the viewer's week ("Autofattura: sì o no?"); slide 2 stops the scroll on its own (Instagram may show the carousel again from slide 2 to someone who scrolled past); one idea per slide, examples or verdicts; the last slide is the `cta` (the template prints "refattura.it" and a save or send line).
- **Length**: 6 to 10 slides (the schema takes 4 to 10). About 30 words per slide at most.
- **Giant words**: short, at most about 6 characters ("SÌ", "NO?", "TD17", "22%"). The schema stops more than 8; the check refuses a word too wide for its slot (`big-too-long`), so pick a shorter one.
- **Titles**: at most about 40 characters; the check counts the lines each template has room for (`title-lines`), with the same line breaks the slide draws.
- **Text blocks**: the cover sub (2 lines), the word body (4), each point (2) and the tags body (what is left under the tags) are broken like the titles; a block over its lines is an error (`text-lines`), and so is a word wider than its line (`title-wide`, `text-wide`).
- **Palettes**: never the same palette on two slides in a row (error); dark and light alternated (warning). A cover with two giant words needs a palette with two color sets: every one but Azzurro.
- **No rubric label** on any slide (D-047); the rubric is in `post.json` and in the caption.
- **No small line above the titles** (Edoardo, 2026-11-27, D-050: "toglili proprio tutti"): no overline on any slide; who invoices, which suppliers or which case goes in the title or the body.
- Every statement with its source in `post.json`, as for reels; the caption rules of "Post text" apply.
- **Channels** (D-055, D-056): Instagram gets the Instagram slides as a carousel, TikTok the TikTok slides as a photo post. `pipeline carousel` also writes `out/linkedin.pdf` (the Instagram slides as pages, titled with the post's `title`; `--only linkedin` packs the existing ones), which reaches LinkedIn only through a LinkedIn post that reuses it with its own text ("LinkedIn posts").

| `kind`   | Fields                                                          | When                                             |
| -------- | --------------------------------------------------------------- | ------------------------------------------------ |
| `cover`  | `lead`, `big` (one word, or two set against each other), `sub`  | First slide only                                 |
| `word`   | `title`, `highlight?`, `big`, `body?`, `stamp?`                 | A verdict, a code, an amount: one giant word     |
| `points` | `title`, `highlight?`, `points` (2 or 3), `object?` (magnifier) | Steps or checks, with the magnifier and its word |
| `tags`   | `title`, `highlight?`, `tags` (2 or 3 names), `body?`, `stamp?` | Names that share a verdict (suppliers)           |
| `cta`    | `title`, `highlight?`, `save?`                                  | Last slide only                                  |

`stamp` is `{ "word": "SÌ", "tone": "ok" }` (green) or `"no"` (red), as on the reels' stamps.

## LinkedIn posts (D-056)

LinkedIn speaks to two audiences, and every post is written for one of them:

- **Commercialisti**, the studios that do their clients' autofatture in monthly batches: the words of the forms are their words, so TD codes, "integrazione" and "reverse charge" are fine.
- **PMI e partite IVA**: "Language for everyone" applies as on Instagram and TikTok.

Rules:

- **Every post is unique** (Edoardo, 2026-11-30: "Sempre solo post unici pensati"): never two posts with nearly the same text or image for the two audiences, never one post adapted to the other by changing a few words. A topic that matters to both gets two posts from two different angles (in the lab: the same German supplier with two codes for the commercialisti; who invoices with Italian VAT and who does not for the PMI).
- Each post has an audience and a goal; goals vary from post to post, to learn which work.
- The hook is in the first ~140 characters, what the mobile feed shows before "...altro".
- Facts and sources as everywhere: every regulatory statement with its source, the sources line at the end of the text.
- 0 to 3 hashtags. No engagement bait ("commenta con...", "metti like se...") and no tagging for attention; a sincere question is fine.
- Not every post needs an image; most have one, from the templates of `brand.md`, "LinkedIn".
- Write like a person: LinkedIn lets members report AI-written posts and cuts their reach.
- **Examples are said to be examples**: an image with amounts, dates or an invoice (Il numero, Il caso, Il prodotto) shows examples, never statistics without a source; a slide, the caption or the sources line says so ("Esempio con un fornitore UE", "L'importo è un esempio").

### How a LinkedIn post is made (D-057)

A LinkedIn post is a folder under `<content>/posts/` like the others: `post.json` with `format: "linkedin"`, `audience` (`commercialisti` or `pmi`) and `goal` (`signup`, `inform`, or `recommend`: a commercialista recommends Refattura to the clients, LinkedIn only); `rubric` is optional, no `cover` block (the first image is the post's image). Then one of:

- **A creative of its own**: `linkedin.json` with `postId`, `as` and 1 to 10 `slides`. `"as": "images"` (the default) publishes the images as a multi-image post (more reach on pages; at most 9, Buffer's limit on LinkedIn); `"as": "document"` also packs them as a PDF, published as a document (a swipeable carousel on LinkedIn, the best for steps and checklists, up to 10).
- **Another post's media**: `linkedin.json` with `postId` and `"reuse": { "post": "<id>", "media": "video" }` (a reel's `out/publish.mp4`) or `"document"` (a carousel's `out/linkedin.pdf`), always with a LinkedIn text of its own. Reels and carousels reach LinkedIn only this way.
- **Text only**: no `linkedin.json`.

Run `pnpm content:format` on a hand-written `linkedin.json` (its bytes are fingerprinted), then `pnpm pipeline linkedin <id>` (images in `out/linkedin/`, the PDF in `out/linkedin.pdf`, neither in git; `--scale 0.5` for a quick look), look at the images, then `pnpm pipeline check <id>` and `ready`. A text out of its box stops the render with the slide and the field ("linkedin-overflow: slide 3, columns: runs into the footer"): shorten that text. A post switched to `reuse` or to text only keeps the images and PDF of its earlier creative until `pipeline linkedin` removes them (`check` errors `render-stale` until then).

Every slide has a `bg` (`light`, `grey`, `ink`, `navy`) and a `template`; a `highlight` is a part of its `title`, on the pill. The caps of the schema stop what can never fit; the render's check stops the rest.

| `template`  | Fields                                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `numero`    | `title`, `highlight?`, `big` (at most 4 characters), `unit`, either `timeline` (two `{ date, label }`) or `split` (`base`, `vat`, `share` of the bar, `rate?` 4, 5, 10 or 22, the default), `caption?` |
| `regola`    | `title`, `highlight?`, either `rows` (2 to 4 `{ code, text }`) or `body` and `brands` (1 to 4)                                                                                                         |
| `caso`      | `title`, `highlight?`, `invoice` (`supplier`, `icon?` or `badge?`, `branch`, `number`, `date`, `amount`, `vat`), `note`, `tone` (`ok` green, `no` red)                                                 |
| `confronto` | `title`, `highlight?`, two `columns` (`label`, `tone` `ok` `no` or `code`, `verdict`, 1 to 4 `brands` or `items`)                                                                                      |
| `prodotto`  | `title`, `highlight?`, `screen` (`review` or `xml`, the app states drawn for 4:5), `body`                                                                                                              |
| `checklist` | `kind`: `cover` (`title`, `highlight?`), `point` (`n`, `title`, `body`), `cta` (`title`, `highlight?`, `body`) or `card` (`title`, `highlight?`, 2 to 4 `items`)                                       |

A brand is `{ "name": "Meta Ads", "icon": "meta" }`; `icon` is one of `meta`, `figma`, `google`, `stripe`, `notion` (Simple Icons); without it the tile shows the name, or its initial when longer than three letters.

**When `linkedin-duplicate` fires**, the post says nearly the same thing as another LinkedIn post: on the image (every slide's text and the suppliers' names) or on the text (caption and title), each compared on its own, so a new caption does not save the same image. Write a new angle for the audience, never a rewording. The same media reused twice fails too, and so does a caption close to the one of the post whose media it reuses.

## Ads (D-059)

An ad is a video for Refattura's paid campaigns (the Meta campaign with the instant form, for now): Edoardo hands it to the internal ads team, so it never goes to Redo Content, Buffer or the profile grid. It lives in `<content>/ads/<id>/` and is made like a reel: `post.json` (`format: "ad"`, `goal: "signup"`), `script.json`, then `pnpm pipeline tts`, `align`, `lipsync`, `mascot`, `sound`, `render`, `check`, `ready`. There is no `cover`: the ads team picks a frame in Ads Manager.

- **What the ads team gets**: `out/reel.mp4` (1080x1920) for Reels and Stories, and `out/feed-4x5.mp4` (1080x1350, cut by `render` from y 320, never in git) for the feeds; `pnpm pipeline render <id> --only feed` cuts it again from the reel as it is, on a new PC.
- **Length**: 15 to 30 s of voice (the outlines run about 25 s with the closing); the reel rules of pace, hook and visual rhythm apply as they are.
- **The voice starts at 1 s** (the ads team, 2026-12-03: with the voice on frame 0 the first words, "Ti occupi tu", got lost): `"voiceDelayMs": 1000` in `script.json`, which `align` turns into silence before the voice, so lip sync, mascot, sounds and render follow. The first second shows the hook card moving and the mascot, with the music; the headline comes with the voice. `check` allows the first word up to the delay plus 0.3 s, for an ad only.
- **The CTA is the campaign's form** ("Lascia la tua email..."): no "refattura.it" in the last beat. The closing is the reels' one, with the logo and refattura.it.
- **Meta's overlays**: no text in the top 14% (269 px) or the bottom 35% (from y 1248) of the 9:16 frame; the reel layout already keeps every text between y 480 and 1172. Look at the frames anyway, with the two lines drawn on the review sheet only.
- **No Meta invoice on screen in a Meta ad**: the cards use other suppliers of Refattura's guides (OpenAI, Figma, Notion, Adobe), and the product scene of an ad shows a month without Meta's invoices on its own, so Meta's review does not read a use of its brand.
- **Edoardo's outline is the copy**: keep his words; change only what breaks a rule here (an unmeasured time, a beat over 14 words) and say so in the log.
- `post.json`: no rubric, no hashtags (`hashtags-ad`), `title` as the ad's name for the team, `caption` as a proposed primary text (its first line within 125 characters, what Meta shows), sources and the sources line as on a reel.

## Post text

- Caption: hook in the first line, at most 3 short paragraphs, closing question (Instagram and TikTok; LinkedIn posts have their own rules, "LinkedIn posts").
- 3 to 5 relevant hashtags on reels and carousels (`pipeline check` errors `hashtags`), 0 to 3 on LinkedIn posts.
- The sources line (`sourceLine` in `post.json`): the last line before the hashtags, "Fonte: ..." or "Fonti: ...", short, the source's name and its edition or date, no link (links are not clickable in Instagram and TikTok captions). Every post with `sources` has one; the full list with links stays in `sources`, for the reviewer. It replaces the first comment, a paid feature on Buffer (spec `docs/superpowers/specs/2026-11-30-publishing-design.md`).
- Published text on every channel: caption, a blank line, the sources line, a blank line, the hashtags; at most 2200 characters together (`pipeline check` errors `caption-long`).

## Self-review

`pnpm pipeline check <id>` measures everything a machine can (D-038) and writes `out/check.json`:

- **errors**: the em dash; formula contrasts, stock framing, intensifiers and hype words; voice length, pace, first word, hook length; pauses over 300 ms; more than 3 s without a visual event; a signup reel without the product scene; a last beat without "refattura.it"; stale `words.json`, `mascot.json`, `mouth.json` or `sound.json`; a missing or stale published reel (`publish-missing`, `publish-stale`); caption, sources line and hashtags over 2200 characters (`caption-long`); sources missing or checked more than 120 days before publication;
- **warnings**: the other phrasings of "Writing like a person"; a supplier the Refattura guides do not list as needing an autofattura; a caption first line over 125 characters or a caption that does not end with a question; sources without a sources line, or a link in it (`source-line-missing`, `source-line-url`); beats with a scene over 9 words; headlines over 45 characters or over 20 characters per second; a render older than its inputs (loudness and the return transcription were not measured).

With a stale `words.json` (the script changed after `align`) the check stops at that error: the timing checks would measure the beats of another script.

On every post, the fields of its format are errors: `rubric-missing` and `hashtags` (outside 3 to 5) on reels and carousels, `audience-not-linkedin` and `goal-linkedin` (`recommend`) on them; `audience-missing` and `hashtags-linkedin` (more than 3) on LinkedIn posts.

A LinkedIn post (D-057) gets the copy checks above on every published text (each slide's text, the caption, the sources line, the title), `jargon` and `td-code-alone` only for `audience: "pmi"`, and:

- **errors**: `linkedin-schema` (an invalid `linkedin.json`); `caption-long` (caption, sources line and hashtags over 3000 characters); `reuse-stale` (the reused post is missing, is not a reel for `video` or a carousel for `document`, or its media is stale, with the command that fixes it); `render-stale` (images or PDF missing or older than `linkedin.json` or the title, or left over from an earlier creative); `linkedin-duplicate` (above, "LinkedIn posts");
- **warnings**: `linkedin-hook` (a first sentence over 140 characters), `source-line-missing`, `example-unmarked` (an image of `numero`, `caso` or `prodotto` and no "esempio" anywhere). The Instagram caption warnings (first line over 125, closing question, link in the sources line) do not apply.

`pnpm pipeline ready <id>` runs the check and moves the post to `ready-for-review` only without errors and with every output newer than its inputs (the full-size render, a reel's cover and published copy, a carousel's slides and LinkedIn document, a LinkedIn post's images and PDF, or the media it reuses). Review, requests for changes, schedule and publication happen in Redo (D-055).

What the check cannot measure is still reviewed on extracted frames: text cut or outside the safe zone, readable contrast, the cover as a thumbnail, the fit of a joke. At most 3 correction iterations, then report the remaining problems.
