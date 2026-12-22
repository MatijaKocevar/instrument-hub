# Changelog

All notable changes to Instrument Hub are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the project uses semantic versioning.

## [Unreleased]

### Added

- Arrangement workspace: multitrack timeline with zoom/scroll, ruler and loop
  bracket, transport bar (play/stop/rewind/record, BPM/tap tempo, time
  signature, metronome, count-in, position readout, undo/redo, snap, follow),
  and per-track headers with MIDI input source/channel routing, live activity,
  shared-route hints, arm, MIDI/audio mode, loop overdub/replace and mute/solo
  controls synced with the Grid.
- MIDI and audio recording with count-in, loop takes, latency compensation,
  finalizing state, live previews and crash-recovery prompt for interrupted
  spool takes.
- Timeline clip editing: select/multi-select, move across compatible tracks,
  trim, split, duplicate, delete, copy/paste, mute, colour/name/gain/fades,
  inspector and context menus.
- MIDI piano roll editor and audio waveform editor with peak rendering,
  quantize, note/velocity/sustain editing, trim/fade/gain controls and missing
  media fallback states.
- Versioned `.ihub` schema v7 with arrangement clips, notes, loop, tempo/meter
  settings, MIDI routes, embedded audio media and deterministic migrations from
  schema versions 1–6.
- MIDI over WiFi: a paired Android phone can read a USB-MIDI keyboard with
  Chrome's Web MIDI support and forward it to the desktop as a normal MIDI
  input, over an HTTPS listener with a self-signed certificate.

### Changed

- Track state, project save status and connection state stay consistent across
  Grid, Instrument, Plugins and Arrangement; Arrangement adds compact narrow
  layouts, accessible dialog/menu focus handling and offline/reconnecting
  banners.

### Fixed

- Reopening or switching a project while staying on the Arrangement page
  reactivates the multitrack engine so clips play immediately instead of
  leaving playback disabled, and leaving the page during pending activation
  waits for it to settle before deactivating.

## [0.3.0] - 2026-11-15

### Added

- Toast notifications for errors, warnings, success and information, with
  severity colours, expandable detail, repeat counting and individual or bulk
  dismissal.
- Sticky status cards for engine connectivity, instrument-host recovery,
  remote link loss, MIDI and patch faults, project write errors, plug-in scan
  errors and panic failures.
- Success feedback for project save and open, sound capture, plug-in scans,
  audio setup changes, latency measurement, pairing and panic.
- Stable unavailable panels with Retry actions for audio settings, MIDI
  inputs, plug-ins and insert chains when their data cannot be loaded.

### Changed

- Error messages and the recovering/reconnecting banners now surface as fixed
  toast cards instead of being inserted into the page.
- Status toasts deduplicate by key and pause their timers while hovered,
  focused or expanded.

### Fixed

- Error messages no longer move the page layout when they appear or disappear.
- Removed the remaining inline error blocks from the audio, MIDI, instrument,
  pairing, plug-in, project and remote views.

## [0.2.0] - 2026-11-14

### Added

- Built-in guitar **Drive** insert with six voicings: Overdrive, Blues, Rock,
  Distortion, Grunge and Fuzz. Each insert has Drive, Tone, Level and Cabinet
  controls, 4x oversampled waveshaping and a speaker-cabinet filter.
- Pass-through **Tuner** insert with YIN pitch detection and an analog gauge
  showing note, cents, frequency and in-tune state.
- Every active audio-interface input is now available in the source picker.
- Inline drive controls in the insert chain, with preset-specific defaults.
- Unique IDs for built-in inserts, so multiple pedals and hot-FX assignments
  work correctly.
- Insert renaming through the control API.

### Changed

- The Live track panel now spans the full instrument page height.
- FX parameter, bypass and name changes no longer bypass or rebuild the whole
  insert chain, keeping live knob changes and hot-FX switches glitch-free.

### Fixed

- The insert picker no longer opens outside the app window; it opens upward
  when needed and scrolls within the window.
- Removing or clearing an insert now clears its hot-FX assignment, so
  Launchpad pads no longer stay lit for effects that no longer exist.
- Stale hot-FX assignments are dropped from the state snapshot when their
  insert is missing.

## [0.1.0] - 2026-11-06

- Initial Linux release.
- Eight-track performance grid with VST3 hosting, sampler and live audio input.
- EQ, compressor, delay and reverb inserts, hot FX and Launchpad Mini MK3 control.
- Local HTTP + WebSocket control API and versioned `.ihub` projects.
