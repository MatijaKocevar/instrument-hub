# Instrument Hub — Recording, Playback & Arrangement Plan

Goal: turn Instrument Hub into a record-what-you-play workspace: a new Arrangement page with an endless horizontal timeline, one lane per existing track, MIDI and audio recording/playback, Ableton-style transport controls, and clip/note editing — built in bounded sections by a fresh-session autopilot.

## 1. Product scope (V1)

- New **Arrangement** workspace page (route `/arrangement`) added to the sidebar and narrow bottom tabs.
- One horizontal lane per existing track (track id ↔ engine slot unchanged); timeline has no fixed end.
- **Per-track MIDI input routing:** each track/instrument gets its own MIDI input source and channel (Omni or Ch 1–16), Ableton-style, so a multi-channel controller (or several devices) can play/record several instruments on separate tracks at once. Selector lives in the track header; routing is saved with the project.
- Transport: play/stop, rewind/return, record, loop toggle + drag loop region, BPM, time signature, metronome, count-in, bar:beat:sixteenth position, tap tempo, follow playhead, zoom, snap.
- Recording:
  - **MIDI clips** on any track: arm, record, count-in, loop takes/overdub, latency compensation, notes editable.
  - **Audio clips** per track: pre-FX track capture streamed to disk, waveform peaks, playback through the track FX chain.
  - Tracks are armed independently; recording can span multiple tracks.
- Editing:
  - Timeline clips: select/multi-select, move (including across compatible tracks), trim/resize, split, duplicate, delete, copy/paste, mute, rename/colour, clip gain/fades, MIDI loop length; snap to grid; undo/redo.
  - MIDI clips: piano-roll note editing (add/delete/move/resize, velocity lane, quantize).
  - Audio clips: waveform view, trim, fade in/out, clip gain, split/duplicate; no destructive processing.
- Persistence: arrangement, clips, notes, loop, media and edit state save/load with the project `.ihub` container, autosave, migration from existing schema versions, crash recovery for in-progress recordings.

### Explicit non-goals for V1

- No tempo automation, tempo map, arbitrary time-signature changes, or warp/time-stretch (audio clips record and play at project sample rate; when audio clips exist, BPM changes are blocked with a clear explanation so audio cannot drift out of sync — MIDI follows tempo).
- No automation envelopes, clip envelopes, MIDI CC editing, session-view clip launcher, follow actions, comping/takes UI beyond loop recording, or destructive audio wave editing.
- No audio export/bounce, VST/AU browsing changes, or remote-phone arrangement UI.
- No new test files, test targets, test runners or test tooling (repo rule). Verification is build + running app + Playwright/API + final human hardware checklist.

## 2. Architecture contract

### 2.1 Existing constraints to preserve

- Fixed audio graph, JUCE 8, C++20, one HTTP+WS server on 127.0.0.1:8080, phone bridge on 8443, `.ihub` versioned zip container, React UI with OpenAPI-generated schema, small files (~80–120 lines) per responsibility.
- Audio callback: no allocation, locks, logging, file I/O, `std::string`, or graph rewiring. Cross-thread data uses preallocated lock-free SPSC rings, atomic immutable snapshots with control-thread reclamation, or preallocated buffers.
- Commits per section are checkpoints; autopilot driver owns branches, commits, merges, and never pushes.

### 2.2 Engine foundation (the critical change)

Today Session renders only the single active/neighbour slot through `WarmPool` + `SlotSwitcher` (one live instrument at a time). Arrangement playback needs all tracks audible simultaneously.

- Add an explicit **multitrack arrangement render mode** inside Session/AudioEngine while keeping the stage switcher path unchanged:
  - When Arrangement is active, pin/preload every track that can sound (has clips, is armed, or is the live-input track) in WarmPool; report warming/ready/error state and disable Play until ready. Respect WarmPool instance limits.
  - Render all active arrangement tracks each block through their Slots, with per-slot gain/mute/solo and existing FX chains, into the existing Bus; fade mode transitions (a few ms) to avoid clicks.
  - Per-track MIDI input buffers: live input is filtered per track's MIDI input route (see 2.3) and delivered only to matching tracks; clip playback events route directly to their own track's instrument and bypass the input route filter. Do not rely on broadcasting one shared MIDI buffer.
  - Add a **pre-FX track output tap** and **pre-FX clip playback injection point** in Slot: instrument source output is mixed with audio-clip playback, captured for audio recording, then passed through the track FX chain. MIDI playback feeds the track instrument before FX.
  - Transport advances once per block with sample-offset support; arrangement mixer, MIDI scheduler and recorder share that block clock.
