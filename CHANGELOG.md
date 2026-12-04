## 1.9.35
- Quiz and Autoscroll now start from the chosen question: selection falls back to the visible Q number when Obsidian renders callout metadata differently, so runs no longer begin at Q3.
- New "Reset all settings" button at the top of the settings tab, with a confirmation. Preferences return to defaults; recall progress and research runs are kept.
- Auto-numbering and "Renumber toggles in note" cover nested toggles at every level and HTML summaries, and ignore fenced examples.
- Compact settings layout: tighter rows so every control stays easy to reach.

## 1.9.34
- Typed start numbers follow explicit question labels (Q35 means Q35), not viewport positions or a count that shifts when earlier questions are missing. Source-backed toggle ordinals remain stable across lazy rendering.
- Start field accepts comma sequences and ranges: 35 continues sequentially; 35,40,48 visits just those questions in typed order. Sequences use question-route stops in all advance modes, including screens, with full Think and answer dwell.
- All / Odd / Even practice chips beside the start field; parity counts question labels, never nested answers. Odd/Even use question stops even when screen advance is selected.
- Verified source regressions and real Obsidian 1.13.7 question runs; physical Android phone remains unverified. Release requires approval.

## 1.9.31
- Think mode: real fold closes before every countdown, timer and tap both open the answer; pauses preserve think time, and the final route question receives its full countdown/read hold.
- Start from question number in settings and the quick sheet (default 1, sequential). Colour filters preserve original note numbers; route/shuffle keep their explicit order.
- Live filter changes clear the old countdown and answer before rebuilding. Countdown badges no longer change question identity.

## 1.9.30
- Think mode: during the 🤔 countdown the arrow now stays closed (▶). When the timer hits 0 the toggle really opens (▼) and the answer shows. A tap on the question during the countdown still reveals it at once.
- New **Answer read time** (sheet): after the reveal, a long answer stays open long enough to read it (words ÷ 2/3/5 words per second, at most 30 s, on top of the normal pause). Default Normal (3 words/s); Off restores the old timing.
- New **Smoothness** (sheet): Standard / Smooth / Ultra. Smooth and Ultra write sub-pixel scroll positions (no 1-px judder on high-density phones) and ease back to speed after each stop; a slow phone falls back to Standard automatically.
- New command **Feature guide (what this plugin can do)**: every feature family in plain words.
- Plainer command names in the phone command list (e.g. "Grade: mark & filter red / yellow / green", "Look: …", "Answers: open all"). Command IDs unchanged, so hotkeys keep working.
- New checks: tests/think-reveal-smooth.test.ts.

## 1.9.29
- Fixed "Answers — open / close all" in the autoscroll sheet: autoscroll no longer undoes it. After **Open all**, a running (or resumed) autoscroll keeps every answer open — it never closes one behind you and skips the think countdown. After **Close all**, it never opens one. Tapping a single answer by hand, switching note, or starting a quiz hands control back to the normal open/close switches.
- Checked in real Obsidian 1.13.7 (reading view, editing view, phone layout, and during a paused/resumed autoscroll run).
- New checks: tests/run-answer-rule.test.ts; tests/autoscroll-focus-run.test.ts updated for the new rule.

## 1.9.28
- Voice self-test now checks the voice server's own AI first and says plainly if it broke (for example after the Lovable project moved workspace), with the exact message to send to Lovable. Works even when the mic does not open.
- If the server's AI key breaks, recordings show a clear message instead of a vague error, and the audio stays saved to be written later.
- Fixed "Quiz performance report": it no longer causes an Obsidian memory-leak warning (renderMarkdown now gets a real Component).
- Deep checks in real Obsidian 1.13.7: plugin load, all 86 commands, mic recording into a note, self-test, and offline recording surviving a full restart.
- New checks: tests/voice-server-health.test.ts, tests/perf-report-component.test.ts.

## 1.9.27
- Voice: fixed "LOVABLE_API_KEY is not registered for this project". The old voice server stopped working, so voice mode now uses a new voice server. Saved settings move over automatically; a custom address you typed yourself is kept.
- Audio saved in the rescue folder while the old server failed is written into its note automatically once the new server answers (or run "Voice mode: write saved recordings now").
- New checks: tests/voice-endpoint.test.ts.

## 1.9.26
- Voice (Android): the mic button could stop responding until Obsidian was restarted. The audio engine is now created on the tap itself (before the mic permission dialog) and never waits forever to wake up.
- Voice: a voice upload that hangs on a weak phone network now times out after 45 s, is retried, and the audio is saved to the rescue folder. "Writing 1 piece…" / finishing can no longer get stuck.
- New checks: tests/voice-android-stuck.test.ts. Real-phone verification remains separate.

