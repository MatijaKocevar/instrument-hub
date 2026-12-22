# Recording, Playback & Arrangement — Developer Handoff

Status: V1 programme sections S01–S18 delivered. The end-to-end workflow was
verified live against the running engine with synthetic init-tone instruments,
the app's WiFi/WebSocket MIDI input path, generated audio, and browser UI
automation. Physical hardware, audible output and real-time latency were not
verified by automation and must be checked by the developer using the checklist
below.

## Delivered by section

| Section | Delivered |
|---|---|
| S01 | Multitrack arrangement render mode with WarmPool pin/preload readiness, per-track MIDI buffers, pre-FX tap/injection, click-free mode crossfade and `GET/POST /arrangement`. |
| S02 | Transport v2: sample-accurate loop region, time signature, metronome click, count-in state machine, tap tempo, bar/beat position and expanded transport API/state. |
| S03 | Arrangement domain model, validation, bounded undo/redo, REST/WebSocket contract, OpenAPI/TS updates and `.ihub` schema v5 with migration. |
| S04 | Per-track MIDI input routing `midiInput {source, channel}` (Omni/channels), lock-free source/channel filtering for monitoring and recording, `PATCH /tracks/{index}`, `/midi` routing sources and migration. |
| S05 | MIDI clip playback engine: immutable playback snapshot, sample-accurate scheduler, loop/locate note chasing, CC64 sustain, mute/gain/solo and playback readiness/error state. |
| S06 | MIDI recording: arm/modes, count-in exclusion, routed multi-track capture, loop overdub/replace, CC64 sustain, latency compensation, atomic clip finalize and undo entry. |
| S07 | Audio recording backend: pre-FX capture tap, lock-free capture rings, spooled float WAV writer, peaks, crash-safe spool journal, finalize and save/close/open blocking while recording. |
| S08 | Audio clip playback, asset decode/resample cache, pre-FX clip reader with gain/fades/trim, media persistence in `.ihub` schema v7, peaks and BPM lock while audio clips exist. |
| S09 | Arrangement page shell: route/sidebar/tab entry, timeline viewport, ruler, track headers with MIDI In source/channel, live activity, shared-route hint, zoom/scroll and clip previews. |
| S10 | Transport bar and playback UX: play/stop/rewind/record shell, loop bracket drag, BPM step/drag/tap with lock badge, time signature, metronome, count-in, position editing, undo/redo, snap/follow, shortcuts and playhead interpolation. |
| S11 | Recording UI: per-track Arm, MIDI/Audio mode, Overdub/Replace, armed summary, count-in/recording/finalizing/error overlays, live growing clips and recording-lock guards. |
| S12 | Clip and note editing backend: split, duplicate, move/cross-track, note batch CRUD/quantize, MIDI trim/loop-safe split, audio metadata trim/fade/gain/split/duplicate, revision conflicts, undo/redo, playback refresh and autosave. |
| S13 | Timeline clip editing UI: selection/multi-select/marquee, drag move and cross-track feedback, edge trims, split/duplicate/delete/copy-paste, context menus, inspector fields, shortcuts, optimistic reconcile and recording lock. |
| S14 | Docked MIDI piano roll: pitch keyboard, ruler seeking, note add/move/resize/velocity, sustain row, quantize, loop shading/handle, zoom, context menu, error revert and recording lock. |
| S15 | Docked audio waveform editor: peak waveform, ruler/playhead, zoom/scroll, trim/fade handles and fields, gain slider/number live preview, mute, split/duplicate/delete, undo/redo and missing-peaks fallback. |
| S16 | Persistence/lifecycle hardening: strict `.ihub` validation, staged media extraction and rollback, close reset, save cleanup of unreferenced media, save/close/open blocking while recording, v1→v7 migrations and spool crash recovery restore/discard UI. |
| S17 | Cross-page consistency and polish: Grid/Stage/Arrangement track sync, loading/empty/error/offline/recovery states, focus-trapped dialogs and menus, shortcut conflict fixes, narrow layout, token styling and performance work. |
| S18 | Full-flow verification and handoff; fixed Arrangement engine reactivation after closing/reopening or switching a project while staying on the Arrangement page, and deactivation when leaving during pending activation; documented limitations and hardware checklist. |

## V1 limitations and non-goals

