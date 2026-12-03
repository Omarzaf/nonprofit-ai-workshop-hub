# A Week at Fernway

A browser game about checking AI work. You are the new program coordinator at Fernway, a small nonprofit. Pip, the AI intern, drafts the week's work. You mark mistakes with a red pen, then approve the draft or send it back.

Five days, 18 work items, 38 problems to catch, 5 signature scenes, a finale and a copyable or downloadable practice record. It runs entirely in the browser and saves progress locally on this device.

Built with [Leptos](https://leptos.dev) 0.8 (client-side rendering) and [Trunk](https://trunkrs.dev).

## Build and run

You need Rust with the WebAssembly target, and Trunk:

```bash
rustup target add wasm32-unknown-unknown
brew install trunk        # or: cargo install --locked trunk
```

Run the tests, which check the rules and every content file:

```bash
cargo test
```

Play it locally at http://127.0.0.1:8080/:

```bash
trunk serve --release
```

Build static files into `dist/` for any web host:

```bash
trunk build --release
```

## Editing the story

All story text lives in `data/`, one JSON file per day, plus `data/extras.json` for the Jargon Jar and Pip's quotes. You can change text without touching Rust. The game fetches these files from `data/` when it starts, so the text is not built into the WebAssembly file. Each URL carries a hash of the files from the last build, so rebuild after editing (`scripts/sync-play.sh`) and browsers fetch the new text. Run `cargo test` afterwards: it fails with a clear message if a trap has no phrase, a phrase points to a missing trap, or a comic doesn't have 3 panels.

A day file holds:

- `email`: Marisol's morning email (`subject`, `body` paragraphs).
- `items`: the 3 or 4 pieces of work Pip hands over.
- `signature`: the day's special scene.
- `prompt`: the "Do it for real" prompt shown at the end of the day.
- `finale` (Friday only): Marisol's closing conversation.

Each item has:

- `kind`: `email`, `doc`, `table` or `chart`. This sets how it looks.
- `title`, `meta` and `pip` (what Pip says when handing it over).
- `hint`: what Frond says after 2 marks on things that are fine.
- The content as markable parts. `paras` is a list of paragraphs, each a list of parts. `head` and `rows` make a table. `bars` make a chart, and each bar needs a `value`.
- Each part has `text`. A part that is wrong has `"trap": "<trap id>"`. A part that is fine can have a `note`, which is Pip's explanation when someone marks it.
- `reference_title` and `reference`: the record card shown beside the work.
- `sum_check` (tables only): a button that adds column 2 of every row except the last.
- `traps`: each has an `id`, a `name`, the `fix`, Pip's `sorry`, and 3 `comic` captions.

A signature scene has a `kind` (`plugs`, `counter`, `choice`, `bars` or `switch`), `lines`, a `prompt` and `choices`. Each choice has a `response` and `good`. Set exactly one of `before_id` or `after_id` to an item id. The scene plays right before or right after that item, wherever replay shuffling puts it.

Tone guide: warm workplace comedy. Jokes land on Pip and office life, never on donors or the people Fernway serves. Grief and money mistakes get a gentle tone and no punchline.

## Guided mode

Choose **Play with a guide** on the title screen, or turn on **Guided mode** in Settings. A Guide panel sits beside the work on every screen:

- **What to do now:** short numbered steps.
- **Show best choice:** reveals which parts to mark, which stamp to press, and why that is the right call for a small nonprofit. On an item it also gives the reason behind each problem.
- **Your last mark:** after each red pen mark, the guide says whether it was a real problem and why, or why the phrase is fine.

Press G to jump to the guide. Scoring works as normal, and the day review and the card note which days were played with the guide. The guide's text lives in the day files as `guide_morning` (per day), `guide_steps`, `best_choice` and `why` (per item and per scene) and `why` (per trap).

## Facilitator walkthrough

`WALKTHROUGH.md` lists every day, item and scene with the steps, the best choice and why, plus the reason behind each of the 38 problems. It is generated from `data/*.json`; after editing the JSON, refresh it with:

```bash
FERNWAY_WRITE_WALKTHROUGH=1 cargo test walkthrough
```

`cargo test` fails if the file is out of date.

## Scoring

- Catching a problem earns 10 points, or 5 after Frond’s hint. Returning the draft requests the correction. Approving an uncorrected draft forfeits all its points, even if the learner marked the errors. Rewind lets them repair the decision.
- A distinct unsupported mark costs 2 points. Returning a clean draft costs 5 once. A skipped draft earns no catch points and costs 5. A skipped scene or unsupported first scene choice costs 5. Each day’s total stops at zero.
- A daily badge requires every problem caught, a supported first scene choice submitted, and zero unsupported marks, unsafe approvals, clean holds or skipped drafts. The gold pot requires two thirds of the possible points and no unsafe approval, unsupported first scene choice or skipped work. The card describes fictional practice.
- Wednesday’s submitted handoff changes the Friday steward’s available actions. Earlier saves keep their place and previous marks. The review identifies earlier-edition progress and labels missing scene evidence.

## Accessibility

Keyboard-only play (Tab, Enter or Space to mark, A to approve, S to send back), a visible focus ring, focus moves to each new screen's heading, a live region announces marks, results and points, text is 16px or larger, there are no timers, and the layout works at phone width. Settings include Reduced motion (the system setting is also respected), an Easy-read font, Keyboard shortcuts (turn off the single keys A, S and G) and Confident Pip mode (no hints).

## Browser tests

The Playwright suite in `e2e/` plays the week by keyboard, compares screenshots, runs axe and checks comic contrast. It needs Google Chrome and a built `dist/`; no browser download.

```sh
trunk build --release --public-url ./
cd e2e && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
npm test
```

Screenshot baselines are macOS Chrome (`*-darwin.png`). After an intended visual change, run `npx playwright test screenshots --update-snapshots`.

## Licences

- Code: MIT. See `LICENSE`.
- Story text and art: CC BY-SA 4.0. See `LICENSE-CONTENT`.

All people and organisations in the game are fictional. The US tax rules on Friday are simplified for teaching and are not tax advice.