- Preserve stage behaviour: switching back to Grid/Instrument uses the existing active-slot crossfade; arrangement transport/playback state is global and can continue or be stopped cleanly when leaving the page (define and keep one consistent rule — transport remains globally controllable from Arrangement only in V1).

### 2.3 Track MIDI routing and channel assignment

- Track config gains `midiInput: { source: "all" | inputId, channel: 0 | 1..16 }` where channel `0` means Omni. `source` matches an input id from the existing MIDI bridge (hardware port, `Phone MIDI`/network client) or `all`; **all** includes every live input. Existing projects migrate to `{source:"all", channel:0}` (Omni) and existing stage behaviour is preserved by defaulting the selected live track to Omni/all.
- Routing is evaluated at note/voice-message level before the slot instrument: match input source and MIDI channel (1-based, channel 0/Omni matches all). Only channel voice messages (notes, aftertouch, pitch bend, CC/sustain) are routed; clock/transport/controller-mapping traffic stays controller-level. Multiple tracks may listen to the same source/channel (layered instruments) — no hard exclusivity; the UI marks shared assignments clearly. A track with no matching input is silent for live play but still plays its clips.
- Routing drives **both** live monitoring and recording on that track: armed tracks capture exactly the MIDI routed to them; each armed track produces its own clip and its own note channel metadata. MIDI clip playback goes straight to the owning track's instrument regardless of the live input route, preserving stored note channels for multi-timbral plugins.
- App-local performance inputs (e.g. computer keyboard or Launchpad performance input) resolve to a well-defined virtual input id/channel so they can be assigned like hardware; existing Launchpad controller actions (track select, transport, etc.) remain controller mappings, not track notes. Track rows in Arrangement show `MIDI In` source + channel selector, a live activity indicator, and a warning if two tracks share a route. The same route is available through `PATCH /tracks/{index}` (and included in `/state`), stored in the `.ihub` manifest and autosave.
- MIDI recording preserves sustain pedal (CC64) events with note timing so a recorded performance sounds as played; the piano roll edits notes, and sustain events are visible/preserved in clips (not a full CC automation editor).

### 2.4 Timing and clips

- Canonical timeline unit: integer ticks at `transport.ppqTicksPerQuarterNote` (960 PPQ), 64-bit; clips/notes/loop/playhead edit in ticks. Bar/beat labels derive from time signature. Practical length is unbounded; validation only rejects absurd values.
- Clip types:
  - MIDI clip: `{id, trackId, startTick, lengthTicks, loopLengthTicks?, notes:[{id, startTick, durationTicks, pitch, velocity, channel}], name, colour, muted}`. Clip looping repeats notes within clip length; editing shows notes in source coordinates.
  - Audio clip: `{id, trackId, startTick, lengthTicks, assetId, sourceOffsetSamples, lengthSamples, gainDb, fadeInTicks, fadeOutTicks, recordedSampleRate, recordedBpm, name, colour, muted}` plus waveform peaks. Playback at native sample rate; BPM locked while audio clips exist.
- Arrangement snapshot: tracks keyed by stable track id from `config.tracks`, clips, loop region, count-in, metronome/time-signature settings, revision number. Control thread builds immutable snapshots; audio thread only reads atomically swapped prepared playback state with preallocated per-track voice/clip slots. Undo/redo is a control-thread command history over snapshots/deltas (bounded, e.g. 100 steps).
- Track identity: map lanes by track id (`SessionTrackConfig::id`) and resolve slot index at runtime; existing rename/reorder/layout code must keep lanes and clips matched. Deleting/clearing a track with clips requires explicit confirmation/semantics (V1 tracks are the existing fixed set).

### 2.5 Recording