- No tempo automation, tempo map, arbitrary time-signature changes, warp or
  time-stretch. While any audio clip exists, BPM is locked (UI disabled and
  `POST /transport` returns 409) so recorded audio cannot drift; delete audio
  clips to unlock tempo. MIDI follows tempo.
- No automation envelopes, clip envelopes, MIDI CC editing beyond preserving
  CC64 sustain events in MIDI clips, session-view clip launcher, follow
  actions, comping/takes UI beyond loop recording, or destructive audio wave
  editing.
- Audio clips do not loop in V1 (loop length applies to MIDI clips only).
- No audio export/bounce, VST/AU browsing changes, or remote-phone arrangement
  UI.
- Legacy `.ihub` schema-1 family-grid Launchpad pad bindings are migrated to
  the current tracks mapping rather than recreating the old family-grid layout.
- The reserved `virtual:local` routing source is declared for future app-local
  performance input but is unavailable today; Launchpad actions remain
  controller-level mappings, not track notes.
- Transport is globally controllable from the Arrangement page in V1. Leaving
  Arrangement while playing or recording keeps arrangement mode active until
  transport/recording is safe.
- Repository policy keeps testing disabled: no test files, test targets, test
  runners or test tooling were added. Verification is build/typecheck, running
  app, live Playwright/API walkthrough and this developer checklist.

## Developer hardware and audio verification checklist

Automated verification used synthetic init-tone sources, the app's existing
WebSocket MIDI input path, and engine state (playback state, sounding tracks,
`debugNoteOns`, meters, peaks, WAV checks). It did not confirm audible output,
physical MIDI hardware, Launchpad, phone bridge over LAN, or real-time latency.
The developer must perform every item below with real hardware:

1. Real multi-channel MIDI keyboard/controller: connect hardware, assign
   distinct sources/channels per track in Arrangement (e.g. Track 1 Ch 1,
   Track 2 Ch 2, Track 3 Omni), confirm live activity/meter/audible monitor only
   on matching tracks; arm two or more MIDI tracks, record with count-in and loop
   overdub/replace, stop, and confirm separate clips contain the right notes and
   sustain (CC64) and play back audibly.
2. Launchpad Mini MK3: connect it, verify track select, transport, grid/pad,
   hot-FX and LED feedback still work as controller mappings, and confirm
   Launchpad input is not routed as track notes.
3. Phone WiFi MIDI bridge: enable LAN mode, pair Android Chrome with USB-MIDI
   keyboard, turn on WiFi MIDI, route the Phone MIDI source/channel to a track,
   verify live activity/audible monitor, arm and record a clip, switch tracks
   while MIDI stays on, and confirm held notes release on disconnect.
4. Real audio monitor/playback: select the real audio interface/headphones, load
   a real instrument and audio input, verify live monitoring through FX, record
   audio clips, play MIDI and audio tracks together through FX, check
   waveform/peaks and trim/fade/gain audibly, and confirm no feedback while
   overdubbing.
5. Headphones/monitoring latency: measure device/MIDI latency, set recording
   latency compensation, monitor through headphones, record a note/click against
   the metronome and confirm alignment; check longer takes for glitches/overflow
   and adjust buffer size/compensation if needed.
6. Save/reopen with a real project: build a project with MIDI and audio clips,
   piano-roll and waveform edits, MIDI routes, loop/tempo/meter/metronome/count-in,
   plugins and FX; save, close, restart the app, reopen, and confirm all data,
   media/peaks, plugin state and playback/recording work; exercise autosave and
   crash recovery (kill during audio recording, relaunch, restore take).

## Known unresolved issues

No unresolved functional defect is known from the automated S18 walkthrough.
Limitations that remain intentionally unverified or out of scope:

- Audible playback/monitoring, headphone latency, real MIDI keyboards, Launchpad
  Mini MK3, Android phone bridge and external audio interfaces were not available
  to automation; see the checklist above. No claim of hardware verification is
  made.
- In the S18 session the Playwright MCP browser namespace was not exposed, so
  live headless Chromium Playwright drove the running UI and engine directly
  with verification artifacts outside the repository under `/tmp/opencode`.
- `spool` crash recovery is offered on the next app launch/project open after an
  interrupted audio take; the journal marks uncommitted takes `interrupted` and
  requires explicit Restore or Discard.
