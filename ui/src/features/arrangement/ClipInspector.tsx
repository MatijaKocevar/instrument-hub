import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../api/arrangement";
import type {
  ControlArrangementAudioAsset,
  ControlArrangementAudioClip,
  ControlArrangementClip,
} from "../../api/client";
import type { ArrangementLaneTrack } from "./arrangementTypes";
import { AudioInspectorFields } from "./AudioInspectorFields";
import { ClipInspectorCommon } from "./ClipInspectorCommon";
import { MidiInspectorFields } from "./MidiInspectorFields";
import { formatBarBeat } from "./model/tickLabels";
import type { TimeSignature } from "./timelineModel";

interface ClipInspectorProps {
  readonly selectedClips: readonly ControlArrangementClip[];
  readonly tracks: readonly ArrangementLaneTrack[];
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly editingLocked: boolean;
  readonly clipboardCount: number;
  readonly audioAssets: readonly ControlArrangementAudioAsset[];
  readonly assetLengthFor: (clip: ControlArrangementAudioClip) => number | null;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
  readonly onMoveClip: (
    clipId: string,
    move: { startTick?: number; trackId?: string },
  ) => Promise<boolean>;
  readonly onCopySelected: () => void;
  readonly onPasteAtPlayhead: () => void;
  readonly onDuplicateSelected: () => void;
  readonly onSplitSelected: () => void;
  readonly onDeleteSelected: () => void;
  readonly onEditMidi: (clipId: string) => void;
  readonly onEditAudio: (clipId: string) => void;
}

