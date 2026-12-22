import type { ReactElement } from "react";

import type { ArrangementClipPatch } from "../../../api/arrangement";
import type { ControlArrangementAudioClip } from "../../../api/client";
import { AudioTrimField } from "./audio-trim-field";
import {
  trimEndSamplesPatchFor,
  trimEndTicksPatchFor,
  trimStartSamplesPatchFor,
  trimStartTicksPatchFor,
} from "../utils/audio-trim-fields";
import { parseNumericField } from "../utils/clip-fields";
import { useSyncedDraft } from "../hooks/use-synced-draft";

interface AudioTrimInspectorFieldsProps {
  readonly clip: ControlArrangementAudioClip;
  readonly assetLengthSamples: number | null;
  readonly editingLocked: boolean;
  readonly onError: (message: string) => void;
  readonly onUpdateClip: (
    clipId: string,
    patch: ArrangementClipPatch,
  ) => Promise<boolean>;
}

export function AudioTrimInspectorFields({
  clip,
  assetLengthSamples,
  editingLocked,
  onError,
  onUpdateClip,
}: AudioTrimInspectorFieldsProps): ReactElement {
  const [trimStartDraft, setTrimStartDraft] = useSyncedDraft(
    String(clip.startTick),
    `${clip.id}:trim-start`,
  );
  const [trimEndDraft, setTrimEndDraft] = useSyncedDraft(
    String(clip.startTick + clip.lengthTicks),
    `${clip.id}:trim-end`,
  );
  const [offsetDraft, setOffsetDraft] = useSyncedDraft(
    String(clip.sourceOffsetSamples),
    `${clip.id}:source-offset`,
  );
  const [lengthSamplesDraft, setLengthSamplesDraft] = useSyncedDraft(
    String(clip.lengthSamples),
    `${clip.id}:length-samples`,
  );

  const applyResult = (
    result: ReturnType<typeof trimStartTicksPatchFor>,
  ): void => {
    if (result.error !== null) {
      onError(result.error);
      return;
    }

    onError("");

    if (result.patch !== null) void onUpdateClip(clip.id, result.patch);
  };

  const commitTrimStart = (): void => {
    if (editingLocked) return;

    const value = parseNumericField(trimStartDraft);

    if (value === null || !Number.isInteger(value)) {
      onError("Trim start must be a whole number of ticks");
      return;
    }

    applyResult(trimStartTicksPatchFor(clip, value, assetLengthSamples));
  };

  const commitTrimEnd = (): void => {
    if (editingLocked) return;

    const value = parseNumericField(trimEndDraft);

    if (value === null || !Number.isInteger(value)) {
      onError("Trim end must be a whole number of ticks");
      return;
    }

    applyResult(trimEndTicksPatchFor(clip, value, assetLengthSamples));
  };

  const commitOffset = (): void => {
    if (editingLocked) return;

    const value = parseNumericField(offsetDraft);

    if (value === null || !Number.isInteger(value)) {
      onError("Source offset must be a whole number of samples");
      return;
    }

    applyResult(trimStartSamplesPatchFor(clip, value, assetLengthSamples));
  };

  const commitLengthSamples = (): void => {
    if (editingLocked) return;

    const value = parseNumericField(lengthSamplesDraft);

    if (value === null || !Number.isInteger(value)) {
      onError("Length must be a whole number of samples");
      return;
    }

    applyResult(trimEndSamplesPatchFor(clip, value, assetLengthSamples));
  };

  const totalSamples =
    assetLengthSamples ?? clip.sourceOffsetSamples + clip.lengthSamples;
  const seconds = clip.lengthSamples / Math.max(1, clip.recordedSampleRate);

  return (
    <div
      className="grid grid-cols-[repeat(2,_minmax(0,_1fr))] gap-[6px] clip-field-grid"
      data-testid="clip-inspector-audio-trim"
      data-asset-length-samples={assetLengthSamples ?? ""}
    >
      <AudioTrimField
        label="Trim start (ticks)"
        testId="clip-inspector-trim-start"
        value={trimStartDraft}
        hint={`start tick ${String(clip.startTick)}`}
        min={0}
        step={1}
        disabled={editingLocked}
        onChange={setTrimStartDraft}
        onCommit={commitTrimStart}
        onReset={() => {
          setTrimStartDraft(String(clip.startTick));
        }}
      />
      <AudioTrimField
        label="Trim end (ticks)"
        testId="clip-inspector-trim-end"
        value={trimEndDraft}
        hint={`end tick ${String(clip.startTick + clip.lengthTicks)}`}
        min={clip.startTick + 1}
        step={1}
        disabled={editingLocked}
        onChange={setTrimEndDraft}
        onCommit={commitTrimEnd}
        onReset={() => {
          setTrimEndDraft(String(clip.startTick + clip.lengthTicks));
        }}
      />
      <AudioTrimField
        label="Source offset (samples)"
        testId="clip-inspector-source-offset"
        value={offsetDraft}
        hint={`of ${String(totalSamples)} samples`}
        min={0}
        max={totalSamples}
        step={1}
        disabled={editingLocked}
        onChange={setOffsetDraft}
        onCommit={commitOffset}
        onReset={() => {
          setOffsetDraft(String(clip.sourceOffsetSamples));
        }}
      />
      <AudioTrimField
        label="Length (samples)"
        testId="clip-inspector-length-samples"
        value={lengthSamplesDraft}
        hint={`${seconds.toFixed(3)} s · max ${String(Math.max(1, totalSamples - clip.sourceOffsetSamples))}`}
        min={1}
        max={Math.max(1, totalSamples - clip.sourceOffsetSamples)}
        step={1}
        disabled={editingLocked}
        onChange={setLengthSamplesDraft}
        onCommit={commitLengthSamples}
        onReset={() => {
          setLengthSamplesDraft(String(clip.lengthSamples));
        }}
      />
    </div>
  );
}