## 1.9.25
- Fixed **Callout format filter → All Notion** after **Native callouts** was selected: it now re-enables Notion appearance, updates every open view immediately and saves the choice. Previously it only emptied the type list, so the look could stay unchanged.
- **All callouts** switches every type back to native callouts; individual type switches use mixed Notion/native mode. The Settings appearance dropdown and filter summary stay in sync.
- Number-specific note appearance rules keep their documented priority and are not silently erased by the type filter.
- Verified Notion and native toggle opening/closing plus both quick-selection directions at phone and desktop browser sizes; real Obsidian device verification remains separate.

## 1.9.24
- Voice: prevent overlapping mic startup/finish, release mic resources after audio-engine failure, rescue empty/malformed service replies instead of silently losing audio. Real audio service check passed; user's unspecified phone issue remains unverified.
- Uniform Notion/native appearance for every custom callout and HTML details, nested blocks and late rendering.
- Per-note appearance selection by numbers/ranges (Q6–Q11, 13), source-derived numbering rather than viewport position.
- Whole-note appearance clears type/number exceptions; mixed/native rendered modes disable the plain-editor decoration layer.
- Review: grade numbered cards red/yellow/green with one native Undo transaction, then filter visible cards per note. Quiz/autoscroll keep independent targets; browsing filters suspend before session measurements.
- Quote-aware, length-aware fence protection keeps code examples out of grading and numbering. Duplicate unnumbered titles without source-line information are not guessed.
- Mic hides while autoscroll runs and returns on pause/stop only when enabled; recording remains independent.
- Complete command reference: docs/COMMANDS.md. Automated/browser report: docs/VERIFY-1.9.24.md. Real-phone Obsidian verification remains separate.

## 1.9.23
- Fixed native callout appearance: selected callouts now keep Obsidian's icon, tinted background, spacing and chevron instead of still looking like Notion rows.
- Settings → Notion-like writing → **Toggle appearance**: choose **Notion toggles** or **Native callouts** for the whole note; the preview changes immediately.
- **Callout format filter → Choose types**: while Notion look is on, selected types (Question, Note, Warning, recall colours, etc.) stay native and every other type stays Notion. All Notion / All callouts shortcuts included.
- Added mobile commands **Appearance: Notion toggles ↔ native callouts** and **Appearance: choose native callout types**. This is presentation-only; note Markdown is never rewritten.
- Verified mixed formats and live switching at phone and desktop browser sizes; full plugin tests and typecheck.

## 1.9.22
- Typed note names automatically become wiki links (ON by default, independent setting at the top of Notion Toggle settings).
- Hindi/multiword titles, cursor mapping, native undo, IME-safe pause; skips code, URLs, existing links, current note and ambiguous titles.
- Existing voice linking remains unchanged. No network requests or AI credits for typed linking.

## 1.9.16
- Voice: floating mic button restyled like Lovable — white round button, thin border, soft shadow, dark mic icon.

## 1.9.15
- Autoscroll sheet: removed duplicate "Reverse direction" switch; help text for loop / auto-open / auto-close.
- Fix: a tap on quiz/autoscroll buttons right after dragging a toggle is no longer swallowed.
- docs/AUTOSCROLL_FEATURES.md: full feature list + test report.

## 1.9.14
- Voice: term-link presets (Balanced, Medical/technical, More links, Fewer links) and Auto max notes by vault size (<100 → 2, ≤1000 → 3, more → 5). Auto is the new default.

## 1.9.13
- Voice: sliders for term linking — shortest word (4–15, default 7) and max notes (1–10, default 3).

## 1.9.12
- Voice: advanced switch "link matching lines" (off by default) — a spoken line of 4+ words written in another note links to that note and heading. Hinglish spellings (me/mein, nahi/nahin, hai/he) match.

## 1.9.11
- Voice: advanced switch "link terms from other notes" (thinking mode, off by default) — specific terms you speak link to the note where they are written. Note-name linking unchanged.

## 1.9.10
- Voice: recordings written after the internet returns also get note auto-links.

## 1.9.9
- Voice: spoken words matching an existing note name become [[links]] automatically (toggle in settings).
- Voice: "Voice mode: self-test (5 sec)" command writes a mic/server/text report into the note.
- Voice: recordings saved offline or when credits run out are written into their note automatically when back online (or via "write saved recordings now").
- Voice: "pichhla mitao" removes the last written piece.
- Voice: note title and nearby text are sent as context for better word accuracy.
- Voice: today's minutes used shown in settings; clear messages for credits, internet and key problems; screen-off notice.

## 1.9.8
- Voice commands: say "link X" for [[X]], "bullet"/"naya point", "number list", "checkbox", "heading X", "bold X", "nayi line", "naya paragraph", or "table banao, columns … row …" — they become Obsidian Markdown.

## 1.9.7
- Voice: text goes wherever you put the cursor — tap a new spot while recording and the next words are written there.
- Better numbers and symbols (7 baje, 250, 2 + 3 = 5, 75%, ₹3500, H2O); filler sounds (uh, um, aaa, hmm) removed; invented text on silence is dropped.