- **MIDI capture**: capture each track's routed live input events after the source/channel filter and before its instrument, timestamped against the transport sample clock with arrival offset where available; latency compensation uses the existing device latency / round-trip settings. Record into preallocated event rings consumed by control thread; finalize into a MIDI clip on stop/loop boundary. Loop recording: default "new take replaces on next pass" or "overdub into same clip" (explicit recording option; default overdub for MIDI as Ableton-like).
- **Audio capture**: per-track pre-FX tap → preallocated SPSC float ring → dedicated writer thread streams to a temp WAV under the project working/spool directory. RT thread never blocks; overflow marks a glitch flag. On stop/loop finish, writer finalizes WAV, computes peaks, registers an audio clip; clip start is sample-accurate to the transport/latency alignment. Existing clips on a track being audio-recorded are muted for that track while recording to prevent feedback; monitoring stays through the live instrument + FX.
- **Playback**: MIDI scheduler emits sample-accurate note-on/off into each track's instrument with proper note chasing on locate/loop/stop (release all held notes on stop/seek/clip mute). Audio assets are decoded by an asset worker thread into immutable PCM buffers shared with the audio thread; audio clip reader mixes at block sample offsets with gain/fades/trim/loop, no file I/O in callback. Track mute/solo/gain apply as today.
- **State**: recording start/stop/finalizing/error states; live recording length for UI; stopped/finalized clip becomes visible and undoable. Record operations are atomic from the control/API perspective.

### 2.6 API and state

- Extend OpenAPI first for every slice; regenerate `ui/src/api/schema.d.ts`.
- Transport (`GET/POST /transport`): add `loop {enabled, startTick, endTick}`, `timeSignature {numerator, denominator}`, `metronome`, `countInBars`, `recording`, `recordingTracks`, `tempoLocked` as appropriate; keep existing fields compatible.
- Arrangement endpoints (names finalized in the API-contract section, then treated as frozen):
  - `GET /arrangement` snapshot; `PATCH /arrangement` settings (loop/count-in/etc. where not transport).
  - Track arm/record-mode: `PATCH /arrangement/tracks/{trackId}` (`armed`, `recordMode: midi|audio`, `overdub`).
  - Track MIDI input route: `PATCH /tracks/{index}` accepts `midiInput: {source, channel}`; `/state` tracks include it, and `/midi` exposes available input ids for the selector.
  - Recording: start/stop via transport or `POST /recording/start`, `POST /recording/stop` returning finalize result.
  - Clips: create MIDI/audio clip, `PATCH /arrangement/clips/{id}`, DELETE, split, duplicate, move/cross-track, notes batch update/quantize, undo/redo (`POST /arrangement/undo|redo`).
  - Revision/ETag style concurrency: every mutation takes `revision` (or returns conflict 409) and returns updated snapshot/revision; single-user local client uses optimistic UI then reconcile.
- WebSocket state adds arrangement revision, transport/recording fields, recording preview, track meters where useful; playhead updates are throttled and UI interpolates between updates.

### 2.7 Persistence

- Bump `.ihub` manifest schema version with a migration from all current versions; add arrangement block (loop, transport/record settings, per-track clips, notes, audio asset references) and per-track `midiInput` routes. Add media entries to the zip (`media/<assetId>.wav`, plus generated peaks) with size/format validation; keep atomic temp-write-then-rename save and plugin-state handling intact.
- Autosave includes arrangement edits after debounce; recording in progress blocks autosave/save until stopped/finalized (or waits) to avoid partial clips. Recording spool files live outside the committed project archive with a small recovery journal; on next launch/project open offer/import completed takes; clean up orphans only for files this project created.
- Save/load roundtrip must preserve clips, notes, edits, loop/tempo settings, audio assets, undo history cleared on load.

### 2.8 UI

- New `ui/src/features/arrangement/` with one-responsibility files: route/page, transport bar controls, timeline viewport + virtualization, ruler, track headers, lanes, clip renderer, pointer drag/resize/snap model, playhead, loop region, selection/inspector, keyboard shortcut map, API client/state slice; separate `editor/midi/` piano roll and `editor/audio/` waveform components.
- Sidebar: add **Arrangement** to `WORKSPACE_ITEMS` (Grid, Arrangement, Plugins), route icon, bottom tab on narrow screens, route parsing/prefetch in shell/router/store.
- Layout: sticky transport bar; fixed track-header column; horizontally scrollable, vertically aligned lanes; ruler with bars/beats and loop bracket; clips as styled blocks with wave/note preview; playhead line; inspector for selected clip; editors open in a docked bottom panel/overlay. Virtualize rendering so zoom/scroll stays smooth; pointer math in pure model for unit-like reasoning without test harness files. Keyboard shortcuts: Space play/stop, R record, L loop, Ctrl+Z/Y undo/redo, Ctrl+S save, delete/duplicate/split, shift-click multi-select, wheel scroll, Ctrl+wheel zoom around pointer; ignored while typing. Desktop-first with narrow fallback usable; remote route untouched.
- UX states: empty track lanes, engine warming before play, recording countdown/red pulse, finalizing, errors/recovery.

