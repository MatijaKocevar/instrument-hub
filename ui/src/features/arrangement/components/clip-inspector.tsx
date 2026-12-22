import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type {
  ControlArrangementAudioAsset,
  ControlArrangementAudioClip,
  ControlArrangementClip,
} from "../../../api/client";
import type { ArrangementLaneTrack } from "../types/arrangement-types";
import { AudioInspectorFields } from "./audio-inspector-fields";
import { ClipInspectorCommon } from "./clip-inspector-common";
import { MidiInspectorFields } from "./midi-inspector-fields";
import { formatBarBeat } from "../utils/tick-labels";
import type { TimeSignature } from "../utils/timeline-model";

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
      className="max-[640px]:w-[100%] sticky top-[0] flex self-start flex-col gap-[8px] min-w-[0] max-h-[100vh] p-[9px_10px_10px] overflow-y-auto [border-left:1px_solid_var(--ih-border)] [background:linear-gradient(180deg,_#292929_0%,_#242424_100%)] [scrollbar-width:thin] max-[1120px]:static max-[1120px]:col-[1_/_-1] max-[1120px]:max-h-[none] max-[1120px]:[border-top:1px_solid_var(--ih-border)] max-[1120px]:[border-left:0] clip-inspector"
      data-testid="clip-inspector"
      data-selected-count={count}
      data-editing-locked={editingLocked ? "true" : "false"}
    >
      <div className="flex items-center justify-between gap-[6px] clip-inspector__head">
        <span className="text-[var(--ih-muted)] text-[10px] font-bold tracking-[0.1em] uppercase clip-inspector__title">
          Clip inspector
        </span>
        <span
          className="p-[1px_6px] [border:1px_solid_var(--ih-border)] rounded-[999px] [background:var(--ih-inset)] text-[var(--ih-text)] [font-family:var(--ih-mono)] text-[9px] whitespace-nowrap clip-inspector__badge"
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
          className="m-[0] p-[5px_7px] [border:1px_solid_rgb(214_166_60_/_45%)] rounded-[4px] [background:var(--ih-warning-soft)] text-[var(--ih-warning-text)] text-[10px] leading-[1.35] clip-inspector__locked"
          role="status"
          data-testid="clip-inspector-locked"
        >
          Editing is locked while recording — stop recording to edit clips.
        </p>
      ) : null}

      {count === 0 ? (
        <div
          className="p-[8px] [border:1px_dashed_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:rgb(25_25_25_/_65%)] clip-inspector__empty"
          data-testid="clip-inspector-empty"
        >
          <p className="m-[0_0_3px] text-[var(--ih-text-bright)] text-[12px] font-semibold clip-inspector__empty-title">
            No clip selected
          </p>
          <p className="m-[0] text-[var(--ih-muted)] text-[10px] leading-[1.45] clip-inspector__empty-body">
            Click a clip to inspect it. Shift/Ctrl-click clips or drag across
            empty lane space to multi-select. Drag clips to move, drag both
            edges to trim, right-click for actions.
          </p>
        </div>
      ) : null}

      {count > 0 ? (
        <div
          className="flex flex-wrap gap-[4px] clip-inspector__actions"
          role="group"
          aria-label="Selected clip actions"
        >
          <button
            type="button"
            className="min-h-[24px] p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-action"
            data-testid="clip-inspector-duplicate"
            title="Duplicate selected clips (Ctrl/Cmd+D)"
            disabled={editingLocked}
            onClick={onDuplicateSelected}
          >
            Duplicate
          </button>
          <button
            type="button"
            className="min-h-[24px] p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-action"
            data-testid="clip-inspector-split"
            title="Split selected clips at playhead (Ctrl/Cmd+E)"
            disabled={editingLocked}
            onClick={onSplitSelected}
          >
            Split
          </button>
          <button
            type="button"
            className="min-h-[24px] p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-action"
            data-testid="clip-inspector-copy"
            title="Copy selected clips (Ctrl/Cmd+C)"
            onClick={onCopySelected}
          >
            Copy
          </button>
          {single?.type === "midi" ? (
            <button
              type="button"
              className="min-h-[24px] p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-action"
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
              className="min-h-[24px] p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-action"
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
            className="min-h-[24px] p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-action [&:hover:not(:disabled)]:[border-color:#e05d5d] [&:hover:not(:disabled)]:text-[#f2c4c4] clip-action--danger"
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
          className="flex flex-col gap-[4px] p-[7px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] [background:rgb(25_25_25_/_65%)] clip-inspector__multi"
          data-testid="clip-inspector-multi"
        >
          <p className="m-[0] text-[var(--ih-text-bright)] text-[11px] font-semibold clip-inspector__multi-title">
            {String(count)} clips selected
          </p>
          <ul
            className="flex flex-col gap-[3px] max-h-[150px] m-[0] p-[0] overflow-y-auto [list-style:none] clip-inspector__multi-list"
            data-testid="clip-inspector-multi-list"
          >
            {selectedClips.map((clip) => (
              <li
                key={clip.id}
                className="flex flex-col gap-[1px] p-[3px_5px] [border-left:2px_solid_var(--ih-accent)] [background:rgb(255_255_255_/_3%)] clip-inspector__multi-item"
                data-testid="clip-inspector-multi-item"
                data-clip-id={clip.id}
              >
                <span className="overflow-hidden text-[var(--ih-text-bright)] text-[10px] font-semibold text-ellipsis whitespace-nowrap clip-inspector__multi-name">
                  {clip.name}
                </span>
                <span className="text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[9px] clip-inspector__multi-meta">
                  {clip.type.toUpperCase()} · {trackName(clip.trackId)} ·{" "}
                  {formatBarBeat(clip.startTick, ppq, timeSignature)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div
        className="flex items-center justify-between gap-[6px] mt-[auto] pt-[7px] [border-top:1px_solid_var(--ih-border)] clip-inspector__clipboard"
        data-testid="clip-inspector-clipboard"
      >
        <span className="text-[var(--ih-muted)] text-[10px] clip-inspector__clipboard-label">
          Clipboard: {String(clipboardCount)} clip
          {clipboardCount === 1 ? "" : "s"}
        </span>
        <button
          type="button"
          className="min-h-[24px] p-[2px_7px] [border:1px_solid_var(--ih-border)] rounded-[4px] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[10px] font-semibold cursor-pointer [&:hover:not(:disabled)]:[border-color:var(--ih-accent)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] [&:disabled]:opacity-[0.4] [&:disabled]:cursor-not-allowed clip-action"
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