## 1.9.6
- Voice: phone-friendly setup box (big key field and buttons).
- Voice: when the screen turns off, what you said so far is sent right away; when you come back the mic and keep-awake are re-opened automatically.
- Clean-up keeps phrases like "theek hai?" and removes only filler sounds.

## 1.9.5
- Voice card always fits inside the screen edges.

## 1.9.4
- Voice card: long-press and slide to move it up or down (position is remembered); choose compact or with live text, grey or colour wave; reset position in settings.
- Pause / resume button lights up while paused.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.9.2

- Fixed: the floating mic button no longer overlaps the autoscroll (layers) button — it now sits just above it with a clear gap. If autoscroll's button is turned off, the mic moves down into that spot.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.9.1

- Voice mode got a small easy UI: a floating **mic button** on every note (one tap to talk) and a **live transcript box** in the voice bar showing your words as they are written.
- Text now appears every few seconds while you speak instead of only at the end.
- New setting: Floating mic button (on by default).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.9.0

- New **Voice mode**: tap the mic (ribbon, command or mobile toolbar), speak, tap ✓ — your words are written into the note at the cursor. Works like Lovable's voice input: live waveform, ✕ to discard, ✓ to finish, plus pause.
- Strong transcription (GPT Transcribe) with Hindi + English hints; Hindi is written as Hinglish in Roman letters by default (switchable to Devanagari).
- Long dictation is written piece by piece while you keep talking; weak network gets automatic retries, and if a piece still fails its audio is saved to the "Voice recordings" folder so nothing is lost.
- Noise suppression, quiet-voice boost and keep-screen-on while recording.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.25

- Fixed the legacy “Insert toggle (empty)” mobile action: it now uses the same block-aware placement as “Toggle list”, so a new toggle cannot appear as raw `[!question]-` text inside the current toggle.
- Enter continues to create same-level sibling toggles; Indent and Outdent remain the only actions that change depth.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.24

- Fresh empty toggles now show the Notion-style “Toggle” hint instead of Obsidian’s generated “Recall red” / callout-type title.
- Existing installs reset the old default grading colour once, so the normal Toggle list action returns to neutral rows. Red, yellow and green remain available through the Colour command.
- Enter still creates same-level sibling toggles; only Indent and Outdent change nesting depth.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.23

- Mobile toolbar now has its own Indent and Outdent buttons, so nesting a toggle under the one above (or pulling it back out) is one tap — exactly like Notion.
- New command "Outline selection with AI": select any text and get a row of same-level toggles back from your own outline service. Address, access key and toggles-per-run live in Settings → Outline with AI.
- A toggle with only a title now still shows its arrow, matching Notion.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.22

- Fixed toggle depth from the user's phone videos: Enter now always creates the next toggle at the same level, whether the current toggle is open, closed, top-level or already nested.
- Nesting is now deliberate and frictionless: Tab/Indent moves a toggle inside the one above; Shift+Tab/Outdent moves it one level out. The old nested-Enter preference is removed automatically.
- Android keyboard composition remains protected, so the final composed word becomes real title text before Enter creates the sibling.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.21