### 2.9 Functional verification with Playwright

After implementing new functionality, a section is not done until the session has actually used it in the running UI with Playwright MCP:

- Open the running app, click the new/changed controls, type or drag values, navigate between pages, and exercise the real workflow end to end against the running engine. Use it like a user, not just curl/API/state checks.
- Verify the happy path plus at least one important error, empty, blocked or loading state. Build success, typecheck and API/state assertions are supporting evidence only and cannot replace live UI interaction.
- Record the exact Playwright actions and observed outcomes in the result file's `VERIFICATION` field. A `STATUS: done` result without Playwright functional evidence is rejected by the driver and retried.
- If the app is not running or the engine is rebuilding, restart `scripts/dev.sh` detached and test against it. If a real interaction cannot be performed, report `blocked` or `partial` with the exact limitation instead of claiming done.
- Do not write Playwright test files, test targets or test tooling; the repository's testing ban remains in force. Playwright is used live through the MCP browser during verification.

## 3. Section plan

Each section is one fresh OpenCode session, one branch, one logical commit/merge. Dependencies are sequential unless noted. Every section must complete the live Playwright functional verification defined in 2.9 before reporting done.

| # | Section | Delivers | Verification gate |
|---|---|---|---|
| S01 | Multitrack render foundation | Arrangement render mode in Session/AudioEngine, WarmPool pin/preload/readiness, per-track MIDI buffers, pre-FX tap/injection, mode fades, stage path unchanged | build target, restart app, existing stage switching works; API/engine readiness state |
| S02 | Transport v2 | Loop region, time signature, count-in, metronome click synthesis/mix, sample-accurate seek/clock offset, bar:beat position, tap tempo; API/state/OpenAPI | build, app, curl/Playwright transport controls via existing debug UI/API; Playwright checks state/position/loop |
| S03 | Arrangement model, API contract & persistence schema | C++ domain model, validation, commands/undo stack, JSON snapshot, full OpenAPI + TS types, arrangement endpoints CRUD/settings, manifest migration (metadata) + autosave wiring; no audio yet | build, typecheck, app, Playwright/API create/update/read clips & undo; save/load old project |
| S04 | Track MIDI routing & channel assignment | `midiInput {source, channel}` on track config + manifest/default migration; per-track source/channel filter in Session/audio path for live monitoring and recording; `/tracks/{index}` patch + state/OpenAPI; routing verified via available MIDI inputs; arranger UI selector in S09 | build, app, API/Playwright assign channel/device, verify routed notes reach only matching track instruments and persist across save/reload; hardware channel check noted |
| S05 | MIDI clip playback engine | Immutable playback snapshot, sample-accurate MIDI scheduler into per-track instruments (bypassing input route filter), loop/locate note chase, sustain events, arrangement mix playback; track meters/state | build, app, API-created clips play across multiple tracks (meters/state), Playwright start/stop/seek/loop |
| S06 | MIDI recording | Arm/modes, record start/stop, count-in, per-track routed timestamped capture, sustain CC64, latency compensation, loop takes/overdub, finalize clips, undo entry, state/API | build, app, record via routed MIDI input path/API on multiple channels/tracks, Playwright state + separate per-track clips; note hardware verification if needed |
| S07 | Audio recording backend | Pre-FX capture tap, lock-free ring, writer thread streaming temp WAV, glitch flags, finalize + peaks, crash-safe spool, state/API | build, app, arm audio + record via app/API, verify WAV/clips/peaks/state; playback app remains responsive |
| S08 | Audio clip playback, asset cache & media persistence | Asset worker decode/ref-count, audio clip reader pre-FX (gain/fade/trim/loop), playback in arrangement, media zip save/load/autosave + peaks | build, app, record/replay audio clip, save/reopen project, Playwright controls + API state; meter/audible confirmation by developer |
| S09 | Arrangement page shell & read-only timeline | Route + sidebar + icons + bottom tabs, page layout, track headers/lanes, `MIDI In` source+channel selector + activity/shared-route hint, ruler, virtualized horizontal timeline, zoom/scroll, clip blocks, playhead, loading/empty/error states | build, app, Playwright navigate/open page, assign MIDI route in header, scroll/zoom, clips render, screenshot check |
| S10 | Transport bar & playback UX | Play/stop/rewind/record button shell, BPM/tap, time signature, metronome/count-in, loop toggle + drag loop bracket, seek ruler, position display, follow playhead, zoom/snap, shortcuts, interpolated playhead | build, app, Playwright transport interactions & playback state/position; multi-track playback observable |
| S11 | Recording UI | Arm + MIDI/audio mode per track, global record, count-in overlay, recording pulse/growing clip, loop take/overdub options, stop/finalizing, errors, recovery prompt hook | build, app, Playwright arm/record/stop flows across tracks; recorded clips appear and persist in API |
| S12 | Clip & note editing backend | Command endpoints for move/resize/trim/split/duplicate/delete/copy-paste/mute/name/colour/gain/fades/loop/cross-track, MIDI notes add/update/delete/quantize, sustain-event preservation, revision conflicts, undo/redo, autosave integration, OpenAPI | build, app, API/Playwright command checks incl. undo/redo and invalid edits rejected |
| S13 | Timeline clip editing UI | Selection/multi-select, drag move, trim edges, split/duplicate/delete, context menu, copy/paste, snap, undo/redo, inspector, shortcuts, optimistic updates with reconcile | build, app, Playwright create/move/trim/split/duplicate/delete/undo/inspector; state matches API |
| S14 | MIDI piano roll editor | Docked editor for selected MIDI clip: pitch grid, add/delete/drag/resize notes, velocity lane, quantize, loop shading, playhead, zoom; wired APIs/undo | build, app, Playwright open editor, edit notes, quantize, persist, undo; API matches |
| S15 | Audio waveform editor | Waveform canvas from peaks, zoom, trim/fade/gain/loop handles + clip inspector integration; wired APIs/undo | build, app, Playwright open audio clip, waveform renders, trim/fade/gain save and undo; API matches |
| S16 | Persistence, autosave, recovery & migration hardening | Full `.ihub` save/load/import/reopen of arrangement + media + MIDI routes + edits; migration validation across old schemas; atomic saves, save-while-playing/recording rules, spool crash recovery, orphan cleanup, size limits; project lifecycle integration | build, app, Playwright save/reopen project with MIDI+audio clips and MIDI routes, restart app, recovery flow; old project opens |
| S17 | Cross-page consistency & polished UX | Rename/mute/solo/gain/MIDI-route sync between grid, stage and lanes, track layout refresh, loading/error/empty states, narrow layout fallback, keyboard shortcut conflicts, timeline performance/zoom stress, consistent theme/CSS, docs/CHANGELOG | build, app, Playwright regression pass across Grid/Instrument/Arrangement; visual/perf sanity |
| S18 | Full-flow hardening & handoff | End-to-end app walkthrough (create project, assign channels, record MIDI across tracks and audio, edit, loop play, save/reopen), fix issues found in scope, final docs + human hardware verification checklist (real multi-channel MIDI keyboard/controller, Launchpad, phone bridge audio monitoring); no test files | build, typecheck, Playwright full flow; explicit developer hardware checklist verbatim in result |