export function ClipInspector({
  selectedClips,
  tracks,
  ppq,
  timeSignature,
  editingLocked,
  clipboardCount,
  audioAssets,
  assetLengthFor,
  onUpdateClip,
  onMoveClip,
  onCopySelected,
  onPasteAtPlayhead,
  onDuplicateSelected,
  onSplitSelected,
  onDeleteSelected,
  onEditMidi,
  onEditAudio,
}: ClipInspectorProps): ReactElement {
  const count = selectedClips.length;
  const single = count === 1 ? (selectedClips[0] ?? null) : null;
  const trackName = (trackId: string): string =>
    tracks.find((track) => track.id === trackId)?.name ?? trackId;
  const singleAudioAsset =
    single?.type === "audio"
      ? audioAssets.find((asset) => asset.id === single.assetId)
      : undefined;

  return (
    <aside
      className="clip-inspector"
      data-testid="clip-inspector"
      data-selected-count={count}
      data-editing-locked={editingLocked ? "true" : "false"}
    >
      <div className="clip-inspector__head">
        <span className="clip-inspector__title">Clip inspector</span>
        <span
          className="clip-inspector__badge"
          data-testid="clip-inspector-count"
        >
          {count === 0
            ? "None"
            : count === 1
              ? single?.type.toUpperCase()
              : `${String(count)} selected`}
        </span>
      </div>

      {editingLocked ? (
        <p
          className="clip-inspector__locked"
          role="status"
          data-testid="clip-inspector-locked"
        >
          Editing is locked while recording — stop recording to edit clips.
        </p>
      ) : null}

      {count === 0 ? (
        <div
          className="clip-inspector__empty"
          data-testid="clip-inspector-empty"
        >
          <p className="clip-inspector__empty-title">No clip selected</p>
          <p className="clip-inspector__empty-body">
            Click a clip to inspect it. Shift/Ctrl-click clips or drag across
            empty lane space to multi-select. Drag clips to move, drag both
            edges to trim, right-click for actions.
          </p>
        </div>
      ) : null}

      {count > 0 ? (
        <div
          className="clip-inspector__actions"
          role="group"
          aria-label="Selected clip actions"
        >
          <button
            type="button"
            className="clip-action"
            data-testid="clip-inspector-duplicate"
            title="Duplicate selected clips (Ctrl/Cmd+D)"
            disabled={editingLocked}
            onClick={onDuplicateSelected}
          >
            Duplicate
          </button>
          <button
            type="button"
            className="clip-action"
            data-testid="clip-inspector-split"
            title="Split selected clips at playhead (Ctrl/Cmd+E)"
            disabled={editingLocked}
            onClick={onSplitSelected}
          >
            Split
          </button>
          <button
            type="button"
            className="clip-action"
            data-testid="clip-inspector-copy"
            title="Copy selected clips (Ctrl/Cmd+C)"
            onClick={onCopySelected}
          >
            Copy
          </button>
          {single?.type === "midi" ? (
            <button
              type="button"
              className="clip-action"
              data-testid="clip-inspector-edit-midi"
              title="Open MIDI piano roll editor"
              onClick={() => {
                if (single !== null) onEditMidi(single.id);
              }}
            >
              Edit MIDI
            </button>
          ) : null}
          {single?.type === "audio" ? (
            <button
              type="button"
              className="clip-action"
              data-testid="clip-inspector-edit-audio"
              title="Open audio waveform editor"
              onClick={() => {
                if (single !== null) onEditAudio(single.id);
              }}
            >
              Edit Audio
            </button>
          ) : null}
          <button
            type="button"
            className="clip-action clip-action--danger"
            data-testid="clip-inspector-delete"
            title="Delete selected clips (Delete/Backspace)"
            disabled={editingLocked}
            onClick={onDeleteSelected}
          >
            Delete
          </button>
        </div>
      ) : null}

      {single !== null ? (
        <>
          <ClipInspectorCommon
            clip={single}
            tracks={tracks}
            ppq={ppq}
            timeSignature={timeSignature}
            audioAssetLength={
              single.type === "audio"
                ? assetLengthFor(single as ControlArrangementAudioClip)
                : null
            }
            editingLocked={editingLocked}
            onUpdateClip={onUpdateClip}
            onMoveClip={onMoveClip}
          />
          {single.type === "midi" ? (
            <MidiInspectorFields
              clip={single}
              ppq={ppq}
              timeSignature={timeSignature}
              editingLocked={editingLocked}
              onUpdateClip={onUpdateClip}
            />
          ) : (
            <AudioInspectorFields
              clip={single as ControlArrangementAudioClip}
              assetLengthSamples={assetLengthFor(
                single as ControlArrangementAudioClip,
              )}
              channels={singleAudioAsset?.channels}
              ppq={ppq}
              timeSignature={timeSignature}
              editingLocked={editingLocked}
              onUpdateClip={onUpdateClip}
            />
          )}
        </>
      ) : null}

      {count > 1 ? (
        <div
          className="clip-inspector__multi"
          data-testid="clip-inspector-multi"
        >
          <p className="clip-inspector__multi-title">
            {String(count)} clips selected
          </p>
          <ul
            className="clip-inspector__multi-list"
            data-testid="clip-inspector-multi-list"
          >
            {selectedClips.map((clip) => (
              <li
                key={clip.id}
                className="clip-inspector__multi-item"
                data-testid="clip-inspector-multi-item"
                data-clip-id={clip.id}
              >
                <span className="clip-inspector__multi-name">{clip.name}</span>
                <span className="clip-inspector__multi-meta">
                  {clip.type.toUpperCase()} · {trackName(clip.trackId)} ·{" "}
                  {formatBarBeat(clip.startTick, ppq, timeSignature)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        className="clip-inspector__clipboard"
        data-testid="clip-inspector-clipboard"
      >
        <span className="clip-inspector__clipboard-label">
          Clipboard: {String(clipboardCount)} clip
          {clipboardCount === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          className="clip-action"
          data-testid="clip-inspector-paste"
          title="Paste at playhead (Ctrl/Cmd+V)"
          disabled={editingLocked || clipboardCount === 0}
          onClick={onPasteAtPlayhead}
        >
          Paste
        </button>
      </div>
    </aside>
  );
}
