# Project container format (`.ihub`)

A project is a ZIP archive written atomically through a temporary file in the
same directory, flushed, backed up as `<name>.ihub.bak` when replacing an
existing file, and renamed into place.

## Container entries

- `set.json` — manifest, schema version 7.
- `mapping.yaml` — Launchpad/controller mapping, schema version 2 with
  `layout: tracks`. Legacy schema-1 mappings are upgraded in memory to eight
  tracks named from the set slots when the project loads and is next saved.
- `plugin-state/<uuid>.bin` — opaque plugin state blobs referenced by slots or
  FX inserts.
- `media/<assetId>.wav` — 32-bit float WAV payload for each referenced audio
  asset.

## `set.json` schema version 7

Top-level fields:

- `schemaVersion` — integer, currently `7`.
- `name`, `notes` — project name and free-form notes (notes maximum 64 KiB).
- `transport` — `bpm`, `positionPpq`, `playing`, `loop {enabled, startTick,
  endTick}`, `timeSignature {numerator, denominator}`, `metronome`,
  `countInBars`. Playback is always stopped on load; position, loop, tempo,
  meter, metronome and count-in are restored.
- `arrangement` — `settings {snapTicks, recordingLatencyCompensationMs}`,
  `tracks [{id, armed, recordMode, overdub}]`, and `clips`. MIDI clips carry
  `id`, `trackId`, `startTick`, `lengthTicks`, optional `loopLengthTicks`,
  `name`, `colour`, `muted`, `notes [{id, startTick, durationTicks, pitch,
  velocity, channel}]` and `sustain [{tick, value}]`. Audio clips carry `id`,
  `trackId`, `startTick`, `lengthTicks`, `assetId`, `sourceOffsetSamples`,
  `lengthSamples`, `recordedSampleRate`, `recordedBpm`, `gainDb`,
  `fadeInTicks`, `fadeOutTicks`, `name`, `colour`, `muted`.
- `audioAssets` — metadata for referenced media: `id`, `trackId`, `clipId`,
  `format` (`wav-float32`), `recordedSampleRate`, `recordedBpm`, `channels`,
  `lengthSamples`, `peakBucketFrames`, and `peaks [{min, max}]`.
- `slots` — per track: `index`, `name`, `gain`, `colour`, `colorIndex`, `pan`,
  `solo`, `active`, `muted`, `instrument` (source kind, descriptor and
  plugin-state id), `fx` chain, and `midiInput {source, channel}`.
- `pluginStates` — UUID metadata and byte sizes for plugin-state entries.
- `masterFx` — master insert chain.
- `mapping` — byte length of `mapping.yaml`.

## Limits

- Maximum 64 slots, 1024 clips, 1024 audio assets, 64 KiB set notes, 32 MiB
  manifest, 4 MiB mapping, 64 MiB per plugin state.
- Maximum 256 MiB decoded audio per asset, 2 GiB total decoded project media,
  2 GiB total uncompressed archive entries, 3 GiB container file. WAV media
  must be mono or stereo, 1–768 kHz, 32-bit float.
- Arrangement timeline limit `1e15` ticks; loops and clips must fit inside it.
- Audio clip ranges must fit inside their referenced asset when the asset is
  known. Missing asset references open with a clear playback error instead of
  losing the project; corrupt schema, clips or media fail the open with a
  clear error while the current project remains open.
- Audio assets, clip lengths, peaks and plugin-state references are validated
  on both save and load.

## Schema migrations

Migrations are deterministic, in-memory upgrades that fill only missing fields
and never overwrite a value already present in the document:

- 1 → 2: add `notes` and default slot `colour`.
- 2 → 3: add `colorIndex`, `pan`, `solo`.
- 3 → 4: add instrument `pluginPath`.
- 4 → 5: add arrangement metadata and transport loop/time-signature/metronome
  and count-in defaults.
- 5 → 6: add default per-slot `midiInput` (`all`, channel 0 = Omni).
- 6 → 7: add empty `audioAssets`.

Versions newer than the supported schema version, or older than version 1,
are rejected with an explicit error. Slots, FX chains, plugin-state references,
mapping bytes and all existing values are preserved across migration. Loading
clears arrangement undo/redo history.

## Recording spool and crash recovery

Each project has a sibling `<name>.spool/` directory containing `journal.json`
(version 1) and interrupted/finalized take WAV and peaks files. Each journal
take records its project path, track id, slot, clip id, asset id, paths, start
tick, lengths, sample rate, BPM, channels, peaks bucket size, trim, name,
colour, gain, fades, mute state and timestamps.

When a project opens, in-progress takes that are not active are marked
`interrupted`; their WAV headers are repaired and lengths derived from the
actual frame count. `GET /recording/spool` reports takes with a computed
`recoverable` flag (matching project path and existing WAV). Interrupted takes
are never deleted automatically:

- `POST /recording/spool/takes/{takeId}/recover` validates and copies the WAV
  and generated peaks into `<name>.media/`, registers the audio asset, adds
  the audio clip to the arrangement (undoable) and marks the take finalized.
- `POST /recording/spool/takes/{takeId}/discard` removes the take from the
  journal and deletes only its WAV/peaks files inside the project spool.

Recording is blocked from saving/autosave/open/close until stopped; pending
edits that trigger autosave during recording keep the dirty state and save
after recording stops. Explicit saves clean up unreferenced project-media
files only when no current or undo/redo clip references the asset.