## 4. Programme autopilot

A plan-driven driver, separate from the Time Manager task autopilot, runs the sections above in order and gives every section a brand-new `opencode run` process so context never accumulates across sections.

- New `scripts/feature_autopilot.py` (or `program_autopilot.py`) + `scripts/autopilot/program.py`, reusing existing `autopilot.config`, `autopilot.session`, `autopilot.git_ops`, `autopilot.log`, `autopilot.schedule` patterns. No Time Manager dependency/token needed.
- Inputs: `plans/recording-playback/plan.md` (this contract), `plans/recording-playback/sections.json` ordered sections with id, title, branch slug, brief path, dependencies, gate commands (build + `pnpm --dir ui run typecheck`), and optional metadata. Section briefs live in `plans/recording-playback/sections/S01.md` ... `S22.md`, each bounded to its scope, acceptance criteria and relevant plan excerpt; implementation in build mode writes these files plus the runner.
- Runtime state in `.autopilot/programs/recording-playback/` (already git-ignored): `state.json` (statuses, attempts, commits, summaries, timestamps), `progress.md` (short cumulative handoff <= ~1 page), `briefs/`, `results/`, `logs/`. Lock file prevents concurrent drivers; signals stop the active child process group like existing autopilot.
- Orchestration:
  1. Verify clean base branch (`main`), create/resume section branch (`task/recording-playback-s01-...`), state `IN_PROGRESS`.
  2. Compose brief: fixed AGENTS rules + architecture contract summary + this section brief + previous sections' concise summaries only + result-file contract. Never feed full logs; each session starts fresh.
  3. Launch `opencode run --auto --agent build -m deepseek/deepseek-flash#max --title ... --file brief` detached process group, timeout, log capture. Do not nest OpenCode env vars. No pushing.
  4. Parse result file (`STATUS: done|blocked|partial`, `SUMMARY`, `VERIFICATION`, etc.). Retry failed/partial up to 3 attempts with backoff and brief including prior attempt note and "tree not reverted; inspect and finish".
  5. On `done`: require non-empty verification that includes Playwright functional interaction evidence (the session must have opened and used the running UI, not only API/curl); reject/retry done results missing it. Run configured gate commands (explicit `cmake --build build-debug --target instrument-hub`, `pnpm --dir ui run typecheck`; maybe API check), commit all changes with Conventional Commit subject (e.g. `feat(arrangement): ...`), merge `--no-ff` into `main`, update state/progress with commit + summary + verification.
  6. On `blocked`/failure after attempts/merge failure/gate failure: checkpoint commit on section branch, mark `BLOCKED`/`ON_HOLD` in state/progress, stop the programme (later sections depend on this one) with resume instructions; return non-zero.
  7. `--dry-run`, `--status`, `--once`, `--max-sections`, `--from Sxx`, `--ignore-schedule`, `--offpeak-margin-min`, `--repo`, and reusable off-peak wait (weekday 01–04/06–10 UTC peak rules from existing schedule) mirror the existing autopilot UX.