- Fix (phone): typing a toggle title with an Android keyboard went into the grey "Toggle" hint, so the title looked grey and the plugin saw an empty title. Enter then turned the toggle into a plain line and depth jumped around. The hint is now drawn by the line itself (can't receive typing), and Enter reads any word still being composed before deciding.
- New browser replay of the user's Notion video (phone keyboard, 360px): what is my Name → Answer → Anuj builds the same tree as Notion.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.20

- Automatic releases: pushing a version tag (e.g. `1.8.20`) now creates the GitHub release and attaches `manifest.json`, `main.js` and `styles.css` for BRAT — no manual step.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.19


- Fixed the one test that failed only in the full suite (the quiz dock test picked up a stale dock from an earlier test). Full suite now passes 1364/1364 every run.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.18

- Dedicated **Toggle list** mobile action: at a cursor it makes a new toggle; selected text becomes a toggle. The existing smart-toggle action is unchanged.
- **Tools** opens a searchable menu of the existing commands grouped by purpose. Old command IDs and shortcuts still work.
- Mobile guide now recommends Toggle list + Tools, with Recall and Autoscroll as optional direct buttons. Remove old toolbar buttons manually in Obsidian settings.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.17

- Pasted toggle headings keep their heading level (`## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Title {toggle="true"}` becomes a toggle titled `## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Title`), like Notion.

# Changelog

All notable changes to the Notion Toggle plugin. Older highlights live in `README.md → Changelog highlights`.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.16

- Toggle rows now match Notion: every arrow sits in one fixed column, long titles wrap under the first word (hanging indent), opened bodies line up with the title, arrow pinned to the first line.
- Nested toggles step by one arrow width, so 12-level chains stay readable on phones.
- New real-browser layout check (`e2e/layout_check.py`, 22 checks at 360px and 1280px).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.15

**Notion parity audit — and the two gaps it found.**

- New: **Ctrl/Cmd+Alt+T opens or closes every toggle in the note**, exactly like Notion. Anything still folded means "open everything", otherwise everything closes. Works at any nesting depth and on raw `<details>` blocks. Command: *Open / close all toggles (Notion Ctrl+Alt+T)*.
- Fix: Notion also writes callouts as `<callout 💡>` (icon without `icon="…"`). That form came through as a plain note; the icon now picks the right callout type.
- Audit: `AUDIT-notion-parity-1.8.14.md`. A real Notion page was built and read back through the Notion API, serialised the way Notion's clipboard serialises it, converted by the plugin and diffed node by node: **24/24 nodes match** (nested toggles, toggle heading, bullets, callout, code toggle, empty toggle, and a 12-level chain). Rating 9.0/10 for 1.8.14, 9.8/10 for 1.8.15.
- Answered from the reference video: at depth 9 Notion on the phone made a sibling instead of a child. The Notion API accepts at least 12 levels with no cap, so that is a narrow-mobile-column limit, not a rule — the plugin deliberately keeps nesting.
- Tests: 6 for the new shortcut, 2 parity fixtures frozen from the real Notion page. 1360 pass, browser checks 70/70.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.14

**Paste from Notion.**

- Copy blocks in Notion, paste in Obsidian: nested toggles stay nested, toggle headings (`## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Title {toggle="true"}`) become toggles, bullets keep their levels inside toggles, callouts become Obsidian callouts (💡 tip, ⚠️ warning, ❗ important, ℹ️ info, ✅ success, ❓ question, ❌ danger, others note), and code blocks are copied as they are. Before, nested toggles and toggle headings came out flat.
- A pasted toggle always starts on its own line, even if the cursor was after some text.
- New setting *Convert Notion paste to toggles* (on). Off = the 1.8.0 flat `<details>` conversion.
- Built from the text Notion really produces (checked on a live Notion page through the Notion API).
- Tests: 30 converter tests + 2 paste-handler tests; 3 new real-browser checks (the browser workbench now runs the same paste code as the plugin, which is why pasted toggles did not show up there before).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.13

**Enter like the Notion app** (from the reference clip, frame by frame).

- Press Enter at the end of a toggle's title: the toggle opens and a new toggle waits inside it, caret on its title. Enter there again nests one level deeper; Enter on an empty title backs out to a plain line inside; Enter on that empty last line leaves the toggle. A closed toggle that already has an answer still starts the next toggle after it (the recall flow).
- New setting *Enter on a title makes a toggle inside* (on). Off = Enter opens the toggle with a plain line inside, as in 1.8.7–1.8.12.
- An empty title shows a grey "Toggle" hint, like Notion.
- Fix: the plugin's older Enter handler ran before the clean-editing one and always inserted a flat `> ` line, so the Notion-style Enter added in 1.8.7 never actually ran, and Enter inside a nested toggle broke the nesting. It now steps aside on titles and inside nested toggles.
- Tests: 24 planner + 10 editor tests for the Enter flow (including the real order of the two handlers), 4 tests for the 1.8.11 parser safety net and 3 for the drag-hook release on unload (both were shipped untested), 12 new real-browser checks.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.12

- Mobile: tapping a toggle arrow now opens/closes reliably (finger jitter up to ~12px allowed, no dependence on the delayed mobile click; never flips twice).
- Mobile: dragging a block no longer selects text — any selection started by the long-press is cleared, new selection is blocked while dragging, arrow is never a text target.
- Tests: 5 unit + 7 real-browser touch checks.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.11

**Audit release — no new features, three safety fixes.**

- Shift+Tab on a nested list item inside a toggle (`>   - sub`) now outdents the list as Obsidian normally does; it used to pull the item out of the toggle. Tab on indented text is likewise left to Obsidian.
- If the clean-editing parser ever hits something unexpected, the note now shows plain markdown for that edit and logs once, instead of the editor rejecting every keystroke. Key handlers (Enter, Tab, End, …) fall back to Obsidian's default the same way.
- Disabling the plugin now drops its drag-and-drop hook; a plain-http research bridge address shows a warning that the plugin key would travel unencrypted.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.10

- Arrow direction fixed: closed toggles always show ▶, open ones ▼. On the phone some closed toggles showed ▲ because Obsidian turned the arrow a second time.
- Arrow shape is now the Notion triangle (solid, slightly wider), the same while reading and while editing.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.9

**Rearrange + shove into toggle, like Notion.**

- Press and hold a line (or drag a toggle's arrow) to move it. A blue line shows where it lands; hover the middle of a toggle to see a blue box — let go there and the block goes inside that toggle.
- Tab puts the line (or a whole toggle) inside the toggle right above it; Shift+Tab takes it back out.
- Ctrl/Cmd+Shift+↑/↓ (or Alt+Shift+↑/↓) moves a block up or down; a toggle moves with everything inside it.
- Four new commands: Move block up / down, Put block inside the toggle above, Move block out of its toggle.
- Nested toggles now look clean while editing too: each level steps in, no `>` markers shown. Enter and Backspace work inside nested toggles.
- Blank separator lines are added automatically so moved toggles never merge into each other.
- New setting "Rearrange and shove into toggles" (on by default).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.8

- The new toggle made by Enter keeps an empty line above it, so Obsidian never merges it into the toggle before.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.7

- Enter like Notion: on a closed toggle title it starts the next toggle; on an empty toggle it turns into a plain line; on an open title it goes inside.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.6

- Arrow tuned to the Notion app: smaller solid triangle, normal-weight title.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.5

- Fold arrow on every toggle is now a small solid dark triangle (right when closed, down when open), like the Notion / Lovable FAQ — no coloured outline chevron.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.4 — 2026-09-28 — Closer to the Notion / Lovable FAQ look

With "Plain Notion look" on, the editing view now matches the reference accordion:
- small solid triangle (same big tap target), centred on the title text, no hover box,
- medium-weight title instead of heavy bold,
- body text starts exactly under the title text, no guide line.
E2E grew to 26 real-browser checks (size, centring, alignment, no guide line).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.3 — 2026-09-28 — Real-browser E2E + Right-arrow fix

- Fix: Right at the end of a bold or closed title sometimes left the caret stuck; it now always moves to the first body character (open) or the line after the toggle (closed).
- New real-browser E2E suite (`e2e/`): Chromium at phone width drives the shipped clean-editing code — no visible `**`/`[!question]`/`>`, End+type, Ctrl/Cmd+Enter, Right/Home/Delete/Backspace, arrow tap, hanging indent, chip setting, `>` + space. 22/22 checks; runs in GitHub Actions on every push.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.2 — 2026-09-28 — Bold titles without `**`, hanging indent, quieter header

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Fixed
- A title saved as `**Question**` (the "Bold the question" setting) no longer shows its `**` markers while the caret is on it. The arrow swallows the opening pair, the closing pair is hidden, and the title keeps its bold weight — the note text is unchanged.
- A long title that wraps now continues under the title text (hanging indent), not under the arrow — like Notion.
- The header line no longer highlights on hover; only the arrow reacts.
- `End` / `Shift+End` on a bold title stop before the hidden `**`; `Delete` at the end of a bold title is a no-op instead of eating one hidden marker; `Backspace` at the very start of a title turns the toggle back into plain text (prefix and `**` removed together).
- A tap that lands behind a closed title parks the caret at the title end instead of jumping to the next line (only keyboard `Right` / `End` skip forward).

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- Setting **Show "…" after a closed title** (off by default). Off = arrow + title only, exactly like Notion; on = the 1.8.0 chip is back.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Tests
- 1260 tests pass (`bun test`).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.1 — 2026-09-28 — Caret fixes on closed toggles + workbench

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Fixed
- On a closed toggle title, `End` / `Right` no longer move the caret into the hidden answer (which also opened the toggle). `End` now stops at the end of the title; `Right` at the title end jumps to the next line after the toggle.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- `Ctrl/Cmd+Enter` opens / closes the toggle under the caret.
- `Shift+End` selects only the title of a closed toggle.
- Web preview page (workbench) that runs the real plugin code in the browser for quick visual checks.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Changed
- Open/closed choices made with the arrow are remembered for the whole session.
- The toggle arrow is slightly larger and easier to tap.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.8.0 — 2026-09-28 — Notion-like writing: no more visible `>` / `[!question]-` while typing

Why: a toggle is stored as `> [!question]- Title` + `> answer` (or as a `<details>` block). Reading view already shows an arrow, but the moment you start typing Live Preview reveals the raw code — non-technical writers found that uncomfortable, and it is the biggest visual difference from Notion. Research for this release (Obsidian API docs, CodeMirror 6 docs, Notion's shortcut docs and Obsidian forum CSS threads) is summarised in `NOTION-WRITING-RESEARCH.md`.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- **Clean editing** (`src/clean-toggles.ts`, `src/clean-toggles-view.ts`). While the caret is inside a toggle, the `> [!type]- ` prefix is replaced by a clickable **▸ arrow** and every `> ` on the answer lines is hidden; answer lines get a thin indent guide in the toggle's colour instead of Obsidian's quote border. A closed toggle shows a `…` chip; the arrow and the chip open/close the toggle (mouse and touch). Choices made with the arrow are remembered per block and survive typing. Blocks the caret is not in are left to Obsidian's own callout rendering. Only active in Live Preview and only for the callout format.
- **Caret safety.** A transaction filter keeps a lone caret out of the hidden code: `Home`, a tap at the left edge or `Up`/`Down` from column 0 land after the arrow / after the hidden `> `; closing a toggle from inside its answer parks the caret on the title. Drag selections are never touched.
- **`>` + space starts a toggle** (Notion habit). Works through the keymap (hardware keyboards) and the input handler (phone keyboards). Uses the current colour, numbering and open/closed defaults.
- **Paste conversion.** Pasted text that carries `<details>` blocks arrives as toggles (`editor-paste`; respects `defaultPrevented`). `<details open>` keeps its open state (`+`); nested `<details>` become nested callouts (innermost first).
- **One-tap offer for old notes.** Opening a note that still contains `<details>` shows a notice with **Convert to toggles** / **Not now** — once per note per session, never automatic.
- **Plain Notion look** (`body.ntt-notion-look`). Collapsible callouts in reading view render as arrow + title without the coloured box or icon; colour toggles keep a coloured arrow. Scoped to `.is-collapsible` so plain informational callouts are untouched.
- **Command:** *Toggle: open by default ↔ closed by default (this toggle)* flips `-`/`+` on the header under the caret.
- **Settings → Notion-like writing:** Clean editing, Plain Notion look, `>` + space, Convert pasted `<details>`, Offer to convert old notes (all on by default). Flipping Clean editing or the shortcut re-runs the editor extension immediately (`Workspace.updateOptions()`).
- Tests: `tests/clean-toggles.test.ts` (28, pure planner), `tests/clean-toggles-view.test.ts` (17, against the real `@codemirror/state` — decorations, caret filter, effects, widgets, input handlers), `tests/notion-writing.test.ts` (18, paste / nudge / command / shortcut / settings / stylesheet contract). The CodeMirror stand-ins in `tests/setup.ts` were replaced by the real packages that ship with `obsidian`.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Changed
- `convertDetailsToCallouts` now honours `<details open>` and converts nested blocks instead of stopping at the first inner `</details>`.
- `styles.css`: Obsidian draws the Live Preview quote border with a `::before` pseudo-element (`.is-live-preview .HyperMD-quote:before`, `.cm-blockquote-border:before`); clean lines switch it off explicitly and also reset `text-indent` / `padding-inline-start`. Reduced-motion users get no arrow rotation animation.
- `main.ts` gained one import, one settings mixin and one `installNotionWriting(this)` call; the size guard moved from 3500 to 3510 lines with a note.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Notes
- Storage format is unchanged: notes stay ordinary Markdown callouts and open fine in any other Markdown app.
- `<details>` format users are unaffected; every new feature checks `format === "callout"`.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.8 — 2026-09-24 — Fix: note turns faded yellow on a sideways swipe during autoscroll

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Fixed
- **Yellow / faded screen on swipe (phone).** During a focus (distraction-free) run, a sideways swipe started Obsidian's mobile sidebar gesture. The run hides the sidebar, but Obsidian still faded in its dim backdrop, so the whole note looked washed-out yellow with no sidebar visible until the next tap. Now any drawer that opens during the run is closed immediately (`src/drawer-guard.ts`, via the left/right split API), and `body.ntt-focus-run .workspace-drawer-backdrop` is hidden and click-through.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- `tests/drawer-guard.test.ts` (7 tests).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.7 — 2026-09-24 — Autoscroll sheet: deep parameter stress tests + student presets

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- **`tests/sheet-stress.test.ts`** (28 tests) — every sheet setting at its limits and in odd combinations: speed min/max/NaN and rapid changes, pause 1s/20s/1h and broken saved values, toggle hold vs screen pause both ways, all advance-mode × chunking combos, empty / one-toggle / 600-toggle / 25-screen notes, filter with no matches, reverse runs, floating button under overlays.
- **Guide:** "Student ke liye best settings" — 6 presets, expert tips, common mistakes.
- **`SHEET-MINIMAL-IDEAS.md`** — how the sheet could shrink to ~10 everyday rows without removing features (proposal only).

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Notes
- No behaviour change. No bugs found by the stress tests.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.6 — 2026-09-24 — Autoscroll sheet: full feature audit + Hindi guide

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- **`AUTOSCROLL-SHEET-GUIDE.md`** — Hindi guide to every Autoscroll sheet option (35 items, in on-screen order): what it does, how to use it, tips, FAQ. Linked from README.
- **`tests/sheet-features.test.ts`** (12 tests) — opens the real sheet and checks every row is present in order and wired (switches save, Open/Close all, Advance by, overlap/viewport sliders, More buttons, floating button returns on close).

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Notes
- No behaviour change. "Direction" and "Reverse direction ↑" are the same setting (documented).

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.5 — 2026-09-25 — Autoscroll sheet: no floating button, pause time per screen

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Changed
- **The floating autoscroll button hides while the Autoscroll quick-controls sheet is open** (it used to sit on top of Play and the sliders). It comes back when the sheet closes.
- **New "Pause on each screen" control** right under "Tall toggles screen-by-screen" (sheet and Settings): a 1 s … 1 h slider (fine steps at the short end, coarse at the long end) plus 10s / 20s / 30s / 60s / 1h chips and a live value. It replaces the old 0.25–30 s "Screen pause duration" slider; your saved value carries over (values under 1 s round up to 1 s).
- A tall toggle's **first** screen now also waits at least this long (or the toggle hold, whichever is longer), so every screenful of a long answer can be read. Screen stops keep using the same pause.
- The control greys out only when tall-toggle chunking is off *and* the run advances by toggles only.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Internal
- New pure `src/pause-scale.ts`, DOM helper `src/screen-pause-ui.ts` (no Obsidian import), `stopHoldMs(..., chunked)`, `MAX_SCREEN_DWELL_MS` = 1 h, `MIN` = 1 s. New `tests/screen-pause.test.ts` (12 tests).

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Verified
- 1122 tests, typecheck and release build pass. See `AUDIT-sheet-1.7.5.md`.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.4 — 2026-09-25 — Top padding diagnostic

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- **Command: "Diagnose top padding (theme / snippets)".** Walks from the note up to the window, measures every top padding / margin / border, finds the CSS rules that set them and says who owns each pixel: Obsidian (its own status-bar inset or header), Notion Toggle, or the active theme / a CSS snippet. The report shows the verdict ("OK" or "N px extra top gap"), a table per element, the matching rules, and which theme / snippets to switch off to test. "Copy report" puts it on the clipboard for a bug report.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Internal
- New pure `src/padding-diagnose.ts` (`analyzeTopGap`, `formatGapReport`, `px`, `declaresTopGap`) and the UI shell `src/padding-diagnose-view.ts` (declared Obsidian shell). `main.ts` only registers it (3495 lines).
- New `tests/padding-diagnose.test.ts` (7 tests).

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Verified
- 1110 tests, typecheck and release build pass. See `AUDIT-sheet-1.7.4.md`.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.3 — 2026-09-25 — Autoscroll: no status-bar strip, Open all stays out of the run's way

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Fixed
- **No more blank "status bar" strip while autoscroll is on.** Obsidian mobile already keeps the note below the phone's status bar (`body.is-mobile` is padded by the real inset, and the focus run never hides that padding). The plugin's distraction-free mode added the *same* inset again on top of the note, so a band exactly one status bar tall sat under the real status bar for the whole run. The plugin adds no top gap at all now; the bottom gap that keeps the last line clear of the gesture bar stays on the scroller. Themes that want a top gap can still set one under `body.ntt-focus-run.is-mobile`.
- **Open all / Close all no longer fights an autoscroll run or a quiz.** In 1.7.2 the command was remembered for the note and re-applied to every answer Obsidian rendered later — including while a run was closing answers behind the reader. Starting or resuming a run now drops any remembered command, and a command tapped *during* a run or quiz is a one-shot flip (it still opens everything on screen, it just is not re-applied later). Outside a run the sticky behaviour is unchanged.
- The mutation watcher stays quiet while a run or quiz owns the toggles, so a think badge or screen marker being inserted can never pop a just-closed answer open again.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Internal
- `styles.css`: `--ntt-focus-top-gap` and the `.view-content` top-padding rule are gone; `--ntt-focus-bottom-gap` remains.
- `main.ts`: `answerWantCanStick()`, `applyAnswerWant()`; `startAutoScroll` / resume call `clearAnswerWant()`.
- `src/answer-state.ts`: `answerApplyIo()` — the quiz path re-applies the quiz's own visibility classes instead of touching the fold arrow.
- New `tests/autoscroll-focus-run.test.ts`: a real `NotionTogglePlugin` instance in happy-dom drives start / stop / resume, Open all during a run and during a quiz, and render mutations mid-run.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Verified
- 1101 tests, typecheck and release build pass. See `AUDIT-sheet-1.7.3.md`.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.2 — 2026-09-24 — Open all / Close all for the whole note

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Fixed
- **Open all / Close all now reaches every answer, not just the dozen on screen.** On mobile Obsidian keeps Reading View lazy even with the full-render flag, so a 71-answer note flipped 12 and asked the reader to scroll and tap again. The command is now remembered for the note, the rest of the note is swept into existence in small hops (scroll position restored afterwards), and anything Obsidian renders later — when the reader scrolls — is born in the remembered state.
- The remembered command is dropped the moment it stops being the reader's intent: switching notes, tapping a single fold arrow, or starting/stopping a quiz (the quiz keeps owning answer visibility).
- Foldable answers are counted from the note source by marker (`> [!q]-` / `+` and `<details>`), so a plain `> [!note]` is never reported as "not rendered yet".
- Honest notice: "Opened 71 of 71 answers.", or "Opened 12 of 71 answers — the rest will open as you scroll." instead of "scroll down and tap again".

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Internal
- New `src/answer-state.ts` (sticky state, `applyWanted*`, `sweepRender`, `runAnswerSweep`) and `src/answer-render-watch.ts` (render observer + manual-tap detection); `main.ts` only registers the wiring.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Verified
- 1091 tests, typecheck and release build pass.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.1 — 2026-09-24 — Autoscroll correctness

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Fixed
- Open all / Close all now forces the complete Reading View render, waits for lazy sections, includes nested foldables, excludes plain callouts, and reports honest counts.
- Screen stops use their own pause duration; Toggles + screens gap-fills between stable toggle stops without backward rescue.
- Tall-answer continuation keeps the answer open, skips repeated think countdowns, and uses screen dwell; route first stops retain normal hold timing.
- Removed the permanent Android top strip by giving one wrapper ownership of the real safe area, with no artificial 24px floor.
- Research requests now stop stalled panel states with clear operation-specific timeout messages and generous ceilings for generated answers.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Verified
- Screenshot control audit: 24/25 groups automated-pass; the remaining group is physical-device endurance, not a known failure.
- 1080 tests, 4361 assertions, typecheck and release build pass. See `AUDIT-sheet-1.7.1.md`.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.7.0 — 2026-09-24 — Web research

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Added
- **Research side panel** (ribbon icon, *Research: open panel*): composer with six modes (Ask the web, Fact-check, Web search, Quick search, Read link, Recall toggles), *Use selection*, a *Deep…* dialog, a results history (30 newest, Insert / Copy per card, Clear all) and a background-run list (Insert / Insert again / Copy / Check now / Dismiss).
- **Commands**: `Research: ask the web (cited answer)`, `Research: fact-check selection`, `Research: web search → source toggles`, `Research: quick search (links)`, `Research: read link(s) into toggles`, `Research: recall toggles from selection / note`, `Research: deep research (background)`, `Research: insert latest finished deep research`, `Research: open panel`.
- **Formatters** (`src/research/format.ts`): answers with numbered `[n]` citation markers and a Sources list, fact-checks as verdict-coloured callouts with a Correction line, web-search results as one toggle per source, extracts with a Source line, recall cards in the plugin's own Q&A / MCQ (`- [ ]` options + `**Answer:**`) / cloze shapes. Every formatter honours the reader's callout type, collapsed, bold-summary and `callout` / `<details>` settings, so research toggles take part in autoscroll, quiz and spaced repetition unchanged.
- **Research bridge client** (`src/research/client.ts`, `transport.ts`): `ntr_…` key auth, typed errors (`not_configured`, `unauthorized`, `rate_limited`, `payment_required`, `not_found`, `upstream_error`, …) with reader-facing messages, an **on-device cache** (15 minutes, bounded) so repeat queries cost nothing.
- **Background deep research** (`src/research/runs.ts`, `service.ts`): Parallel task runs tracked in `data.json` (max 20), polling with backoff, a persistent notice with **Insert / Later** when a report is ready, restart-safe resume once the layout is ready, and a `Run not found on the bridge` failure instead of polling forever.
- **Settings → Web research (v1.7.0)**: Bridge URL (normalised to origin), masked Plugin key with reveal button and shape check, Connection → *Test* (key name + provider health), Insert as, Insert where, Sources list, Search mode, Answer effort, Recall toggles per request, Recall style, Answer language, Deep research default shape, On-device cache, Background runs (with *Forget finished*).
- **Styles**: `.ntt-research-panel` / `.ntt-rp-*` panel classes (mobile sizing included), prompt dialogs, notice action buttons.
- **Tests**: `research-format`, `research-client`, `research-runs`, `research-service`, `research-panel`, `research-settings`, `research-wire`, `research-architecture` (1037 tests in total).
- **Repo**: `backup/` snapshot of the research bridge web app source and `AUDIT-v1.7.0.md`.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Changed
- `main.ts` stays an orchestrator: the research folder is reached through `src/research/wire.ts` only (guarded by `tests/research-architecture.test.ts`; type-only imports are allowed).
- Settings tab gained the *Web research* section; `data.json` from older versions is upgraded in place with research defaults.
- Docs: README, MANUAL (section 15), FEATURES, FEATURE-STATUS updated for 1.7.0.

### 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## Fixed
- Panel section styles `.ntt-rp-runs` / `.ntt-rp-results` were referenced by the panel but not shipped in `styles.css`.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.6.2 — 2026-09-01
- Holistic audit fixes: no frozen runs, safe toggle identities, bounded state, themeable focus mode.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.6.1 — 2026-09-01
- Filter hard guard (red / yellow / green), think-time preview slider, per-note think override, reduced motion, timing debug overlay.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.6.0 — 2026-09-01
- Park by stable identity (filter leak fix), no re-open of revised toggles, customisable think badge, focus-run safe-area.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.5.9 — 2026-09-01
- Think time before the answer + distraction-free run.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.5.8 — 2026-09-01
- Stable toggle identity across lazy renders.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.5.7 — 2026-09-01
- Fixed the repeating toggle in filtered runs.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.5.5 — 2026-09-01
- Filter counts come from the note source (no more "12 of 71"); smooth revert animation.

## 1.9.3
- Voice mode: Lovable-style wave (centre-out, tapered), bigger ✕ and ✓ buttons, text appears every few seconds even in noisy places, smarter clean-up of mis-heard words, one-step key setup on first mic tap.

## 1.5.4 — 2026-09-01
- Lazy-render fix: full-note render before a run, source-truth filter counts, mid-run plan healing, live screen maths.