- Handoff discipline: session updates no driver state directly; driver owns state. Sessions may write/update `docs/plans/...` only when their section requires it; each result is appended to progress as a compact summary. If a section discovers a contract change, result `SUMMARY` must call it out and driver/gate or human resolves before later sections depend on it.
- Build/verify rules per session preserved from existing briefs: explicit target builds only, restart app detached once ready, artifacts outside repo in `/tmp/opencode`, no test files/tooling, hardware-dependent checks explicitly marked and left for final developer verification. Every section must use Playwright MCP to actually open the running app and click/type/drag through its new/changed functionality, record exact actions/outcomes in `VERIFICATION`, and exercise at least one error/empty/blocked state where relevant; build/typecheck/API/curl checks supplement but never replace this live functional check.
- Implementation of the plan documents, section briefs, runner and dry-run/`--status` comes first in build mode; only then launch `scripts/feature-autopilot.sh` (or equivalent) detached. Never auto-start the programme without the developer's go-ahead after reviewing dry-run.


## 5. Built-in effects extension (S19–S22)

After the recording/playback programme, add four missing built-in insert effects and make the existing master limiter adjustable. All four sections follow the same architecture rules as the rest of the app: built-in effects are JUCE AudioProcessor DSP classes created through `FxRack`/`FxInsertFactory`, registered in `FxInsertType`, exposed through the existing insert/config/snapshot/parameter API and OpenAPI contract, rendered in the existing insert chain UI, persisted in `.ihub` projects, and processed allocation-free, lock-free and log-free on the audio thread. No new dependencies.

| # | Section | Delivers | Verification gate |
|---|---|---|---|
| S19 | Built-in limiter and adjustable master limiter | New built-in `limiter` insert type with threshold/ceiling, release and makeup parameters, stereo-linked brickwall gain reduction and UI gain-reduction feedback; existing `MasterLimiter` threshold made configurable through engine API, audio settings UI and project persistence with the current -0.3 dBFS default | build, app, Playwright add limiter insert to a track chain, change params/verify peaks are limited and saved; change master limiter threshold, verify state/UI and persistence |
| S20 | Built-in noise gate effect | New built-in `gate` insert type with threshold, range, attack, hold and release, stereo-linked detector with hysteresis, UI feedback | build, app, Playwright add gate insert, configure params, verify quiet signal is attenuated and loud signal passes; save/reload/bypass |
| S21 | Built-in de-esser effect | New built-in `deesser` insert type with sidechain frequency/band, threshold, reduction amount and useful timing controls, dynamic high-band reduction rather than static EQ, UI feedback | build, app, Playwright add de-esser insert, configure params, verify reduction on sibilant band and unchanged low band; save/reload/bypass |
| S22 | Built-in chorus effect | New built-in `chorus` insert type with rate, depth, delay, mix and feedback, interpolated modulated delay line with mono-compatible stereo widening | build, app, Playwright add chorus insert, configure params, verify smooth modulation, dry/wet mix and bypass; save/reload |

Each effects section must scope changes to its own effect plus the shared registration/UI/API wiring needed, must not refactor unrelated DSP, and must finish with live Playwright verification and the standard build/typecheck gates.
